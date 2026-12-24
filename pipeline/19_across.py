# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""The shore across the harbour: too far away to ride to, but in sight from everywhere. The real coast, ground, streets, buildings and
trees, much lighter than the city itself, in one file that the game fetches after the start (public/data/<city>/across.bin, drawn by
src/world/across.js). Which part of the world it covers is in cities/<city>/across.json. Needs step 07 (far.npz) and nothing else."""
import gzip, json, math, multiprocessing, os, struct
import numpy as np, shapely
from scipy import ndimage as ndi
from scipy.spatial import Delaunay
from shapely import STRtree
from PIL import Image, ImageDraw
from common import *
from cog import Cog
from styles import QUIET, STYLES

A = json.loads((ROOT / "cities" / CITY / "across.json").read_text()); AX0, AY0, AX1, AY1 = A["area"]; PAD = 200
HERE = CACHE / "across"; HERE.mkdir(exist_ok=True); R = 2.0; CELL = 5
IN = [X0 - OX, Y0 - OY, X1 - OX, Y1 - OY]                   # the detailed city, left out here
SEA = CFG.get("sea_level", 0) + .35
# what the ground is made of, see GROUND in src/world/across.js
YARD, PAVED, ROAD, GRASS, LEAF, NEEDLE, SAND, ROCK, WORK, ROOF, WATER, RAIL, DARK = range(1, 14)
ROADS = dict(motorway=11, trunk=11, primary=15, secondary=13, tertiary=11, residential=8.5, unclassified=8.5, living_street=7, service=4.5)


def layers():
    """The open map for this area, kept in the cache."""
    import pyarrow.compute as pc, pyarrow.dataset as ds, pyarrow.fs as fs, pyarrow.parquet as pq
    from concurrent.futures import ThreadPoolExecutor
    from pyproj import Transformer
    back = Transformer.from_crs(CFG["crs"], "EPSG:4326", always_xy=True); lon, lat = back.transform([OX + AX0 - PAD, OX + AX1 + PAD, OX + AX0 - PAD, OX + AX1 + PAD], [OY + AY0 - PAD, OY + AY0 - PAD, OY + AY1 + PAD, OY + AY1 + PAD]); b = lambda k: pc.field("bbox", k)
    want = {"building": ("buildings", ["id", "names", "height", "num_floors", "subtype", "class", "facade_color", "roof_color", "geometry"]), "segment": ("transportation", ["subtype", "class", "road_flags", "rail_flags", "geometry"]),
            "water": ("base", ["subtype", "class", "geometry"]), "land_use": ("base", ["subtype", "class", "geometry"]), "infrastructure": ("base", ["subtype", "class", "geometry"]), "land": ("base", ["subtype", "class", "geometry"])}

    def fetch(name):
        file = HERE / f"{name}.parquet"
        if not file.exists():
            theme, columns = want[name]; s3 = fs.S3FileSystem(anonymous=True, region="us-west-2")
            pq.write_table(ds.dataset(f"overturemaps-us-west-2/release/{CFG['overture_release']}/theme={theme}/type={name}/", filesystem=s3, format="parquet").to_table(columns=columns, filter=(b("xmin") < max(lon)) & (b("xmax") > min(lon)) & (b("ymin") < max(lat)) & (b("ymax") > min(lat))), file)
        rows = pq.read_table(file).to_pylist(); tr = Transformer.from_crs("EPSG:4326", CFG["crs"], always_xy=True)
        shapes = shapely.make_valid(shapely.transform(shapely.from_wkb([r["geometry"] for r in rows]), lambda c: np.column_stack(tr.transform(c[:, 0], c[:, 1])) - [OX, OY]))
        for r, g in zip(rows, shapes): r["geometry"] = g
        return name, rows
    with ThreadPoolExecutor(3) as pool: return dict(pool.map(fetch, want))


def heights():
    """Ground, and the top of what stands on it, every 2 m (row 0 = south). Where no laser flew: the map of the mountains, and no trees."""
    from pyproj import Transformer
    w, h = int((AX1 - AX0 + 2 * PAD) / R), int((AY1 - AY0 + 2 * PAD) / R); tr = Transformer.from_crs(CFG["crs"], A["heights_crs"], always_xy=True); cx, cy = A["heights_corner"]
    # the national map lies at an angle to ours: its place is exact on a coarse net and even in between
    gx, gy = np.meshgrid(np.append(np.arange(0, w, 100), w), np.append(np.arange(0, h, 100), h)); mx, my = tr.transform(AX0 - PAD + (gx + .5) * R + OX, AY0 - PAD + (gy + .5) * R + OY); u, v = (mx - cx) / R - .5, (cy - my) / R - .5
    u0, u1, v0, v1 = int(u.min()) - 2, int(u.max()) + 3, int(v.min()) - 2, int(v.max()) + 3; out = []
    for kind in ("dtm", "dsm"):
        file = HERE / f"{kind}.npy"
        if not file.exists():
            m = Cog(A["heights"] + kind + ".tif").window(1, u0, v0, u1, v1); a = np.zeros((h, w), np.float32)
            for j in range(0, h, 200):
                q, p = np.mgrid[j:min(h, j + 200), 0:w]; at = [ndi.map_coordinates(c, [np.clip(q / 100, 0, c.shape[0] - 1), np.clip(p / 100, 0, c.shape[1] - 1)], order=1) for c in (v - v0, u - u0)]
                a[j:j + 200] = ndi.map_coordinates(m, at, order=1, cval=np.nan)
            np.save(file, a)
        out.append(np.load(file))
    return out


def at2(a, x, y, order=1): return ndi.map_coordinates(a, [(np.asarray(y, float) - AY0 + PAD) / R - .5, (np.asarray(x, float) - AX0 + PAD) / R - .5], order=order, mode="nearest")


def far(x, y):
    """The land around the city as src/world/far.js draws it, which this has to meet at its rim."""
    f = np.load(CACHE / "far.npz"); s, half = float(f["step"]), float(f["half"]); return ndi.map_coordinates(f["z"], [(np.asarray(y, float) + half) / s, (np.asarray(x, float) + half) / s], order=1)


def paint(shape, res, jobs):
    """[(shape or shapes, number)] burnt one over the other into a map of the area with cells of `res` metres."""
    im = Image.new("L", shape, 0); d = ImageDraw.Draw(im)
    for geoms, val in jobs:
        for p in shapely.get_parts(geoms):
            if p.geom_type != "Polygon" or p.is_empty: continue
            ring = lambda r: [((x - AX0) / res - .5, (y - AY0) / res - .5) for x, y in np.asarray(r.coords)[:, :2]]
            if not p.interiors: d.polygon(ring(p.exterior), fill=val); continue
            x0, y0, x1, y1 = p.bounds; i0, j0 = int((x0 - AX0) / res) - 2, int((y0 - AY0) / res) - 2; m = Image.new("1", (int((x1 - x0) / res) + 5, int((y1 - y0) / res) + 5), 0); q = ImageDraw.Draw(m)
            for n, r in enumerate([p.exterior, *p.interiors]): q.polygon([(a - i0, b - j0) for a, b in ring(r)], fill=int(n == 0))
            im.paste(val, (i0, j0), m)
    return np.asarray(im).copy()


# --- buildings: a few boxes each
def biggest(m):
    """The largest rectangle of ones: (cells, row, column, rows, columns)."""
    best = (0, 0, 0, 0, 0); up = np.zeros(m.shape[1] + 1, int)
    for j in range(m.shape[0]):
        up[:-1] = np.where(m[j], up[:-1] + 1, 0); stack = []
        for i, h in enumerate(up.tolist()):
            s = i
            while stack and stack[-1][1] >= h:
                s, t = stack.pop()
                if t * (i - s) > best[0]: best = (t * (i - s), j - t + 1, s, t, i - s)
            stack.append((s, h))
    return best


def cover(p, a, most=6, full=.93):
    """Boxes along direction a that together fill the outline p: [(x, y, long, wide)]"""
    c, s = math.cos(a), math.sin(a); turn = lambda q: np.column_stack([q[:, 0] * c + q[:, 1] * s, q[:, 1] * c - q[:, 0] * s]); q = shapely.transform(p, turn); u0, v0, u1, v1 = q.bounds; W, H = u1 - u0, v1 - v0
    out = [((u0 + u1) / 2, (v0 + v1) / 2, W, H)]
    if q.area < .86 * W * H and min(W, H) > 4:
        cell = max(1., max(W, H) / 56); nx, ny = math.ceil(W / cell), math.ceil(H / cell); X, Y = np.meshgrid(u0 + (np.arange(nx) + .5) * W / nx, v0 + (np.arange(ny) + .5) * H / ny); shapely.prepare(q); m = shapely.contains_xy(q, X, Y); all_, out = m.sum(), []
        while len(out) < most and m.sum() > (1 - full) * all_:
            n, j, i, h, w = biggest(m)
            if n < .05 * all_ or min(h * H / ny, w * W / nx) < 2.5: break
            out.append((u0 + (i + w / 2) * W / nx, v0 + (j + h / 2) * H / ny, w * W / nx, h * H / ny)); m[j:j + h, i:i + w] = False
        if not out: k = math.sqrt(q.area / (W * H)); out = [((u0 + u1) / 2, (v0 + v1) / 2, W * k, H * k)]
    return [(u * c - v * s, u * s + v * c, w, h) for u, v, w, h in out]


def axis(p):
    c = shapely.get_coordinates(shapely.minimum_rotated_rectangle(p)); d = np.diff(c[:3], axis=0); k = int(np.hypot(*d[1]) > np.hypot(*d[0])); return math.atan2(d[k][1], d[k][0]) % math.pi


def as_round(p): d = np.hypot(*np.diff(shapely.get_coordinates(shapely.minimum_rotated_rectangle(p))[:3], axis=0).T); return d.min() > .8 * d.max()


def building(k):
    """-> rows of x, y, foot, height, long, wide, direction, style, wall colour (3), roof colour (3), pitched"""
    b = BUILDINGS[k]; p = b["geometry"]; p = max(shapely.get_parts(p), key=lambda g: g.area)
    if p.geom_type != "Polygon": return []
    p = p.simplify(.4); c = p.representative_point(); x0, y0, x1, y1 = p.bounds; i0, j0 = int((x0 - AX0 + PAD) / R) - 1, int((y0 - AY0 + PAD) / R) - 1; i1, j1 = int((x1 - AX0 + PAD) / R) + 2, int((y1 - AY0 + PAD) / R) + 2
    X, Y = np.meshgrid(AX0 - PAD + (np.arange(i0, i1) + .5) * R, AY0 - PAD + (np.arange(j0, j1) + .5) * R); inner = p.buffer(-1.2); m = shapely.contains_xy(inner if inner.area > 12 else p, X, Y); g = GROUND[j0:j1, i0:i1]; t = TOP[j0:j1, i0:i1] - g; even = ROUGH[j0:j1, i0:i1] < 3.2
    foot = float(np.percentile(g, 12)); base = float(np.median(g)); v = t[m & even] if (m & even).sum() >= max(3, .12 * m.sum()) else t[m]; said = b["height"] or (b["num_floors"] or 0) * 3.05; h = float(np.percentile(v, 72)) if len(v) else 0; kind, cls = b["subtype"], b["class"]; area = p.area
    known = h > 2.2 and not (said > 12 and h < .45 * said)            # else it was built after the flight
    if not known: h = said if said > 2 else 3 if cls in ("garage", "shed", "carport") else 6.5 if area < 400 else 7.5
    if p.area < 420 and h > 11 and said < 11: h = float(np.clip(np.percentile(t[m], 20), 4, 8)) if m.any() else 6; v = v[:0]      # a house below tall trees: the laser saw their tops
    zone = int(USE[min(USE.shape[0] - 1, max(0, int((c.y - AY0) / CELL))), min(USE.shape[1] - 1, max(0, int((c.x - AX0) / CELL)))]); home = kind == "residential" or zone == YARD
    a, dice = axis(p), int(b["id"][:8], 16) / 0xffffffff if all(q in "0123456789abcdef" for q in b["id"][:8]) else .5; pick = lambda l, q: l[int(q * 9973) % len(l)]
    if home and h < 11 and area < 520: style = "house"
    elif kind == "industrial" or zone == WORK and cls != "office" or zone in (WORK, PAVED) and h < 16 and area > 500 and cls not in ("retail", "office"): style = "shed"
    elif h > 24: style = "condo" if home or dice < .75 else "glassoffice"
    elif h > 11: style = "stucco" if home and h < 16 else "condo" if home else "ribbon"
    else: style = "stucco" if home else "ribbon" if dice < .5 else "slab"
    wall = b["facade_color"] if b["facade_color"] and len(b["facade_color"]) == 7 else pick(QUIET[style], dice); roof = b["roof_color"] if b["roof_color"] and len(b["roof_color"]) == 7 else pick({"house": ["#4a4744", "#5b5550", "#3d4043", "#6a5a4e", "#54504c", "#474b4a"], "shed": ["#a9adad", "#8f9698", "#c2c4c0", "#7d8487", "#9a9c98"]}.get(style, ["#7f7d79", "#8d8b86", "#6b6a68", "#9b9890"]), dice)
    rgb = lambda s: [int(s[i:i + 2], 16) for i in (1, 3, 5)]; rows = []; put = lambda q, z, top, pitched=0: rows.append([q[0], q[1], z, max(1.5, top - z), q[2], q[3], a, STYLES[style], *rgb(wall), *rgb(roof), pitched])
    if known and len(v) > 40 and h > 9 or known and len(v) > 40 and v.max() > 14:               # towers on a lower part, or halls of different heights
        ref = np.where(m & even, t, -9); low = float(np.percentile(v, 25)); high = float(np.percentile(v, 97))
        if high - low > 6:
            up, n = ndi.label(ndi.binary_opening(ref > (low + high) / 2, np.ones((3, 3)))); cs, sn = math.cos(a), math.sin(a); got = 0
            for q in range(1, n + 1):
                e = up == q
                if e.sum() * R * R < 90: continue
                e = ndi.binary_dilation(e) & m & (t > (low + high) / 2)
                U, V = X[e] * cs + Y[e] * sn, Y[e] * cs - X[e] * sn; lo, hi = np.percentile(U, [1.5, 98.5]), np.percentile(V, [1.5, 98.5]); cu, cv = lo.mean(), hi.mean(); put((cu * cs - cv * sn, cu * sn + cv * cs, lo[1] - lo[0] + R, hi[1] - hi[0] + R), foot - 1, base + float(np.percentile(t[e], 80))); got += e.sum()
            if got: h = float(np.median(ref[(ref > 1.5) & (up == 0)])) if ((ref > 1.5) & (up == 0)).sum() > 8 else 0
            if h < 2.2: return rows
    pitched = int(style == "house" and (len(v) < 6 or np.percentile(v, 90) - np.percentile(v, 15) > 1.1 or not known)); top = base + (float(np.percentile(v, 93)) if pitched and known and len(v) else h)
    boxes = cover(p, a, 3 if style == "house" else 7)
    if style == "shed" and known and len(boxes) == 1 and len(v) > 60:           # a hall with a gabled roof: its middle line stands higher than its sides
        V = (Y * math.cos(a) - X * math.sin(a)) - (boxes[0][1] * math.cos(a) - boxes[0][0] * math.sin(a)); ref = np.abs(V) / boxes[0][3]; mid, low = t[m & (ref < .1)], t[m & (ref > .3) & (ref < .42)]
        if len(mid) > 4 and len(low) > 4 and np.median(mid) - np.median(low) > 1.6: rise = (np.median(mid) - np.median(low)) / .31 * .5; pitched = int(np.clip(round(rise / 1.5), 2, 15)); top = base + float(np.median(mid))
    for q in boxes: put(q, foot - 1, top, pitched)
    return rows


# --- trees
def trees(ground, crown, built, shore, land):
    """[x, y, foot, height, crown, kind]: a treetop is the highest spot around itself. Sparser inside closed woods and far from the water."""
    s = ndi.gaussian_filter(crown, .8); tall = ndi.maximum_filter(s, 3); near = ndi.maximum_filter(s, 7); closed = ndi.uniform_filter((crown > 9).astype(np.float32), 25)
    top = (s >= tall) & (s > 4.5) & ~built & land; wide = (s >= near) | (closed < .55); top &= wide
    j, i = np.nonzero(top); x, y = AX0 - PAD + (i + .5) * R, AY0 - PAD + (j + .5) * R; h = crown[j, i]; dice = np.abs(np.sin(x * 12.9898 + y * 78.233) * 43758.5453) % 1; d = shore[j, i]; c = closed[j, i]
    ok = (x > AX0) & (x < AX1) & (y > AY0) & (y < AY1) & ~((x > IN[0]) & (x < IN[2]) & (y > IN[1]) & (y < IN[3])); keep = np.where(d < 900, 1, np.where(d < 1800, .5, .27)) * np.where(c > .7, .6, 1) * np.clip(h / 11, .25, 1); ok &= dice < keep
    x, y, h, c, j, i, dice = (q[ok] for q in (x, y, h, c, j, i, dice)); d2 = dice * 7919 % 1; pine = d2 < np.clip((h - 9) / 16, .06, .9) + .25 * (c > .7); shape = np.where(pine, np.where(d2 * 31 % 1 < .3, 5, 1), np.where(h < 7, 3, np.where(d2 * 17 % 1 < .4, 4, 0)))
    crown_ = h * np.choose(shape, [.30, .15, .14, .42, .31, .16]) * (1 + .5 * (keep[ok] < .6)); d3 = dice * 104729 % 1; year = np.where(pine, 0, np.where(shape == 3, np.where(d3 < .7, 8, 7), np.select([d3 < .34, d3 < .58, d3 < .66, d3 < .86], [2, 3, 4, 5], 1)))
    return np.column_stack([x, y, ground[j, i], np.clip(h, 4, 60), np.clip(crown_, 1.2, 12), shape + 256 * year])


# --- the ground as triangles
def mesh(surface, land, shore, rounds=12):
    """Few large triangles where it is even and many small ones where it isn't. The coast is followed exactly."""
    pts = [];
    for p in shapely.get_parts(land):
        for r in [p.exterior, *p.interiors]:
            if r.length < 60: continue
            pts.append(shapely.get_coordinates(shapely.segmentize(r, 45))[:-1])
    rim = []; at = lambda v: abs(v) >= 11000
    for x in np.arange(AX0, AX1 + 1, 200):
        for y in (AY0, AY1):
            if x % 400 == 0 or not at(math.hypot(x, y)): rim.append((x, y))
    for y in np.arange(AY0, AY1 + 1, 200):
        for x in (AX0, AX1):
            if y % 400 == 0 or not at(math.hypot(x, y)): rim.append((x, y))
    X, Y = np.meshgrid(np.arange(AX0 + 200, AX1, 400), np.arange(AY0 + 200, AY1, 400)); grid = np.column_stack([X.ravel(), Y.ravel()]); shapely.prepare(land); grid = grid[shapely.contains_xy(land, grid)]
    P = np.unique(np.round(np.vstack([*pts, rim, grid])), axis=0); W, H = int((AX1 - AX0) / 10), int((AY1 - AY0) / 10); gx, gy = np.meshgrid(AX0 + 5 + 10 * np.arange(W), AY0 + 5 + 10 * np.arange(H)); ok = shapely.contains_xy(land, gx, gy); want = at2(surface, gx, gy); d = at2(shore, gx, gy); allow = np.interp(d, [0, 600, 2500, 5000], [.8, 2.2, 5.5, 9])
    edge = np.minimum(np.minimum(gx - AX0, AX1 - gx), np.minimum(gy - AY0, AY1 - gy)); ok &= edge > 45
    for n in range(rounds):
        T = Delaunay(P); z = height(surface, P); q = T.find_simplex(np.column_stack([gx.ravel(), gy.ravel()])); t = T.transform[q]; r = np.column_stack([gx.ravel(), gy.ravel()]) - t[:, 2]; b = np.einsum("ijk,ik->ij", t[:, :2], r); c = np.column_stack([b, 1 - b.sum(1)]); got = (z[T.simplices[q]] * c).sum(1).reshape(gx.shape)
        off = np.where(ok, np.abs(got - want) / allow, 0); worst = ndi.maximum_filter(off, max(3, 11 - n)); j, i = np.nonzero((off >= worst) & (off > 1)); print("  ground: corners", len(P), "worst", round(float(off.max()), 1), "to add", len(j))
        if n == rounds - 1 or not len(j): break
        P = np.unique(np.vstack([P, np.column_stack([gx[j, i], gy[j, i]])]), axis=0)
    c = P[T.simplices].mean(1); e = P[T.simplices]; keep = shapely.contains_xy(land, c); u, v = e[:, 1] - e[:, 0], e[:, 2] - e[:, 0]; keep &= np.abs(u[:, 0] * v[:, 1] - u[:, 1] * v[:, 0]) > 2; tri = T.simplices[keep]
    used, inv = np.unique(tri, return_inverse=True); P, z, tri = P[used], z[used], inv.reshape(-1, 3); a, b, c = (P[tri[:, k]] for k in range(3)); flip = (b[:, 0] - a[:, 0]) * (c[:, 1] - a[:, 1]) - (b[:, 1] - a[:, 1]) * (c[:, 0] - a[:, 0]) < 0; tri[flip] = tri[flip][:, ::-1]
    return P, z, tri


