# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""The mountains behind the city: heights every 20 m, where forest, rock, meadows, lakes and ski runs are, the ground as triangles that
follow the ridge lines, and single trees along those lines. One file that the game fetches after the start
(public/data/<city>/mountains.bin, drawn by src/world/mountains.js). Which part of the world it covers is in
cities/<city>/mountains.json. Needs step 07 (far.npz) and nothing else."""
import io, json, math, urllib.request
import numpy as np, shapely
from concurrent.futures import ThreadPoolExecutor
from importlib import import_module
from PIL import Image, ImageDraw
from pyproj import Transformer
from scipy import ndimage as ndi
from scipy.spatial import Delaunay
from common import *
from cog import Cog

M = json.loads((ROOT / "cities" / CITY / "mountains.json").read_text()); AX0, AY0, AX1, AY1 = M["area"]
HERE = CACHE / "mountains"; HERE.mkdir(exist_ok=True)
R, FAR, EARTH = 20, 200, 7.4e6                             # m: heights in the file, heights of far.npz, and the radius of the earth as light sees it, which bends a little
W, H = (AX1 - AX0) // R + 1, (AY1 - AY0) // R + 1; X, Y = np.meshgrid(AX0 + R * np.arange(W), AY0 + R * np.arange(H))
IN = [X0 - OX, Y0 - OY, X1 - OX, Y1 - OY]                  # the detailed city
# what the ground between the trees is, one number: runs with lamps, runs without, then from heath (HEATH) to bare rock (ROCK), houses, and water
LIT, RUN, HEATH, ROCK, TOWN, WATER = 0, 30, 70, 200, 228, 255


def heights(zoom=13, pad=60):
    """Heights on the grid and `pad` dots beyond it. This zoom has the summits right to a few metres; the national 30 m map cuts The Lions down by 100 m."""
    file = HERE / "z.npy"
    if file.exists(): return np.load(file)
    x, y = np.meshgrid(AX0 + R * np.arange(-pad, W + pad), AY0 + R * np.arange(-pad, H + pad)); mx, my = Transformer.from_crs(CFG["crs"], "EPSG:3857", always_xy=True).transform(x + OX, y + OY); Q = 20037508.342789244; N = 2 ** zoom * 256
    px, py = (mx + Q) / (2 * Q) * N - .5, (Q - my) / (2 * Q) * N - .5; a, b, c, d = int(px.min() // 256), int(px.max() // 256), int(py.min() // 256), int(py.max() // 256); m = np.zeros(((d - c + 1) * 256, (b - a + 1) * 256), np.float32)

    def get(t):
        for turn in range(4):
            try: im = np.asarray(Image.open(io.BytesIO(urllib.request.urlopen(f"https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{zoom}/{t[0]}/{t[1]}.png", timeout=60).read())).convert("RGB"), np.float32); return t, im[..., 0] * 256 + im[..., 1] + im[..., 2] / 256 - 32768
            except OSError:
                if turn == 3: raise
    with ThreadPoolExecutor(16) as ex:
        for (i, j), im in ex.map(get, [(i, j) for i in range(a, b + 1) for j in range(c, d + 1)]): m[(j - c) * 256:(j - c + 1) * 256, (i - a) * 256:(i - a + 1) * 256] = im
    z = ndi.map_coordinates(m, [py - c * 256, px - a * 256], order=1).astype(np.float32); np.save(file, z); return z


def cover():
    """The share of trees around each dot of the grid, and the most common other kind of ground there, from a 10 m map."""
    file = HERE / "cover.npz"
    if not file.exists():
        to = Transformer.from_crs(CFG["crs"], "EPSG:4326", always_xy=True); d = R / 4; kinds = np.zeros((H * 2, W * 2), np.uint8); gx, gy = np.meshgrid(AX0 - d + R / 2 * np.arange(W * 2), AY0 - d + R / 2 * np.arange(H * 2)); lon, lat = to.transform(gx + OX, gy + OY); n = 12000
        for west in range(int(lon.min() // 3) * 3, int(lon.max() // 3) * 3 + 1, 3):
            south = int(lat.min() // 3) * 3; name = f"{'N' if south >= 0 else 'S'}{abs(south):02d}{'E' if west >= 0 else 'W'}{abs(west):03d}"; c = Cog(M["cover"] + name + "_Map.tif"); i, j = ((lon - west) * n).astype(int), ((south + 3 - lat) * n).astype(int); ok = (i >= 0) & (i < 3 * n) & (j >= 0) & (j < 3 * n)
            if ok.any(): a = c.window(0, i[ok].min(), j[ok].min(), i[ok].max() + 1, j[ok].max() + 1); kinds[ok] = a[j[ok] - j[ok].min(), i[ok] - i[ok].min()]
        np.savez_compressed(file, kinds=kinds)
    k = np.load(file)["kinds"]; share = lambda *c: np.isin(k, c).reshape(H, 2, W, 2).mean((1, 3)).astype(np.float32)
    return share(10), share(20, 30, 40, 90, 100), share(60, 70), share(80), share(50)


def layers():
    """Ski runs, houses, bare rock, cliffs and power lines from the open map, in metres from the city's origin."""
    import pyarrow.compute as pc, pyarrow.dataset as ds, pyarrow.fs as fs, pyarrow.parquet as pq
    lon, lat = Transformer.from_crs(CFG["crs"], "EPSG:4326", always_xy=True).transform([OX + AX0, OX + AX1, OX + AX0, OX + AX1], [OY + AY0, OY + AY0, OY + AY1, OY + AY1]); b = lambda k: pc.field("bbox", k); to = Transformer.from_crs("EPSG:4326", CFG["crs"], always_xy=True)
    want = dict(land_use=(["class", "source_tags", "geometry"], ["downhill", "snow_park", "residential"]), land=(["class", "geometry"], ["bare_rock", "scree", "cliff", "rock"]), infrastructure=(["class", "geometry"], ["power_line"]))

    def get(name):
        file = HERE / f"{name}.parquet"
        if not file.exists():
            s3 = fs.S3FileSystem(anonymous=True, region="us-west-2"); columns, kinds = want[name]
            pq.write_table(ds.dataset(f"overturemaps-us-west-2/release/{CFG['overture_release']}/theme=base/type={name}/", filesystem=s3, format="parquet").to_table(columns=columns, filter=(b("xmin") < max(lon)) & (b("xmax") > min(lon)) & (b("ymin") < max(lat)) & (b("ymax") > min(lat)) & pc.field("class").isin(kinds)), file)
        rows = pq.read_table(file).to_pylist(); g = shapely.make_valid(shapely.transform(shapely.from_wkb([r["geometry"] for r in rows]), lambda c: np.column_stack(to.transform(c[:, 0], c[:, 1])) - [OX, OY])); return [(r["class"], dict(r.get("source_tags") or []), s) for r, s in zip(rows, g)]
    with ThreadPoolExecutor(3) as ex: return list(ex.map(get, want))


