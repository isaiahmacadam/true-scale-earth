# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Houses: which outlines are one, how old they are, and what roof the laser scan shows.

The open map leaves three of four houses in Vancouver without a word about what they are. The City's lots and tax records
know: a small, low building on a lot in a residential zone, with a handful of homes on it at most, is a house, and a much
smaller one behind it is a garage. Only the year and the kind of home are taken from the records, nothing about owners or values.
Where there are no such records, as in North Vancouver, a low building of that size on land that the open map calls residential is one too.

The roof is fitted to the scan: flat, a ridge along the house, a ridge across it, or hipped. Trees that lean over a house
pull a fit up in places, so every point counts less the further it lies from the roof."""
import collections, math, re
import numpy as np, shapely

HIP = 8                                             # added to the direction of a hipped roof, see docs/DATA_FORMAT.md
HOUSES = {"house", "detached", "semidetached_house", "terrace", "bungalow"}
GARAGES = {"garage", "garages", "carport", "shed", "outbuilding"}
ROOF = {"gabled": "gable", "half_hipped": "gable", "saltbox": "gable", "gambrel": "gable", "hipped": "hip", "pyramidal": "hip", "flat": "flat"}      # as the open map names them
OLD, NEW = 1946, 1990                               # years between the wooden houses with porches, the stucco ones, and today's


CAR = (3., 5.05)                                    # what a car needs at least, in metres. A garage smaller than that is a garden shed


def across(p):
    """The long side of the box around an outline."""
    c = np.array(shapely.minimum_rotated_rectangle(p).exterior.coords); return float(max(np.hypot(*(c[1] - c[0])), np.hypot(*(c[2] - c[1]))))


def age(year): return 0 if not year else 1 if year < OLD else 2 if year < NEW else 3


def records(outlines, tags):
    """What the City's records say about each outline -> list of dict(home="house", "garage", "shed" or None, year, lot, street)."""
    out = [dict(home="house" if t in HOUSES else "garage" if t in GARAGES else None, year=0, lot=None, street=None) for t in tags]
    from open_data import DATA, DIR, city_layer
    if not {"taxes", "parcels"} <= set(DATA.get("sets", {})): return sheds(on_homes(out, outlines, tags, range(len(out))), outlines)
    if not (DIR / "taxes.parquet").exists(): raise SystemExit(f"{DIR / 'taxes.parquet'} is missing. Run python3 pipeline/open_data.py first. Without it nobody knows which buildings are houses.")
    import pyarrow.parquet as pq
    tax = collections.defaultdict(list)
    for r in pq.read_table(DIR / "taxes.parquet", columns=["land_coordinate", "zoning_district", "year_built"]).to_pylist(): tax[r["land_coordinate"]].append(r)
    lots = [r for r in city_layer("parcels") if r["tax_coord"] in tax and r["g"].geom_type in ("Polygon", "MultiPolygon")]; shapes = [r["g"].buffer(0) for r in lots]; tree = shapely.STRtree(shapes)
    at, on = [], collections.defaultdict(list)
    for i, p in enumerate(outlines):
        k = max(tree.query(p, "intersects"), key=lambda k: shapes[k].intersection(p).area, default=None); at.append(k)
        if k is not None: on[k].append(p.area)
    for o, p, t, k in zip(out, outlines, tags, at):
        if k is None: continue
        rows = tax[lots[k]["tax_coord"]]; years = [int(r["year_built"]) for r in rows if r["year_built"]]; o["year"] = int(np.median(years)) if years else 0; o["lot"], o["street"] = shapes[k], lots[k]["streetname"]
        if o["home"] or t not in (None, "residential") or not re.match("R[0-9MTS]", rows[0]["zoning_district"] or "") or len(rows) > 8: continue
        if p.area < 75 and max(on[k]) > 1.4 * p.area: o["home"] = "garage"
        elif 38 < p.area < 330: o["home"] = "house"
    return sheds(on_homes(out, outlines, tags, [i for i, k in enumerate(at) if k is None]), outlines)


def sheds(out, outlines):
    for o, p in zip(out, outlines):
        if o["home"] == "garage" and (p.area < CAR[0] * CAR[1] or across(p) < CAR[1]): o["home"] = "shed"
    return out


def on_homes(out, outlines, tags, which):
    """Houses and garages where nobody keeps records: by their size, on land that the open map calls residential and nothing else. A guess, and a safe one: anything else there has a label."""
    from common import layer
    land = [r for r in layer("land_use") if "Polygon" in r["geometry"].geom_type]; tree = shapely.STRtree([r["geometry"] for r in land]); ways = {"residential", "aboriginal_land"}; mine = {}
    for i in which:
        if out[i]["home"] or tags[i] not in (None, "residential") or not 12 < outlines[i].area < 330: continue
        on = {land[k]["class"] for k in tree.query(outlines[i].representative_point(), "intersects")}
        if "residential" in on and on <= ways: mine[i] = outlines[i]
    if not mine: return out
    solid = shapely.STRtree(outlines)
    for i, p in mine.items():
        larger = p.area < 75 and any(outlines[k].area > 1.4 * p.area for k in solid.query(p, "dwithin", 22))
        out[i]["home"] = "garage" if larger or p.area < 38 else "house"
    return out


