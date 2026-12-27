# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""A path that somebody built is level from side to side, and the slope begins beside it.

The ground is a smooth surface through heights 4 m apart, so a path along a hillside leaned with the hill. The seawall and the quays
have heights of their own (promenade.py). This gives the same to every other path and bike path in a park or by the shore that leans:
a middle line with a height every few metres, at the mean height of the ground across the path, so it is cut into the hill on one side and
banked up on the other. The rows go into terrain.bin as kind 2 and win over the grid, but not over kinds 0 and 1 (src/city/profile.js).
Stairs, paving stones, lawns, sidewalks beside a street and streets stay as they are.

18_beaches.py calls lay() first of all, it reads only what 09_pack.py wrote and the lines of the map (Overture). Step 05 uses round_off()
for the outlines of the same paths: the map's lines have a corner every 10 or 20 m, a path that somebody walks or built has bends."""
import numpy as np
import shapely
from scipy import ndimage as ndi
from scipy.spatial import cKDTree
from common import CFG

EACH, STEP, FINE = 1., 4, 2                              # m between two looks, m between two heights in the file, squares to a metre in the map of surfaces
BUILT = (3, 6)                                           # path and bike in MAT, 05_ground.py
LEANS, REST = .03, 10                                    # a path that leans more than this gets heights of its own, and that many m of it before and after
HALF = (1.2, 1.6, 2.2, 3.)                               # m: half the width that is level, two bits in the file
JOLT = .22                                               # m: how much a path may bend up or down between three heights in the file, 4 m apart
LAND = 6                                                 # m around the end of a bridge where a path keeps its height
CUT = 1.5                                                # m: deeper than this no path is cut into the ground or banked up to take a jolt out
SOFT, NEAR = 3.4, 2.5                                     # m: how far the slope beside it takes, as in profile.js. This near to the line of a seawall or quay that one is enough
CLASSES = ("footway", "path", "pedestrian", "track", "cycleway", "bridleway")


def round_off(line, soft=2.4, most=.7):
    """The same line with bends in place of corners. Its ends stay, and no point moves further than `most` m."""
    if line.length < 6 or len(line.coords) < 3: return line
    n = max(int(line.length / .8), 6); p = shapely.get_coordinates(shapely.line_interpolate_point(line, np.linspace(0, line.length, n + 1))); s = soft / (line.length / n); k = min(int(s * 4), n)
    q = np.vstack([2 * p[0] - p[k:0:-1], p, 2 * p[-1] - p[-2:-k - 2:-1]]); q = np.column_stack([ndi.gaussian_filter1d(q[:, i], s, mode="nearest") for i in (0, 1)])[k:k + n + 1]; q[0], q[-1] = p[0], p[-1]
    if (line.coords[0] == line.coords[-1]): q = np.column_stack([ndi.gaussian_filter1d(p[:-1, i], s, mode="wrap") for i in (0, 1)]); q = np.vstack([q, q[:1]])
    d = q - p; far = np.maximum(np.hypot(*d.T), 1e-9); return shapely.LineString(p + d * np.minimum(1, most / far)[:, None]).simplify(.06)


def lines():
    """The middle lines of all paths that lie on the ground, trails through a forest too: a trail along a slope is dug into it, or nobody could walk there."""
    from common import layer, split
    out = []
    for s in layer("segment"):
        if s["subtype"] != "road" or s["class"] not in CLASSES or s["subclass"] in ("sidewalk", "crosswalk"): continue
        out += [round_off(l) for k, l in split(s) if k == "ground" and l.geom_type == "LineString" and l.length > 4]
    return out


def landings():
    """Where bridges come to land: the paths keep the height there that they had, or they would no longer meet the deck."""
    from common import layer, split
    return np.array([p for s in layer("segment") if s["subtype"] == "road" for k, l in split(s) if k == "bridge" and l.geom_type == "LineString" and l.length > 0 for p in (l.coords[0][:2], l.coords[-1][:2])]).reshape(-1, 2)


def frame(c): t = np.gradient(c, axis=0); t /= np.maximum(np.hypot(*t.T), 1e-6)[:, None]; return t, np.column_stack([-t[:, 1], t[:, 0]])


def at(a, x, y, e, n, k=1): return a[np.clip(((np.asarray(y) - n) * k).astype(int), 0, a.shape[0] - 1), np.clip(((np.asarray(x) - e) * k).astype(int), 0, a.shape[1] - 1)]