def burn(shapes, wide=0, fine=4):
    """The share of each dot of the grid that the shapes cover. Lines are `wide` metres."""
    im = Image.new("L", (W * fine, H * fine), 0); d = ImageDraw.Draw(im); at = lambda c: [((x - AX0) / R * fine + fine / 2, (y - AY0) / R * fine + fine / 2) for x, y in np.asarray(c)[:, :2]]
    for s in shapes:
        for p in shapely.get_parts(s.buffer(wide / 2) if wide and s.geom_type.endswith("LineString") else s):
            if p.geom_type == "Polygon" and not p.is_empty:
                d.polygon(at(p.exterior.coords), fill=1)
                for r in p.interiors: d.polygon(at(r.coords), fill=0)
    return np.asarray(im).reshape(H, fine, W, fine).mean((1, 3)).astype(np.float32)


def ground(z):
    """Two maps: the share of trees, and the kind of ground between them, see LIT to WATER."""
    tree, green, bare, water, built = cover(); uses, rocks, wires = layers(); runs = [q for q in uses if q[0] != "residential"]; homes = burn([g for c, _, g in uses if c == "residential"]); lit = [g for c, t, g in runs if t.get("piste:lit", t.get("lit")) == "yes"]; dark = [g for c, t, g in runs if t.get("piste:lit", t.get("lit")) != "yes" and t.get("gladed") != "yes" and g.geom_type.endswith("LineString")]
    # how wide a run is isn't mapped: guess, after the clearings that the cover map shows around the lines
    a, b = burn(lit, 34), burn(dark, 24); wire = burn([g for _, _, g in wires], 50); rock = np.maximum(burn([g for c, _, g in rocks if c != "cliff"]), .8 * burn([g for c, _, g in rocks if c == "cliff"], 22)); gy, gx = np.gradient(z, R); steep = np.hypot(gx, gy)
    tree *= 1 - np.maximum(a, b); tree *= 1 - .9 * wire; tree *= 1 - .7 * rock; tree *= 1 - .5 * homes; tree *= 1 - np.maximum(.5 * np.clip((steep - .95) / .3, 0, 1), np.clip((steep - 1.5) / .7, 0, 1)) * np.clip((z - 600) / 250, 0, 1); water = np.where(z < 1.5, 1, water); tree[water > .5] = 0
    rocky = np.clip(bare / np.maximum(bare + green, .01) * .8 + rock + np.clip((steep - .8) / .7, 0, 1), 0, 1); kind = np.round(HEATH + (ROCK - HEATH) * rocky); kind[b > .4] = RUN; kind[a > .4] = LIT; kind[wire > .4] = HEATH; kind[(built > .3) | (homes > .5)] = TOWN; kind[water > .5] = WATER
    # below closed forest the kind of the nearest clearing goes on, so that no other kind shows up along its edge
    hidden = (tree > .93) & (np.maximum(a, b) < .05) & (homes < .5); i = ndi.distance_transform_edt(hidden, return_distances=False, return_indices=True); return tree.astype(np.float32), kind[tuple(i)].astype(np.uint8)