def line(f, h):
    """h = e + s * f, with little weight on what lies far off -> e, s, and how far off a point lies on average."""
    w = np.ones(len(h))
    for _ in range(8):
        fm, hm = np.average(f, weights=w), np.average(h, weights=w); s = (w * (f - fm) * (h - hm)).sum() / max((w * (f - fm) ** 2).sum(), 1e-6); e = hm - s * fm
        d = np.abs(h - e - s * f); w = 1 / np.maximum(d, .1)
    return e, s, float(np.minimum(d, 1.2).mean())


def roof(x, y, h, size, home, year, mapped, sloped, pitch=0):
    """The roof over an outline of a size = (along x, along y): x and y from its lower left corner and h above the street are
    what the scan saw. sloped: whether most of what it saw is steep. pitch: how steep, where that is surely boards and no tree: such a
    roof is never flat, also if it has more ridges than we draw. -> eave, rise, and "x", "y" (where the ridge runs), "hip" or None for a flat one."""
    hi = 13. if home == "house" else 5.2; ok = (h > 1.8) & (h < hi); half = [size[1] / 2, size[0] / 2]; long = "x" if size[0] >= size[1] else "y"; known = ROOF.get(mapped)
    if ok.sum() < 40: return None
    x, y, h = x[ok], y[ok], h[ok]; dx, dy = np.minimum(x, size[0] - x), np.minimum(y, size[1] - y)
    level = float(np.median(h)); flat = float(np.minimum(np.abs(h - level), 1.2).mean()); fit = {"x": line(dy, h), "y": line(dx, h), "hip": line(np.minimum(dx, dy), h)}
    ridge = min("xy", key=lambda k: fit[k][2]); best = known if known == "hip" else ridge if known == "gable" else "hip" if fit["hip"][2] < .95 * fit[ridge][2] else ridge
    e, s, off = fit[best]; run = min(half) if best == "hip" else half[0] if best == "x" else half[1]
    if known == "flat" or not known and not (s > .12 and off < .85 * flat) and not (sloped and s > .2) and not pitch and not (home == "house" and age(year) == 1): return level, 0, None
    if s < .12 or off > .97 * flat:                 # the scan can't say: a house of that age has a pitched roof, along its longer side
        if best != "hip": best = long; run = half[0] if long == "x" else half[1]
        s = .6 if home == "house" else .35; top = min(float(np.percentile(h, 80)), 9.5 if home == "house" else 4.2); e = top - s * run
        if pitch: s = min(pitch, .9); e = level - s * run / 2       # as steep as seen, and as high on average
    s = min(s, 1.2); rise = min(s * run, 5.5 if home == "house" else 2.); low = 2.6 if home == "house" else 2.2; top = min(e + s * run, 12.5)
    return max(low, top - rise), max(.3, min(rise, top - low)), best


def guess(size, top, year, mapped):
    """The roof of a house that the scan has not seen: pitched along its longer side, but flat where the map says so or the house is of today."""
    if ROOF.get(mapped) == "flat" or age(year) == 3 and mapped is None: return None
    best = "x" if size[0] >= size[1] else "y"; rise = min(.6 * min(size) / 2, top - 3); return top - rise, rise, best


def words(name):
    """West 5th Avenue, W 5TH AV -> W 5: the part of a street's name that both the City and the open map write alike."""
    w = re.sub(r"[^A-Z0-9 ]", "", (name or "").upper()).split(); w = [{"WEST": "W", "EAST": "E"}.get(q, q) for q in w if q not in ("AV", "AVE", "AVENUE", "ST", "STREET", "ROAD", "RD", "DRIVE", "DR", "CRESCENT", "CRES", "PLACE", "PL", "LANE")]
    return " ".join(re.sub(r"^(\d+)(ST|ND|RD|TH)$", r"\1", q) for q in w)


PORCHES = ["steps", "porch", "half", "balcony"]     # the kind of entrance, in the order of KINDS in src/world/porches.js: a few steps and a small roof, a porch along the front, one on half of it, and a balcony over the door