def height(surface, P):
    """The rim lies exactly where the land around it does."""
    z = at2(surface, P[:, 0], P[:, 1]); rim = (P[:, 0] <= AX0) | (P[:, 0] >= AX1) | (P[:, 1] <= AY0) | (P[:, 1] >= AY1); z[rim] = np.maximum(far(P[rim, 0], P[rim, 1]) - .6, 1); return z


def skirt(P, z, tri):
    """Walls down into the water along the coast, from the sides that only one triangle has."""
    e = np.vstack([tri[:, [0, 1]], tri[:, [1, 2]], tri[:, [2, 0]]]); key = np.sort(e, 1); _, first, n = np.unique(key, axis=0, return_index=True, return_counts=True); out = e[first[n == 1]]; m = P[out].mean(1)
    return out[(m[:, 0] > AX0 + 1) & (m[:, 0] < AX1 - 1) & (m[:, 1] > AY0 + 1) & (m[:, 1] < AY1 - 1)]


def write(path, arrays, meta):
    """The container of 09_pack.py, see docs/DATA_FORMAT.md."""
    head, blob = {"meta": meta, "arrays": {}}, bytearray()
    for k, a in arrays.items():
        a = np.ascontiguousarray(a); a = a.astype(a.dtype.newbyteorder("<")); blob += b"\0" * (-len(blob) % 4); head["arrays"][k] = [a.dtype.name, len(blob), int(a.size)]; blob += a.tobytes(); print(f"  {k}: {a.size} numbers, {len(gzip.compress(a.tobytes(), 6)) / 1024:.0f} KB")
    h = json.dumps(head, separators=(",", ":")).encode(); h += b" " * (-(len(h) + 4) % 4); path.write_bytes(gzip.compress(struct.pack("<I", len(h)) + h + bytes(blob), 9, mtime=0)); print(path.name, round(path.stat().st_size / 1e6, 2), "MB")


