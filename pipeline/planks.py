# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Floating docks as they are built: long straight walks and the narrow fingers between the boats, found in the laser scan.

A dock floats level, so within one marina all of it has one height, to a hand's breadth. Boats, posts and boxes stand higher, water lies lower or gives
no echo at all. The cells of that height are read along each direction that the marina is built in, and every long run of them becomes a straight plank."""
import json, math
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


def roofs():
    """The roofs over covered moorings, from boathouses.json: what lies below them the scan can't see."""
    from common import CITY, ROOT
    import json; f = ROOT / "cities" / CITY / "boathouses.json"; rows = json.loads(f.read_text()).get("rows", []) if f.exists() else []
    return shapely.union_all([affinity.translate(affinity.rotate(box(-w / 2, -d / 2, w / 2, d / 2), r["a"], (0, 0), use_radians=True), x, y).buffer(.1) for r in rows for x, y, w, d, *_ in r["b"]])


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


def surveyed(piles, land=None):
    """Piers on piles with their edges where the scan has them. The map draws many of them a few metres off, turned a little, or only as a line without a width."""
    from common import CACHE, CITY, OX, OY, ROOT, X0, Y0
    z = np.load(CACHE / "dsm_raw.npy", mmap_mode="r")
    def at(x, y): i, j = np.floor((x + OX - X0) / CELL).astype(int), np.floor((y + OY - Y0) / CELL).astype(int); ok = (i >= 0) & (j >= 0) & (i < z.shape[1]) & (j < z.shape[0]); return np.where(ok, z[np.where(ok, j, 0), np.where(ok, i, 0)], np.nan)
    f = ROOT / "cities" / CITY / "models/gangways.json"; seen = [(shapely.orient_polygons(shapely.Polygon(p)), z) for z, p in json.loads(f.read_text()).get("piers", [])] if f.exists() else []      # read from the scan by hand, where boats lie too close
    out = []
    for g, h in piles:
        if any(g.intersection(p).area > .4 * g.area for p, _ in seen): continue
        q = placed(g, h, at)
        for _ in range(3): q = edged(q, h, at, land)      # again: the end of a line without a width can be measured once its sides are known
        out.append((g, q, h))
    fixed = [(q, h) for _, q, h in out] + seen; ends = [land, *(q for q, _ in fixed)] if land is not None else [q for q, _ in fixed]; tree = shapely.STRtree(ends)
    for n, (g, q, h) in enumerate(out):      # one that reached the shore or the next pier still does
        for k in tree.query(g, "dwithin", .6):
            if .3 < (gap := q.distance(ends[k])) < REACH: more = shapely.union_all([q, g.intersection(ends[k].buffer(gap + .6))], grid_size=.01); q = max(shapely.get_parts(more), key=shapely.area)
        if q.geom_type == "Polygon": fixed[n] = (shapely.orient_polygons(q), h)
    return parted(fixed)


def parted(piers, same=.35):
    """Two piers at the same height that overlap get one deck: the smaller ends where the larger begins. What is left of it below 5 m2 goes."""
    out = list(piers); order = sorted(range(len(out)), key=lambda i: -out[i][0].area)
    for n, i in enumerate(order):
        g, h = out[i]; over = [out[k][0] for k in order[:n] if out[k][0] is not None and abs(out[k][1] - h) < same and out[k][0].intersection(g).area > .05]
        if over: g = max(shapely.get_parts(g.difference(shapely.union_all(over)).buffer(-.05, join_style="mitre").buffer(.05, join_style="mitre")), key=shapely.area, default=shapely.Polygon()); out[i] = (shapely.orient_polygons(g) if g.geom_type == "Polygon" and g.area > 5 else None, h)
    return [(g, h) for g, h in out if g is not None]


REACH, STEP, SIDE = 5., .25, 3.                  # how far off an edge of the map is looked for, how finely, and the shortest edge that is looked for
FIRM = 2.8                                       # what lies higher beside a pier is land, not water or the rocks of the shore


def worth(o, h, at, dx=0., dy=0.):
    """Square metres of deck, or of what stands on it, inside an outline, less those of water."""
    x0, y0, x1, y1 = o.bounds; x, y = (m.ravel() for m in np.meshgrid(np.arange(x0, x1, CELL), np.arange(y0, y1, CELL))); k = shapely.contains_xy(o, x, y); v = at(x[k] + dx, y[k] + dy); return float((v > h - .35).sum() - (~(v > min(h - .6, FIRM))).sum()) * CELL ** 2


