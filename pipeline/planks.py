# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Floating docks as they are built: long straight walks and the narrow fingers between the boats, found in the laser scan.

A dock floats level, so within one marina all of it has one height, to a hand's breadth. Boats, posts and boxes stand higher, water lies lower or gives
no echo at all. The cells of that height are read along each direction that the marina is built in, and every long run of them becomes a straight plank."""
import math
import numpy as np, shapely
from scipy import ndimage as ndi
from shapely import affinity
from shapely.geometry import box

CELL, FINE, LONG, GAP = .5, .25, 4.5, 1.75      # metres: a cell of the scan, a step of the search, the shortest plank, the longest thing that may stand on it
CLEAR = 1.0                                      # water between a dock and the wall or bank beside it: the only way up is a gangway
NARROW, THIN = 1.1, .1                           # nobody walks on a narrower finger; a cell counts as soon as one echo falls into it, so edges come out this much too far
HIDDEN = 5.                                      # no pier is higher: the scan saw only the roof of the building on it
WET = 2.5                                        # a front door lower than this was measured in the water beside a pier


def level(z):
    """The height most level cells share, None if they share none."""
    flat = ndi.maximum_filter(np.nan_to_num(z, nan=9), 3) - ndi.minimum_filter(np.nan_to_num(z, nan=-9), 3) < .14; v = z[flat & (z > .06) & (z < .7)]
    if len(v) < 40: v = z[(z > .06) & (z < .7)]
    if len(v) < 40: return None
    n, e = np.histogram(v, np.arange(.0, .8, .02)); n = ndi.gaussian_filter1d(n.astype(float), 1.5); return float(e[int(n.argmax())] + .01)


def runs(m, deg, gap, least):
    """The long runs of cells along `deg`: row, first and last step, how many steps are filled. Steps are FINE wide, rows are in order."""
    j, i = np.nonzero(m)
    if not len(j): return np.zeros((0, 4), int)
    o = np.array([1, 3, 5]) / 6; x = ((i[:, None, None] + o[:, None]) * CELL + 0 * o).ravel(); y = ((j[:, None, None] + o) * CELL + 0 * o[:, None]).ravel()
    a = math.radians(deg); c, s = math.cos(a), math.sin(a); u = np.floor((x * c + y * s) / FINE).astype(np.int64); v = np.floor((y * c - x * s) / FINE).astype(np.int64)
    k = np.unique((v + 40000) * 100000 + u + 50000); v, u = k // 100000 - 40000, k % 100000 - 50000
    new = np.flatnonzero(np.concatenate([[True], (np.diff(v) > 0) | (np.diff(u) > gap / FINE + 1)])); end = np.append(new[1:], len(k)) - 1
    r = np.stack([v[new], u[new], u[end] + 1, end - new + 1], 1); return r[r[:, 2] - r[:, 1] >= least / FINE]


def planks(m, deg):
    """All planks along one direction, as [length, width, outline], in metres from the corner of `m`."""
    open_, out = [], []                                                   # open_: planks that the last row belonged to: [first row, [starts], [ends], [filled]]
    def close(p):
        n = len(p[1]); a, b = float(np.median(p[1])), float(np.median(p[2])); w = n * FINE
        if w < .7 or np.mean(p[3]) < .62 * (b - a): return
        x0, x1, y0 = a * FINE + THIN, b * FINE - THIN, p[0] * FINE; w, y0 = (NARROW, y0 + w / 2 - NARROW / 2) if w - 2 * THIN < NARROW else (w - 2 * THIN, y0 + THIN)
        out.append((x1 - x0, w, affinity.rotate(box(x0, y0, x1, y0 + w), deg, origin=(0, 0))))
    last = None
    for v, a, b, n in runs(m, deg, GAP, LONG).tolist():
        if v != last:
            keep = []
            for p in open_: keep.append(p) if p[0] + len(p[1]) == v else close(p)      # it had no part in the row before this one
            open_, last = keep, v
        k = next((p for p in open_ if p[0] + len(p[1]) == v and abs(np.median(p[1]) - a) <= 1.6 / FINE and abs(np.median(p[2]) - b) <= 1.6 / FINE), None)
        if k: k[1].append(a); k[2].append(b); k[3].append(n)
        else: open_.append([v, [a], [b], [n]])
    for p in open_: close(p)
    return out


def bearings(m):
    """Directions, 0 to 180, in which long runs lie."""
    def score(deg): r = runs(m, deg, .5, 8); return float(((r[:, 2] - r[:, 1]) ** 2.).sum())
    s = {deg: score(deg) for deg in range(0, 180, 3)}; top, out = max(s.values()), []
    if not top: return []
    for deg in sorted(s, key=s.get, reverse=True):
        if s[deg] < .06 * top or len(out) > 5: break
        if all(abs((deg - o + 90) % 180 - 90) > 8 for o in out): out.append(deg)
    out = [max((score(deg + e), deg + e) for e in np.arange(-2, 2.1, .5))[1] for deg in out]
    for deg in list(out):                                                # fingers stand square to their walk
        if all(abs((deg + 90 - o + 90) % 180 - 90) > 4 for o in out): out.append(deg + 90)
    return out


def group(m):
    """The planks of one group of docks, the largest first. Each is turned to and fro until it covers most, then its cells are gone for the others."""
    kept, left = [], m.copy(); size = lambda q: q[0] * min(q[2], 3)
    find = lambda mask, deg: [(l, deg, w, p) for l, w, p in planks(mask, deg)]
    for turn in range(3):                                                 # what no plank covers yet may be built in directions of its own
        if left.sum() < 60: break
        dirs = bearings(left); square = lambda deg: any(abs((deg - d + 45) % 90 - 45) < 4 for d in dirs[:1])
        for l, deg, w, p in sorted((q for deg in dirs for q in find(left, deg)), key=lambda q: -size(q) * (1 if square(q[1]) else .6)): lay(m, left, kept, l, deg, w, p, find, size)
    return joined([q for q in kept], m)


def lay(m, left, kept, l, deg, w, p, find, size):
    """Puts one plank down, unless others already cover its place."""
    cells = inside(p, m.shape)
    if not len(cells[0]) or left[cells].mean() < .55: return
    if l > 8:
        x0, y0, x1, y1 = (int(v / CELL) for v in p.buffer(4).bounds); x0, y0 = max(x0, 0), max(y0, 0); part = left[y0:y1, x0:x1]
        own = affinity.translate(p, -x0 * CELL, -y0 * CELL); best = max((q for e in np.arange(-3, 3.1, .5) for q in find(part, deg + e) if q[3].intersection(own).area > .5 * own.area), key=size, default=None)
        if best and size(best) > size((l, 0, w)): l, deg, w = best[:3]; p = affinity.translate(best[3], x0 * CELL, y0 * CELL); cells = inside(p, m.shape)
    if l < 12 and not any(abs((deg - d + 45) % 90 - 45) < 6 and p.distance(q) < 2 for k, d, _, q in kept if k >= 9): return      # a short one belongs square to a long one
    kept.append((l, deg, w, p)); j, i = cells; left[cells] = False


def joined(kept, m):
    """A walk that was found in pieces, each turned a little differently, becomes one plank where one straight plank covers them."""
    kept = sorted(kept, key=lambda q: -q[0]); i = 0
    while i < len(kept):
        l, deg, w, p = kept[i]
        for k, (l2, deg2, w2, q) in enumerate(kept):
            if k == i or abs((deg - deg2 + 90) % 180 - 90) > (10 if min(l, l2) > 15 else 20) or p.distance(q) > 1.5: continue
            j, x = inside(shapely.union(p, q).buffer(.3), m.shape); on = m[j, x]; c = np.stack([x[on] + .5, j[on] + .5], 1) * CELL
            if len(c) < 8: continue
            mid = c.mean(0); a = np.linalg.eigh(np.cov((c - mid).T))[1][:, 1]; u = (c - mid) @ a; v = (c - mid) @ np.array([-a[1], a[0]]); u0, u1 = u.min() - .25 + THIN, u.max() + .25 - THIN; v0, v1 = np.percentile(v, 4) - .25 + THIN, np.percentile(v, 96) + .25 - THIN
            wide = max(v1 - v0, NARROW)
            full = len(c) * CELL ** 2 / ((u1 - u0) * wide)
            if full < .62 or wide > max(w, w2) + .7 and not (full > .67 and wide < 3.6) or u1 - u0 < 1.15 * max(l, l2) and wide > max(w, w2) + .3 and full < .67: continue
            turn = math.degrees(math.atan2(a[1], a[0])); r = affinity.translate(affinity.rotate(box(u0, (v0 + v1 - wide) / 2, u1, (v0 + v1 + wide) / 2), turn, origin=(0, 0)), *mid)
            kept[i] = (u1 - u0, turn, wide, r); kept.pop(k); i = min(i, k) - 1; break
        i = max(i + 1, 0)
    out = []
    for l, deg, w, p in kept:                                             # a finger stands square to its walk, or runs along it: its last few degrees are noise of the scan
        host = max((q for q in kept if q[0] > max(1.3 * l, 9) and q[3].distance(p) < 2), key=lambda q: q[0], default=None); off = (deg - host[1] + 45) % 90 - 45 if host else 0
        if host and l < 25:
            if abs(off) > 9 and l < 12: continue
            if abs(off) <= 9: p = affinity.rotate(p, -off, origin="centroid")
        out.append(p)
    return out


def one(job):
    """One group of docks: its planks, in metres from the corner of the whole scan."""
    part, m, x, y = job; h = level(part)
    if h is None or part[~np.isnan(part)].size < 60: return []
    m = m & (abs(part - h) < .11)
    return [affinity.translate(p, x * CELL, y * CELL) for p in group(m) if not bank(p, part, h)] if m.sum() > 60 else []


def bank(p, z, h):
    """A strip of beach has the right height too, but goes on beside it a little higher or lower. Beside a dock lies water or a boat."""
    j, i = inside(p.buffer(1.7, join_style="mitre").difference(p.buffer(.6, join_style="mitre")), z.shape); d = np.abs(z[j, i] - h); return len(j) and ((d > .1) & (d < .42)).mean() > .3


def outlines(planks):
    """What the planks make together: fingers reach the walk beside them, slits between two planks close, steps shorter than a foot go."""
    long = []; tree = shapely.STRtree(planks)
    for i, p in enumerate(planks):
        c = np.asarray(p.exterior.coords)[:4]; e = c[1] - c[0]; l = np.hypot(*e); f = c[3] - c[0]; w = np.hypot(*f)
        if l < w: c = np.roll(c, -1, 0); e = c[1] - c[0]; l = np.hypot(*e)
        d = e / l; near = [planks[k] for k in tree.query(p, "dwithin", 1.8) if k != i]; a = b = 0.
        for s, at in ((-1, shapely.LineString([c[0], c[3]])), (1, shapely.LineString([c[1], c[2]]))):
            gap = min((g for g in (q.distance(at) for q in near) if g > 0), default=9)
            if gap < 1.8 and not any(q.intersects(at) for q in near):
                if s < 0: a = gap + .1
                else: b = gap + .1
        long.append(shapely.Polygon([c[0] - d * a, c[1] + d * b, c[2] + d * b, c[3] - d * a]))
    g = shapely.union_all(long, grid_size=.01); g = g.buffer(.4, join_style="mitre").buffer(-.7, join_style="mitre").buffer(.3, join_style="mitre").simplify(.05)
    return [shapely.Polygon(q.exterior, [r for r in q.interiors if shapely.Polygon(r).area > 12]) for q in shapely.get_parts(g) if q.area > 25]


def docks(z, wet, pool=map):
    """Outlines of the floating docks, in metres from the corner of the scan `z`. `wet` is true over the sea.
    A group without anything that rises over 1.2 m, such as a boat or a pile, is a wet bank and not a dock."""
    full = wet & (z > .06) & (z < 9); full &= ndi.uniform_filter(full.astype(np.float32), 5) > .3; near = ndi.binary_dilation(full, iterations=3); lab, n = ndi.label(near); jobs = []
    for k, sl in enumerate(ndi.find_objects(lab), 1):
        here = (lab[sl] == k) & wet[sl]; part = np.where(here, z[sl], np.nan)
        if here.sum() > 100 and (part > 1.2).sum() > 5: jobs.append((part, here, sl[1].start, sl[0].start))
    jobs.sort(key=lambda j: -j[0].size); return outlines([p for out in pool(one, jobs) for p in out])


def seen(sea, flats=()):
    """The docks in the scan of this map, in its own metres. Sand that falls dry looks the same: `flats` leaves it out."""
    from multiprocessing import Pool
    from common import CACHE, OX, OY, X0, Y0
    from raster import burn
    z = np.load(CACHE / "dsm_raw.npy").astype(np.float32); wet = burn([sea.buffer(-2.5).difference(shapely.union_all(list(flats)))], CELL) > 0
    with Pool() as pool: found = docks(z, wet[:z.shape[0], :z.shape[1]], lambda f, j: pool.imap_unordered(f, j, 1))
    return [affinity.translate(p, X0 - OX, Y0 - OY) for p in found]


def flats():
    """Sand that falls dry, from landmarks.json."""
    from common import CITY, ROOT
    import json; f = json.loads((ROOT / "cities" / CITY / "landmarks.json").read_text()).get("_models", {}).get("tide_flats", []); return [shapely.Point(x, y).buffer(r) for x, y, r in f]


def mapped(sea):
    """Piers over the sea on the map: [outline, whether it says that it floats]."""
    from common import layer
    out = []
    for r in layer("infrastructure"):
        t = dict(r["source_tags"] or []); g = shapely.make_valid(r["geometry"])
        if r["class"] not in ("pier", "boardwalk") and t.get("man_made") != "pier": continue
        if g.geom_type.endswith("LineString"): g = g.buffer(1.3)
        out += [(q, t.get("floating")) for q in shapely.get_parts(g.intersection(sea.buffer(2))) if q.geom_type == "Polygon" and q.area > 5]
    return out


def heights(p):
    """What the scan holds inside an outline, nan where it had no echo."""
    from common import CACHE, OX, OY, X0, Y0
    z = np.load(CACHE / "dsm_raw.npy", mmap_mode="r"); j, i = inside(affinity.translate(p, OX - X0, OY - Y0), z.shape); return np.asarray(z[j, i]) if len(j) else np.array([np.nan])


def standing(g, floating=None):
    """The height of a pier that stands on piles, None if this one floats. Sheds and stacks on it are higher, so it is the level most cells share, or that of the lowest."""
    v = heights(g); high = v[(v > 1.6) & (v < 9)]
    if floating == "yes" or (v > 1.5).mean() < .6 or len(high) < 40: return None
    if np.nanpercentile(v, 10) > 2.5: floating = "no"                              # nothing of it lies near the water: a building stands on it, or several
    n, e = np.histogram(high, np.arange(1.6, 6.6, .1)); n = np.convolve(n, [1, 1, 1], "same")
    if n.max() > .3 * len(v): return round(float(e[n.argmax()] + .05), 2)
    return round(float(min(HIDDEN, max(2.5, np.percentile(high, 6)))), 2) if floating == "no" else None


def on_piers(B, piers):
    """Buildings that stand on a pier on piles get their ground floor at its deck: the scan has only water beside them, so step 04 put it at the
    bottom of the sea. One with less than half of its outline on the pier keeps its height if that was found on land. `piers`: [height, outline]."""
    n = 0; T = [(z, shapely.make_valid(shapely.Polygon(p))) for z, p in piers]; tree = shapely.STRtree([g for _, g in T])
    for b in B:
        foot = shapely.make_valid(shapely.Polygon(b["prisms"][0]["o"])); on = [(foot.intersection(T[i][1]).area / max(foot.area, 1e-6), T[i][0]) for i in tree.query(foot, "intersects")]
        share, z = max(on, default=(0, 0)); far = share > .9
        if share < .5 and not (share > .25 and b["front"] < WET) or max(p["z"][1] for p in b["prisms"]) < z + 1.9: continue
        b["top"] += b["front"] - z; b["front"] = z; n += 1
        if far: b["pier"] = True; b["prisms"] = [dict(p, z=[max(p["z"][0], z), p["z"][1]]) for p in b["prisms"] if p["z"][1] > z + .8]; b["base"] = z      # nothing of it goes down into the water, the others keep a wall below
    return n


def together(found, mapped, land, ways):
    """The docks to draw: what the scan saw, what is only mapped (built later, or hidden below boat houses), and without the strips that are gangways.
    `mapped` holds [outline, whether it says that it floats]. The second list are the piers that stand on piles, with their height."""
    scan = shapely.union_all(found); near, beside = scan.buffer(.8), scan.buffer(8); piles, more = [], []
    for g, floating in mapped:
        h = standing(g, floating)
        if h: piles.append((g, h)); continue
        if g.intersection(near).area < .45 * g.area and g.intersection(beside).area < .6 * g.area: more.append(g)      # the map often draws the same dock a few metres off
    piles = [(max(shapely.get_parts(g.difference(near)), key=shapely.area, default=g), h) for g, h in piles]; piles = [(shapely.orient_polygons(g), h) for g, h in piles if g.geom_type == "Polygon" and g.area > 5]      # where the scan sees a dock below the open sky there is no pier over it
    piles = [(g, min(((g.distance(o), k) for o, k in piles if k < HIDDEN and g.distance(o) < 3), default=(0, h))[1] if h >= HIDDEN else h) for g, h in piles]      # that one goes on at the height of the pier beside it
    strips = shapely.union_all([shapely.LineString([w[:2], shapely.LineString([w[:2], w[2:4]]).interpolate(-.7).coords[0]]).buffer((w[5] if len(w) > 5 else 1.5) / 2 + .7, cap_style="flat") for w in ways])
    g = shapely.union_all([scan, *more], grid_size=.01).difference(strips).difference(shapely.union_all([p for p, _ in piles]).buffer(.4)).difference(land.buffer(CLEAR))
    g = g.buffer(-.45, join_style="mitre").buffer(.45, join_style="mitre").simplify(.05); return landings(linked([p for p in shapely.get_parts(g) if p.area > 20], ways), ways, land), aside(piles, ways)


def aside(piles, ways):
    """Piers without the slots in which a gangway goes down along their side."""
    slots = shapely.union_all([shapely.LineString([shapely.LineString([w[:2], w[2:4]]).interpolate(.8).coords[0], w[2:4]]).buffer((w[5] if len(w) > 5 else 1.5) / 2 + .2, cap_style="flat") for w in ways]); out = []
    for g, h in piles: q = max(shapely.get_parts(g.difference(slots)), key=shapely.area, default=None); out += [(shapely.orient_polygons(q), h)] if q is not None and q.area > 5 else []
    return out


def linked(parts, ways, far=16.):
    """A dock without a way ashore whose last metres to its neighbour lie hidden, below a boat house or a boat: the scan has no water between
    the two, so a walk is laid there."""
    from common import CACHE, OX, OY, X0, Y0
    z = np.load(CACHE / "dsm_raw.npy", mmap_mode="r"); feet = [shapely.Point(w[2:4]) for w in ways]; left = [p for p in parts if not any(p.dwithin(f, 1.5) for f in feet)]; good = [p for p in parts if any(p.dwithin(f, 1.5) for f in feet)]; n = 0
    while left and good:
        found = []
        for p in left:
            for q in good:
                l = shapely.shortest_line(p, q)
                if l.length > far: continue
                t = shapely.get_coordinates(shapely.line_interpolate_point(l, np.arange(0, l.length + .1, .5))); v = np.stack([z[((t[:, 1] + OY - Y0) * 2).astype(int) + a, ((t[:, 0] + OX - X0) * 2).astype(int) + b] for a in (-1, 0, 1) for b in (-1, 0, 1)])
                if l.length < 1.2 or (np.nan_to_num(v, nan=-1).max(0) > .1).mean() > .9: found.append((l.length, p, q, l))
        if not found: break
        _, p, q, l = min(found, key=lambda f: f[0]); left = [o for o in left if o is not p]; good = [o for o in good if o is not q]; mid = l.centroid; u = np.subtract(l.coords[1], l.coords[0]); u = u / (np.hypot(*u) or 1) * 1.2
        g = shapely.union_all([p, q, shapely.LineString([np.subtract(l.coords[0], u), np.add(l.coords[1], u)]).buffer(.75, cap_style="flat")], grid_size=.01); good += [o for o in shapely.get_parts(g) if o.area > 5]; n += 1
    print("docks joined below boat houses and boats", n, "without a way ashore", len(left)); return good + left


def landings(parts, ways, land, far=4., round_=11.):
    """Every gangway comes down on a dock. A dock that ends a few steps short of it is drawn out to it, and a landing stage too small and too
    broad to be a walk with fingers is taken from the scan as it lies there."""
    if not len(parts): return parts
    from common import CACHE, OX, OY, X0, Y0
    z = np.load(CACHE / "dsm_raw.npy", mmap_mode="r"); parts = list(parts)
    for w in ways:
        foot = shapely.Point(w[2:4]); q = min(parts, key=foot.distance); d = q.distance(foot); half = max(.75, (w[5] if len(w) > 5 else 1.5) / 2 + .2); run = np.subtract(w[2:4], w[:2]); run = run / np.hypot(*run)
        if d < .1: continue
        if d < far: to = np.array(shapely.shortest_line(foot, q).coords[1]); more = shapely.union_all([foot.buffer(half + .3, quad_segs=1), shapely.LineString([np.subtract(w[2:4], run * .6), w[2:4], to + (to - w[2:4]) / d * .8]).buffer(half, join_style="mitre", cap_style="flat")]).minimum_rotated_rectangle
        else:
            j0, i0, n = int((w[3] + OY - Y0) / CELL), int((w[2] + OX - X0) / CELL), int(round_ / CELL); at = z[j0 - n:j0 + n + 1, i0 - n:i0 + n + 1]; flat = ndi.binary_opening(ndi.binary_closing((at > .06) & (at < .75)), np.ones((3, 3))); lab, _ = ndi.label(flat); near = np.bincount(lab[n - 4:n + 5, n - 4:n + 5].ravel(), minlength=2); near[0] = 0
            j, i = np.nonzero(lab == near.argmax()) if near.max() else ([], []); cells = shapely.union_all([box(x, y, x + CELL, y + CELL) for x, y in zip((np.asarray(i) + i0 - n) * CELL + X0 - OX, (np.asarray(j) + j0 - n) * CELL + Y0 - OY)]) if len(j) else shapely.Polygon()
            cells = cells.difference(land.buffer(4)); turn = math.degrees(math.atan2(run[1], run[0])); frame = cells
            if cells.area > 5: c = shapely.get_coordinates(affinity.rotate(cells, -turn, (0, 0))); frame = affinity.rotate(box(*np.percentile(c, 6, 0), *np.percentile(c, 94, 0)), turn, (0, 0))
            more = frame.buffer(-THIN) if 12 < frame.area < 1.6 * cells.area else foot.buffer(2.2, cap_style="square")
            more = more.union(shapely.LineString([np.subtract(w[2:4], run * .6), more.centroid.coords[0]]).buffer(half, cap_style="flat"))
        g = shapely.union_all([*parts, more.difference(land.buffer(CLEAR))], grid_size=.01).simplify(.05); parts = [p for p in shapely.get_parts(g) if p.area > 5]
    return [whole(p) for g in parts for p in shapely.get_parts(g.difference(land.buffer(CLEAR))) if p.area > 5]


def whole(p, wide=1.6):
    """A dock without the holes and notches that are too narrow for any boat: there the scan saw a box, a pile or a shadow, not water."""
    shut = [q for r in p.interiors for q in [shapely.Polygon(r)] if q.area < 12 or q.buffer(-wide / 2).is_empty]
    notches = [q for q in shapely.get_parts(p.buffer(wide / 2, join_style="mitre").buffer(-wide / 2, join_style="mitre").difference(p).buffer(-.02).buffer(.03, join_style="mitre")) if .05 < q.area < 6]
    g = shapely.union_all([p, *shut, *notches], grid_size=.01).simplify(.05); return max(shapely.get_parts(g), key=shapely.area)


def wound(pier):
    """The docks with their outline counter-clockwise, so that the water is on its right. A union gives them back either way round, by the version of its library."""
    return [q for q in shapely.orient_polygons(shapely.get_parts(pier)) if q.geom_type == "Polygon" and not q.is_empty]


def afloat(pier, level, high=1.4):
    """The docks without what the map calls a pier in a pond up on the land: at the height of the sea it would lie in the ground. level(x, y): the height of the ground."""
    return [q for q in shapely.get_parts(pier) if level(*q.representative_point().coords[0]) < high]


def inside(p, shape):
    x0, y0, x1, y1 = (int(v / CELL) for v in p.bounds); i, j = np.meshgrid(np.arange(max(x0, 0), min(x1 + 1, shape[1])), np.arange(max(y0, 0), min(y1 + 1, shape[0]))); i, j = i.ravel(), j.ravel()
    ok = shapely.contains_xy(p, (i + .5) * CELL, (j + .5) * CELL); return j[ok], i[ok]

