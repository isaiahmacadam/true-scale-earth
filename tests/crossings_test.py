# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Run: python tests/crossings_test.py"""
import sys, pathlib
sys.path[:0] = [str(pathlib.Path(__file__).resolve().parents[1] / "pipeline")]
from shapely.geometry import LineString
import crossings


def way(*rules, role=None):
    return {"id": "test", "class": "footway", "subtype": "road", "geometry": LineString([(0, 0), (8, 0), (8, 12)]),
            "subclass": role, "subclass_rules": [dict(value=v, between=r) for v, r in rules], "level_rules": [], "road_flags": []}


s = way(("sidewalk", (.8, 1)), ("crosswalk", (.2, .8)), ("sidewalk", (0, .2)))
pieces = list(crossings.sections(s))
assert [p.role for p in pieces] == ["sidewalk", "crosswalk", "sidewalk"]
assert list(pieces[1].line.coords) == [(4, 0), (8, 0), (8, 8)]
assert all(p.source is s for p in pieces)
s["road_flags"] = [dict(values=["is_bridge"], between=(.4, .6))]
pieces = list(crossings.sections(s))
assert [(p.start, p.end, p.level) for p in pieces if p.role == "crosswalk"] == [(.2, .4, "ground"), (.4, .6, "bridge"), (.6, .8, "ground")]
assert sum(p.line.length for p in pieces) == 20
assert all(a.line.coords[-1] == b.line.coords[0] for a, b in zip(pieces, pieces[1:]))
assert [p.role for p in crossings.sections(way(("crosswalk", (.1, .9)), role="sidewalk"))] == ["sidewalk", "crosswalk", "sidewalk"]
assert [p.role for p in crossings.sections(way(("crosswalk", None), ("sidewalk", (.5, 1))))] == ["crosswalk", None]
assert [p.role for p in crossings.sections(way(("cycle_crossing", (.3, .6))))] == [None, "cycle_crossing", None]
assert [p.role for p in crossings.sections(way(role="crosswalk"))] == ["crosswalk"]

from shapely import Point, Polygon, box
import lanes

axis = LineString([(0, -8), (0, 8)])
street = LineString([(-20, 0), (20, 0)])
road = box(-20, -6, 20, 6)
pair = {"crossing:markings": "lines;dots"}
zebra = {"crossing:markings": "ladder:skewed"}
no = {"crossing:markings": "no"}
signal = {"crossing": "traffic_signals"}


def painted(tags, whole=False, ground=road, tracks=(), bare=Polygon(), walks=None):
    return list(crossings.painted(walks or [(axis, whole)], ground, [street], tags, tracks, bare))


for tags in ({}, no, {"crossing": "unmarked"}, signal, {"crossing:markings": "surface"}, {"crossing:markings": "dots"}):
    assert not painted([(Point(0, 0), tags)])
for whole in (False, True):
    assert not painted([(Point(0, 0), {})], whole)
    for kind in ("uncontrolled", "marked"):
        tags = {"crossing": kind}
        assert [style for _, style in painted([(Point(0, 0), tags)], whole)] == ["zebra"]
        assert [style for _, style in painted([(Point(0, 0), {**tags, **pair})], whole)] == ["pair"]
        assert not painted([(Point(0, 0), {**tags, **no})], whole)
        assert not painted([(Point(0, 0), {**tags, "crossing:markings": "dots"})], whole)
assert not painted([])
assert not painted([(Point(2, 0), pair), (Point(0, 0), no)])
assert painted([(Point(2, 0), no), (Point(0, 0), pair)])[0][1] == "pair"
assert painted([(Point(0, 0), signal)], True)[0][1] == "signal"
assert painted([(Point(0, 0), {"crossing:markings": "yes"})])[0][1] == "pair"
assert not painted([(Point(0, 0), zebra)], tracks=[street])
assert not painted([(Point(0, 0), zebra)], bare=box(-2, 4, 2, 7))
two = painted([(Point(0, -3), zebra), (Point(0, 3), pair)], ground=road.difference(box(-20, -1, 20, 1)))
assert len(two) == 2 and {k for g, k in two} == {"zebra", "pair"} and all(g.length == 5 for g, k in two)
assert len(painted([(Point(0, -3), no), (Point(0, 3), pair)])) == 1
assert len(painted([(Point(0, 0), pair)], walks=[(axis, False), (axis.reverse(), False)])) == 1
assert len(list(lanes.crosswalk(axis, "pair"))) == 2
assert not list(lanes.crosswalk(axis, None))

