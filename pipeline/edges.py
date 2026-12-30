# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Paving is level up to its edge. The scan runs on over that edge: down a quay to the water, or down into a sunken court,
a light well or the ramp of a parkade. A height grid turns such a drop into a slope that bends the paving, so the land gets
its own height here, and the drop is left to walls."""
import numpy as np, shapely
from scipy import ndimage as ndi
from common import *
from raster import burn

WILD = ("beach", "sand", "shingle", "wetland", "grass", "grassland", "wood", "forest", "scrub", "shrub", "heath", "rock", "bare_rock", "cliff", "reef", "tree_row",
        "park", "garden", "golf_course", "recreation_ground", "nature_reserve", "national_park", "dog_park", "village_green", "allotments", "flowerbed", "meadow", "pitch", "farmland", "cemetery")
ON_FOOT = ("footway", "path", "cycleway", "pedestrian", "steps", "track")
BEYOND = 14             # metres that the level of the land carries on past the shore: the height grid of the game looks 8 m around itself


def push_pull(v, w, n=11):
    """Fill gaps by averaging down a pyramid and blending back up."""
    if n == 0 or min(v.shape) < 4:
        m = (v * w).sum() / max(w.sum(), 1e-6)
        return np.where(w > 0, v, m)
    h, k = v.shape
    ph, pk = h % 2, k % 2
    vv, ww = np.pad(v, ((0, ph), (0, pk)), "edge"), np.pad(w, ((0, ph), (0, pk)), "edge")
    s = lambda a: a[::2, ::2] + a[1::2, ::2] + a[::2, 1::2] + a[1::2, 1::2]
    W_ = s(ww); V_ = np.where(W_ > 0, s(vv * ww) / np.maximum(W_, 1e-6), 0)
    c = push_pull(V_, np.minimum(W_, 1), n - 1)
    up = ndi.zoom(c, 2, order=1, grid_mode=True, mode="nearest")[:h, :k]
    a = np.clip(w, 0, 1)
    return v * a + up * (1 - a)


def slopes():
    """The slopes of boulders and grass that paving.json names under `shores`, and the shores under `natural` in seawall.json."""
    from paving import SPEC, along; import shore
    named = SPEC.get("shores", []); out = [shore.natural()]
    if named:
        sea = shapely.union_all([r["geometry"] for r in layer("water") if r["class"] == "ocean"]).intersection(shapely.box(X0 - OX, Y0 - OY, X1 - OX, Y1 - OY)); rings = [shapely.LineString(r) for p in shapely.get_parts(sea) if p.geom_type == "Polygon" for r in (p.exterior, *p.interiors)]
    for s in named:
        a, b = shapely.points(s["from"]), shapely.points(s["to"]); ring = min(rings, key=lambda r: r.distance(a) + r.distance(b)); out.append(along(ring, s["from"], s["to"]).buffer(s["grass"], cap_style="flat"))
    return shapely.union_all(out)


def banks():
    """The same by the metre: natural ground, whatever the map leaves out about it."""
    g = slopes(); return burn([g], 1.0) > 0 if not g.is_empty else np.zeros((H // 2, W // 2), bool)


def hard_ground(seg):
    """Paved ground and mapped ways. Beaches, parks and woods are unpaved except for the ways across them."""
    wild = burn([r["geometry"] for n in ("land", "land_use") for r in layer(n) if r["class"] in WILD and r["geometry"].geom_type in ("Polygon", "MultiPolygon")], 1.0)
    walks = burn([g.buffer(2.5) for r in seg if r["subtype"] == "road" and r["class"] in ON_FOOT for k, g in split(r) if k == "ground"], 1.0)
    return ~(wild | banks()) | walks, walks


def refill(v, lost):
    """The height of the places in `lost`, from the land around them, joined to it without a step."""
    v = np.where(lost, push_pull(np.where(lost, 0, v).astype(np.float32), (~lost).astype(np.float32)), v); seam = ndi.binary_dilation(lost, iterations=3) & ndi.binary_dilation(~lost, iterations=3)
    return np.where(seam, ndi.gaussian_filter(v, 1.5), v).astype(np.float32)


BANK = .25                                               # m per m: ground this steep is a natural slope, no quay


def steep(v):
    """How steep the ground is, m per m."""
    return np.hypot(*np.gradient(ndi.gaussian_filter(v, 1.)))


def brink(v, sea, hard, inside, reach=16, drop=1., lower=None):
    """Paving beside the water where the scan already looks down the quay or onto the boulders at its foot. A lower walk is
    kept: it is flat, and at least 4 m wide. So is a trail on the shore below a bluff: no quay here stands more than 5 m above the sea.
    The foot of a natural slope is no lost paving either: only level ground within 5 m says how high a quay is."""
    wet = ndi.distance_transform_edt(~sea); land = np.where(sea | ~hard | (ndi.minimum_filter(steep(v), 3) > BANK), -99, v); disk = np.hypot(*np.mgrid[-5:6, -5:6]) <= 5
    strip = (wet <= 4) & (ndi.distance_transform_edt(~hard) <= 3)              # a few metres of grass between a walk and the water belong to the walk
    near = ~sea & (hard | strip) & (wet <= reach); high = ndi.grey_dilation(land, footprint=disk); gy, gx = np.gradient(ndi.gaussian_filter(v, .7))
    level = ndi.binary_opening((np.hypot(gx, gy) < .12) & (v > CFG["sea_level"] + 1.6), iterations=2)
    if lower is not None: near &= ~lower      # a lower path confirmed by both scans, even beside a steep terrace
    lost = near & ~inside & (high - v > drop) & ~level
    lost |= near & ~inside & (v < CFG["sea_level"] + 1.2) & (high > CFG["sea_level"] + 1.8)
    lost &= high < CFG["sea_level"] + 5
    lost = ndi.binary_dilation(ndi.binary_opening(lost, iterations=1), iterations=2) & near
    print("paving at the water's edge brought back to its level:", int(lost.sum()), "m2"); return refill(v, lost | sea), lost


TREES, BESIDE = 5., 9.          # m above a bridge: no truck is as high. m from the middle of a street to a walk along it


def passages(seg, dtm, dsm, room=2.2, reach=45, beyond=25.):
    """Where people walk or ride through below a street's bridge. The laser sees no floor there, only the ground in front of both ends. -> (floors: places along
    each passage with the height of its floor, from end to end, and 1 at an end where the scan shows the bridge's edge, led: the lines of those ways, on for `beyond` metres past each end,
    along: places of ways that go through beside a street)"""
    at = lambda a, x, y: a[np.clip(((y + OY - Y0) / RES).astype(int), 0, H - 1), np.clip(((x + OX - X0) / RES).astype(int), 0, W - 1)]
    over = [g for r in seg if r["subtype"] == "road" and r["class"] in HEADED for a, b in flagged(r, "is_bridge") for g in [substring(r["geometry"], a, b, normalized=True)] if g.length > 1]; tree = shapely.STRtree(over)
    ways = [g for r in seg if r["subtype"] == "road" and r["class"] in ON_FOOT and r["class"] != "steps" and r["subclass"] not in ("sidewalk", "crosswalk") for k, g in split(r) if k == "ground" and g.length > 4]
    lower = shapely.union_all([g for r in seg if r["subtype"] == "road" and r["class"] in HEADED for k, g in split(r) if k == "ground" and len(tree.query(g, "crosses"))]); shapely.prepare(lower)      # streets that go through below as well
    ways = [g for g in shapely.get_parts(shapely.line_merge(shapely.union_all(ways))) if g.geom_type == "LineString"] if ways else []; floors, led, along = [], [], []
    # Trees or a bridge wider than its mapped road can hide both approaches from the laser.
    # Only use an annotated floor at the crossing on the path whose original vertices still match.
    known = [(shapely.LineString(r["passage"]["ends"]), r["passage"]["floor"]) for r in seg if "passage" in r]
    for g in ways:
        if g.length < 6 or not len(tree.query(g, "crosses")): continue
        s = np.arange(0, g.length, RES); c = shapely.get_coordinates(shapely.line_interpolate_point(g, s)); d = np.gradient(c, axis=0); d /= np.maximum(np.hypot(*d.T), 1e-6)[:, None]; n = np.column_stack([-d[:, 1], d[:, 0]]); top = low = None; spans_ = []
        for i in tree.query(g, "crosses"):
            for X in shapely.get_parts(g.intersection(over[i])):
                note = next(((line, h) for line, h in known if line.distance(X) < .1), None)
                if note:
                    line, h = note
                    a, b = sorted(round(g.project(shapely.Point(p)) / RES) for p in line.coords)
                    spans_.append((a, b, h, h, False, False))
                    continue
                m = int(g.project(X.centroid) / RES); t = over[i].project(X.centroid); q = shapely.get_coordinates(shapely.line_interpolate_point(over[i], np.clip(np.arange(t - 2, t + 2.1, RES), 0, over[i].length))); z = float(np.percentile(at(dsm, *q.T), 35))
                if top is None: top = at(dsm, *c.T); low = np.median([at(dtm, *(c + n * o).T) for o in (-1, -.5, 0, .5, 1)], axis=0)
                ends, seen = [], []
                for way in (-1, 1):         # out to where the scan no longer shows the bridge above, for 2 m at least. The crowns of trees in front of it are none
                    k = m; free = 0
                    while 0 <= k < len(s) and abs(k - m) < reach / RES and free < 5: free = free + 1 if top[k] < z - 1.4 or top[k] > z + TREES else 0; k += way
                    ends.append(k - way * free if free >= 5 else None); seen.append(free >= 5 and bool((top[np.clip(np.arange(k - way * 5, k, way), 0, len(s) - 1)] < z - 1.4).all()))
                if None in ends or ends[1] - ends[0] > 2 * reach / RES: continue
                f = [low[max(ends[0] - 6, 0):ends[0]], low[ends[1] + 1:ends[1] + 7]]
                if min(map(len, f)) < 2: continue
                f = [float(np.median(q)) for q in f]
                if np.median(shapely.distance(shapely.points(c[ends[0]:ends[1] + 1]), lower)) < BESIDE and np.ptp(c[ends[0]:ends[1] + 1], axis=0).max() > 2: along.append(c[ends[0]:ends[1] + 1]); continue      # beside a street that runs through below as well, and roads.py lays that one with its sidewalks
                if z - max(f) > room: spans_.append((ends[0], ends[1], *f, *seen))      # else the two meet at one height
        spans_.sort(); join = []
        for a, b, fa, fb, sa, sb in spans_:         # two bridges side by side are one passage
            if join and a - join[-1][1] < 8 / RES: q = join[-1]; join[-1] = [q[0], max(b, q[1]), q[2], fb if b >= q[1] else q[3], q[4], sb if b >= q[1] else q[5]]
            else: join.append([a, b, fa, fb, sa, sb])
        for a, b, fa, fb, sa, sb in join: k = np.arange(max(a, 0), min(b + 1, len(s))); clear = np.zeros(len(k)); clear[[0, -1]] = sa, sb; floors.append(np.column_stack([c[k], np.interp(k, [a, b], [fa, fb]), clear])); led.append(substring(g, max(s[k[0]] - beyond, 0), min(s[k[-1]] + beyond, g.length)))
    return floors, led, along


def floored(v, floors, wide=2.5, side=2.5):
    """The floor of every passage, as wide as a path and level from side to side. Passages next to each other share one floor. Beside it the land rises again to what the scan has there."""
    if not floors: return v
    from scipy.spatial import cKDTree
    area = burn([shapely.LineString(f[:, :2]).buffer(wide, cap_style="flat") for f in floors if len(f) > 1], 1.0) > 0; area = ndi.binary_closing(np.pad(area, 6), np.ones((3, 3)), iterations=3)[6:-6, 6:-6] | area      # strips up to 6 m apart
    d = ndi.distance_transform_edt(~area); j, i = np.nonzero(d < side); p = np.vstack(floors); q, k = cKDTree(p[:, :2]).query(np.column_stack([i + .5 + X0 - OX, j + .5 + Y0 - OY]), k=min(4, len(p))); w = 1 / np.maximum(q, .3) ** 2; z = (p[k, 2] * w).sum(1) / w.sum(1)
    t = np.clip(d[j, i] / side, 0, 1); v = v.copy(); v[j, i] = z + (np.maximum(v[j, i], z) - z) * t * t * (3 - 2 * t); print("passages below bridges:", len(floors), [(round(f[:, 0].mean()), round(f[:, 1].mean()), round(float(f[0, 2]), 1), round(float(f[-1, 2]), 1)) for f in floors]); return v.astype(np.float32)


def let_by(v, land, led, wide=2., side=2.):
    """A street that comes down from its bridge lifts the land beside it, but not the path that comes out from below right there. `land`: the heights before the streets were laid."""
    if not led: return v
    d = ndi.distance_transform_edt(~(burn([g.buffer(wide) for g in led], 1.0) > 0)); return (v - np.maximum(v - land, 0) * np.clip((v - land - .4) / .4, 0, 1) * np.clip(1 - d / side, 0, 1)).astype(np.float32)


def open_ended(trench, up, v, house, over=None, least=2., near=4, wide=8):
    """Which of the trenches go on, at their lowest, into land that is just as low. A ramp comes out at the top, where it is no trench any more,
    and a light well nowhere. But below a high street, between its wall and a house, lies the lower street: it was filled with earth up to 7 m high.
    `up`: how far each place lies below the land on both sides, `wide`: m2 of that lower land within `near` metres.
    `over`: where the scan sees a level floor above the ground. A plaza on pillars, as beside the stadium, is what people walk on, not the ground below it. -> the trenches that are none."""
    part, n = ndi.label(trench); real = np.zeros(n + 1, bool); on = (np.abs(up) < 1) & ~trench & ~house
    for k, at in enumerate(ndi.find_objects(part), 1):
        at = tuple(slice(max(0, q.start - near), q.stop + near) for q in at); mine = part[at] == k; deep = mine & (up[at] > least) & ~house[at]
        if deep.sum() < wide or over is not None and over[at][deep].mean() > .3: continue
        floor = np.percentile(v[at][deep], 20); real[k] = (on[at] & (v[at] < floor + .5) & ndi.binary_dilation(mine, iterations=near)).sum() >= wide
    return real[part]


def broad(over, least=80):
    """Only the areas of `least` m2 or more. The scan is full of specks: the rim of a bridge deck, a van, a canopy. None of them is a floor to walk on."""
    part, n = ndi.label(over); size = np.bincount(part.ravel(), minlength=n + 1); size[0] = 0; return (size >= least)[part]


def basins(low):
    """How far each place lies below the land that closes it in on all sides."""
    full = ndi.grey_closing(low, 61)                       # up to 120 m wide, then sink onto the land until only what is closed all round stays full
    for _ in range(90):
        new = np.maximum(low, ndi.grey_erosion(full, 3))
        if not (full - new > .01).any(): break
        full = new
    return full - low


def hollows(v, hard, seg, sea, deep=.6, most=6000, led=(), house=None, over=None):
    """Closed hollows in paving: sunken courts, light wells, ramps of parkades, holes of building sites. Nobody can roll out of
    one without a wall or a gate, so none of them is ground. The same goes for trenches up to 26 m wide beside a street: ramps and
    light wells that open into a building. Hollows with a street or a railway in them are real, and so are those that a path leads through
    on its way below a bridge (`led`, see passages): such a path once ended in front of an underpass that was filled with earth.
    A low street between a house and the wall of a high one is no trench either (see `open_ended`). `house`: where buildings stand, `over`: where a floor lies above the ground.
    The land under them, which nobody has seen, counts as an even slope: laid level behind its walls (beneath.py) it made half as many trenches again. A trench or a hollow is one with both."""
    real = v; v = refill(v, house) if house is not None else v; low = v[::2, ::2]; each = [basins(low)] + ([basins(real[::2, ::2])] if house is not None else []); sunk = np.minimum.reduce(each)
    vast = np.zeros(sunk.shape, bool)      # a low quarter of a town is no hollow, not even where the houses in it divide it into small ones
    for s in each: part, n = ndi.label((s > .25) & ~sea[::2, ::2]); size = np.bincount(part.ravel(), minlength=n + 1); size[0] = 0; vast |= (size * 4 >= most)[part]
    keep = burn([g.buffer(4) for r in seg for k, g in split(r) if k == "ground" and (r["subtype"] == "rail" or r["class"] in ("trunk", "primary", "secondary", "tertiary", "residential", "unclassified"))], 1.0)
    pit = np.repeat(np.repeat(sunk > .25, 2, 0), 2, 1); depth = np.repeat(np.repeat(sunk, 2, 0), 2, 1); lab, n = ndi.label(pit & ~sea); k = np.arange(1, n + 1)
    size = np.bincount(lab.ravel(), minlength=n + 1); most_ = np.concatenate([[0], ndi.maximum(depth, lab, k)]); paved = np.bincount(lab.ravel(), hard.ravel(), n + 1); street = np.bincount(lab.ravel(), keep.ravel(), n + 1); wide = np.bincount(lab.ravel(), np.repeat(np.repeat(vast, 2, 0), 2, 1).ravel(), n + 1)
    rail = burn([g.buffer(14) for r in seg if r["subtype"] == "rail" for k, g in split(r) if k == "ground"], 1.0); town = burn([r["geometry"].buffer(45) for r in seg if r["subtype"] == "road" and r["class"] in ("primary", "secondary", "tertiary", "residential", "unclassified")], 1.0)
    trench = town & hard & ~rail & ~sea; walls = np.zeros(v.shape, bool) if house is None else house; under = [np.repeat(np.repeat(ndi.grey_closing(low, 13), 2, 0), 2, 1) - v]
    if house is not None: under.append(np.repeat(np.repeat(ndi.grey_closing(real[::2, ::2], 13), 2, 0), 2, 1) - real)
    each = [(up > 1) & trench for up in under]; trench = np.logical_and.reduce(each); whole = int(trench.sum())
    over = broad(over) if over is not None else None
    for one, up, g in zip(each, under, (v, real)): trench &= ~open_ended(one, up, g, walls, over)
    fill = (most_ > deep) & (size < most) & (size > 12) & (wide == 0) & (paved > .6 * size) & (street < 12); fill[0] = False; lost = fill[lab] | trench
    if len(led): way = burn([g.buffer(1.5) for g in led], 1.0) > 0; part, n = ndi.label(lost | way); lost &= ~np.isin(part, np.setdiff1d(np.unique(part[way]), 0)); keep |= ndi.binary_dilation(way, iterations=5)
    lost = ndi.binary_dilation(lost, iterations=4) & ~keep & ~sea
    print("closed hollows in paving:", int(fill.sum()), "covering", int(size[fill].sum()), "m2, trenches beside streets", int(trench.sum()), "m2, and low streets below high ones that stay", whole - int(trench.sum()), "m2")
    return np.where(walls & ~lost, real, refill(real, lost)).astype(np.float32), lost      # as high as the ground around it, not as the land hidden under the house beside it


def beyond(v, sea, bed):
    """Past the shore the land carries on at its own level for a few metres, so that nothing bends down before the edge. The game
    knows from a mask of its own where the water begins, see Terrain.level and Terrain.ground."""
    d, (j, i) = ndi.distance_transform_edt(sea, return_indices=True); w = np.clip((BEYOND - d) / 3, 0, 1); land = ndi.gaussian_filter(np.where(sea, v[j, i], v), 1.5); return np.where(sea, land * w + bed * (1 - w), v).astype(np.float32)
