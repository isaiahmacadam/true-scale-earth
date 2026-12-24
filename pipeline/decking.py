# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""What lies on a bridge: roadway, track for bikes, sidewalk, and what stands between them.

The scan shows how wide a deck is, the map gives the line of each way over it. So the roadway reaches from its own line to the
next track or sidewalk, or to the edge where there is none, and the lanes share that room. Estimated: how wide a track and a
sidewalk are where nobody measured them, and that a low curb divides them. Where cities/<city>/separators.json names a
bridge with `barriers`, concrete barriers stand there instead."""
import json, math
import shapely
from shapely import STRtree
from shapely.geometry import Point, Polygon
import lanes
from common import CITY, ROOT

BIKE, BOTH, FOOT = 1.15, 1.85, 1.2                       # half the width of a track for one way and for both ways, and of a sidewalk
GAP, MOST = .3, 4                                        # m between a track and the roadway; lanes that anybody guesses for one direction
CURB, BARRIER = 9, 8                                     # kinds of edges, see `dedge` in src/city/tile.worker.js
ON_FOOT = ("footway", "path", "pedestrian", "steps")


def half(r): return FOOT if r["cls"] != "cycleway" else BIKE if r.get("ow") else BOTH


def widths(roads, ways):
    """Gives each roadway on a bridge its room to the left (`wl`) and right (`wr`), and its lanes."""
    lines, tree = [r["g"] for r in ways], STRtree([r["g"] for r in ways]); one = [r["g"] for r in roads]; near = STRtree(one)
    for k, r in enumerate(roads):
        lanes.count(r); r["next"] = [None, None]; r["want"] = [0, 0]; room = []
        kinds = [(lanes.beside(r, [g for g, q in zip(lines, ways) if half(q) == h], STRtree([g for g, q in zip(lines, ways) if half(q) == h])), h + GAP) for h in (BIKE, BOTH, FOOT) if any(half(q) == h for q in ways)]
        others = [g for j, g in enumerate(one) if j != k]; next_ = lanes.beside(r, others, STRtree(others)) if others else (math.inf, math.inf)
        for side in (0, 1): room.append(max(1.6, min([r["hw"][side], next_[side] / 2, *(d[side] - h for d, h in kinds)])))
        r["wl"], r["wr"] = (round(q, 2) for q in room); wide = sum(room); most = max(1, int(wide / 2.75))
        if not r["told"]:                                  # as many as fit
            n = max(1, int((wide - .4) / 3.3)); r["nf"], r["nb"], r["nc"] = (min(n, MOST), 0, 0) if r["ow"] or n < 2 else (min(n // 2, MOST), min(n // 2, MOST), 0)
        while r["nf"] + r["nb"] + r["nc"] > most:          # the map counts a lane that has become a track since
            if r["nc"]: r["nc"] -= 1
            elif r["nf"] >= r["nb"]: r["nf"] -= 1; r["tf"] = None
            else: r["nb"] -= 1; r["tb"] = None
        r["told"] = r["told"] or r["ow"] and r["nf"] > 1 or lanes.RANK[r["cls"]] > 3 or not r["ow"] and lanes.RANK[r["cls"]] < 3


def told():
    f = ROOT / "cities" / CITY / "separators.json"; return {e["street"]: e["between"] for e in json.loads(f.read_text())["list"] if e["kind"] == "barriers"} if f.exists() else {}


def parts(g, least=.3): return [p for p in shapely.get_parts(g) if p.geom_type == "Polygon" and p.area > least]


def lines_of(g, least=1.):
    g = shapely.line_merge(g) if g.geom_type == "MultiLineString" else shapely.line_merge(shapely.MultiLineString([q for q in shapely.get_parts(g) if q.geom_type == "LineString"])) if g.geom_type == "GeometryCollection" else g
    return [q for q in shapely.get_parts(g) if q.geom_type == "LineString" and q.length > least]


def split(deck, decks, roads, ramps=()):
    """-> track, sidewalk, [(kind, line)]. The rest of the deck is roadway. Bridges for walkers alone stay as they are."""
    ways = [r for r in decks if r["cls"] == "cycleway" or r["cls"] in ON_FOOT and r["cls"] != "steps"]; none = Polygon()
    if not roads or not ways: return none, none, []
    drive = [r["g"] for r in roads]; deck = shapely.union_all([p for p, on in ((p, STRtree(drive).query(p, "intersects")) for p in parts(deck)) if len(on)])
    if deck.is_empty: return none, none, []
    road = shapely.union_all([*(lanes.body(dict(r, w=r["wr"])) for r in roads), *(g.buffer(w) for g, w in ramps)]).intersection(deck)
    foot = STRtree([r["g"] for r in ways]); rest = parts(deck.difference(road).buffer(-.25, join_style="mitre").buffer(.25, join_style="mitre").intersection(deck))
    rest = shapely.union_all([p for p in rest if any(foot.geometries[k].intersection(p).length > min(3, .5 * foot.geometries[k].length) for k in foot.query(p, "intersects"))]); road = deck.difference(rest)
    if rest.is_empty: return none, none, []
    bike = shapely.union_all([r["g"].buffer(half(r) + GAP + .1, cap_style="flat") for r in ways if r["cls"] == "cycleway"]).intersection(rest)
    walk = shapely.union_all([r["g"].buffer(FOOT * .75, cap_style="flat") for r in ways if r["cls"] != "cycleway"]).difference(shapely.union_all([r["g"].buffer(half(r) - .1) for r in ways if r["cls"] == "cycleway"]))
    bike = shapely.union_all(parts(bike.difference(walk).buffer(-.3).buffer(.3), 2)); walk = shapely.union_all(parts(rest.difference(bike).buffer(-.12, join_style="mitre").buffer(.12, join_style="mitre"))); bike = shapely.union_all(parts(rest.difference(walk)))
    # room between the cars and a track where nobody walks is a part of the roadway
    trod = shapely.union_all([r["g"].buffer(2 * FOOT) for r in ways if r["cls"] != "cycleway"]); touch = lambda p, g: p.boundary.intersection(g.buffer(.15)).length
    idle = [p for p in parts(walk.difference(trod), 0) if touch(p, road) > 2 and touch(p, bike) > 2 and touch(p, road) + touch(p, bike) > .6 * p.length]; walk = shapely.union_all(parts(walk.difference(shapely.union_all(idle)).buffer(-.2, join_style="mitre").buffer(.2, join_style="mitre"))) if idle else walk; road = deck.difference(shapely.union_all([bike, walk]))
    inner = deck.buffer(-.45); names = STRtree(drive); list_ = told(); out = []
    # open where a deck ends and where somebody crosses the roadway
    core = road.buffer(-.8); shapely.prepare(core); over = [q.interpolate(.5, normalized=True) for r in ways for q in lines_of(r["g"].intersection(road), .1) if q.intersects(core)]; ends = shapely.union_all([*(p.buffer(3) for p in over), *(Point(c).buffer(half(r) + 1.5) for r in ways if r["cls"] == "cycleway" for c in (r["g"].coords[0], r["g"].coords[-1]) if not any(q is not r and q["cls"] == "cycleway" and q["g"].distance(Point(c)) < 1 for q in ways)), *(Point(c).buffer(3.5) for r in roads for c in (r["g"].coords[0], r["g"].coords[-1]) if deck.boundary.distance(Point(c)) < 1)])
    for between, a, b in (("road", road, bike), ("walk", bike, walk), (None, road, walk)):
        if a.is_empty or b.is_empty: continue
        for q in lines_of(a.boundary.intersection(b.buffer(.08)).intersection(inner).simplify(.05)):
            name = roads[names.nearest(q.interpolate(.5, normalized=True))]["name"]; kind = BARRIER if between in list_.get(name, ()) else CURB
            out += [(kind, e) for e in lines_of(q.difference(ends))]
    return bike, walk, out