import importlib
from shapely import STRtree
bikes = importlib.import_module("20_bikeways")
through = STRtree([LineString([(0, -20), (0, 20)])])
empty = STRtree([])
assert bikes.bounded(axis, STRtree([axis]), empty)[0].equals(axis)
assert bikes.bounded(axis, STRtree([street]), through)[0] is None
assert bikes.bounded(axis, empty, empty)[0] is None
assert bikes.bounded(axis, empty, through)[1] == "inferred"
assert bikes.bounded(axis, STRtree([LineString([(0, -6), (0, 6)])]), through)[0].length == 14
assert bikes.bounded(axis, STRtree([LineString([(0, -8), (0, -3)]), LineString([(0, 3), (0, 8)])]), through)[0] is None

from paving import unpainted
tiles = box(1, -1, 5, 1)
stroke = [(0, 0), (15, 0)]
for k in (lanes.WHITE, lanes.YELLOW):
    ink = list(unpainted([(k, stroke)], tiles))
    assert len(ink) == 2 and all(LineString(c).distance(tiles) > .06 for _, c in ink)
dash = list(unpainted([(lanes.DASH, stroke)], tiles))
assert len(dash) == 2 and dash[1] == (lanes.WHITE, [[9., 0.], [12., 0.]])
assert not list(unpainted([(k, stroke) for k in (lanes.STOP, lanes.BAR, lanes.CROSS, lanes.ARROW + 1)], tiles))
assert list(unpainted([(16, stroke)], tiles)) == [(16, stroke)]

import markings
import numpy as np
from stoplines import find

tile = box(-20, -20, 20, 20)
bars = [(35, [(0, -8), (0, 8)]), (6, [(1, 0), (1, -5)]), (2, [(-15, 0), (15, 0)]),
        (18, [(-15, 0), (15, 0)]), (32, [(-15, 3), (15, 3)]), (34, [(-1, 3), (1, 3)])]
space = markings.Clearances(bars)
finished = list(space.finish(bars, tile, lambda g: True))
assert [k for k, c in finished] == [35, 6, 2, 2, 18, 32, 32]
assert all(LineString(c).distance(axis) > 1.8 for k, c in finished if k in (2, 32))
assert space.moved == 1 and finished[1][1][0][0] < -2.6
assert list(space.finish([bars[1]], tile, lambda g: False))[0][1][0][0] == 1
assert list(space.finish([bars[1]], box(-20, -5, 20, 20), lambda g: True))[0][1][0][0] == 1
net = dict(pts=np.array([[-15, 0], [5, 0]]), rec=np.array([0, 1, 0, 0, 1, 150, 0, 0, 300, 30, 0, 2]))
assert find(net, 1., [finished[1][1].flatten()])[0, 0] > find(net, 1., [np.array(bars[1][1]).flatten()])[0, 0]
rail = list(lanes.crosswalk(axis, "pair"))
space = markings.Clearances(rail)
assert not list(space.finish([(0, [(0, 0), (0, 4)])], tile, lambda g: True))
a = {"mark": np.array([0, 0, 10, 0, 30, 0, 50, 0], np.int16),
     "markk": np.array([35, 6], np.uint8), "markn": np.array([2, 2], np.uint16)}
marks = list(markings.road_marks({"x": 400, "y": -400}, a))
assert len(marks) == 1 and marks[0][0] == 6 and marks[0][1].tolist() == [[400.6, -400.], [401., -400.]]