def gates(rings, lanes, streets):
    """The side on which a car drives into each garage: the wall that looks at the lane behind it, or else at a street. -> the way it looks, as a number of steps of 12 degrees, or None where nothing to drive on is near."""
    trees = [(shapely.STRtree(l), l, reach) for l, reach in ((lanes, 16), (streets, 40))]; out = []
    for r in rings:
        p = shapely.geometry.polygon.orient(shapely.Polygon(r)); c = np.asarray(p.exterior.simplify(.3).coords)[:, :2]; best = None
        for tree, lines, reach in trees:
            for a, b in zip(c[:-1], c[1:]):
                d = b - a; l = float(np.hypot(*d)); n = np.array([d[1], -d[0]]) / max(l, 1e-6); m = shapely.Point(a + d / 2 + n * .1)
                if l < 2.4: continue
                for k in tree.query(m, "dwithin", reach):
                    q = lines[k].interpolate(lines[k].project(m)); way = np.array([q.x - m.x, q.y - m.y]); far = float(np.hypot(*way)); look = float(n @ way) / max(far, 1e-6)
                    if look > .75 and (best is None or far - 4 * look < best[0]): best = far - 4 * look, round(math.atan2(n[1], n[0]) % (2 * math.pi) / math.radians(12)) % 30
            if best: break
        out.append(best and best[1])
    return out


def doors(houses, streets):
    """Where the front door of each house is, and what kind of porch stands before it. Sure: the street of its address, the wall that
    looks at it, how far it may stand out on its lot. A guess that fits the age: the kind of porch and its size.
    houses: dicts with ring (outline, counter-clockwise), lot, street, year, key; streets: (name, line). -> list of dict or None"""
    lines = [s[1] for s in streets]; names = [words(s[0]) for s in streets]; tree = shapely.STRtree(lines); out = []
    for h in houses:
        out.append(None); p = shapely.Polygon(h["ring"]); c = p.centroid; near = tree.query(c, "dwithin", 60)
        if not len(near): continue
        own = [k for k in near if h["street"] and names[k] == words(h["street"])]; k = min(own or near, key=lambda k: lines[k].distance(c)); q = lines[k].interpolate(lines[k].project(c)); way = np.array([q.x - c.x, q.y - c.y]); far = np.hypot(*way)
        if far < 3: continue
        way /= far; r = np.asarray(shapely.geometry.polygon.orient(p).exterior.simplify(.3).coords)[:, :2]; best = None
        for a, b in zip(r[:-1], r[1:]):
            d = b - a; l = float(np.hypot(*d)); n = np.array([d[1], -d[0]]) / max(l, 1e-6); look = float(n @ way)
            if l < 2.2 or look < .8: continue
            score = min(l, 7) + 1.2 * float(((a + b) / 2 - [c.x, c.y]) @ way)       # a long wall, and the one nearest to the street
            if best is None or score > best[0]: best = score, a, d / l, n, l
        if not best: continue
        _, a, along, n, l = best; m = a + along * l / 2; room = far
        if h["lot"] is not None:                    # up to the front of the lot, less a metre
            ray = shapely.LineString([m, m + n * 40]).intersection(h["lot"]); room = min(room, max((shapely.distance(shapely.Point(m), shapely.Point(xy)) for g in shapely.get_parts(ray) for xy in g.coords), default=0.))
        dice = [((h["key"] >> s) & 255) / 256 for s in (0, 5, 11, 17)]; when = age(h["year"]) or (1 if dice[3] < .5 else 3); high = h["eave"]
        kind = 1 if dice[0] < .42 else 2 if dice[0] < .78 else 0
        if when == 2: kind = 3 if high > 5 and dice[0] < .6 else 0
        if when == 3: kind = 2 if dice[0] < .45 else 0
        up = [0, .95 + .5 * dice[1], .3 + .5 * dice[1], .3 + .35 * dice[1]][when]; up = min(up, max(.3, high - 2.7)); deep = [1.3, 2.1, 2., 1.4][kind]; steps = up * 1.55
        if kind in (1, 2) and l < 4.4: kind, deep = 0, 1.3
        if room < deep + steps + .8: deep = 1.2; kind = 0 if kind in (1, 2) else kind
        if room < deep + steps + .5: continue
        wide = min(l - .3, 11.) if kind in (1, 3) else min(max(3., l * .5), 4.6) if kind == 2 else min(2.2, l - .1); side = 0 if l - wide < 1 else (-1 if dice[2] < .4 else 1 if dice[2] < .8 else 0)
        s = l / 2 + side * (l - wide) / 2 * .9; at = a + along * s; shift = 0 if wide < 3.4 or dice[3] < .4 else (wide / 2 - 1.1) * (1 if dice[3] < .7 else -1)      # the door and the steps, from the middle of the porch
        door = at + along * shift; out[-1] = dict(at=[round(float(v), 2) for v in door], out=[round(float(v), 4) for v in n], reach=round(deep + steps, 2), wide=round(wide, 2), shift=round(float(shift), 2), deep=deep, up=round(up, 2), kind=kind, wall=round(l, 2))
    return out