def height(a, x, y, e, n):
    """Between the middles of four square metres."""
    u, v = np.asarray(x) - e - .5, np.asarray(y) - n - .5; return ndi.map_coordinates(a, [v.ravel(), u.ravel()], order=1, mode="nearest").reshape(np.shape(u))


def meet(Z, i, j, who, first, size):
    """Brings the heights of paths to one height where they meet: points i and j lie at the same place."""
    for _ in range(40):
        s, c = np.zeros(len(Z)), np.zeros(len(Z)); d = Z[j] - Z[i]; np.add.at(s, i, d / 2); np.add.at(s, j, -d / 2); np.add.at(c, i, 1); np.add.at(c, j, 1); s = s / np.maximum(c, 1)
        if np.abs(s).max(initial=0) < .005: break
        for q in np.unique(who[np.abs(s) > .003]): w = slice(first[q], first[q] + size[q]); u, v = (ndi.gaussian_filter1d(a, 3.5, mode="constant") for a in (s[w], (c[w] > 0) * 1.)); Z[w] += u / np.maximum(v, .02) * np.clip(v / .1, 0, 1)


def calm(Z, first, size):
    """Takes the jolts out of the heights along each path, one per metre: nobody builds a path that rises half a metre and drops again within a few steps.
    Such places come from the ground: a street held level beside a wall, or a bush that the laser took for land. -> how many paths changed."""
    n = 0
    for a, m in zip(first, size):
        z = Z[a:a + m]; moved = False
        for _ in range(12):
            if m < 2 * STEP + 1: break
            bend = np.zeros(m); bend[STEP:-STEP] = np.abs(z[:-2 * STEP] - 2 * z[STEP:-STEP] + z[2 * STEP:]); bad = bend > JOLT
            if not bad.any(): break
            w = np.clip(ndi.gaussian_filter1d(ndi.binary_dilation(bad, iterations=8).astype(float), 4, mode="nearest") * 1.2, 0, 1); line = np.linspace(z[0], z[-1], m); z += w * (line + ndi.gaussian_filter1d(np.pad(z - line, m - 1, "reflect", reflect_type="odd"), 5)[m - 1:2 * m - 1] - z); moved = True
        n += moved
    return n