network = importlib.import_module("08_network")
s = way(("sidewalk", (0, .2)), ("crosswalk", (.2, .8)), ("sidewalk", (.8, 1)))
walk = list(crossings.walking(s, LineString([(1, 0), (8, 0), (8, 10)])))
assert [k for _, k in walk] == ["sidewalk", "crosswalk", "sidewalk"]
nodes, edges = network.graph([g for g, _ in walk])
assert len(nodes) == 4 and [e[:2] for e in edges] == [(0, 1), (1, 2), (2, 3)]
assert [k for _, k in crossings.walking(s, LineString([(8, 11), (8, 6)]))] == ["sidewalk", "crosswalk"]
group = [Point(-14, 0), Point(14, 0)]
tree = STRtree([Point(0, 0)])
assert network.surrounded(group, tree, [4], [-1], set()) == {0}
assert not network.surrounded(group, tree, [4], [3], set())
assert not network.surrounded(group, tree, [4], [-1], {0})
assert not network.surrounded(group, STRtree([Point(0, 0), Point(3, 4)]), [3, 4], [-1, -1], set())
assert not network.surrounded([Point(15, 0), Point(15, 10)], tree, [4], [-1], set())
controllers = [[0, 0, 0], [4, 1, 0]]
signals = network.WalkSignals(controllers, [0, -1], [(0, 1, [(0, 0), (20, 0)], 0)], [])
for q in ([(5, -5), (5, 5)], [(5, 5), (5, -5)]): assert signals.control(q) == (0, 1)
assert signals.control([(3, 1), (6, 1)]) == (-1, -1)
assert network.WalkSignals(controllers, [], [], [Point(4, 1)]).control([(3, 1), (6, 1)]) == (1, 0)

# A signal approach at an unmarked walk still needs a stop. A newly mapped pair needs one too.
ground = importlib.import_module("05_ground")
r = dict(g=LineString([(-60, 0), (60, 0)]), cls="primary", w=4., wl=4., ow=False, link=False,
         nf=1, nb=1, nc=0, told=True, tf="", tb="", lay=dict(x0=-3.2, cl=0., cr=0., x1=3.2, lw=3.2))
unmarked = LineString([(-20, -5), (-20, 5)])
new = LineString([(20, -5), (20, 5)])
pavers = box(-45, -5, -41, 5)
ink = ground.road_paint([r], [unmarked], [(new, "pair")], [Point(-20, 0), Point(20, 0)], [],
                        [], Polygon(), Polygon(), pavers)
stops = [LineString(c) for k, c in ink if k == lanes.STOP]
assert len(stops) == 4
for path in (unmarked, new):
    assert sum(2.4 < g.distance(path) < 4 for g in stops) == 2
assert sum(k == lanes.CROSS for k, c in ink) == 2 and all(LineString(c).distance(new) < 2 for k, c in ink if k == lanes.CROSS)
assert not any(LineString(c).intersects(pavers) for k, c in ink)

# A turning crossing needs a marked point on both legs. Do not straighten a detour past the curb.
angle = LineString([(-6, -5), (0, 0), (6, -5)])
plain = box(-25, -25, 25, 25)
assert not painted([(Point(-3, -2.5), pair)], walks=[(angle, False)], ground=plain)
legs = painted([(Point(-3, -2.5), pair), (Point(3, -2.5), pair)], walks=[(angle, False)], ground=plain)
assert len(legs) == 2
assert all(min(l.distance(p) for l, _ in legs) < .01 for p in (Point(-3, -2.5), Point(3, -2.5)))
parallel = LineString([(-9, -.3), (9, .3)])
assert not painted([(Point(0, 0), pair)], walks=[(parallel, False)])
long = LineString([(0, -20), (0, 20)])
assert not painted([(Point(0, 0), signal)], walks=[(long, True)], ground=plain)
assert painted([(Point(0, 0), pair)], walks=[(long, False)], ground=plain)

# Acute corners can share the same endpoint. The last zebra bar stays clear of the other leg.
first = LineString([(0, 0), (12, 4)])
second = LineString([(0, 0), (2, 12)])
corner = list(crossings.painted([(first, False), (second, False)], plain, [LineString([(20, -20), (-20, 20)])],
                                [(Point(6, 2), zebra), (Point(1, 6), zebra)], [], Polygon()))
assert len(corner) == 2 and corner[0][0].buffer(1.55, cap_style="flat").disjoint(corner[1][0].buffer(1.55, cap_style="flat"))
edge = box(-1, 5.8, 2, 9)
near = painted([(Point(0, 0), pair)], bare=edge)
assert len(near) == 1 and near[0][0].length > 11 and near[0][0].buffer(1.55, cap_style="flat").disjoint(edge)
assert not painted([(Point(0, 0), pair)], bare=box(1.4, -.1, 1.8, .1))
assert not painted([(Point(0, 0), pair)], bare=plain)
# Both tips are under a metre. Only the first covers less than 5% of the 12 m band.
assert painted([(Point(0, 0), pair)], bare=box(-2, 5.41, 2, 8))
assert not painted([(Point(0, 0), pair)], bare=box(-2, 5.39, 2, 8))