def placed(g, h, at):
    """A pier with water nearly all round that the map draws a few metres off, as a whole where the scan has it."""
    ring = shapely.get_coordinates(shapely.segmentize(g.buffer(7).exterior, 1.)); v = at(ring[:, 0], ring[:, 1])
    if (~(v > min(h - .6, 1.6))).mean() < .6 or g.area > 3000: return g
    now = worth(g, h, at); way = [(worth(g, h, at, x, y) - .012 * g.area * math.hypot(x, y), x, y) for x in np.arange(-REACH, REACH + .1, .5) for y in np.arange(-REACH, REACH + .1, .5) if math.hypot(x, y) <= REACH]; best, x, y = max(way)
    return affinity.translate(g, x, y) if best > now + max(8, .08 * g.area) else g


def edged(g, h, at, land=None):
    """The outline of one pier with each of its long edges moved, and turned a little, to where the deck at height `h` ends in the scan and lower ground or water
    begins. Railings, sheds and people on it count as deck, they stand higher. at(x, y): the scan. An edge without a clear end stays: another pier or the quay goes on there.
    The new outline is taken only if it holds more of the deck and less of the water than that of the map."""
    p = shapely.orient_polygons(shapely.make_valid(shapely.Polygon(g.exterior)).simplify(.4)); r = p.minimum_rotated_rectangle
    if p.geom_type != "Polygon" or g.interiors: return g
    if p.area > .8 * r.area and 2 * r.area / r.length < 5: p = shapely.orient_polygons(r)                       # a line with round ends
    c = np.array(p.exterior.coords[:-1]); lines = []; d = np.arange(-REACH, REACH + .01, STEP); moved = False
    for a, b in zip(c, np.roll(c, -1, 0)):
        L = np.hypot(*(b - a)); t = (b - a) / (L or 1); n = np.array([t[1], -t[0]]); s = np.arange(.6, L - .5, max(.5, L / 120)); best = (0, 0)
        if L >= SIDE and len(s) > 3:
            D = np.arange(-REACH - 1.25, REACH + 1.51, STEP); q = a + s[:, None, None] * t + D[None, :, None] * n; v = at(q[..., 0], q[..., 1]); up, low = v > h - .35, ~(v > min(h - .6, FIRM))
            k = np.round((d + REACH + 1.25) / STEP).astype(int); row = np.arange(len(s))[:, None]; f = s / L
            def rate(e, w): m = np.round((e + (w - e) * f[:, None]) / STEP).astype(int) + int(round((REACH + 1.25) / STEP)); return np.mean([up[row, m - o] for o in (1, 2, 3, 4)], (0, 1)), np.mean([low[row, m + o] for o in (1, 2, 3, 4)], (0, 1))
            E, W = (m.ravel() for m in np.meshgrid(d, d)); near = abs(E - W) <= min(3., (.2 if L > 15 else .1) * L); E, W = E[near], W[near]; u, l = rate(E, W); score = u + l - .015 * abs(E - W) - .01 * abs(E + W) / 2; i = int(np.argmax(score)); u0, l0 = rate(np.zeros(1), np.zeros(1))
            mid = (E[i] + W[i]) / 2; way = (D > min(0, mid)) & (D < max(0, mid)); same = 1. if abs(mid) < .6 else (up if mid > 0 else low)[:, way].mean()                # all of it deck as far as the new edge, or all of it water
            if u[i] > .7 and l[i] > .55 and u[i] + l[i] > 1.5 and same > .7 and score[i] > u0[0] + l0[0] + .12: best = (E[i], W[i]); moved = True
        lines.append((a + n * best[0], b + n * best[1]))
    if not moved: return g
    out = []
    for (a, b), (e, f) in zip(lines, lines[1:] + lines[:1]):
        t, u = b - a, f - e; x = t[0] * u[1] - t[1] * u[0]
        if abs(x) > .35 * np.hypot(*t) * np.hypot(*u): m = a + t * ((e - a)[0] * u[1] - (e - a)[1] * u[0]) / x; out += [m] if np.hypot(*(m - b)) < 2 * REACH else [b, e]
        else: out += [b, e]
    q = shapely.make_valid(shapely.Polygon(out)); q = max(shapely.get_parts(q), key=shapely.area)
    if q.geom_type != "Polygon": return g
    if land is not None: q = max(shapely.get_parts(q.difference(land.difference(g))), key=shapely.area)
    q = shapely.orient_polygons(q.simplify(.05)); return q if q.geom_type == "Polygon" and not q.interiors and worth(q, h, at) > worth(g, h, at) + 2 else g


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