def pieces(P, low, mat, e, n, held, ends=()):
    """[(points, heights, how much each counts, level half width)] once per metre, and how much each point leaned."""
    street = ndi.distance_transform_edt(~np.isin(mat[::FINE, ::FINE], (0, 5))).astype(np.float32); tree = cKDTree(held) if len(held) else None; own = []
    for l in P:
        m = max(int(l.length / EACH), 4); c = shapely.get_coordinates(shapely.line_interpolate_point(l, np.linspace(0, l.length, m + 1))); c0 = c[[0, -1]]; c = np.column_stack([ndi.gaussian_filter1d(c[:, k], 1.5, mode="nearest") for k in (0, 1)]); c[[0, -1]] = c0
        side = frame(c)[1]; o = np.arange(-3.5, 3.51, .5); x, y = c[:, :1] + side[:, :1] * o, c[:, 1:] + side[:, 1:] * o; on = np.isin(at(mat, x, y, e, n, FINE), BUILT); mid = len(o) // 2; paved = on[:, mid - 1:mid + 2].any(1); paved = ndi.binary_closing(np.pad(paved, 4), np.ones(5))[4:-4]
        if paved.sum() < 6: continue
        left, right = (np.cumprod(q | (np.arange(mid + 1) < 2), 1).sum(1) * .5 for q in (on[:, mid::-1], on[:, mid:])); wide = ndi.gaussian_filter1d(ndi.median_filter((left + right) / 2, 15, mode="nearest"), 4, mode="nearest"); z = height(low, x, y, e, n); w = np.abs(o) <= np.minimum(wide, 3)[:, None]
        lean = np.abs((z * o * w).sum(1) / np.maximum((o * o * w).sum(1), .5)); mean = ndi.gaussian_filter1d((z * w).sum(1) / w.sum(1), 4, mode="nearest")
        free = paved & ((tree.query(c)[0] > NEAR) if tree is not None else True); own.append([c, mean, lean, free, wide, np.clip((at(street, c[:, 0], c[:, 1], e, n) - .7) / 3, 0, 1)])
    # where two paths meet both have one height, and each gets there over some metres
    if not own: return [], 0, 0
    allc = np.vstack([q[0] for q in own]); size = np.array([len(q[0]) for q in own]); who = np.repeat(np.arange(len(own)), size); first = np.cumsum(size) - size; i, j = cKDTree(allc).query_pairs(1.1, output_type="ndarray").T; k = who[i] != who[j]; i, j = i[k], j[k]; Z = np.concatenate([q[1] for q in own])
    was = Z.copy(); meet(Z, i, j, who, first, size); met = Z.copy()
    for _ in range(4):                                   # a jolt smoothed away may part two paths that meet, and bringing them together again may make a new one
        if not calm(Z, first, size): break
        meet(Z, i, j, who, first, size)
    if len(ends): Z = met + (Z - met) * np.clip((cKDTree(ends).query(allc, distance_upper_bound=LAND + REST)[0] - LAND) / REST, 0, 1)
    wild = np.abs(Z - was) > CUT                       # the line in the map runs over a wall or a cliff here, such as a way along the beach that strays into a garden above it: nobody dug that deep
    out = []; metres = leaning = 0
    for q, a in zip(own, first):
        c, _, lean, free, wide, count = q; z = Z[a:a + len(c)]; free = free & ~ndi.binary_dilation(wild[a:a + len(c)], iterations=REST); metres += int(free.sum()); leaning += int((free & (lean > .06)).sum()); need = ndi.binary_dilation(ndi.binary_opening(free & (lean > LEANS), np.ones(3)), iterations=REST) & free; need = ndi.binary_closing(np.pad(need, 12), np.ones(21))[12:-12] & free; lab, m = ndi.label(need)
        for r in ndi.find_objects(lab):
            r = r[0]; k = r.stop - r.start
            if k < 7: continue
            # it fades out where it stops in the middle of a path, and not where that path ends at another one
            f = np.minimum(np.ones(k) if r.start == 0 else np.arange(k) / 7, np.ones(k) if r.stop == len(c) else np.arange(k)[::-1] / 7).clip(0, 1) * count[r]; half = np.searchsorted(HALF, np.quantile(wide[r], .75) - .15).clip(0, len(HALF) - 1); out.append((c[r], z[r], f, half))
    return out, metres, leaning


def pack(d, rows, e, n):
    """The arrays way* of terrain.bin with these rows added, as promenade.packed() writes them. Rows of kind 2 from before go."""
    N = d["wayn"].astype(int); keep = d["wayk"] != 2; on = np.repeat(keep, N); T = len(on); wd = d["wayd"]; old = dict(wayn=d["wayn"][keep], wayk=d["wayk"][keep], way0=d["way0"].reshape(-1, 2)[keep], wayd=[wd[:T][on], wd[T:][on]], wayz=d["wayz"][on], wayf=d["wayf"][on]); new = dict(wayn=[], wayk=[], way0=[], x=[], y=[], wayz=[], wayf=[])
    for c, z, f, half in rows:
        k = np.unique(np.append(np.arange(0, len(c), STEP), len(c) - 1)); q = np.round((c[k] - [e, n]) * 20).astype(np.int64); s = np.diff(q, axis=0, prepend=q[:1])
        new["wayn"].append(len(k)); new["wayk"].append(2); new["way0"].append(q[0]); new["x"].append(s[:, 0]); new["y"].append(s[:, 1]); new["wayz"].append(np.round((z[k] + 20) * 100)); new["wayf"].append(np.round(f[k] * 63) + 64 * half)
    J = lambda a, b, t: np.concatenate([a, *b]).astype(t); return dict(wayn=J(old["wayn"], [new["wayn"]], np.uint16), wayk=J(old["wayk"], [new["wayk"]], np.uint8), way0=np.vstack([old["way0"], *[q[None] for q in new["way0"]]]).astype(np.int32).ravel(), wayd=np.concatenate([J(old["wayd"][0], new["x"], np.int16), J(old["wayd"][1], new["y"], np.int16)]), wayz=J(old["wayz"], new["wayz"], np.uint16), wayf=J(old["wayf"], new["wayf"], np.uint8))