# Setts suppress lane paint, but the marked walk on the stone is real.
from types import SimpleNamespace
from paving import Paving
surface = SimpleNamespace(dry=plain, road=road, lay=[], areas=[], nomarks=[], no_lanes=[], put=lambda *a: None)
Paving.cover(surface, {"road": "setts"}, plain)
assert len(surface.no_lanes) == 1 and not surface.nomarks
ink = ground.road_paint([r], [], [(axis, "pair")], [], [], [], Polygon(), Polygon(), surface.no_lanes[0])
assert sum(k == lanes.CROSS for k, c in ink) == 2
assert all(k == lanes.CROSS or not LineString(c).intersects(surface.no_lanes[0]) for k, c in ink)

# A divided street with two connected junctions surrounded by four poles uses one controller.
def controlled(nodes, links, lamps):
    from collections import Counter
    degree = Counter(i for ab in links for i in ab)
    pieces = [(a, b, [nodes[a], nodes[b]], 0) for a, b in links]
    return network.junctions(nodes, pieces, [{"name": "Street", "w": 4}], degree, list(map(Point, lamps)))


poles = [(0, 18), (0, -18), (-16, 0), (16, 0)]
split = [(0, 3), (0, -3), (-80, 3), (80, 3), (-80, -3), (80, -3)]
arms = [(0, 2), (0, 3), (1, 4), (1, 5)]
sg, ctrl, _ = controlled(split, arms + [(0, 1)], poles)
assert len(sg) == 1 and list(ctrl[:2]) == [0, 0]
# Two unconnected junctions on separate roads do not qualify.
assert not len(controlled(split + [(0, 90), (0, -90)], arms + [(0, 6), (1, 7)], poles)[0])
fork = [(0, 0), (0, 90), (-90, 0), (90, 0)]
links = [(0, 1), (0, 2), (0, 3)]
assert len(controlled(fork, links, poles)[0]) == 1
fork[-1] = (network.box.bounds[2], 0)
assert not len(controlled(fork, links, poles)[0])
assert len(controlled(fork, links, [(0, 0)])[0]) == 1

# Step 08 keeps the actual clipped walk and divides a long crossing only at recorded curb landings.
mixed = way(("sidewalk", (0, .2)), ("crosswalk", (.2, .8)), ("sidewalk", (.8, 1)))
clipped = LineString([(1, 0), (8, 0), (8, 10)])
parts = list(network.walk_parts(mixed, clipped, empty, empty))
assert [(k, g.length) for g, k in parts] == [(0, 3), (1, 12), (0, 2)]
span = LineString([(0, 0), (46, 0)])
way_over = dict(way(role="crosswalk"), geometry=span)
kerbs = STRtree([Point(x, 0) for x in (0, 9, 20, 34, 39, 46)])
points = STRtree([Point(x, 0) for x in (5, 27, 43)])
stages = list(network.walk_parts(way_over, span, kerbs, points))
assert [(g.length, k) for g, k in stages] == [(9, 1), (11, 0), (14, 1), (5, 0), (7, 1)]
assert [e[:2] for e in network.graph([g for g, k in stages])[1]] == [(i, i + 1) for i in range(5)]
assert list(network.walk_parts(way_over, span, empty, points)) == [(span, 1)]
assert list(network.walk_parts(way_over, span, kerbs, STRtree([Point(5, 0)]))) == [(span, 1)]

