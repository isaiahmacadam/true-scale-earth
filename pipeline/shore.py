# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""The seawall round Stanley Park: a level path at the foot of the cliffs, the wall's stone edge, and the shore below it.

The laser scan sees all of it, but the general ground model is too coarse here: a 60 m cliff begins two metres from a path
that is five metres wide. So the path gets a height of its own along its whole length, and the strip of rock and sand
between the wall and the water is kept as a separate, finer height grid. What to do where is in cities/<city>/seawall.json."""
import json, math
import numpy as np, shapely
from shapely import LineString, Point, Polygon, STRtree
from shapely.ops import nearest_points
from scipy import ndimage as ndi
from scipy.spatial import cKDTree
from common import *
import flights
from raster import burn
import common, overhead

FILE = ROOT / "cities" / CITY / "seawall.json"; SPEC = json.loads(FILE.read_text()) if FILE.exists() else {}
SEA = CFG.get("sea_level", .35); HARD = 2.6                    # metres either side of a path's middle that are level
KERB = .15                                                     # m: paving over the land, as in src/city/tile.worker.js
SAND, UNDER, LEVEL = 1024, 2048, 4096                         # sand, hidden under land, and sand level with the walk
parts = lambda g: [l for l in shapely.get_parts(shapely.line_merge(g)) if l.geom_type == "LineString" and l.length > .5] if not g.is_empty else []


_stone = None
def stone():
    """Breakwaters and groynes on the map: heaps of rock, not docks."""
    global _stone
    if _stone is None: _stone = shapely.union_all([shapely.make_valid(r["geometry"]) for r in layer("infrastructure") if r["class"] in ("breakwater", "groyne") and r["geometry"].geom_type in ("Polygon", "MultiPolygon")]).intersection(shapely.box(X0 - OX, Y0 - OY, X1 - OX, Y1 - OY))
    return _stone


def offshore(ocean, heaps, ways):
    """A breakwater drawn as its own tongue of land belongs to the rock grid. Leave the land alone
    where a way uses it, or where the stones only line one side of a quay."""
    edge = ocean.boundary
    tips = [p for p in shapely.get_parts(heaps) if p.area and not ocean.intersects(p.representative_point())
            and p.boundary.intersection(edge).length >= .9 * p.length]
    if not tips: return Polygon()
    tree = STRtree(ways)
    return shapely.union_all([p for p in tips if not len(tree.query(p, "dwithin", 2))])


QUAY, EDGE = 1.75, 2.1           # metres above the zero of the heights: a lower strip of land in the scan is no quay, and a shore drawn higher than EDGE keeps its wall


def natural():
    """Shores without a wall, where gravel and stones run from the land into the water: the outlines under `natural` in seawall.json."""
    return shapely.union_all([Polygon(q["outline"]) for q in SPEC.get("natural", [])])


def sloped():
    """Where a face of fitted stones slopes down from the path to the rocks: the outlines under `sloped` in seawall.json, which hold the edge of the land there. No wall and no granite stands on it: the game joins the paving to the stones, see flush()."""
    return shapely.union_all([Polygon(q["outline"]) for q in SPEC.get("sloped", [])])


def crests():
    """What the map calls land although a sloping face lies there: inside an outline under `sloped`, everything on the water's side of its `crest`."""
    return shapely.union_all([Polygon(q["outline"]).intersection(LineString(q["crest"]).buffer(30, single_sided=True)) for q in SPEC.get("sloped", []) if "crest" in q])


def ledge(paths, wide=2.2):
    """What is paved above a sloping face: its `crest` is the edge of the path, so no strip of lawn lies between the two. wide: as far from the crest as the narrowest of these walks reaches, 2.3 m at Brockton Point."""
    return shapely.union_all([Polygon(q["outline"]).intersection(LineString(q["crest"]).buffer(-wide, single_sided=True)) for q in SPEC.get("sloped", []) if "crest" in q]).intersection(paths.buffer(wide))


def zone():
    """Where the shore below the land gets its own heights: the zone and the natural shores in seawall.json, and every breakwater."""
    return shapely.union_all([stone().buffer(6), natural(), *([Polygon(SPEC["zone"])] if SPEC.get("zone") else [])])


THIN, OUTSIDE, LOWER = 2., 8., .6      # m: a strip of land this far to both sides of its middle or less is no land on a heap of rock; how far the map draws land in front of its own wall; how much lower the beach lies there
RISE, STEEP, TREAD, CURB, HIGHER, DEEP, LONGER, ASIDE = .165, .2, .24, .15, .3, 1.2, 2.5, 1.2      # m: a step, how high it never is, and the curb as in src/world/stairs.js and site.js; how much higher than the scan the land of the game may lie; deeper than DEEP they are no steps; how much longer than on the map a flight to the beach may be; how far it then stays from the next path


def spits(sea, heaps, ways=()):
    """Land that the map draws as a thin strip out along a heap of rock. It is the crest of a groyne, not a lawn between two walls."""
    out = []; tree = STRtree(list(ways)) if len(ways) else None
    for h in shapely.get_parts(heaps):
        land = h.buffer(12).difference(sea); thin = land.difference(land.buffer(-THIN).buffer(THIN + .1)).intersection(h.buffer(2.5))
        out += [p for p in shapely.get_parts(thin) if p.geom_type == "Polygon" and p.area > 6 and p.intersection(h).area > .5 * p.area and (tree is None or not len(tree.query(p, "dwithin", 1)))]
    return shapely.union_all(out)


def outside(sea, walls, read):
    """Land that the map draws in front of its own sea wall, where the scan sees the beach. walls: lines. read: x, y -> height of the ground in the scan, nan below trees."""
    out = []
    for l in walls:
        sides = [l.buffer(OUTSIDE * s, single_sided=True, cap_style="flat") for s in (1, -1)]; wet = [q.intersection(sea).area for q in sides]
        if max(wet) < .25 * sides[0].area: continue
        water = 1 if wet[0] > wet[1] else -1
        for p in shapely.get_parts(sides[wet.index(max(wet))].difference(sea)):
            if p.geom_type != "Polygon" or p.buffer(-.6).is_empty or p.boundary.intersection(sea.buffer(.05)).length < 4: continue
            x0, y0, x1, y1 = p.bounds; X, Y = (a.ravel() for a in np.meshgrid(np.arange(x0, x1, .5), np.arange(y0, y1, .5))); on = shapely.contains_xy(p.buffer(-.5), X, Y); m = l.intersection(p.buffer(.1))
            if not on.any() or m.length < 1: continue
            back = [q for k in shapely.get_parts(m) if k.geom_type == "LineString" and k.length > .5 for q in shapely.get_coordinates(shapely.segmentize(k.offset_curve(-1.7 * water), 1.))]
            if not len(back): continue
            back = np.array(back); z = read(X[on], Y[on]); top = read(*back.T)
            if np.isnan(z).mean() >= .5 or np.isnan(top).all(): continue
            # every 2 m by itself: a level crossing or a ramp within a long beach stays land
            t, u = (np.round(shapely.line_locate_point(l, shapely.points(q)) / 2) for q in (np.column_stack([X[on], Y[on]]), back)); n = np.arange(min(t), max(t) + 1); mid = lambda v, w, r: np.array([np.nanmedian(q) if len(q := v[(np.abs(w - k) <= r) & ~np.isnan(v)]) else np.nan for k in n])
            fall = mid(top, u, 2) - mid(z, t, 0); known = np.flatnonzero(~np.isnan(fall))
            if not len(known): continue
            low = ndi.median_filter((fall[known[np.abs(known[None] - np.arange(len(n))[:, None]).argmin(1)]] > LOWER).astype(int), 3, mode="nearest") > 0
            lab, _ = ndi.label(~low); cut = [shapely.ops.substring(l, max(0, n[o[0].start] * 2 - 1), min(l.length, n[o[0].stop - 1] * 2 + 1)).buffer((OUTSIDE + 1) * water, single_sided=True, cap_style="flat") for o in ndi.find_objects(lab)]
            if low.any(): out += [q for q in shapely.get_parts(p.difference(shapely.union_all(cut)) if cut else p) if q.geom_type == "Polygon" and not q.buffer(-.6).is_empty]
    return shapely.union_all(out)


def steps_down(length, top, foot):
    """How many steps go down from the path to the shore, or 0 where none are built: level, too steep, or so long that the map and the scan don't belong together.
    There has to be room for steps lower than STEEP also where the land of the game lies HIGHER than the scan.
    descent() in src/world/stairs.js builds each of them. tests/steps-down.json has cases that both are tested with."""
    drop = top + CURB - foot; n = round(drop / RISE); most = max(n, int((drop + HIGHER) / STEEP + 1e-6) + 1); return n if top - foot > .4 - 1e-6 and most * TREAD < length + 1e-6 and length / n < DEEP + 1e-6 else 0