def coarse():
    """The land of far.npz, which this has to meet at its rim."""
    f = np.load(CACHE / "far.npz"); h = float(f["half"]); return ndi.map_coordinates(f["z"], [(Y + h) / FAR, (X + h) / FAR], order=1)


def seen(z, pad=60):
    """How often a spot is in sight from the city and from the air above it, and how often it is the last thing before the sky or a farther slope."""
    x0, y0, x1, y1 = IN; at = [(x, y, h) for h, n in ((12, 4), (300, 3), (900, 3)) for x in np.linspace(x0, x1, n) for y in np.linspace(y0, y1, n)]; see, line = np.zeros(X.size, np.float32), np.zeros(X.size, np.float32); far = math.hypot(max(abs(AX0 - x1), abs(AX1 - x0)), AY1 - y0)
    for x, y, h in at:
        az = np.arange(math.atan2(AX0 - x, AY0 - y), math.atan2(AX1 - x, AY0 - y), 15 / 14000); r = np.arange(max(500, AY0 - y - 500), far, R); px, py = (x + np.sin(az)[:, None] * r - AX0) / R, (y + np.cos(az)[:, None] * r - AY0) / R; v = ndi.map_coordinates(z, [py + pad, px + pad], order=1, cval=-99, output=np.float32); e = (v - h - r * r / 2 / EARTH) / r
        top = np.maximum.accumulate(e, 1); ok = e >= top - .0004; ok &= (px >= 0) & (px <= W - 1) & (py >= 0) & (py <= H - 1); k = np.round(py).astype(int) * W + np.round(px).astype(int); see += np.minimum(np.bincount(k[ok], minlength=X.size), 1)
        nxt = np.where(ok, r, np.inf); nxt = np.minimum.accumulate(nxt[:, ::-1], 1)[:, ::-1]; gap = np.concatenate([nxt[:, 1:], np.full((len(az), 1), np.inf)], 1) - r; edge = ok & (gap > 250); line += np.minimum(np.bincount(k[edge], minlength=X.size), 1)
    return see.reshape(X.shape), line.reshape(X.shape)