# Only the road arriving at the light controls the walk, even if the other arm points across it.
far = network.WalkSignals(controllers, [0, -1], [(0, 1, [(0, 0), (90, 0)], 0)], [])
assert far.control([(33, -5), (33, 5)]) == (0, 1)
assert far.control([(36, -5), (36, 5)]) == (-1, -1)
isolated = network.WalkSignals([[0, 0, 0]], [], [], [Point(36, 0)])
assert isolated.control([(36, -5), (36, 5)]) == (-1, -1)
arms = [(1, 0, [(-40, 0), (0, 0)], 0), (2, 0, [(-20, -30), (0, 0)], 1), (0, 3, [(0, 0), (40, 0)], 2)]
walk = [(-1, -5), (-1, 5)]
roads = [dict(whole={}, ow=True) for _ in arms]
signals = network.WalkSignals([[0, 0, 0]], [0, -1, -1, -1], arms, [], roads)
assert signals.nearest(walk) == (0, 0)
assert signals.control(walk) == signals.control(walk[::-1]) == (0, 1)
# The through approach ends at the other half of a divided junction.
joined = [(1, 0, [(-14, 0), (0, 0)], 0), (2, 1, [(-14, -40), (-14, 0)], 1)]
signals = network.WalkSignals([[0, 0, 0]], [0, -1, -1], joined, [Point(-14, -5)], roads)
assert signals.control([(-17, -5), (-11, -5)]) == (0, 0)

# Step 09 quantizes both arms at the same shared node even when the original points round apart.
packer = importlib.import_module("09_pack")
coords = [[(0, 0), (2.09, 0)], [(2.11, 0), (2.1, 6)]]
wn, edges = network.graph([LineString(q) for q in coords])
data = packer.network_arrays(dict(nodes=[(-60, 0), (60, 0)], ctrl=np.array([-1, 0]), signals=np.array([[60, 0, 0, 0]]),
    pieces=[(0, 1, list(r["g"].coords), dict(r, kmh=40, deck=False))], wnodes=wn,
    walks=[(0, 1, coords[0], 0, -1, -1), (1, 2, coords[1], 1, 0, 1)]))
assert data["wrec"].tolist() == [0, 1, 0, -1, -1, 2, 1, 2, 1, 0, 1, 2]
assert data["wpts"].reshape(-1, 2).tolist() == data["wnodes"].reshape(-1, 2)[[0, 1, 1, 2]].tolist()

# Step 20 checks the actual pavement beyond trimmed ends. Two road cells span y = -8 to +8.
cells = np.ones((50, 50), np.uint8)
cells[24:26] = 0
bikes.INDEX = {(0, 0): (dict(x=-196, y=-200), dict(cells=cells.flatten(), gmat=[], gnv=np.array([]), gni=np.array([])))}
greens, why, paved = bikes.crossings([through.geometries[0]], [LineString([(0, -6), (0, 6)])], through)
assert len(greens) == 1 and abs(greens[0].length - 14) < .05
greens, why, paved = bikes.crossings([through.geometries[0]], [LineString([(0, -4), (0, 4)])], through)
assert not greens and why["mapped interval ends in road"] == 1

# The tile writer trims both sets of strokes. The deck over the green stays intact.
clear = {dk: markings.Clearances((k, c) for k, c in bars if k & bikes.DECK == dk) for dk in (0, bikes.DECK)}
ink = bikes.tile_marks(bars[1:4], [bars[0], *bars[4:]], clear, tile, paved)
assert [k for k, c in ink] == [6, 2, 2, 18, 35, 32, 32]
assert clear[0].moved == 1 and ink[0][1][0][0] < -2.6
assert LineString(ink[3][1]).length == 30 and all(LineString(c).distance(axis) > 1.8 for k, c in ink if k in (2, 32))

# Step 21 keeps both marked and unmarked approaches off the deck and out of tunnels.
ramps = importlib.import_module("21_ramps")
bridge = dict(way(role="crosswalk"), road_flags=[dict(values=["is_bridge"], between=None)])
tunnel = dict(way(role="crosswalk"), road_flags=[dict(values=["is_tunnel"], between=None)])
unpainted_walk = way(role="crosswalk")
lines = ramps.walk_ramps([mixed, bridge, tunnel, unpainted_walk, way(role="sidewalk")])
assert [(g.length, width) for g, width in lines] == [(12, ramps.WALK), (20, ramps.WALK)]

# A single point cannot turn a bent leg into a straight shortcut across the corner.
detour = LineString([(0, -8), (3, 0), (0, 8)])
assert not painted([(Point(3, 0), pair)], walks=[(detour, False)], ground=plain)
assert not painted([(Point(0, 0), {"crossing": "unmarked", "crossing:markings": "lines"})])
assert not painted([(Point(0, 0), {"crossing": "zebra", "crossing:markings": "no"})])
# Mid-road overlap cannot be solved by cutting off half a walk.
diagonal = LineString([(-8, -8), (8, 8)])
assert len(painted([(Point(0, 0), pair)], walks=[(diagonal, False), (axis, False)], ground=plain)) == 1
# The leading road can end just short of a mapped walk. Keep the same phase there.
assert far.control([(-.2, -5), (-.2, 5)]) == (0, 1)