def drawn(low, rows, e, n, bed=-99):
    """The land once more with these rows, the same sum as side() in src/city/profile.js. The `bed` of the sea stays where it is, as in the
    game (Land.ground in src/city/land.js): lifted a little beside a path it passed for land, and the rock at the shore was sunk below it."""
    A = np.zeros(low.shape, np.float32); S, H = A.copy(), A.copy(); R = int(HALF[-1] + SOFT + 2)
    for c, z, f, half in rows:
        x0, y0, x1, y1 = (int(v) for v in (c[:, 0].min() - e - R, c[:, 1].min() - n - R, c[:, 0].max() - e + R + 1, c[:, 1].max() - n + R + 1)); x0, y0 = max(x0, 0), max(y0, 0); X, Y = np.meshgrid(np.arange(x0, min(x1, low.shape[1])) + .5, np.arange(y0, min(y1, low.shape[0])) + .5); flat = HALF[half]
        d, i = cKDTree(c).query(np.column_stack([X.ravel() + e, Y.ravel() + n]), distance_upper_bound=flat + SOFT); on = np.isfinite(d); j = Y.ravel()[on].astype(int), X.ravel()[on].astype(int); d, i = d[on], i[on]
        p = ((flat + SOFT - d) / (d + .4)) ** 2 * f[i]; A[j] += p; S[j] += p * z[i]; q = np.clip((d - flat) / SOFT, 0, 1); H[j] = np.maximum(H[j], f[i] * (1 - q * q * (3 - 2 * q)))
    return np.where((A > 1e-6) & (low > bed), low + (S / np.maximum(A, 1e-6) - low) * H, low).astype(np.float32)