def mesh(z, allow, near_far):
    """Corners on the grid: few where it is even or out of sight, many along the ridges. The rim has the corners of the land around it."""
    rim = []; first = lambda v: math.floor((v + near_far) / 800) * 800 - near_far
    def step(x, y):                                    # the size of the squares of src/world/far.js in the block outside the rim
        i, j = (first(x) + near_far) / FAR, (first(y) + near_far) / FAR; n = 2 * near_far / FAR + 1; r = math.hypot(i - n / 2, j - n / 2) * FAR; return 200 if r < 11000 else 400 if r < 22000 else 800
    for x in range(AX0, AX1, 800):
        for y, out in ((AY0, AY0 - 1), (AY1, AY1)): rim += [(x + q, y) for q in range(0, 800, step(x, out))]
    for y in range(AY0, AY1, 800):
        for x, out in ((AX0, AX0 - 1), (AX1, AX1)): rim += [(x, y + q) for q in range(0, 800, step(out, y))]
    rim.append((AX1, AY1)); rim = np.unique((np.array(rim) - [AX0, AY0]) // R, axis=0); g = np.meshgrid(np.arange(20, W - 1, 40), np.arange(20, H - 1, 40)); P = np.vstack([rim, np.column_stack([g[0].ravel(), g[1].ravel()])]); have = np.zeros(z.shape, bool); have[P[:, 1], P[:, 0]] = True; inner = np.zeros(z.shape, bool); inner[3:-3, 3:-3] = True
    q = np.column_stack([a.ravel() for a in np.meshgrid(np.arange(W), np.arange(H))])
    for n in range(11):
        T = Delaunay(P); s = T.find_simplex(q); t = T.transform[s]; r = q - t[:, 2]; b = np.einsum("ijk,ik->ij", t[:, :2], r); c = np.column_stack([b, 1 - b.sum(1)]); got = (z[P[:, 1], P[:, 0]][T.simplices[s]] * c).sum(1).reshape(z.shape)
        off = np.where(inner & ~have, np.abs(got - z) / allow, 0); worst = ndi.maximum_filter(off, max(3, 13 - 2 * n)); j, i = np.nonzero((off >= worst) & (off > 1)); print("  corners", len(P), "worst", round(float(off.max()), 1), "to add", len(j))
        if n == 10 or len(j) < 20: break
        P = np.vstack([P, np.column_stack([i, j])]); have[j, i] = True
    tri = T.simplices; a, b, c = (P[tri[:, k]] for k in range(3)); area = (b[:, 0] - a[:, 0]) * (c[:, 1] - a[:, 1]) - (b[:, 1] - a[:, 1]) * (c[:, 0] - a[:, 0]); tri = tri[area != 0]; flip = area[area != 0] < 0; tri[flip] = tri[flip][:, ::-1]; return P, tri[z[P[tri][:, :, 1], P[tri][:, :, 0]].max(1) >= 1]


if __name__ == "__main__":
    wide = heights(); fine = wide[60:-60, 60:-60]; rough = coarse(); edge = np.minimum(np.minimum(X - AX0, AX1 - X), np.minimum(Y - AY0, AY1 - Y)); k = np.clip(edge / 600, 0, 1); k = k * k * (3 - 2 * k); z = np.where(edge > 0, rough + (fine - rough) * k, rough); tree, kind = ground(fine)
    # the crowns of a closed wood are its surface: 0 at the rim, up to 22 m (guess) inside
    roof = z + 22 * k * ndi.gaussian_filter(np.clip(tree * 1.4 - .4, 0, 1), .7) * (z > 2); see, line = seen(wide); print("in sight", round(float((see > 0).mean()), 2), "horizon", round(float((line > 0).mean()), 3))
    away = np.hypot(np.maximum(np.maximum(IN[0] - X, X - IN[2]), 0), np.maximum(Y - IN[3], 0)); allow = np.clip(away * .00105, 4.5, 36) * np.where(ndi.maximum_filter(see, 5) > 0, 1, 5) * np.where(line > 1, .55, 1); allow = np.where(z < -1, 1e3, allow); surface = np.where(roof < 1, np.minimum(roof, -14), roof)
    P, tri = mesh(surface, allow, 48000); used, inv = np.unique(tri, return_inverse=True); P, tri = P[used], inv.reshape(-1, 3); print("corners", len(P), "triangles", len(tri))
    def curve(x, y):                                   # neighbours in the file lie side by side
        o = np.zeros(len(x), np.int64)
        for b in range(12): o |= (x.astype(np.int64) >> b & 1) << 2 * b | (y.astype(np.int64) >> b & 1) << 2 * b + 1
        return o
    o = np.argsort(curve(*P.T)); back = np.empty(len(o), int); back[o] = np.arange(len(o)); P, tri = P[o], back[tri]; tri = np.take_along_axis(tri, (tri.argmin(1)[:, None] + np.arange(3)) % 3, 1); tri = tri[np.argsort(tri[:, 0], kind="stable")]
    # single trees where the woods end against the sky or a farther slope, the most often seen first
    score = line * (tree > .3) * (z > 5) * (edge > 60) / np.maximum(away, 2500); j, i = np.nonzero(score > 0); dice = np.random.default_rng(3).random(len(j)); order = np.argsort(-score[j, i] * (.35 + .65 * dice))[:4000]; j, i = j[order], i[order]; print("trees on the horizon", len(order), "of", len(dice))
    half = np.round(z.clip(0) * 2).astype(np.int32); d = np.diff(half, axis=1, prepend=0); d = np.diff(d, axis=0, prepend=0); t = np.round(tree * 15).astype(np.uint8); step = lambda a: np.diff(a, prepend=a[:1] * 0)
    import_module("19_across").write(OUT / "mountains.bin", dict(z=d.astype(np.int16).reshape(-1), tree=(t[:, ::2] | np.pad(t[:, 1::2], ((0, 0), (0, W % 2))) << 4).reshape(-1), kind=kind.reshape(-1), px=step(P[:, 0].astype(np.int16)), py=step(P[:, 1].astype(np.int16)), pz=step(np.round(surface[P[:, 1], P[:, 0]] * 2).astype(np.int16)), a=step(tri[:, 0].astype(np.int32)), b=(tri[:, 1] - tri[:, 0]).astype(np.int32), c=(tri[:, 2] - tri[:, 1]).astype(np.int32), tx=i.astype(np.int16), ty=j.astype(np.int16)), dict(area=M["area"], step=R, w=W, h=H, snow=M["snow"]["lines"], wind=M.get("wind"), lights=M.get("lights")))