# A short divided walk can need two phases. Preserve the landing only when the two greens differ.
across = LineString([(0, 0), (20, 0)])
divided = dict(way(role="crosswalk"), geometry=across)
island = STRtree([Point(8, 0), Point(12, 0)])
points = STRtree([Point(4, 0), Point(16, 0)])
streets = [(1, 0, [(-1, -25), (6, 10)], 0), (2, 3, [(21, -25), (14, 10)], 0)]
split = network.WalkSignals([[10, 10, np.pi / 4]], [0, -1, -1, 0], streets, [])
stages = list(network.walk_parts(divided, across, island, points, split))
assert [(g.length, k) for g, k in stages] == [(8, 1), (4, 0), (8, 1)]
assert [split.control(list(g.coords)) for g, k in stages if k] == [(0, 1), (0, 0)]
same = network.WalkSignals([[10, 10, 0]], [0, -1, -1, 0], streets, [])
assert list(network.walk_parts(divided, across, island, points, same)) == [(across, 1)]

# The approach determines the green even on the far side of a bend through a junction.
arms = [(1, 0, [(-40, 0), (0, 0)], 0), (0, 2, [(0, 0), (40, 23)], 1)]
signals = network.WalkSignals([[0, 0, np.pi / 3]], [0, -1, -1], arms, [], roads)
outbound = [(8, -2), (8, 12)]
assert signals.nearest(outbound) == (0, 1)
assert signals.control(outbound) == (0, 0)

# Bewicke and Larson. The 33 m approach crosses the walk. The next 20 m is too short
# for a car to wait between the two junctions. A small change in walk angle cannot flip its phase.
# Simplified from OpenStreetMap through Overture Maps 2026-12-16.0.
west, bend, east = (2152.06, 4388.11), (2177.21, 4410.), (2193., 4422.64)
larson = [(0, 1, [west, (2168.8, 4402.97), bend], 0), (1, 2, [bend, east], 1),
          (1, 3, [bend, (2177.53, 4422.52), (2178.67, 4623.22)], 2),
          (4, 1, [(2175.86, 4377.38), (2176.85, 4397.63), bend], 3),
          (2, 5, [east, (2198.21, 4415.89), (2213.7, 4413.93)], 4),
          (2, 6, [east, (2201.94, 4429.91)], 0), (6, 7, [(2201.94, 4429.91), (2260, 4477)], 0)]
widths = [dict(whole={}, ow=i == 4, w=w, wl=w) for i, w in enumerate((6.72, 6.2, 3.8, 4.81, 4.4))]
lights = [[2193, 4422.6, np.radians(39.1)]]
ctrl = [-1, -1, 0, -1, -1, -1, -1, -1]
walk = [(2169.715, 4412.364), (2168.795, 4402.971), (2167.708, 4392.978)]
signals = network.WalkSignals(lights, ctrl, larson, [Point(walk[1])], widths)
assert signals.nearest(walk) == (0, 0)
assert signals.control(walk) == signals.control(walk[::-1]) == (0, 1)
assert signals.control(walk + [(2168.65, 4391.4)]) == (0, 1)
narrow = [dict(r, w=2, wl=2) for r in widths]
assert network.WalkSignals(lights, ctrl, larson, [Point(walk[1])], narrow).control(walk) == (0, 0)

# A short link cannot replace an explicit light, even when the other end has a higher ID.
link = (0, 1, LineString([(0, 0), (12, 0)]), 0, 0, 4, False)
assert network.joined_lights([1, 0], [link]) == [1, 0]
assert network.joined_lights([0, 1], [link]) == [0, 1]
# Two links to the same unassigned node must give the same result in either order.
other = (1, 2, LineString([(12, 0), (24, 0)]), 0, 0, 4, False)
assert network.joined_lights([1, -1, 0], [link, other]) == network.joined_lights([1, -1, 0], [other, link]) == [1, 1, 0]