def begin(piles, paved, lap=.3):
    """Piers without the end that the map draws on across the walk they start from: no planks lie on the paving. A boardwalk that is a walk
    itself stays whole."""
    paved = paved.buffer(-lap); out = []
    for g, h in piles: q = max(shapely.get_parts(g.difference(paved).simplify(.05)), key=shapely.area, default=g); out.append((shapely.orient_polygons(q), h) if q.area > .87 * g.area and not q.interiors else (g, h))
    return out


def gates():
    """Outlines of all that begins at the shore: the piers of wharves.json and the feet of the gangways."""
    from common import CITY, ROOT
    d = ROOT / "cities" / CITY / "models"; read = lambda f, k: json.loads((d / f).read_text())[k] if (d / f).exists() else []
    return [shapely.make_valid(shapely.Polygon(p)) for _, p in read("wharves.json", "wharves")] + [foot(w).buffer(((w[5] if len(w) > 5 else 1.5) / 2), cap_style="flat") for w in read("gangways.json", "ways")]


def foot(w):
    """The line over the edge of the quay on which a gangway begins."""
    u = np.subtract(w[2:4], w[:2]); u = u / (np.hypot(*u) or 1); return shapely.LineString([np.subtract(w[:2], u * 1.2), np.add(w[:2], u * 1.5)])


def in_the_way(rails, ways, piers, ground, half=1., most=1.45):
    """How far each piece of railing has to move along its own line to leave the way onto a gangway or a pier open: metres to its left, 0 if it
    may stay, not a number if there is no room beside the opening. Moved and not taken out, so nobody falls off the quay beside it.
    rails: [x, y, direction in which it looks], each `half` metres long to both sides. ways: as in gangways.json, piers: [height, outline].
    ground(x, y): height of the land, not a number in the water."""
    x, y, a = np.asarray(rails, float).reshape(-1, 3).T; c, s = np.cos(a), np.sin(a); T = np.arange(-half, half + .01, .05); X, Y = x[:, None] - s[:, None] * T, y[:, None] + c[:, None] * T; tree = shapely.STRtree(shapely.points(x, y)); shut = np.zeros(X.shape, bool)
    for w in ways:
        l = foot(w); u = np.subtract(l.coords[1], l.coords[0]) / l.length; g = l.buffer((w[5] if len(w) > 5 else 1.5) / 2 - .05, cap_style="flat"); k = tree.query(g, "dwithin", half); k = k[np.abs(c[k] * u[0] + s[k] * u[1]) > .5]      # one that runs along the gangway is its own
        shut[k] |= shapely.contains_xy(g, X[k], Y[k])
    for z, p in piers:
        g = shapely.make_valid(shapely.Polygon(p)); k = tree.query(g, "dwithin", half + 3.); on = lambda d: shapely.contains_xy(g, X[k] + c[k, None] * d, Y[k] + s[k, None] * d)
        front = (on(.7) | on(1.6)) & on(3.) & ~on(-.7) & ~on(-1.6)      # a strip of deck along the quay leads nowhere, its railing stays
        for n in np.flatnonzero(front.any(1)):
            if abs(ground(x[k[n]] - c[k[n]] * 1.2, y[k[n]] - s[k[n]] * 1.2) - z) < .7: shut[k[n]] |= front[n]      # the pier in front of it, and behind it land at the height of the deck
    out = np.zeros(len(x))
    for i in np.flatnonzero(shut.sum(1) > 2):
        t = T[shut[i]]; back, on_ = t[0] - half, t[-1] + half; m = back if -back <= on_ else on_; out[i] = m if abs(m) <= most else np.nan
    return out