# neighbours in the file differ little, which packs well
def step(a): return np.diff(a, prepend=a[:1] * 0)


if __name__ == "__main__":
    L = layers(); GROUND, TOP = heights(); print("layers and heights are here")
    area = shapely.box(AX0, AY0, AX1, AY1); inside = shapely.box(*IN); sea = shapely.union_all([r["geometry"] for r in L["water"] if r["class"] == "ocean" or r["subtype"] == "ocean"], grid_size=.1)
    land = area.difference(sea); land = shapely.union_all([p.simplify(1.5) for p in shapely.get_parts(land) if p.geom_type == "Polygon" and p.area > 2500]).buffer(0)
    W, H = int((AX1 - AX0) / CELL), int((AY1 - AY0) / CELL); polys = lambda layer, *names, by="class": [r["geometry"] for r in L[layer] if r[by] in names]
    # the city's own ground reaches a little under this one
    open_land = land.difference(inside.buffer(-8, join_style="mitre")); lm = paint((W, H), CELL, [(open_land, 1)]) > 0; pad = int(PAD / CELL)
    big = np.pad(paint((W, H), CELL, [(land, 1)]) > 0, pad, mode="edge"); dry = np.kron(big, np.ones((3, 3), bool))
    yy = np.minimum((np.arange(GROUND.shape[0]) + .5) * R / CELL, big.shape[0] - 1).astype(int); xx = np.minimum((np.arange(GROUND.shape[1]) + .5) * R / CELL, big.shape[1] - 1).astype(int); dry = big[yy][:, xx]
    shore = ndi.distance_transform_edt(big).astype(np.float32)[yy][:, xx] * CELL
    none = ~np.isfinite(GROUND)
    # where the laser saw no ground, between buildings mostly, the ground beside it goes on; where it never flew, the map of the mountains
    gx, gy = AX0 - PAD + (np.arange(GROUND.shape[1]) + .5) * R, AY0 - PAD + (np.arange(GROUND.shape[0]) + .5) * R; hole = ndi.distance_transform_edt(none, return_distances=True, return_indices=True); beside = GROUND[tuple(hole[1])]; mountains = np.empty_like(GROUND)
    f = np.load(CACHE / "far.npz")
    for j in range(0, len(gy), 400): Y_, X_ = np.meshgrid(gy[j:j + 400], gx, indexing="ij"); mountains[j:j + 400] = far(X_, Y_)
    k = np.clip((hole[0] * R - 60) / 240, 0, 1); GROUND = np.where(none, beside * (1 - k) + np.maximum(mountains, SEA + .6) * k, GROUND).astype(np.float32); del beside, hole
    rim = np.minimum(np.minimum(gx - AX0, AX1 - gx)[None], np.minimum(gy - AY0, AY1 - gy)[:, None]); k = np.clip(rim / 500, 0, 1); k = k * k * (3 - 2 * k); GROUND = np.where(rim < 500, np.maximum(mountains - .6, 1) * (1 - k) + GROUND * k, GROUND).astype(np.float32); del mountains
    TOP = np.where(np.isfinite(TOP) & ~none, TOP, GROUND); crown = np.clip(TOP - GROUND, 0, 70); crown[~dry] = 0

    # --- what the ground is made of
    use = [(open_land, YARD)]; use += [(g, PAVED) for g in polys("land_use", "retail", "commercial", "school", "university", "hospital")]; use += [(g, WORK) for g in polys("land_use", "industrial", "construction", "brownfield", "quarry")]
    USE = paint((W, H), CELL, use)
    use += [(g, GRASS) for g in polys("land_use", "park", "pitch", "grass", "golf_course", "fairway", "green", "tee", "cemetery", "recreation_ground", "playground", "meadow", "dog_park") + polys("land", "grassland", "grass", "wetland", "scrub")]; use += [(g, SAND) for g in polys("land", "beach", "sand", "shingle")]; use += [(g, ROCK) for g in polys("land", "bare_rock", "scree", "rock")]
    use += [(g, PAVED) for g in polys("infrastructure", "parking")]; use += [(shapely.make_valid(shapely.Polygon(q["outline"])), DARK) for q in A.get("coal", [])]
    base = paint((W, H), CELL, use); base[~lm] = 0
    c5 = ndi.zoom(ndi.uniform_filter(crown, 2), R / CELL, order=1, grid_mode=True, mode="nearest")[pad:pad + H, pad:pad + W]; lined = [(r["geometry"], r["class"], bool(flagged(r, "is_bridge"))) for r in L["segment"] if r["subtype"] == "road" and r["class"] in ROADS and not flagged(r, "is_tunnel")]
    built = paint((W, H), CELL, [(r["geometry"], 1) for r in L["building"]]) > 0; coarse = ndi.gaussian_filter(crown[::4, ::4], 3); tall = ndi.zoom(coarse, 8 / CELL, order=1, grid_mode=True, mode="nearest"); tall = tall[pad:pad + H, pad:pad + W]
    wood = (c5 > 3.2) & ~built & (base > 0); base[wood] = np.where((tall > 9)[wood], NEEDLE, LEAF)
    streets = [(g.buffer(ROADS[c] / 2, cap_style="flat"), ROAD) for g, c, _ in lined]; wet = [(g, WATER) for g in [r["geometry"] for r in L["water"] if r["class"] != "ocean" and r["geometry"].geom_type.endswith("Polygon")]]
    over = paint((W, H), CELL, wet + [(r["geometry"].buffer(2.6), RAIL) for r in L["segment"] if r["subtype"] == "rail" and not flagged(r, "is_tunnel", "rail_flags")] + streets + [(r["geometry"], ROOF) for r in L["building"]]); base = np.where((over > 0) & (base > 0), over, base).astype(np.uint8)
    print("ground", {n: int((base == n).sum()) for n in range(14)})

    # --- buildings
    ROUGH = ndi.maximum_filter(TOP, 3) - ndi.minimum_filter(TOP, 3)            # roofs are even, treetops are not
    BUILDINGS = [r for r in L["building"] if r["geometry"].area > 24 and area.contains(r["geometry"].centroid) and not inside.contains(r["geometry"].centroid) and r["class"] not in ("carport", "roof", "bridge", "transformer_tower")]
    silos = [r["geometry"] for r in L["infrastructure"] if r["class"] in ("silo", "storage_tank") and r["geometry"].geom_type == "Polygon" and r["geometry"].area > 25 and not inside.contains(r["geometry"].centroid) and as_round(r["geometry"])]; stand = STRtree(silos)
    BUILDINGS = [r for r in BUILDINGS if not (len(stand.query(r["geometry"], "intersects")) and r["geometry"].area < 260)]
    with multiprocessing.get_context("fork").Pool(os.cpu_count()) as pool: B = np.array([q for rows in pool.imap(building, range(len(BUILDINGS)), 64) for q in rows])
    size = B[:, 3] * np.sqrt(B[:, 4] * B[:, 5]) / np.maximum(400, at2(shore, B[:, 0], B[:, 1]) + 700); B = B[np.argsort(-size)]; print("buildings", len(BUILDINGS), "boxes", len(B), "above 30 m", int((B[:, 3] > 30).sum()))
    # --- round tanks and silos: x, y, foot, height, radius
    S = []
    for g in silos:
        x, y = g.centroid.coords[0]; r = math.sqrt(g.area / math.pi); q = np.linspace(0, 2 * math.pi, 8, endpoint=False); h = np.median(at2(TOP, x + np.cos(q) * r * .5, y + np.sin(q) * r * .5)) - at2(GROUND, [x], [y])[0]; z = float(at2(GROUND, [x], [y])[0])
        S.append([x, y, z, h if h > 3 else 0, r])
    S = np.array(S)
    # --- piers and floating docks: boxes at a height above the sea; the laser saw most of them
    D = []
    for r in L["infrastructure"]:
        g = r["geometry"]
        if r["class"] != "pier" or not area.contains(g.centroid) or inside.contains(g.centroid): continue
        g = g.buffer(1.4, cap_style="flat") if "Line" in g.geom_type else g
        for p in shapely.get_parts(g.difference(land.buffer(-3))):
            if p.geom_type != "Polygon" or p.area < 30: continue
            for q in ([p] if p.area / max(1, shapely.minimum_rotated_rectangle(p).area) > .5 else shapely.get_parts(shapely.intersection(p, shapely.box(*np.array([[i, j, i + 40, j + 40] for i in np.arange(p.bounds[0], p.bounds[2], 40) for j in np.arange(p.bounds[1], p.bounds[3], 40)]).T)))):
                if q.geom_type != "Polygon" or q.area < 12: continue
                a = axis(q); xs, ys = shapely.get_coordinates(shapely.segmentize(q, 4)).T; z = float(np.median(at2(TOP, xs, ys)))
                for u, v, l, w in cover(q, a, 4, .85): D.append([u, v, z if 1.2 < z < 8 else SEA + .6, l, w, a])
    D = np.array(D); print("round tanks", len(S), "pieces of piers", len(D))
    # --- trees, lamps, ground
    b2 = built[np.clip(yy - pad, 0, H - 1)][:, np.clip(xx - pad, 0, W - 1)]; work = (USE == WORK)[np.clip(yy - pad, 0, H - 1)][:, np.clip(xx - pad, 0, W - 1)]
    crown[work & (ndi.uniform_filter((crown > 4).astype(np.float32), 17) < .6)] = 0      # masts, cranes and conveyors on the terminals are no trees
    T = trees(GROUND, crown, ndi.binary_dilation(b2, iterations=1), shore, dry); prom = T[:, 3] ** 1.5 / (at2(shore, T[:, 0], T[:, 1]) + 800); print("trees", len(T))
    lamps = []
    for g, c, on in lined:
        if c == "service": continue
        g = g.intersection(area).difference(inside); gap = 34 if c in ("motorway", "trunk", "primary", "secondary") else 48
        for l in shapely.get_parts(g):
            if l.geom_type == "LineString": lamps += [(*l.interpolate(s).coords[0][:2], int(gap == 34), on) for s in np.arange(gap / 2, l.length, gap)]
    N = np.array(lamps); N = np.column_stack([N[:, :2], np.where(N[:, 3] > 0, at2(TOP, N[:, 0], N[:, 1]), at2(GROUND, N[:, 0], N[:, 1])), N[:, 2]]); print("lamps", len(N))
    closed = ndi.gaussian_filter(np.minimum(crown[::4, ::4], 28), 4); more = np.repeat(np.repeat(closed, 4, 0), 4, 1)[:GROUND.shape[0], :GROUND.shape[1]]; k = np.clip((more - 7) / 8, 0, 1) * .55 * np.clip((shore - 25) / 60, 0, 1); surface = np.maximum(ndi.gaussian_filter(GROUND, 1.5) + more * k * np.clip(rim / 500, 0, 1), SEA + .5).astype(np.float32); del more, k
    P, z, tri = mesh(surface, open_land, shore); side = skirt(P, z, tri); print("corners", len(P), "triangles", len(tri), "along the water", len(side))
    # corners in the order of a curve that keeps neighbours together
    def curve(x, y):
        x, y = ((x - AX0) / 8).astype(np.int64), ((y - AY0) / 8).astype(np.int64); o = np.zeros(len(x), np.int64)
        for b in range(13): o |= (x >> b & 1) << 2 * b | (y >> b & 1) << 2 * b + 1
        return o
    o = np.argsort(curve(*P.T)); back = np.empty(len(o), int); back[o] = np.arange(len(o)); P, z, tri, side = P[o], z[o], back[tri], back[side]; tri = tri[np.argsort(tri.min(1), kind="stable")]
    T = T[np.argsort(-prom)]; dm = lambda v, t=np.int32: np.round(np.asarray(v) * 10).astype(t); half = lambda a: (AX0 + AX1) / 2
    write(OUT / "across.bin", dict(px=step(np.round(P[:, 0]).astype(np.int16)), py=step(np.round(P[:, 1]).astype(np.int16)), pz=step(dm(z, np.int16)), tri=step(tri.reshape(-1).astype(np.int32)), side=step(side.reshape(-1).astype(np.int32)), use=base.reshape(-1),
          bxy=dm(B[:, :2]).reshape(-1), bz=dm(B[:, 2:4], np.int16).reshape(-1), bs=dm(B[:, 4:6], np.uint16).reshape(-1), ba=np.round(B[:, 6] / math.pi * 65535).astype(np.uint16), bk=(B[:, 7] + 16 * B[:, 14]).astype(np.uint8), brgb=B[:, 8:14].astype(np.uint8).reshape(-1),
          txy=np.round(T[:, :2]).astype(np.int16).reshape(-1), tz=dm(T[:, 2], np.int16), th=np.round(T[:, 3] * 4).clip(0, 255).astype(np.uint8), tr=dm(T[:, 4], np.uint8), tk=T[:, 5].astype(np.uint16), nxy=step(np.round(N[:, 0]).astype(np.int16)), ny=step(np.round(N[:, 1]).astype(np.int16)), nz=np.round(N[:, 2]).astype(np.int16), nk=N[:, 3].astype(np.uint8),
          silo=np.asarray(S, np.float32).reshape(-1), dock=np.asarray(D, np.float32).reshape(-1)), dict(area=A["area"], cell=CELL, w=W, h=H))