def descents(rows, sea, near, path, read, foot, things=(), ways=()):
    """Steps from the seawall down to the beach or the rocks: [(line from the top to the foot, width, heights of the top and the foot, the row of the map, the ground they take)].
    The game knows the height of the land only, which goes on level past the wall, so these had no way down. The foot is measured in the scan, at five places across the flight, and the second lowest counts: a bank beside it may begin right there.
    Steps between two paths, the lower one along the water, are none of these: see passes().
    rows: the steps that are built, see flights.py. near: where the seawall is. path: what the paths themselves cover, a flight begins at their edge. read, foot: x, y -> height of the land, and of the shore.
    The map draws many flights shorter than their drop needs: such a one runs on over the beach by up to LONGER, which is an estimate, if it stays above the water, off the `ways` (lines) and
    clear of `things`: rocks, houses, models. In any doubt a flight is left out, with the wall closed: too steep, too long, or with a bend."""
    out = []; shapely.prepare(near); at = lambda f, q: float(f(np.array([q[0]]), np.array([q[1]]))[0]); things, ways = STRtree(list(things)), STRtree(list(ways))
    for r in rows:
        l = LineString([q[:2] for q in r["geometry"].coords])
        if not near.intersects(l): continue
        a, b = (Point(l.coords[k]) for k in (0, -1))
        if a.distance(sea) < b.distance(sea): a, b, l = b, a, l.reverse()
        if b.distance(sea) > 4 or a.distance(sea) == 0 or passes(b, [ways.geometries[k] for k in ways.query(b, "dwithin", distance=.3)]): continue
        left = [q for q in shapely.get_parts(l.difference(path)) if q.length > .6 and q.distance(b) < .01]
        if not left: continue
        c = np.array(left[0].coords)[[0, -1]]; straight = LineString(c)
        if straight.length < .6 or left[0].hausdorff_distance(straight) > .15: continue
        v = (c[1] - c[0]) / straight.length; top = round(max(at(read, c[0] - v * k) for k in (0, 1, 2)), 2); wide = round((r["width_rules"] or [{}])[0].get("value") or 1.8, 1)      # the scan rounds the edge of the land off
        for more in np.arange(0, LONGER + .01, .25):      # everything is rounded here, as 21_stairs.py writes it down: the game counts its steps from those numbers
            l = LineString(np.round([c[0], c[1] + v * more], 1)); low = round(float(np.sort(foot(*(np.array(l.coords[1]) + np.outer(np.linspace(-.5, .5, 5) * wide, (-v[1], v[0]))).T))[1]), 2); n = steps_down(l.length, top, low)
            if n: break
        if not n: continue
        if more:
            body, new = l.buffer(wide / 2, cap_style="flat"), LineString([c[1], l.coords[1]]).buffer(wide / 2, cap_style="flat")
            nearby = ways.query(new, "dwithin", distance=ASIDE)
            if low < SEA + .35 or new.intersects(path) or len(things.query(body, "intersects")) or any(not onward(ways.geometries[k], c[1], v, more, new) for k in nearby): continue      # + .35: where the game draws the water
        # When the stairs borrow the start of a continuing footway the landing
        # is on that path. Running the cut on to the water would take it away.
        landing = more and any(ways.geometries[k].dwithin(Point(np.array(l.coords[1]) + v * .5), wide / 2) for k in nearby)
        out.append((l, wide, top, low, r, notch(l, wide, sea, landing)))
    return out


def passes(foot, ways):
    """Whether a path goes by where the steps end, to both sides: then they lead down to that path and not to the beach. It may be mapped in one piece or in two that meet there."""
    go = []
    for w in ways:
        s = w.project(foot); go += [np.subtract(w.interpolate(t).coords[0][:2], foot.coords[0]) for t in (max(s - 2, 0), min(s + 2, w.length)) if abs(t - s) > 1]
    return any(p @ q < -.5 * np.hypot(*p) * np.hypot(*q) for p in go for q in go)


def onward(way, foot, v, more, new):
    """Whether a path goes straight on, along v, from where the steps end on the map: then they may run on over its first metres, as far as `more`. `new`: the ground that this takes.
    The path stays on their middle until it has passed their new foot, may turn away after that, and never comes back. The whole of it is looked at."""
    c = np.array([q[:2] for q in way.coords]); far = np.hypot(*(c[[0, -1]] - foot).T)
    if far.min() > .5: return False
    way = LineString(c if far[0] <= far[1] else c[::-1]); p = shapely.get_coordinates(shapely.segmentize(way, .1)); on, side = (p - foot) @ v, np.abs((p - foot) @ (-v[1], v[0])); clear = shapely.distance(shapely.points(p), new) >= ASIDE
    k = int(clear.argmax()) if clear.any() else len(p); on, side = on[:k], side[:k]
    return bool(clear[k:].all() and (side < .4 + np.maximum(on - more, 0)).all() and (on > np.maximum.accumulate(on) - .05).all())


def notch(l, wide, sea, landing=False):
    """The ground that a flight down to the shore takes out of the land: its own width, and on from its foot to the beach."""
    b = Point(l.coords[-1]); own = l.buffer(wide / 2 + .1, cap_style="flat", join_style="mitre"); gap = b.distance(sea)
    if landing or gap < .05: return own
    q = nearest_points(sea, b)[0]; far = (gap + .5) / gap; return own.union(LineString([b, (b.x + (q.x - b.x) * far, b.y + (q.y - b.y) * far)]).buffer(wide / 2 + .1, cap_style="round"))


def scan(x, y, hidden=False, bare=False):
    """The ground of the scan, with hidden=True nan where a tree or a roof covers it. Its own model of the bare ground turns an edge into a slope of some metres, the top of what it saw doesn't, so that counts where nothing stands.
    bare=True for the foot of steps: a log, a stone or the water of that day is no ground, so the lower of the two counts, and the model alone where the scan met water."""
    global _scan
    if _scan is None: _scan = [np.load(CACHE / n, mmap_mode="r") for n in ("dsm_raw.npy", "dtm.npy", "wet.npy")]
    return ground_of(*_scan, x, y, hidden, bare)


def ground_of(raw, dtm, wet, x, y, hidden=False, bare=False):
    """See scan(). raw, dtm, wet: what the scan saw from above, the bare ground, and where it met water."""
    o = [(a, b) for a in (-.5, 0, .5) for b in (-.5, 0, .5)]; top, low, sea = (np.stack([node(q, x + a, y + b) for a, b in o]) for q in (raw, dtm, wet)); drop = np.isnan(top) | (top - low > 1)
    z = np.median(np.where(drop | (sea > 0) | (top > low), low, top) if bare else np.where(drop, low, top), axis=0); return np.where(np.mean(top - low > 1, axis=0) > .5, np.nan, z) if hidden else z


_scan = _lower = _down = None
def lower(sea, seg):
    """What the map calls land beside the seawall and what is shore: the strips on groynes, what lies in front of the wall, and the steps down to the beach."""
    global _lower, _down
    if not SPEC.get("bike") or not (CACHE / "dsm_raw.npy").exists(): return Polygon()
    if _lower is None:
        bike, walk = ways(seg); near = bike.union(walk).buffer(25); path = land(seg); sea = sea.intersection(near.buffer(60)); shapely.prepare(near)
        walls = [r["geometry"] for r in layer("infrastructure") if r["class"] == "wall" and r["geometry"].geom_type == "LineString" and near.intersects(r["geometry"])]
        thin = spits(sea, stone().intersection(near.buffer(40)), [s["geometry"] for s in seg]); front = outside(sea, walls, lambda x, y: scan(x, y, True)).intersection(near).difference(sloped()); front = front.union(crests()); sea = shapely.union_all([sea, thin, front]).difference(path)
        made = common.built(); rows = [r for r, why in flights.of_the_map(seg) if why is None and near.intersects(r["geometry"])]; close = shapely.union_all([r["geometry"].buffer(LONGER + 2) for r in rows]); shapely.prepare(close)
        rows = [r for r in rows if not r["geometry"].dwithin(made, .8)]; things = [stone().intersection(close), made.intersection(close), *flights.models(), *[r["geometry"] for r in layer("building") if close.intersects(r["geometry"])]]
        others = [LineString([q[:2] for q in g.coords]) for r in seg if r["subtype"] == "road" and r["class"] != "steps" and close.intersects(r["geometry"]) for k, g in split(r) if k == "ground" and g.geom_type == "LineString"]
        _down = descents(rows, sea, near, path, scan, lambda x, y: scan(x, y, bare=True), things, others); _lower = shapely.union_all([thin, front, *[f[5] for f in _down]]).difference(path)
        print("seawall: strips of rock that the map calls land", round(thin.area), "m2, beach in front of the wall", round(front.area), "m2, steps down to the shore", len(_down), flush=True)
    return _lower