def surfaces(out, man, read):
    """The number of the surface on every half metre, 255 for none."""
    from PIL import Image, ImageDraw
    T = man["tile"]; e, n, e1, n1 = man["extent"]; M = np.full(((n1 - n) * FINE, (e1 - e) * FINE), 255, np.uint8)
    for t in man["tiles"]:
        d = read(out / f"tiles/{t[0]}_{t[1]}.bin")[1]; im = Image.fromarray(np.repeat(np.repeat(d["cells"].reshape(T // 8, T // 8), 8 * FINE, 0), 8 * FINE, 1).astype(np.uint8)); draw = ImageDraw.Draw(im); v0 = i0 = 0
        for k, a, b in zip(d["gmat"], d["gnv"], d["gni"]):
            v = d["gv"][v0:v0 + a * 2].reshape(-1, 2) / 100 * FINE - .5; q = d["gi"][i0:i0 + b].reshape(-1, 3); v0 += a * 2; i0 += b
            for p in v[q]: draw.polygon([tuple(c) for c in p], fill=int(k))
        x, y = man["grid"][0] + t[0] * T - e, man["grid"][1] + t[1] * T - n; M[y * FINE:(y + T) * FINE, x * FINE:(x + T) * FINE] = np.asarray(im)
    return M


def known(d, e, n):
    """The points of the seawall and the quays, which have heights of their own already."""
    if "wayn" not in d: return np.zeros((0, 2))
    N = d["wayn"].astype(int); T = N.sum(); a = np.concatenate([[0], np.cumsum(N)[:-1]]); s = np.column_stack([d["wayd"][:T], d["wayd"][T:]]).astype(np.int64); s[a] = d["way0"].reshape(-1, 2); q = np.cumsum(s, 0); q -= np.repeat(q[a] - d["way0"].reshape(-1, 2), N, 0)
    return (q / 20 + [e, n])[(np.repeat(d["wayk"], N) != 2) & (d["wayf"] & 63 > 0)]


def walked(low, d, e, n):
    """The land once more with the seawall and the quays, which have heights of their own: the same sum as Profile.at() in
    src/city/profile.js, for the middle of each square metre. The bed of the sea stays. `low` is drawn .15 above the heights, so is the bed: with
    a limit of -1 it came up a little beside the paths, passed for land, and the rock below the land's edge was sunk under it: holes 3 m deep."""
    if "wayn" not in d or not (d["wayk"] < 2).any(): return low
    flat, wet, hard, held = 2.6, 8.8, .35, 192; far = wet + SOFT; N = d["wayn"].astype(int); T = N.sum(); a = np.concatenate([[0], np.cumsum(N)[:-1]]); s = np.column_stack([d["wayd"][:T], d["wayd"][T:]]).astype(np.int64); s[a] = d["way0"].reshape(-1, 2); q = np.cumsum(s, 0); q -= np.repeat(q[a] - d["way0"].reshape(-1, 2), N, 0); q = q / 20; z = d["wayz"][:T] / 100. - 20; bits = d["wayf"][:T].astype(int); up, all_, hold = (np.zeros(low.shape, np.float32) for _ in range(3))
    mix = lambda u, v, t: u + (v - u) * t
    def look(i, kind):
        """The piece from point i to the next, every 20 cm: x, y, direction, height, weight, how far it is widened to the left and right, and how soft its rim is."""
        v = q[i + 1] - q[i]; L = np.hypot(*v)
        if not L: return np.zeros((0, 9))
        t = np.linspace(0, 1, int(L * 5) + 2)[:, None]; f = bits[i:i + 2]; tied = (f & held) == held; left, right = (((f & w) > 0) & ~tied for w in (64, 128)); one = np.ones_like(t)
        return np.hstack([q[i] + v * t, one * v / L, mix(z[i], z[i + 1], t), mix(f[0] & 63, f[1] & 63, t) / 63, *(mix(float(o[0]), float(o[1]), t) for o in (left, right)), one * (hard if kind == 0 and tied.all() else SOFT)])
    for kind in (0, 1):
        P = [look(i, kind) for k in np.flatnonzero(d["wayk"] == kind) for i in range(a[k], a[k] + N[k] - 1)]
        if not P: continue
        P = np.vstack(P); tree = cKDTree(P[:, :2]); near = np.zeros(low.shape, bool); c = P[:, :2].astype(int); ok = (c >= 0).all(1) & (c[:, 0] < low.shape[1]) & (c[:, 1] < low.shape[0]); near[c[ok, 1], c[ok, 0]] = True; r = int(far) + 2; j, i = np.nonzero(ndi.uniform_filter(near.astype(np.float32), 2 * r + 1) > 1e-7)
        g = np.column_stack([i, j]) + .5; dist, m = tree.query(g, distance_upper_bound=far); on = np.isfinite(dist); j, i, g, dist, p = j[on], i[on], g[on], dist[on], P[m[on]]; o = g - p[:, :2]; side = np.where(p[:, 2] * o[:, 1] - p[:, 3] * o[:, 0] > 0, p[:, 6], p[:, 7]); k = np.clip((dist - flat - (wet - flat) * side) / p[:, 8], 0, 1); w = ((far - dist) / (dist + .4)) ** 2 * p[:, 5]; all_[j, i] += w; up[j, i] += w * p[:, 4]; hold[j, i] = np.maximum(hold[j, i], p[:, 5] * (1 - k * k * (3 - 2 * k)))
    return np.where((all_ > 1e-6) & (low > CFG["sea_level"] - .8), low + (up / np.maximum(all_, 1e-6) + .15 - low) * hold, low).astype(np.float32)


def lay(out, man, read, low, write):
    """Levels the paths of the whole city, writes them into terrain.bin and returns the land as it is then. low: a height per square metre."""
    p = out / "terrain.bin"; m, d = read(p); e, n = man["extent"][:2]; held = known(d, e, n)
    if "wayn" not in d: d = dict(d, wayn=np.zeros(0, np.uint16), wayk=np.zeros(0, np.uint8), way0=np.zeros(0, np.int32), wayd=np.zeros(0, np.int16), wayz=np.zeros(0, np.uint16), wayf=np.zeros(0, np.uint8))
    area = shapely.box(*(np.array(man["extent"]) + [8, 8, -8, -8])); rows, metres, leaning = pieces([q for l in lines() for q in shapely.get_parts(l.intersection(area)) if q.geom_type == "LineString" and q.length > 4], low, surfaces(out, man, read), e, n, held, landings()); d = {**d, **pack(d, rows, e, n)}
    if len(d["wayz"]) > 65535: raise SystemExit("more points of paths than src/city/profile.js can count")
    write(p, m, d); print(f"paths: {metres / 1000:.0f} km, {leaning / 1000:.1f} km leaned by more than 6 in 100. {len(rows)} pieces, {sum(len(r[0]) for r in rows) / 1000:.0f} km, are level across now, {len(d['wayz'])} points", flush=True); return drawn(low, rows, e, n, man["seaLevel"] - 1.15)