def at_gangways(edges, ways, deck, walk):
    """Open a parapet by the width of a gangway where the two floors meet.
    The same ramp may run under another bridge further down. Test each crossing separately."""
    from shapely.ops import substring
    axes = [shapely.LineString([w[:2], w[2:4]]) for w in ways]
    tree = shapely.STRtree(axes); out = []
    for line, kind in edges:
        cuts = []
        for i in tree.query(line, "crosses"):
            axis = axes[i]; width = ways[i][5] if len(ways[i]) > 5 else 1.5
            for part in shapely.get_parts(line.intersection(axis.buffer(width / 2, cap_style="flat"))):
                if part.geom_type != "LineString" or not part.crosses(axis): continue
                for p in shapely.get_parts(part.intersection(axis)):
                    if p.geom_type == "Point" and abs(deck(p.x, p.y) - walk(p.x, p.y)) <= .15:
                        middle = line.project(part.interpolate(.5, normalized=True))
                        cuts.append((middle - part.length / 2, middle + part.length / 2)); break
        if not cuts: out.append((line, kind)); continue
        # Work along the line. Subtracting a clipped copy can leave its first and last
        # segments behind when the two ends fall between vertices.
        start = 0.
        # Keep the side under the ramp. Only the parapet is missing (bit 128).
        for a, b in sorted(cuts):
            a, b = max(start, a), min(line.length, b)
            if a > start: out.append((substring(line, start, a), kind))
            if b > a: out.append((substring(line, a, b), kind | 128))
            start = max(start, b)
        if start < line.length: out.append((substring(line, start, line.length), kind))
    return out


def rail_spans(props, ways, tops):
    """Fit the surviving quay panels to each other after the cuts at piers and gangways.
    Return [x, y, kind, angle, length in cm, last]. Measure joins along the handrail, which
    on the blue posts stands 10 cm inland. A terminal panel needs the post its neighbour normally carries."""
    from scipy.spatial import cKDTree
    rows = np.column_stack([props[:, 1:3], props[:, 0], props[:, 3], np.full(len(props), 200), np.zeros(len(props))])
    ids = np.flatnonzero(np.isin(rows[:, 2].astype(int) & 63, [16, 17, 18, 19]))
    if not len(ids): return rows
    x, y, kind, angle = rows[ids, :4].T
    offset = np.choose((kind.astype(int) & 63) - 16, [.015, 0., -.1, -.02])
    normal = np.column_stack([np.cos(angle), np.sin(angle)]); along = normal[:, ::-1] * [1, -1]
    p = rows[ids, :2] + offset[:, None] * normal; a, b = p - along, p + along
    # A panel slid away from a pier can double back over its neighbour. Divide their shared
    # length at the middle, or end both at the crossing on a sharp turn.
    keep = np.ones(len(ids), bool)
    for i, k in sorted(cKDTree(p).query_pairs(1.9)):
        if kind[i] != kind[k] or not (keep[i] and keep[k]): continue
        if along[i] @ along[k] > .98:
            if (p[k] - p[i]) @ along[i] < 0: i, k = k, i
            if abs((a[k] - b[i]) @ normal[i]) > .12: continue
            if np.linalg.norm(p[k] - p[i]) < .25: keep[k] = False; continue
            b[i] = a[k] = (b[i] + a[k]) / 2
        else:
            hit = shapely.LineString([a[i], b[i]]).intersection(shapely.LineString([a[k], b[k]]))
            if hit.geom_type != "Point" or hit.is_empty: continue
            q = np.asarray(hit.coords[0])
            if np.linalg.norm(b[k] - a[i]) < np.linalg.norm(b[i] - a[k]): i, k = k, i
            if min(np.linalg.norm(q - a[i]), np.linalg.norm(b[k] - q)) >= .45: b[i] = a[k] = q
    # Both neighbours have to agree. A short overlap on a bend belongs half to each.
    live = np.flatnonzero(keep); dist, j = cKDTree(a[live]).query(b); j = live[j]; prev = live[cKDTree(b[live]).query(a)[1]]
    joint = keep & (prev[j] == np.arange(len(j))) & (kind == kind[j]) & (dist > .035) & (dist < .85)
    # Leave room for a wheel beyond both ends of the rectangle where a railing approaches at a shallow angle.
    def opening(w):
        line = foot(w); half = (w[5] if len(w) > 5 else 1.5) / 2
        # A skew panel can graze the wheel just beyond the rounded end. Keep the first
        # two metres clear by the wheel radius, the post and the rounding of the tile.
        wheel = shapely.LineString([w[:2], line.coords[-1]]).buffer(.5, cap_style="square")
        return line.buffer(half - .05, cap_style="flat").buffer(.17).union(line.buffer(.56)).union(wheel)
    mouths = shapely.union_all([opening(w) for w in ways])
    shapely.prepare(mouths)
    use = np.flatnonzero(joint)
    use = use[~shapely.intersects(mouths, shapely.linestrings(np.stack([b[use], a[j[use]]], axis=1)))]
    a[j[use]] = b[use] = (b[use] + a[j[use]]) / 2
    # A nearly parallel bar can still lie across the first metres of a ramp. Cut at the
    # opening itself, even when the next opening is on the same short length of quay.
    lines = shapely.linestrings(np.stack([a, b], axis=1))
    # A corner can graze the middle of a return. Keep the guard on both sides of the cut.
    extra = []
    for i in np.flatnonzero(keep & shapely.intersects(mouths, lines)):
        parts = [q for q in shapely.get_parts(lines[i].difference(mouths)) if q.length >= .45]
        if not parts: keep[i] = False; continue
        a[i], b[i] = parts[0].coords
        extra.extend((i, *q.coords) for q in parts[1:])
    if extra:
        source, starts, ends = zip(*extra)
        take = np.r_[np.arange(len(ids)), list(source)]
        a = np.vstack([a, starts]); b = np.vstack([b, ends])
        rows = np.vstack([rows, rows[ids[list(source)]]])
        ids = np.r_[ids, np.arange(len(rows) - len(extra), len(rows))]
        p, along, offset, keep = p[take], along[take], offset[take], keep[take]
    length = np.linalg.norm(b - a, axis=1)
    keep &= length > 0
    if not keep.any(): return np.delete(rows, ids, axis=0)
    tangent = (b - a) / np.where(keep, length, 1)[:, None]
    end = cKDTree(a[keep]).query(b)[0] > .05
    moved = (np.linalg.norm(a - p + along, axis=1) + np.linalg.norm(b - p - along, axis=1)) > 1e-6
    centre = (a + b) / 2 - tangent[:, ::-1] * [-1, 1] * offset[:, None]
    top = {tuple(q[:2]): q for q in tops}
    for i in np.flatnonzero(keep & moved):
        old = top.get(tuple(rows[ids[i], :2]))
        if old is not None:
            if i < len(x): old[:2] = centre[i]
            else: tops.append([*centre[i], old[2]])
        rows[ids[i], :2] = centre[i]
        rows[ids[i], 3] = math.atan2(tangent[i, 0], -tangent[i, 1])
    rows[ids, 4] = np.round(length * 100); rows[ids, 5] = end
    return np.delete(rows, ids[~keep], axis=0)