def down():
    """The steps from the seawall down to the shore, see descents()."""
    if _down is None: layer("water")
    return _down or []


def ways(seg):
    """The middle lines of the bike path and the walk. Footpaths count when they run beside the bike path."""
    name = lambda s: (s["names"] or {}).get("primary"); road = [s for s in seg if s["subtype"] == "road" and s["class"] in ("cycleway", "footway", "path")]
    flat = lambda rows: [g for s in rows for k, g in split(s, False) if k == "ground" and g.geom_type == "LineString" and g.length > .5]
    bike = shapely.union_all(flat([s for s in road if name(s) in SPEC["bike"] and s["class"] == "cycleway"])); beside = bike.buffer(8); shapely.prepare(beside); walk = []
    also = {w["name"]: shapely.box(*w["within"]) for w in SPEC["walk"] if isinstance(w, dict)}      # a walk that belongs to it only in part
    for s in road:
        if s["class"] == "cycleway" or s["subclass"] == "crosswalk": continue
        if name(s) in SPEC["walk"]: walk += flat([s]); continue
        if name(s) in also: walk += [p for g in flat([s]) for p in parts(g.intersection(also[name(s)])) if p.length > .5]; continue
        for g in flat([s]):
            if g.length > 18 and g.intersects(beside) and g.intersection(beside).length > .7 * g.length: walk.append(g)
    return bike, shapely.union_all(walk)


def land(seg):
    """The strip that the bike path and the walk stand on, which the water has to leave free."""
    if not SPEC.get("bike"): return Polygon()
    bike, walk = ways(seg); return bike.buffer(2.1).union(walk.buffer(1.9)).buffer(2).buffer(-2)


def beside(road, streets, seg):
    """A guessed street width must not reach over the path beside it: only where the two really cross does the street win."""
    if not SPEC.get("bike"): return road
    bike, walk = ways(seg); mid = shapely.union_all([s["g"] for s in streets if s["g"].distance(bike) < 20]); meet = bike.union(walk).intersection(mid)
    return road.difference(bike.buffer(1.9).union(walk.buffer(1.5)).difference(meet.buffer(9)))


def node(a, x, y): return a[np.clip(((np.asarray(y) + OY - Y0) / RES).astype(int), 0, H - 1), np.clip(((np.asarray(x) + OX - X0) / RES).astype(int), 0, W - 1)]


