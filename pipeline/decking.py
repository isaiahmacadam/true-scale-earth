# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""What lies on a bridge: roadway, track for bikes, sidewalk, and what stands between them.

The scan shows how wide a deck is, the map gives the line of each way over it. So the roadway reaches from its own line to the
next track or sidewalk, or to the edge where there is none, and the lanes share that room. Estimated: how wide a track and a
sidewalk are where nobody measured them, and that a low curb divides them. Where cities/<city>/separators.json names a
bridge with `barriers`, concrete barriers stand there instead."""
import json, math, warnings
import numpy as np
import shapely, shapely.ops
from shapely import STRtree
from shapely.geometry import LineString, Point, Polygon
import lanes, spans
from common import CITY, ROOT

BIKE, BOTH, FOOT = 1.15, 1.85, 1.2                       # half the width of a track for one way and for both ways, and of a sidewalk
BAND = 1.9                                               # and how far a sidewalk reaches from its line at most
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


def along(line, drive, tree, steep=.7):
    """The stretches of a walkway that run beside a roadway. Where it crosses one it is a crosswalk, painted on the roadway, and no raised sidewalk."""
    c = shapely.get_coordinates(shapely.segmentize(line, 2.)); keep = []
    for p, q in zip(c[:-1], c[1:]):
        m = Point((p + q) / 2); g = drive[tree.nearest(m)]; s = g.project(m); a, b = (shapely.get_coordinates(g.interpolate(min(max(s + k, 0), g.length)))[0] for k in (-1., 1.)); u, v = q - p, b - a
        if abs(u[0] * v[1] - u[1] * v[0]) < steep * max(np.hypot(*u) * np.hypot(*v), 1e-6): keep.append(LineString([p, q]))
    return shapely.line_merge(shapely.union_all(keep)) if keep else LineString()


def split(deck, decks, roads, ramps=()):
    """-> track, sidewalk, [(kind, line)]. The rest of the deck is roadway. Bridges for walkers alone stay as they are."""
    ways = [r for r in decks if r["cls"] == "cycleway" or r["cls"] in ON_FOOT and r["cls"] != "steps"]; none = Polygon()
    if not roads or not ways: return none, none, []
    drive = [r["g"] for r in roads]; deck = shapely.union_all([p for p, on in ((p, STRtree(drive).query(p, "intersects")) for p in parts(deck)) if len(on)])
    if deck.is_empty: return none, none, []
    on = lambda r, g=None: spans.onward(dict(r, past=[p + .6 for p in r.get("past", (6, 6))]), g)      # a deck reaches a few metres past the end of its line, up to where the ground is level with it (spans.floor)
    road = shapely.union_all([*(lanes.body(dict(r, w=r["wr"])) for r in roads), *(shapely.make_valid(on(r, lanes.course(r)).buffer(w, cap_style="flat", single_sided=True)) for r in roads for w in (r["wl"], -r["wr"])), *(g.buffer(w) for g, w in ramps)]).intersection(deck)
    names = STRtree(drive); sidewalks = [along(on(r), drive, names) for r in ways if r["cls"] != "cycleway"]
    foot = STRtree([r["g"] for r in ways]); rest = parts(deck.difference(road).buffer(-.25, join_style="mitre").buffer(.25, join_style="mitre").intersection(deck))
    rest = shapely.union_all([p for p in rest if any(foot.geometries[k].intersection(p).length > min(3, .5 * foot.geometries[k].length) for k in foot.query(p, "intersects"))]); road = deck.difference(rest)
    if rest.is_empty: return none, none, []
    bike = shapely.union_all([on(r).buffer(half(r) + GAP + .1, cap_style="flat") for r in ways if r["cls"] == "cycleway"]).intersection(rest)
    walk = shapely.union_all([g.buffer(FOOT * .75, cap_style="flat") for g in sidewalks]).difference(shapely.union_all([r["g"].buffer(half(r) - .1) for r in ways if r["cls"] == "cycleway"]))
    bike = shapely.union_all(parts(bike.difference(walk).buffer(-.3).buffer(.3), 2)); walk = shapely.union_all(parts(rest.difference(bike).buffer(-.12, join_style="mitre").buffer(.12, join_style="mitre"))); bike = shapely.union_all(parts(rest.difference(walk)))
    # a sidewalk is a band of one width along its own line. What the lanes leave free beyond it, where nobody walks, is a part of the
    # roadway or of the track next to it: otherwise the curb jumps sideways wherever a lane begins
    band = shapely.union_all([g.buffer(BAND, cap_style="flat") for g in sidewalks]); touch = lambda p, g: p.boundary.intersection(g.buffer(.15)).length; to_road, to_bike = [], []
    for p in parts(walk.difference(band), 0):
        by_road, by_bike = touch(p, road) > 2, touch(p, bike) > 2
        if touch(p, band.intersection(walk)) > 1:
            if by_road and touch(p, deck.boundary) < .25 * p.length: to_road.append(p)
        elif by_road or by_bike: (to_road if by_road else to_bike).append(p)
    if to_road or to_bike: walk = shapely.union_all(parts(walk.difference(shapely.union_all(to_road + to_bike)).buffer(-.2, join_style="mitre").buffer(.2, join_style="mitre"))); bike = shapely.union_all(parts(shapely.union_all([bike, *to_bike]).buffer(.03).difference(walk).intersection(deck)))
    road = deck.difference(shapely.union_all([bike, walk]))
    # what lies on the far side of a sidewalk, away from all lanes, is sidewalk too
    cut = shapely.union_all([spans.longer(shapely.get_coordinates(q), 12).buffer(FOOT + GAP, cap_style="flat") for g in sidewalks for q in lines_of(g, 8)]); aside = [p for p in parts(road.difference(cut)) if not any(p.intersects(drive[k]) for k in STRtree(drive).query(p)) and touch(p, walk) > .3 * p.length / 2 and not len(STRtree([g for g, _ in ramps]).query(p, "intersects"))] if len(sidewalks) else []
    if aside: both = shapely.union_all([walk, *aside]); walk = shapely.union_all(parts(shapely.union_all([both, both.buffer(FOOT + GAP + .1, join_style="mitre").buffer(-FOOT - GAP - .1, join_style="mitre").intersection(cut)]).buffer(.03).difference(bike).intersection(deck))); rest_ = parts(deck.difference(shapely.union_all([bike, walk])), 0); lost = [p for p in rest_ if not any(p.intersects(drive[k]) for k in STRtree(drive).query(p)) and touch(p, walk) > .3 * p.length / 2 and not any(g.intersects(p) for g, _ in ramps)]; walk = shapely.union_all([walk, *(p.buffer(.03) for p in lost)]).intersection(deck).difference(bike); road = deck.difference(shapely.union_all([bike, walk]))
    inner = deck.buffer(-.45); list_ = told(); out = []
    # open where a deck ends and where somebody crosses the roadway, not where a track goes straight on over the end of the bridge. A piece of less than 1.5 m is a stub
    core = road.buffer(-.8); shapely.prepare(core); over = [q.interpolate(.5, normalized=True) for r in ways for q in lines_of(r["g"].intersection(road), .1) if q.intersects(core)]; ends = shapely.union_all([*(p.buffer(3) for p in over), *(Point(c).buffer(2) for r in ways for q in lines_of(r["g"].intersection(road), .1) if q.intersects(core) for c in (q.coords[0], q.coords[-1])), *(Point(c).buffer(half(r) + 1.5) for r in ways if r["cls"] == "cycleway" for c, on_ in zip((r["g"].coords[0], r["g"].coords[-1]), r.get("past", (0, 0))) if on_ < 1 and not any(q is not r and q["cls"] == "cycleway" and q["g"].distance(Point(c)) < 1 for q in ways)), *(Point(c).buffer(3.5) for r in roads for c in (r["g"].coords[0], r["g"].coords[-1]) if deck.boundary.distance(Point(c)) < 1)])
    for between, a, b in (("road", road, bike), ("walk", bike, walk), (None, road, walk)):
        if a.is_empty or b.is_empty: continue
        for q in lines_of(a.boundary.intersection(b.buffer(.08)).intersection(inner).simplify(.05)):
            name = roads[names.nearest(q.interpolate(.5, normalized=True))]["name"]; kind = BARRIER if between in list_.get(name, ()) else CURB
            out += [(kind, e) for e in lines_of(q.difference(ends), 1.5)]
    return bike, walk, out


LINES = (lanes.WHITE, lanes.DASH, lanes.YELLOW, lanes.YDASH)


def painted(marks, deck, ends):
    """What is painted on bridges. The line of a street runs on past the end of its bridge, by a different length for every lane: each line is cut there
    and goes on along the ground. Arrows and stop lines are whole or not there at all. No line runs along the foot of a wall: it would climb it.
    `marks`: (kind, points), kinds from 16 on lie on a bridge."""
    onto = deck.buffer(.1); rim = deck.boundary.difference(ends.buffer(.7)).buffer(.4); free = onto.difference(rim); shapely.prepare([onto, rim, ends]); out = []
    for m in marks:
        if m[0] < 16: out.append(m); continue
        g = LineString(m[1])
        if onto.contains(g) and not (m[0] - 16 in LINES and rim.intersects(g)): out.append(m)
        elif ends.contains(g): out.append((m[0] - 16, *m[1:]))
        elif m[0] - 16 in LINES:
            for kind, there in ((m[0], free), (m[0] - 16, ends.difference(onto))):
                for p in shapely.get_parts(shapely.line_merge(g.intersection(there))):
                    if p.geom_type == "LineString" and p.length > 1.5: out.append((kind, [list(np.round(q, 2)) for q in p.coords], *m[2:]))
    return out


def curbs(r, sample, shine, raw, window=12., least=60.):
    """The sidewalks of a bridge that nobody mapped. Concrete throws the laser back a quarter more strongly than the asphalt beside it, and lies
    a hand above it: where both change at one distance from the middle line, over a good part of the bridge, there is a curb.
    -> [(side, metres to the curb, from, to along the line)], side 1 left and -1 right. `r`: a street on a bridge with its line `c` and height `z`."""
    ln = r["g"]; n = max(2, int(ln.length)); t = np.linspace(0, ln.length, n); c = shapely.get_coordinates(shapely.line_interpolate_point(ln, t)); d = np.gradient(c, axis=0); d /= np.maximum(np.hypot(*d.T), 1e-6)[:, None]; z = np.interp(t, np.linspace(0, ln.length, len(r["z"])), r["z"]); out = []
    e = np.arange(0, 17, .5); half_ = int(window / 2); mid = lambda a: np.nanmedian(np.where(np.isfinite(a), a, np.nan), axis=0)
    for side, hw in zip((1, -1), r["hw"]):
        x, y = c[:, :1] - side * d[:, 1:] * e, c[:, 1:] + side * d[:, :1] * e; s = sample(shine, x, y).astype(float); s[s == 0] = np.nan; h = sample(raw, x, y) - z[:, None]; h[np.abs(h) > 1.2] = np.nan; found = np.full(n, np.nan)
        with warnings.catch_warnings():
            warnings.simplefilter("ignore")
            for k in range(0, n, 2):
                q = slice(max(0, k - half_), k + half_ + 1); a, b = mid(s[q]), mid(h[q]); best = 1.22
                for i in range(6, len(e) - 4):              # 3 m from the middle at least
                    if e[i] > hw + 1: break
                    out_, in_ = slice(i + 1, i + 4), slice(i - 4, i - 1); up = np.nanmedian(b[out_]) - np.nanmedian(b[in_]); bright = np.nanmedian(a[out_]) / np.nanmedian(a[in_])
                    if .05 < up < .28 and np.ptp(b[out_]) < .12 and np.ptp(b[in_]) < .12 and bright > best: best = bright; found[k:k + 2] = e[i]
        ok = np.isfinite(found)
        if ok.sum() < least * .8: continue
        m = np.median(found[ok]); ok &= np.abs(found - m) < 1.1; lab = np.flatnonzero(ok)
        if len(lab) < max(least, .6 * (lab[-1] - lab[0] if len(lab) else 0)): continue
        out.append((side, float(np.median(found[ok])), float(t[lab[0]]), float(t[lab[-1]])))
    return out


def unmapped(r, ways, sample, shine, raw):
    """Lines for the sidewalks that `curbs` finds, but only where none of `ways` runs already."""
    near = STRtree(ways); out = []
    for side, wide, a, b in curbs(r, sample, shine, raw):
        g = shapely.ops.substring(r["g"], max(0, a - 6), min(r["g"].length, b + 6)).offset_curve(side * (wide + FOOT + GAP))
        for k in near.query(g, "dwithin", 2.6): g = g.difference(ways[k].buffer(2.6, cap_style="flat"))
        out += [q for q in lines_of(g, 20)]
    return out