def rail_sizes(rows, meta):
    """Index among the rails only: later steps can remove a rock or put in a sign."""
    rails = rows[np.isin(rows[:, 2].astype(int) & 63, [16, 17, 18, 19])]
    sizes = [[int(i), int(rails[i, 4])] for i in np.flatnonzero(rails[:, 4] != 200)]
    if sizes: meta["spans"] = sizes
    ends = np.flatnonzero(rails[:, 5])
    if len(ends): meta["last"] = ends.tolist()


def together(found, mapped, land, ways, roof=None):
    """The docks to draw: what the scan saw, what is only mapped (built later, or hidden below boat houses), and without the strips that are gangways.
    `mapped` holds [outline, whether it says that it floats]. The second list are the piers that stand on piles, with their height. `roof`: the covered moorings.
    A walk between two rows of them is no pier: its height in the scan is that of the roofs."""
    scan = shapely.union_all(found); near, beside = scan.buffer(.8), scan.buffer(8); piles, more = [], []
    for g, floating in mapped:
        h = standing(g, floating)
        if h and roof is not None and g.intersection(roof).area > .3 * g.area: more.append(g); continue
        if h: piles.append((g, h)); continue
        if g.intersection(near).area < .45 * g.area and g.intersection(beside).area < .6 * g.area: more.append(g)      # the map often draws the same dock a few metres off
    piles = [(g, min(((g.distance(o), k) for o, k in piles if k < HIDDEN and g.distance(o) < 3), default=(0, h))[1] if h >= HIDDEN else h) for g, h in piles]      # that one goes on at the height of the pier beside it
    piles = surveyed(piles, land)
    piles = [(max(shapely.get_parts(g.difference(near)), key=shapely.area, default=g), h) for g, h in piles]; piles = [(shapely.orient_polygons(g), h) for g, h in piles if g.geom_type == "Polygon" and g.area > 5]      # where the scan sees a dock below the open sky there is no pier over it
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
                t = shapely.get_coordinates(shapely.line_interpolate_point(l, np.arange(0, l.length + .1, .5))); v = np.stack([z[np.clip(((t[:, 1] + OY - Y0) * 2).astype(int) + a, 0, z.shape[0]-1), np.clip(((t[:, 0] + OX - X0) * 2).astype(int) + b, 0, z.shape[1]-1)] for a in (-1, 0, 1) for b in (-1, 0, 1)])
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