def bench(v, dtm, inside, sea, seg):
    """Lay the seawall path into the 1 m ground model: level across, smooth along, with the cliff starting beside it."""
    if not SPEC.get("bike"): return v
    bike, walk = ways(seg); P, Z = [], []
    for l in parts(bike) + parts(walk):
        t = np.arange(0, l.length, 1.); c = shapely.get_coordinates(shapely.line_interpolate_point(l, t)); around = [(0, 0), (.6, 0), (-.6, 0), (0, .6), (0, -.6)]
        z = np.median([node(dtm, c[:, 0] + a, c[:, 1] + b) for a, b in around], axis=0); z = ndi.gaussian_filter1d(ndi.median_filter(z, 9, mode="nearest"), 3, mode="nearest"); P.append(c); Z.append(z)
    if not P: return v                  # a small part of the city without the seawall
    P, Z = np.vstack(P), np.concatenate(Z); tree = cKDTree(P); reach = 14
    i0, j0 = np.maximum((P.min(0) + [OX - X0, OY - Y0] - 40).astype(int), 0); i1, j1 = np.minimum((P.max(0) + [OX - X0, OY - Y0] + 40).astype(int), (W // 2, H // 2)); win = (slice(j0, j1), slice(i0, i1))
    if i1 <= i0 or j1 <= j0: return v   # nor one whose map ends before it
    base = np.asarray(dtm).reshape(H // 2, 2, W // 2, 2).mean(axis=(1, 3))[win]; base = np.where(inside[win], v[win], ndi.gaussian_filter(base, .8))        # the general model rejects the foot of a cliff as a pit: here the scan itself is right
    Y, X = np.mgrid[win]; X, Y = X + .5 + X0 - OX, Y + .5 + Y0 - OY; d, k = tree.query(np.column_stack([X.ravel(), Y.ravel()]), k=6, distance_upper_bound=60); far = ~np.isfinite(d[:, 0]); k[~np.isfinite(d)] = 0; w = np.where(np.isfinite(d), 1 / (d + .3) ** 2, 0); zp = (Z[k] * w).sum(1) / np.maximum(w.sum(1), 1e-9); d0 = np.where(far, 1e3, d[:, 0]).reshape(X.shape); zp = zp.reshape(X.shape)
    e = np.maximum(d0 - HARD, 0); hi = zp + e * .3 + np.maximum(e - 2.2, 0) * 6; lo = zp - e * .8
    out = np.where(d0 < reach, np.clip(base, lo, hi), base); s = sea[win]; wall = s & (d0 < 12); out = np.where(wall, zp, out)                     # past the wall the grid stays level, so that its smoothing does not pull the path down
    mix = np.clip((45 - d0) / 20, 0, 1); new = v.copy(); new[win] = np.where(s & ~wall, v[win], v[win] * (1 - mix) + out * mix).astype(np.float32)
    print("seawall path levelled over", round(sum(l.length for l in parts(bike) + parts(walk))), "m, heights", np.round(np.percentile(Z, [1, 50, 99]), 1), flush=True); return new


def quays(reach=45):
    """Around the quays and slopes of stones that paving.json describes. What the scan sees at their foot is gravel and rock, never a beach with waves."""
    f = ROOT / "cities" / CITY / "paving.json"; spec = json.loads(f.read_text()) if f.exists() else {}; rows = spec.get("quays", []) + spec.get("banks", [])
    return [LineString([q["from"], q["to"]]).buffer(reach) for q in rows]


def bare(raw, dtm, heap, tall=1.5):
    """A heap of stones without the trees, poles and boats on it, which the scan sees as its top: there the stones around them carry on. The
    stones themselves stand at most 1.25 m above what the scan calls ground (checked on all breakwaters of Coal Harbour and Burrard Bridge)."""
    with np.errstate(invalid="ignore"): over = heap & (raw - dtm > tall)
    if not over.any(): return raw
    over = ndi.binary_dilation(over, np.ones((3, 3)), iterations=2) & heap; sure = heap & ~over & ~np.isnan(raw)      # with the rim of a crown, which is lower than its middle
    n = ndi.gaussian_filter(sure.astype(np.float32), 4); near = ndi.gaussian_filter(np.where(sure, raw, 0).astype(np.float32), 4) / np.maximum(n, 1e-6)
    return np.where(over, np.fmax(np.where(n > .02, near, np.nan), dtm), raw)


def notches(fill, z, land, most=12):
    """Single places without a height on the shore, or between it and the wall behind it, get one, and so do holes of up to `most` square metres
    with shore and land all around. Left alone they were taken for open water: holes 3 m deep at the foot of the wall, 2 m deep between the rocks."""
    gap = ndi.binary_closing(np.pad(fill | land, 1, "edge"), np.ones((3, 3)))[1:-1, 1:-1] & ~fill & ~land & ndi.binary_dilation(fill, np.ones((3, 3)))
    for j, i in zip(*np.nonzero(gap)): w = (slice(max(j - 1, 0), j + 2), slice(max(i - 1, 0), i + 2)); z[j, i] = z[w][fill[w]].mean()
    fill = fill | gap; lab, n = ndi.label(~(fill | land), np.ones((3, 3))); size = np.bincount(lab.ravel(), minlength=n + 1); touch = np.unique(lab[ndi.binary_dilation(fill, np.ones((3, 3)))]); holes = np.zeros(n + 1, bool); holes[touch] = size[touch] <= most; holes[0] = False; left = holes[lab]
    while left.any():                       # from the rim inwards
        j, i = np.nonzero(left & ndi.binary_dilation(fill, np.ones((3, 3)))); w = [(slice(max(b - 1, 0), b + 2), slice(max(a - 1, 0), a + 2)) for b, a in zip(j, i)]; z[j, i] = [z[q][fill[q]].mean() for q in w]; fill[j, i] = True; left[j, i] = False
    return fill, z


def even(z, on, most=.6):
    """No single place on the shore stands out by more than `most` metres above all but one of those around it, or lies as much below them:
    a post, the edge of a wall or a wave in the scan, which would be drawn as a spike or a hole."""
    ring = np.ones((3, 3), bool); ring[1, 1] = False; out = z.copy()
    for way in (1, -1): two = ndi.rank_filter(np.where(on, z * way, -99).astype(np.float32), 6, footprint=ring); out = np.where(on & (two > -99) & (z * way > two + most), two * way, out)
    return out


OPEN = CACHE / "open_shore.npy"                                      # where the shore has no wall, one per whole metre, written by foreshore()


def sheet(g):
    """Only what has an area. Cutting a slope or a quay out of the sea can leave single lines behind, and a shape with both has no boundary."""
    return shapely.union_all([p for p in shapely.get_parts(g) if p.area]) if g.geom_type == "GeometryCollection" else g


def tidal(water):
    """Only the ocean gets stones at low tide. The terrain mask also includes lagoons, whose banks belong to ponds.py."""
    return shapely.union_all([r["geometry"] for r in water if r["class"] == "ocean"])


def open_shore(land, g, sand, paved, decks, water, least=20):
    """Where the land runs into the water without a wall though no list says so: nothing is `paved` there, and the scan sees no more than a low edge.
    Only the sea counts: a lagoon is water in sea.npy too, but its bank is earth and reeds, see ponds.py, and it has neither tide nor sea rock.
    A quay stands out in the scan at its full height right up to the water. The seawall itself, 30 m around its path, has walls and beaches of its own, see seawall.json.
    -> on the water side, one per whole metre, up to 9 m out. A run shorter than `least` metres stays as it is."""
    two = lambda a: np.pad(a, ((0, 1), (0, 1)), "edge"); low = np.load(CACHE / "dsm_raw.npy", mmap_mode="r"); low = np.fmin.reduce([np.asarray(low[j::2, i::2]) for j in (0, 1) for i in (0, 1)]); low = np.where(np.isnan(low), np.asarray(np.load(CACHE / "dtm.npy", mmap_mode="r")[::2, ::2]), low)
    loop = [g.buffer(30) for k in ways(layer("segment")) for g in shapely.get_parts(k)] if SPEC.get("zone") else []; no = (burn(loop, 1.0) > 0 if loop else np.zeros(low.shape, bool)) | (burn(quays(), 1.0) > 0) | (burn([decks.buffer(3), common.built().buffer(3)], 1.0) > 0) | (overhead.lowest(3)[:-1, :-1] < 5); paved = burn([paved], 1.0) > 0
    no |= burn([r["geometry"].buffer(10) for r in water if r["class"] in ("lagoon", "lake", "pond")], 1.0) > 0
    rim = land[:-1, :-1] & (ndi.distance_transform_edt(land[:-1, :-1]) <= 3.5); high = ndi.percentile_filter(np.where(rim, low, 99).astype(np.float32), 12, size=5)      # a quarter of the strip of land 3 m wide: bushes and trees stand above it
    ok = rim & ~no & (~paved | sand) & (high < SEA + QUAY) & (g[:-1, :-1] < SEA + EDGE); far, (j, i) = ndi.distance_transform_edt(~(land[:-1, :-1] & (ndi.distance_transform_edt(land[:-1, :-1]) <= 1.1)), return_indices=True)
    line = ndi.uniform_filter(ok.astype(np.float32), 5) > .5 * ndi.uniform_filter(rim.astype(np.float32), 5); line &= rim; line = ndi.binary_closing(line, iterations=4) & rim; lab, n = ndi.label(line, np.ones((3, 3))); size = np.bincount(lab.ravel(), minlength=n + 1); line &= size[lab] > least * 3.5
    out = line[j, i] & ~land[:-1, :-1] & (far < 9); print("shore without a wall, found by the scan:", int((line & (ndi.distance_transform_edt(land[:-1, :-1]) <= 1.1)).sum()), "m"); return two(out)


def foreshore(seg_sand, water, decks=Polygon(), paved=Polygon()):
    """Rock and sand between the wall and the water, from the scan at low tide: one height per metre, 0 where there is none.
    Stored as centimetres above -1 m, with flags for sand and for the rim that runs on underneath the land."""
    f = CACHE / "fore.npy"
    if not (CACHE / "dsm_raw.npy").exists(): np.save(f, np.zeros((H // 2 + 1, W // 2 + 1), np.uint16)); return
    raw, dtm, wet = (np.load(CACHE / n, mmap_mode="r") for n in ("dsm_raw.npy", "dtm.npy", "wet.npy")); sea = burn([tidal(water)], 1.0); ground = np.load(CACHE / "ground.npy", mmap_mode="r")
    heap = burn([stone()], 1.0) > 0; heap2 = np.repeat(np.repeat(heap, 2, 0), 2, 1)
    raw = np.load(CACHE / "dsm_raw.npy", mmap_mode="c"); x0, y0 = X0 - OX, Y0 - OY
    for a, b, c, d in [p.bounds for p in shapely.get_parts(stone()) if not p.is_empty]: q = slice(max(0, int((b - y0) * 2) - 20), max(0, int((d - y0) * 2) + 20)), slice(max(0, int((a - x0) * 2) - 20), max(0, int((c - x0) * 2) + 20)); raw[q] = bare(np.array(raw[q]), dtm[q], heap2[q])
    z = np.asarray(raw); ok = ~np.isnan(z) & ~np.asarray(wet) & ((np.abs(z - np.asarray(dtm)) < .35) | heap2 & (z < 6)); z = np.where(ok, np.where(heap2, z, np.asarray(dtm)), 0)                # only what the scan calls ground, and heaps of stone: no boats, docks or logs afloat
    heap = np.pad(heap, ((0, 1), (0, 1))); del heap2, raw, dtm, wet
    pad = lambda a: np.pad(a, 1); s, n = pad(np.where(ok, z, 0).astype(np.float32)), pad(ok.astype(np.uint8)); add = lambda a: a[:-1:2, :-1:2] + a[1::2, :-1:2] + a[:-1:2, 1::2] + a[1::2, 1::2]
    N = add(n); Zn = np.where(N > 0, add(s) / np.maximum(N, 1), -9); del s, n, z, ok                 # one node per whole metre
    past = past_crest(layer("segment")) if any("crest" in q for q in SPEC.get("sloped", [])) else None; land = covered(sea, past); beaches = [g.buffer(50) for g in shapely.get_parts(seg_sand.buffer(2)) if g.area > 1500 and (burn([g.buffer(4)], 1.0) > 0)[sea].any()]; area = np.pad(burn([zone(), *beaches], 1.0) > 0, ((0, 1), (0, 1)), "edge")      # every beach of the city, but no playground behind a quay
    # The steps down to the shore are walked on too, but they end on it: below_steps() makes room for them. With the room that a
    # deck needs, the rock was cut away around every foot and the lowest step hung in the air.
    top = overhead.lowest(but=[l.buffer(wide / 2, cap_style="flat").buffer(.3, join_style="mitre") for l, wide, *_ in down()]) - overhead.ROOM; have = (N > 0) & (Zn > -.45) & (Zn < np.where(heap, 6, 3.4)) & (Zn < top) & ~land; foot = slopes(have, Zn, land, np.pad(burn([common.built().buffer(1)], 1.0) > 0, ((0, 1), (0, 1)), "edge")); np.save(CACHE / "slopes.npy", foot); area |= ndi.binary_dilation(foot, iterations=6); have &= area; have &= ndi.distance_transform_edt(~ndi.binary_opening(have & (Zn > .45))) < 14        # the scan also calls calm water ground: keep what lies beside something dry
    fill = (ndi.binary_closing(have, iterations=2) | ndi.binary_closing(have | (land & area), iterations=4)) & area & ~land;      # no slit between the foot of the wall and the shore
    lab, m = ndi.label(fill | land); keep = np.unique(lab[land & ndi.binary_dilation(fill, iterations=2)]); keep = np.union1d(keep, np.unique(lab[heap & fill])); fill &= np.isin(lab, keep[keep > 0]); lab, m = ndi.label(fill, np.ones((3, 3))); size = np.bincount(lab.ravel()); fill &= size[lab] > 25      # a cell that touches the rest at a corner belongs to it, else it stays behind as a hole
    w = ndi.gaussian_filter(have.astype(np.float32), .7); zz = np.where(have, Zn, 0).astype(np.float32); zz = np.where(have, Zn, ndi.gaussian_filter(zz, .7) / np.maximum(w, 1e-3)); bad = ~(have | (fill & (w > .05))); near = ndi.distance_transform_edt(bad, return_distances=False, return_indices=True); zz = zz[tuple(near)]
    fill, zz = runout(fill, zz, land, ndi.binary_dilation(foot, iterations=6))
    # a shore without a wall: from the edge of the land it falls at about 28 degrees, until it meets what the scan saw or goes under water
    import edges; free = np.pad(edges.banks() & ~(burn([decks.buffer(1.5)], 1.0) > 0), ((0, 1), (0, 1)), "edge")      # below a bridge the wall stays, a bank would come up through its deck
    beach_ = np.pad(burn([seg_sand.buffer(3)], 1.0) > 0, ((0, 1), (0, 1)), "edge"); gentle = open_shore(land, drawn(0, 1), beach_[:-1, :-1], paved, decks, water); np.save(OPEN, gentle); near_sand = ndi.binary_dilation(beach_ & land, iterations=9)
    fill, zz = bank(fill, zz, land, gentle & near_sand, drawn(0, 1), fall=.12); free |= gentle & ~near_sand
    if free.any():
        fill, zz = bank(fill, zz, land, free, drawn(0, 1)); free |= ndi.binary_dilation(free, iterations=5) & land      # the strip runs on underneath the land, up to its height, or a gap would gape at the edge
    lean = sloped(); lean = np.pad(burn([lean], 1.0) > 0, ((0, 1), (0, 1)), "edge") if not lean.is_empty else np.zeros(land.shape, bool)
    flat = walked(drawn(0, 1)); fill, zz, lean = batter(fill, shifted(zz), land, lean, flat, past); free |= lean
    fill, zz = notches(fill, zz, land)
    rim = ndi.binary_dilation(fill, iterations=4) & ~fill; under = rim & land; out = rim & ~land; zz = np.where(out, np.minimum(zz, -.75), zz); g = drawn(0, 1); zz = np.where(under, np.minimum(zz, g - .4), zz)
    # a beach runs on without a step: the land is drawn .15 above its heights (KERB in tile.worker.js), so the sand rises towards it
    # Along the seawall loop the map also says which part of the shore is sand and which is rock: there the sand goes no further than that
    mapped = lambda *names: [r["geometry"] for r in layer("land") if r["class"] in names]; tight = burn([Polygon(SPEC["zone"])], 1.0) > 0 if SPEC.get("zone") else np.zeros((H // 2, W // 2), bool); loose = burn([seg_sand.buffer(22)], 1.0) > 0; rock_ = burn(mapped("bare_rock", "rock", "shingle", "reef"), 1.0) > 0
    own = ndi.gaussian_filter((burn([g.buffer(3) for g in mapped("beach", "sand")], 1.0) > 0).astype(np.float32), 1.5) > .5; sand = np.pad(np.where(tight, loose & own & ~rock_, loose), ((0, 1), (0, 1)), "edge") & ~ndi.binary_dilation(heap); beach = sand & (np.abs(zz - ndi.maximum_filter(np.where(land, g, -9), 7)) < .8); far, near = ndi.distance_transform_edt(~land, return_indices=True); edge = g[tuple(near)]
    sand &= ~np.pad(burn(quays(), 1.0) > 0, ((0, 1), (0, 1)), "edge")
    sand &= ~free; level = free & (np.abs(zz - ndi.maximum_filter(np.where(land, g, -9), 7)) < .8)      # gravel runs into the water like a beach
    zz = np.where((sand & under & ndi.binary_dilation(beach & fill, iterations=5)) | (free & under & ndi.binary_dilation(level & fill, iterations=5)), g + .06, zz) if free.any() else zz
    if lean.any(): most = ndi.minimum_filter(np.where(land, flat, 99), 3) - .1; zz = np.where(lean & under, most, np.where(lean & ~land, np.minimum(zz, most), zz))      # stones of the shore are drawn up to .2 higher than their heights, and the paving lies .15 above g: none comes up through it, also not from right beside it
    zz = np.where(sand & under & ndi.binary_dilation(beach & fill, iterations=5), g + .11, np.where((sand | free & ~lean) & fill, zz + np.clip(np.where(np.abs(edge - zz) < .8, edge - zz, 0) + .15, 0, .6) * np.clip(1 - (far - 1) / 8, 0, 1), zz))
    print("shore lowered below ramps and decks:", int((fill & ~sand & (zz > top)).sum()), "m2"); zz = np.where(sand, zz, np.minimum(zz, top))      # what the scan saw there was the ramp itself. A beach may run up to a deck
    settle(zz, fill & ~sand & ~heap & ~free, under & ~free & ~ndi.binary_dilation(heap & fill, iterations=4), top, g)      # the foot of a wall behind a breakwater goes on from its stones, not from the gravel further out
    zz = even(zz, fill | under); zz = below_steps(zz, down())
    code = np.clip(np.round((zz + 1) * 100), 1, 1000).astype(np.uint16) + SAND * sand.astype(np.uint16) + UNDER * under.astype(np.uint16)
    code[~(fill | rim)] = 0; code = shelve(code, land); np.save(f, code); print("shore below the wall:", int((fill & (zz > .35)).sum()), "m2 above the water,", int(fill.sum()), "in all", flush=True)


def below_steps(z, flights):
    """No ground of the shore comes up through the steps that lead down to it. z: heights, one per whole metre."""
    for l, wide, top, foot, *_ in flights:
        x0, y0, x1, y1 = l.buffer(wide / 2 + 1).bounds
        I, J = np.meshgrid(np.arange(math.floor(x0), math.ceil(x1) + 1), np.arange(math.floor(y0), math.ceil(y1) + 1)); on = shapely.dwithin(l, shapely.points(I, J), wide / 2 + .8); I, J = I[on], J[on]
        t = shapely.line_locate_point(l, shapely.points(I, J), normalized=True); j, i = J + OY - Y0, I + OX - X0; ok = (j >= 0) & (i >= 0) & (j < z.shape[0]) & (i < z.shape[1]); j, i, t = j[ok], i[ok], t[ok]
        z[j, i] = np.minimum(z[j, i], np.where(t < .98, top + (foot - top) * t - .4, foot))
    return z


def slopes(have, z, land, model, least=40, reach=9):
    """Where rock or gravel lies at the foot of a quay wall, anywhere in the city: a strip beside the land that the scan calls ground, half a
    metre and more above the zero of the heights, so that it is dry at low tide. Not where a hand-made `model` lays its own, and no single stones."""
    on = have & (z > .5) & (z < 2.6) & ~model & (ndi.distance_transform_edt(~land) < reach)
    on = ndi.binary_opening(on, np.ones((2, 2))); lab, n = ndi.label(ndi.binary_closing(on, iterations=3)); size = np.bincount(lab[on], minlength=n + 1); on &= size[lab] >= least
    print("slopes below the walls:", int(on.sum()), "m2 in", int((size[1:] >= least).sum()), "places", flush=True); return on


def runout(fill, z, land, near, fall=.38, wide=5):
    """Lets the slopes below the walls run on under the water. The scan sees no ground there, and without this they broke off in teeth a
    metre wide right at the surface. Only `near` the slopes: beaches have shelve()."""
    far, at = ndi.distance_transform_edt(~fill, return_indices=True); on = near & ~fill & ~land & (far < wide); new = np.where(on, np.minimum(z[tuple(at)], .9) - fall * far, z); on &= new > -.95
    full = fill | on; w = ndi.gaussian_filter(full.astype(np.float32), 1); soft = ndi.gaussian_filter(np.where(full, new, 0).astype(np.float32), 1) / np.maximum(w, 1e-3)
    return full, np.where(on, soft, new).astype(z.dtype)


def bank(fill, z, land, free, g, fall=.53, wide=9, past=None):
    """Fills in the slope between the edge of the land and the shore below it, so that no step is left where no wall stands. past: where the distance to that edge is known better than to a metre, see past_crest()."""
    far, near = ndi.distance_transform_edt(~land, return_indices=True); far -= 1
    if past: far[past[:2]] = past[2]
    slope = g[tuple(near)] - fall * far; on = free & ~land & (far < wide - 1) & (slope > -.7)
    return fill | on, np.where(on, np.maximum(np.where(fill, z, -9), slope), z).astype(z.dtype)


def metres(o, more=0):
    """The whole metres inside the outline `o` that lie on the map, `more` metres and further from its border: their places east and north, and their rows and columns in the grids of foreshore()."""
    a, b, c, d = o.bounds; I, J = np.meshgrid(np.arange(math.floor(a), math.ceil(c) + 1), np.arange(math.floor(b), math.ceil(d) + 1)); j, i = J + OY - Y0, I + OX - X0
    on = shapely.contains_xy(o, I, J) & (j >= more) & (i >= more) & (j <= H // 2 - more) & (i <= W // 2 - more); return I[on], J[on], j[on], i[on]


def past_crest(seg):
    """The whole metres past the `crest` of a sloping face, see crests(): their rows, their columns, and how many metres past it each one lies. What the paths stand on stays land, as in lower()."""
    x, y, j, i = metres(o) if not (o := crests()).is_empty else [np.zeros(0, int)] * 4; own = ~shapely.contains_xy(land(seg), x, y)
    line = shapely.union_all([LineString(q["crest"]) for q in SPEC.get("sloped", []) if "crest" in q]); return j[own], i[own], shapely.distance(line, shapely.points(x[own], y[own]))


def covered(sea, past=None):
    """Which whole metres the land covers. A square metre of land covers its corners too, so the land reaches up to a metre and a half past its edge. Past the crest of a sloping face it ends right there."""
    land = np.pad(~sea, ((0, 1), (0, 1)), "edge"); land |= np.roll(land, 1, 0) | np.roll(land, 1, 1)
    if past: land[past[:2]] = False
    return land


def shifted(z):
    """The heights of the shore where the map lies a little beside the scan: inside such an outline under `sloped` they are read `scan` metres further east and north."""
    out = z
    for q in SPEC.get("sloped", []):
        if "scan" not in q: continue
        dx, dy = q["scan"]; _, _, j, i = metres(Polygon(q["outline"]), max(abs(dx), abs(dy))); out = out.copy() if out is z else out; out[j, i] = z[j + dy, i + dx]
    return out


def led(c, on):
    """The line of a walk above a sloping face with the metres that it goes on past its first and its last point (`on` in seawall.json), and how much the measured height counts at each point: less and less there, so that nobody meets a step where it ends."""
    c = np.asarray(c, float); f = np.ones(len(c)); a, b = on; past = lambda p, o, d: p + (p - o) / np.hypot(*(p - o)) * d
    if a: c, f = np.vstack([past(c[0], c[1], a), c]), np.append(0, f)
    if b: c, f = np.vstack([c, past(c[-1], c[-2], b)]), np.append(f, 0)
    return c, f


def walked(g, wide=3.2):
    """The land as drawn, with the walk above a sloping face at its measured height, `walk` in seawall.json: the coarse ground mixes it with the bank behind it. The game draws paving KERB above the land.
    Past its ends, see led(), only what is higher comes down to it, so that no stone below comes up through the paving. wide: the walk and what lies right behind it."""
    out = g
    for q in SPEC.get("sloped", []):
        if "walk" not in q: continue
        x, y, j, i = metres(LineString(led(q["crest"], q["on"])[0]).buffer(-wide, single_sided=True)); out = out.copy() if out is g else out; h = q["walk"] - KERB; out[j, i] = np.where(shapely.contains_xy(Polygon(q["outline"]), x, y), h, np.minimum(out[j, i], h))
    return out


def strips(mid=1.15):
    """The same walks for terrain.bin, as rows for promenade.packed(): a line `mid` m behind the crest, level 1.2 m to both sides of it. Its height wins over the ground and every path around it (kind 3, see strip() in src/city/profile.js)."""
    out = []
    for q in SPEC.get("sloped", []):
        if "walk" not in q: continue
        c, f = led(shapely.get_coordinates(LineString(q["crest"]).offset_curve(-mid).simplify(.02)), q["on"]); out.append((3, c, np.full(len(c), q["walk"] - KERB), f, np.zeros(len(c))))
    return out


def batter(fill, z, land, on, g, past=None, fall=1.2):
    """A sloping face of fitted stones, see sloped(): from the edge of the land down to the rocks at its foot as the scan saw it, and nowhere steeper than `fall`: the one at Brockton Point falls 1.1 m for each metre in two scans.
    on: around that edge of the land. past: see past_crest(). -> also which places belong to it, with the strip that runs on underneath the land so that no gap gapes at the edge."""
    if not on.any(): return fill, z, on
    near = ndi.distance_transform_edt(~land, return_distances=False, return_indices=True); face = on[tuple(near)] & ~land; fill, z = bank(fill, z, land, face, g, fall, past=past)
    return fill, z, face & fill & (ndi.distance_transform_edt(~land) < 9) | ndi.binary_dilation(face & fill, iterations=5) & land


def settle(z, on, under, top, land, each=512, rim=16):
    """The shore between its boulders. At low tide the scan's ground runs over single rocks as over small hills; they stand there as rocks
    of their own already, see rocks(). What stays is the lie of the gravel and the ledges of sandstone, which are wider than 5 m. Below the
    foot of the wall it runs on evenly. Changes z in place, square by square, because the whole city at once needs 5 GB more."""
    old = z.copy(); mean = lambda a, w, s: ndi.gaussian_filter(np.where(w, a, 0).astype(np.float32), s) / np.maximum(ndi.gaussian_filter(w.astype(np.float32), s), 1e-3)
    for j in range(0, z.shape[0], each):
        for i in range(0, z.shape[1], each):
            w = (slice(max(j - rim, 0), j + each + rim), slice(max(i - rim, 0), i + each + rim)); m = on[w]; own = (slice(min(j, rim), min(j, rim) + each), slice(min(i, rim), min(i, rim) + each))
            if not m.any(): continue
            q = np.nan_to_num(old[w], nan=9).astype(np.float32); low = np.minimum(q, ndi.percentile_filter(q, 35, size=5) + .12); new = np.where(m, np.minimum(mean(low, m, 1.3), top[w]), q)
            foot = under[w] & (ndi.gaussian_filter(m.astype(np.float32), 2) > .02); new = np.where(foot, np.minimum(mean(new, m, 2), land[w] - .4), new); z[j:j + each, i:i + each] = np.where(m | foot, new, old[w])[own]


def shelve(code, land):
    """Lets every beach run on below the water. The scan ends there: it sees the calm surface as flat ground a hand above zero, and
    behind it nothing, so the sand broke off in a ragged edge just where the waves run up. From the lowest sand that is
    surely dry the beach now keeps falling at 1 in 11, the slope measured above the water, down to the bottom of the grid.
    Sand that ends higher than 1.1 m above the water falls more steeply, or it would break off in the air after those 12 m.
    code: heights and flags as foreshore() stores them, one per whole metre. land: what the land itself covers."""
    top = SEA + .35      # where the game draws the water, seaLevel in 09_pack.py; SEA alone is the zero of the heights
    z = (code & 1023) / 100 - 1; there = (code > 0) & (code & UNDER == 0); sand = there & (code & SAND > 0); dry = sand & (z > top + .12); dry &= ndi.binary_opening(ndi.binary_closing(dry, iterations=2), iterations=1)
    if not dry.any(): return code
    rock = there & ~sand & (z > top - .2); far, near = ndi.distance_transform_edt(~dry, return_indices=True); wet = (far < 12) & ~dry & ~rock & ~land & (code & UNDER == 0)
    base = z[tuple(near)]; low = np.where(wet, base - far * np.maximum(1 / 11, (base - top + .3) / 11), np.where(dry, z, 0)).astype(np.float32); own = wet | dry; soft = ndi.gaussian_filter(low, 1.6) / np.maximum(ndi.gaussian_filter(own.astype(np.float32), 1.6), 1e-3)
    t = np.clip((top + 1.0 - z) / .5, 0, 1); new = np.where(wet, soft, np.where(dry, z + (soft - z) * t, z)); change = wet | dry & (t > 0); out = code.copy()
    out[change] = np.clip(np.round((new[change] + 1) * 100), 1, 1000).astype(np.uint16) + SAND; print("beaches run on under the water:", int(wet.sum()), "m2", flush=True); return out


def lasting(found):
    """All of these docks but the swimming rafts, whoever has mapped them: they are only there in summer, and the game draws them."""
    b = ROOT / "cities" / CITY / "beaches.json"; rafts = [Point(r["at"]).buffer(9) for r in json.loads(b.read_text()).get("summer", {}).get("rafts", [])] if b.exists() else []
    return [g for g in found if not any(r.intersects(g) and g.area < 250 for r in rafts)]


def docks(found):
    """What lies flat in the water off the park is rock, not a floating dock."""
    f = np.load(CACHE / "fore.npy", mmap_mode="r"); out = []
    for g in found:
        x0, y0, x1, y1 = g.bounds; X, Y = np.meshgrid(np.arange(math.floor(x0), x1 + 1), np.arange(math.floor(y0), y1 + 1)); m = shapely.contains_xy(g, X, Y)
        if not m.any() or (f[np.clip((Y[m] + OY - Y0).astype(int), 0, f.shape[0] - 1), np.clip((X[m] + OX - X0).astype(int), 0, f.shape[1] - 1)] > 0).mean() < .25: out.append(g)
    print("docks that are rock:", len(found) - len(out), flush=True); return out


def pave(P, seg, final):
    """Pave everything between the walk, the bike path and the wall. The wall and the line between riders and walkers come from promenade.py."""
    P.loop = P.paved = Polygon(); GREEN = ("grass", "forest", "gravel", "sand", "paved", "plaza", "turf")
    if not SPEC.get("bike"): return
    P.put("path", ledge(final["path"]).intersection(P.dry), GREEN)
    bike, walk = ways(seg); B, F = bike.buffer(1.5), walk.buffer(1.2); both = B.union(F); near = both.buffer(20); dry = P.dry.intersection(near); P.loop = both
    # All between the wall and the paths is paved, and so is the gap between the ride and the walk: no blades of grass. Beaches keep their sand, and a bank without a wall what grows on it
    beach = shapely.union_all([p for p in shapely.get_parts(final["sand"].intersection(near)) if p.area > 250]).buffer(.3).union(natural())
    wet = P.sea.intersection(both.buffer(12)); fill = both.buffer(1.9).buffer(-1.9).union(both.union(wet).buffer(3.4).buffer(-3.4)).intersection(dry).intersection(both.buffer(7)).difference(both).difference(beach); P.put("path", fill.union(both.intersection(dry)), GREEN)      # also under both paths: their simplified outlines leave cracks between them
    # What is left beside the path and too narrow for a lawn: the foot of the bank where a wood or a cliff follows, otherwise the path itself
    paved = both.union(fill); left = shapely.union_all([final[k].intersection(both.buffer(12)) for k in ("grass", "gravel", "paved") if k in final]).difference(paved.union(natural())); wood = final["forest"].intersection(both.buffer(16)); thin = left.difference(left.buffer(-1.7).buffer(1.9)).union(left.intersection(wood.buffer(4.6)).difference(left.buffer(-2.6).buffer(2.9)))
    slit = [p for p in shapely.get_parts(thin) if p.geom_type == "Polygon" and p.buffer(-.22).is_empty]; P.put("path", shapely.union_all(slit).intersection(paved.buffer(.6)), GREEN)
    bank = [p for p in shapely.get_parts(thin) if p.geom_type == "Polygon" and not p.buffer(-.22).is_empty and p.distance(wood) < .6 and p.distance(P.sea) > 2]; P.put("forest", shapely.union_all(bank), ("grass", "gravel", "paved"))
    dune = [p for p in shapely.get_parts(thin) if p.geom_type == "Polygon" and not p.buffer(-.22).is_empty and p.distance(wood) >= .6 and p.distance(final["sand"]) < .4]; P.put("sand", shapely.union_all(dune), ("grass", "gravel", "paved"))      # no ribbon of lawn between a path and its beach
    P.paved = paved; print("seawall: paved between path and wall", round(fill.area), "m2, slits closed", round(sum(p.area for p in slit)), "m2, foot of the bank", round(sum(p.area for p in bank)), "m2", flush=True); brinks(P, final)


def brinks(P, final):
    """A lookout or a trail at the top of a cliff is mapped a metre or two off, so part of it would hang down the rock face as a strip of
    asphalt. Paving on ground steeper than any stair goes back to the woods. The seawall itself has heights of its own and stays."""
    q = final["path"].intersection(Polygon(SPEC["zone"])).intersection(shapely.box(X0 - OX, Y0 - OY, X1 - OX, Y1 - OY).buffer(-6)).difference(P.loop.buffer(4)); found = []; g = np.load(CACHE / "dtm.npy", mmap_mode="r")
    for p in shapely.get_parts(q):
        if p.geom_type != "Polygon" or p.area < 4: continue
        x0, y0, x1, y1 = (int(math.floor(v)) for v in p.bounds); x0 -= 4; y0 -= 4; x1 += 5; y1 += 5; j, i = int(y0 + OY - Y0), int(x0 + OX - X0); a = np.nan_to_num(np.asarray(g[j * 2:(j + y1 - y0) * 2:2, i * 2:(i + x1 - x0) * 2:2])).astype(np.float32)
        gy, gx = np.gradient(ndi.gaussian_filter(a, .7)); v, u = np.nonzero(np.hypot(gx, gy) > 1.15); steep = shapely.union_all(shapely.box(x0 + u - .5, y0 + v - .5, x0 + u + .5, y0 + v + .5)).buffer(1.3).buffer(-.9).simplify(.3)
        found += [c for c in shapely.get_parts(steep.intersection(p)) if c.geom_type == "Polygon" and c.area > 6 and c.distance(final["forest"]) < 1]
    P.put("forest", shapely.union_all(found), ("path",)); print("paths taken off a cliff:", round(sum(c.area for c in found)), "m2 in", len(found), "places", flush=True)


def logs(sand, inland, walks):
    """The logs people lean on along the beaches, one by one from the scan: long, narrow, knee-high things on dry sand.
    Returns rows of kind, x, y, angle. Longer ones are laid as two or three, the way the city lays them end to end.
    The scan is from August 2018. Fewer came back after 2020: today the rows at the back are whole and those nearer the water half as
    full (news reports and photos of 2022 to 2024, which half is a guess). `inland` is where the beach ends towards the city. Nothing lies on `walks` (paving, and the edge stones of a quay): what the scan saw there were people, benches and bins."""
    raw, dtm = (np.load(CACHE / n, mmap_mode="r") for n in ("dsm_raw.npy", "dtm.npy")); near = burn([sand.buffer(6)], .5) > 0; out = []; shapely.prepare(inland); clear = walks.buffer(.5); shapely.prepare(clear); dice = np.random.default_rng(11)
    for part in ndi.find_objects(ndi.label(near)[0]):
        r, g = np.asarray(raw[part]), np.asarray(dtm[part]); d = np.where(np.isnan(r), 0, r - g); tall = ndi.binary_dilation(ndi.binary_opening(d > 1.3), iterations=3); lab, _ = ndi.label((d > .17) & near[part] & (g > .9) & ~tall, np.ones((3, 3)))
        for k, o in enumerate(ndi.find_objects(lab), 1):
            j, i = np.nonzero(lab[o] == k)
            if len(i) < 5: continue
            p = np.column_stack([i, j]) * .5; m = p.mean(0); v = np.linalg.eigh(np.cov((p - m).T))[1]; u = v[:, 1]; long, wide = np.ptp((p - m) @ u) + .3, np.ptp((p - m) @ v[:, 0]) + .5
            if long < 2.4 or wide > 2.1 or long < wide * 1.9 or np.percentile(d[o][j, i], 85) > 1.1: continue
            x, y = (part[1].start + o[1].start) * .5 + m[0] + .25 + X0 - OX, (part[0].start + o[0].start) * .5 + m[1] + .25 + Y0 - OY; n = max(1, round(long / 6.4)); kind = LOGS[0] + int(np.searchsorted([3.9, 5.8], long / n)); a = math.atan2(u[1], u[0]) + math.pi / 2
            if clear.intersects(shapely.LineString([(x - u[0] * long / 2, y - u[1] * long / 2), (x + u[0] * long / 2, y + u[1] * long / 2)])): continue
            if inland.distance(Point(x, y)) > 22 and dice.random() < .5: continue
            out += [[kind, x + u[0] * long * ((q + .5) / n - .5), y + u[1] * long * ((q + .5) / n - .5), a] for q in range(n)]
    low = drawn(water=True); f = np.load(CACHE / "fore.npy", mmap_mode="r")
    def lowest(x, y):                                        # the lowest ground within a metre, as the game draws it
        j, i = int(y + OY - Y0), int(x + OX - X0); w = (slice(j - 1, j + 2), slice(i - 1, i + 2)); q = np.asarray(f[w]).astype(int)
        return np.where((q > 0) & (q & UNDER == 0), (q & 1023) / 100 - 1, low[w]).min(initial=99)
    out = [q for q in out if lowest(q[1], q[2]) > SEA + .3]; print("logs on the beaches", len(out), flush=True); return out


def below(docks):
    """No rock comes up through a dock: the shore under one stays under water. A beach may run up to it."""
    f = CACHE / "fore.npy"
    if zone().is_empty: return
    q = np.load(f); on = np.pad(burn([docks.buffer(1.5)], 1.0) > 0, ((0, 1), (0, 1))) & (q > 0) & (q & (SAND | UNDER) == 0) & (q > 100); q[on] = 100; np.save(f, q); print("rock lowered below docks", int(on.sum()), "m2", flush=True)


def rocks(keep_off):
    """Boulders and stone groynes below the seawall: whatever stands up between the wall and the water in the scan, except near `keep_off`."""
    f = CACHE / "fore.npy"
    if not (CACHE / "slopes.npy").exists(): return []
    raw, dtm = (np.load(CACHE / n, mmap_mode="r") for n in ("dsm_raw.npy", "dtm.npy")); sea = np.load(CACHE / "sea.npy"); fore = np.load(f, mmap_mode="r")[:-1, :-1]; two = lambda a: np.repeat(np.repeat(a, 2, 0), 2, 1)
    r = np.nan_to_num(np.asarray(raw), nan=-9); d = r - np.asarray(dtm); heap = burn([stone()], 1.0) > 0; off = burn([keep_off.buffer(6)], 1.0) > 0; off |= overhead.lowest(5)[:-1, :-1] < 5; near = (burn([keep_off.buffer(2)], 1.0) > 0) | (overhead.lowest(3)[:-1, :-1] < 5); off |= ndi.binary_dilation(heap, iterations=2)
    wet = ndi.binary_erosion(sea, iterations=3) & ~off & ndi.binary_dilation(np.asarray(fore) > 0, iterations=18) & ((burn([zone()], 1.0) > 0) | np.load(CACHE / "slopes.npy", mmap_mode="r")[:-1, :-1])
    up = two(wet) & (d > .3) & (d < 2.6) & (r > SEA + .25) & (r < 3.2); lab, n = ndi.label(up, np.ones((3, 3))); size = np.bincount(lab.ravel()); up &= size[lab] > 2
    z = np.where(up, d, 0).astype(np.float32); top = (z == ndi.maximum_filter(z, 3)) & up; j, i = np.nonzero(top); order = np.argsort(-z[j, i]); taken = np.zeros(up.shape, bool); out = []
    for q in order:                                               # the highest first; each keeps its own room, so that a groyne becomes a heap of separate blocks
        y, x = j[q], i[q]; h = z[y, x]; k = int(np.searchsorted([.6, 1.1], h))
        if taken[y, x]: continue
        w = k + 1; taken[max(0, y - w):y + w + 1, max(0, x - w):x + w + 1] = True; out.append([ROCKS[k], x * .5 + .25 + X0 - OX, y * .5 + .25 + Y0 - OY, (x * 7 + y * 13) % 63 / 10])
    loose = len(out); j, i = np.nonzero(heap & ~near & (np.asarray(fore) > (SEA + 1.1) * 100) & (np.asarray(fore) & UNDER == 0) & (np.add.outer(np.arange(heap.shape[0]) % 2, np.arange(heap.shape[1]) % 2) == 0)); r = np.random.default_rng(5).random((len(j), 3))
    out += [[ROCKS[3], x + X0 - OX, y + Y0 - OY, t] for x, y, t in zip(i + r[:, 0] * 1.4, j + r[:, 1] * 1.4, r[:, 2] * 6.28)]
    print("rocks below the seawall", loose, "blocks on breakwaters", len(out) - loose, flush=True); return out


def kept(line, built, wet):
    """The water's edge without the pieces that a hand-made model closes with walls of its own. A model does that where it lies on the land and
    reaches the edge. Rock that it lays into the water, or a wall of its own that begins 3 m further along, doesn't close the land behind it:
    beside the convention centre 32 m of wall were missing, and a swimmer looked in below the city. built: outlines of the models' ground."""
    land = built.difference(wet.buffer(.4)).buffer(-.3).buffer(.3); return line.difference(land.buffer(.8).intersection(built.buffer(.3)))


def flush(lines, slants=None):
    """The shore without the stretches where a beach runs from the land into the water: those have neither wall nor edge. slants: a list that takes the edges above a sloping face of stones, see batter(), with the water on their left. There the game lays stones from the paving down to the shore."""
    f = np.load(CACHE / "fore.npy", mmap_mode="r"); g = np.load(CACHE / "ground.npy", mmap_mode="r"); out = []; cut = 0; import edges; free = edges.slopes(); shapely.prepare(free); bank = natural(); shapely.prepare(bank); lean = sloped().buffer(-.05); shapely.prepare(lean); gentle = np.load(OPEN, mmap_mode="r") if OPEN.exists() else np.zeros(f.shape, bool)
    def beach(a, b):
        L = math.hypot(b[0] - a[0], b[1] - a[1]) or 1; x, y, u, v = (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, -(b[1] - a[1]) / L * 2, (b[0] - a[0]) / L * 2
        for s in (1, -1):
            j, i = int(y + v * s + OY - Y0), int(x + u * s + OX - X0); q, w = int(2 * y + OY - Y0 - (y + v * s)), int(2 * x + OX - X0 - (x + u * s))
            if not (0 <= j < f.shape[0] and 0 <= i < f.shape[1] and 0 <= q < g.shape[0] and 0 <= w < g.shape[1]): continue
            c = int(f[j, i])
            if c and not c & UNDER and shapely.contains_xy(lean, x, y):      # the slope of stones begins right at this edge
                if slants is not None: slants.append(shapely.LineString([a, b] if s > 0 else [b, a]))
                return True
            drop = float(g[q, w]) - ((c & 1023) / 100 - 1)
            if c and not c & UNDER and drop < 2.4 and shapely.contains_xy(bank, x, y): return True      # known to have no wall: a bank as steep as that is still a bank
            if c & SAND and not c & UNDER and drop < .6: return True
            if c and not c & UNDER and (gentle[j, i] or shapely.contains_xy(free, x, y)) and drop < .9: return True
        return False
    for l in lines:
        c = np.asarray(l.segmentize(3).coords)[:, :2]; run = [c[0]]
        for a, b in zip(c, c[1:]):
            if beach(a, b):
                cut += math.hypot(*(b - a))
                if len(run) > 1: out.append(shapely.LineString(run))
                run = [b]
            else: run.append(b)
        if len(run) > 1: out.append(shapely.LineString(run))
    print("shore without an edge, because it is a beach:", round(cut), "m", flush=True)
    if slants: slants[:] = [l for l in shapely.get_parts(shapely.line_merge(shapely.union_all(slants), directed=True))]
    return out


def trodden(things, tiles):
    """Which of `things`, points or outlines, reach a surface that people walk or ride on, as the numbers of their places in the list.
    Looks at the ground as it is drawn. tiles: as step 05 keeps them, 400 m wide, with corners in centimetres."""
    G = np.asarray(things, object); B = shapely.bounds(G).reshape(-1, 4); out = set()
    for tx, ty, full, tris, *_ in tiles:
        k = np.flatnonzero((B[:, 2] >= tx) & (B[:, 0] <= tx + 400) & (B[:, 3] >= ty) & (B[:, 1] <= ty + 400)); j, i = np.nonzero(np.isin(full, TROD))
        if not len(k): continue
        way = [shapely.box(tx + i * 8, ty + j * 8, tx + i * 8 + 8, ty + j * 8 + 8)] + [shapely.polygons((np.asarray(v) / 100 + [tx, ty])[t]) for m, (v, t) in tris.items() if m in TROD and len(t)]
        out |= set(k[STRtree(np.concatenate(way)).query(G[k], "intersects")[0]].tolist())
    return out


TROD = (0, 1, 3, 5, 6, 7, *range(18, 31))                        # streets, sidewalks, paths, plazas and everything laid with slabs or planks, the numbers of MAT in 05_ground.py
LOGS, ROCKS = (31, 32, 33), (34, 35, 36, 37)                     # three lengths; three sizes, and the blocks of a breakwater, half buried, see KINDS in src/world/props.js
TALL = 6                                                        # tree shape: an old conifer whose lower trunk is bare


def forest(T, cr, G, wild):
    """Old conifers in the woods carry their branches high, and none stands on the path or reaches across it at head height.
    What the city has listed keeps its measured place here: ways.py lets it step aside, once and not far."""
    loop = G["paving"].loop
    if not SPEC.get("bike"): return T, cr
    k = T[:, 3].astype(int); con = (k & 7) == 1; dice = np.abs(np.sin(T[:, 0] * 7.13 + T[:, 1] * 3.71) * 9143.7) % 1; old = con & wild & (T[:, 2] > 20 + 8 * dice); T[old, 3] = (k[old] & ~7) | TALL; cr[old] = np.clip(.1 * T[old, 2] + 1.2, 2.4, 6)
    paths = shapely.union_all([p["g"] for p in G["paths"] + G["bikes"]]); pt = shapely.points(T[:, 0], T[:, 1]); tr = STRtree(shapely.get_parts(paths)); i, d = tr.query_nearest(pt, return_distance=True, all_matches=False); dist = np.full(len(T), 99.); dist[i[0]] = d; g = shapely.get_parts(paths); known = (k & 16) > 0; move = np.flatnonzero((dist < 2.4) & ~known)
    for m in move:                                              # a crown is seen from above; its trunk stands beside the path
        l = g[tr.nearest(pt[m])]; q = l.interpolate(l.project(pt[m])); r = max(dist[m], .01); T[m, 0] += (T[m, 0] - q.x) / r * (2.7 - dist[m]); T[m, 1] += (T[m, 1] - q.y) / r * (2.7 - dist[m])
    if not loop.is_empty:
        shapely.prepare(loop); on = shapely.contains_xy(loop.buffer(.6), T[:, 0], T[:, 1]) & ~known; T, cr, dist = T[~on], cr[~on], dist[~on]
    low = np.isin(T[:, 3].astype(int) & 7, (1, 5)); tight = low & (dist < 7); cr[tight] = np.minimum(cr[tight], np.maximum(dist[tight] - 1.1, .9)); slim = tight & (T[:, 2] > 12); T[slim, 3] = (T[slim, 3].astype(int) & ~7) | TALL; cr[slim] = np.clip(.1 * T[slim, 2] + 1, 2, 5)
    print("old conifers", int(((T[:, 3].astype(int) & 7) == TALL).sum()), "trunks moved off paths", len(move), flush=True); return T, cr