# Wide cross streets leave less than 5 m to wait in both cases. At 35 m the link stays separate.
def wide_link(length):
    roads = [(0, 1, LineString([(0, 0), (length, 0)]), 0, 0, 4, False)]
    for n, x in enumerate((0, length)):
        roads.append((n, n + 2, LineString([(x, 0), (x, 50)]), np.pi / 2, np.pi / 2, 13.5, False))
    return network.joined_lights([-1, 0, -1, -1], roads)


assert wide_link(34.8) == [0, 0, -1, -1]
assert wide_link(35) == [-1, 0, -1, -1]

# One marker on an unconnected road cannot give half of a short walk a separate green.
partial = network.WalkSignals([[10, 10, np.radians(40)]], [0, -1, -1, -1], streets, [Point(16, 0)])
assert [partial.control(list(g.coords)) for g, k in stages if k] == [(0, 1), (0, 0)]
assert list(network.walk_parts(divided, across, island, points, partial)) == [(across, 1)]

# Run the actual build steps on one tiny fixture. Check their outputs so bypassing a
# helper in the entry point cannot leave all the tests green.
import pickle, runpy, tempfile
from unittest.mock import patch
import common, open_data, tiles

with tempfile.TemporaryDirectory() as folder:
    root = pathlib.Path(folder)
    city = root / "cities" / common.CITY
    city.mkdir(parents=True)
    (city / "landmarks.json").write_text("{}")
    (root / "ground.pkl").write_bytes(pickle.dumps(dict(streets=[], decks=[], road_deck=Polygon(), sea=Polygon(), pier=Polygon())))
    (root / "buildings.json").write_text("[]")
    layers = lambda name: [mixed] if name == "segment" else []
    with patch.multiple(common, ROOT=root, CACHE=root, layer=layers, drawn=lambda: np.zeros((1, 1)), built=Polygon):
        runpy.run_path(network.__file__, run_name="__main__")
    walks = pickle.loads((root / "network.pkl").read_bytes())["walks"]
    assert [(kind, LineString(q).length) for a, b, q, kind, c, ph in walks] == [(0, 4), (1, 12), (0, 4)]

    # A zebra bar crosses a centre line on a tile with two kerbs and no parked cars.
    (root / "city.json").write_text('{"tiles":[[0,0]]}')
    def local(coords): return ((np.array(coords) + 100) * 50).astype(np.int16)
    tile_data = dict.fromkeys(("cxy", "ca", "cs", "txy", "dedgen"), np.array([], np.int16))
    tile_data.update(oxy=local([50, 50]), ok=np.array([1]), cells=np.zeros(2500, np.uint8),
                     gmat=[6], gnv=np.array([3]), gni=np.array([3]), gi=np.array([0, 1, 2]),
                     gv=np.array([0, 0, 100, 0, 0, 100]), kerbn=np.array([2, 2]), kerb=local([5, -6, 5, 6, 2, 7, 14, 7]),
                     markn=np.array([2, 2]), markk=np.array([lanes.BAR, lanes.YELLOW]), mark=local([0, -5, 0, 5, -15, 0, 15, 0]))
    files = {"tiles/0_0.bin": (dict(x=-100, y=-100), tile_data),
             "network.bin": (dict(unit=.2), dict(rec=np.array([]), ctrl=[])), "shops.bin": (dict(types=[]), {})}
    def store(name, arrays, meta): files[name] = meta, arrays
    with patch.multiple(tiles, ROOT=root, OUT=root, CACHE=root, layer=layers, read=files.__getitem__, write=store), \
         patch.object(open_data, "city_layer", return_value=[dict(status="Active", g=street)]), patch.object(bikes, "layer", layers):
        runpy.run_path(bikes.__file__, run_name="__main__")
        assert files["tiles/0_0.bin"][1]["markk"].tolist() == [lanes.BAR, lanes.YELLOW, lanes.YELLOW]
        runpy.run_path(ramps.__file__, run_name="__main__")
        assert "ramp" in files["tiles/0_0.bin"][1]
        cuts = files["tiles/0_0.bin"][1]["ramp"].reshape(-1, 4)
        assert cuts[:, :2].tolist() == local([[5, 0], [8, 7]]).tolist()
        assert cuts[:, 3].tolist() == [ramps.WALK, ramps.WALK]
