# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Run: python3 tests/strips_test.py. No strip of lawn two hands wide is left between a sidewalk and the curb, and a real boulevard with trees stays one."""
import sys, pathlib; sys.path[:0] = [str(pathlib.Path(__file__).resolve().parents[1] / "pipeline")]
from importlib import import_module
import numpy as np
import shapely, strips
from shapely import STRtree, box
from shapely.geometry import Point

def street(gap, walk=2.1): return dict(road=box(0, 0, 60, 8), sidewalk=box(0, 8 + gap, 60, 8 + gap + walk), grass=shapely.union(box(0, 8, 60, 8 + gap), box(0, 8 + gap + walk, 60, 20)))
def same_ground(a, b): x, y = (shapely.union_all(list(t.values()), grid_size=.01) for t in (a, b)); assert x.symmetric_difference(y).area < .05, "ground is missing"; assert abs(sum(g.area for g in b.values()) - y.area) < .05, "two surfaces lie in one place"

for gap in (.25, .5, .8):
    t = street(gap); o, moves = strips.closed(t); same_ground(t, o); assert o["sidewalk"].distance(o["road"]) < .02, f"a strip of {gap} m is left"; assert not strips.found(o); assert abs(o["road"].area - 480) < .05, "the street grew"
t = street(1.2); o, moves = strips.closed(t); assert not moves, "a boulevard of 1.2 m is gone"
t = street(.5); o, moves = strips.closed(t, STRtree([Point(20, 8.2), Point(40, 8.3)])); same_ground(t, o); assert not strips.found(o) and o["grass"].contains(Point(20, 8.8)), "the strip with trees did not get the width they need"; assert o["sidewalk"].buffer(-.74).area > 0, "the walk got too narrow"
t = street(.5, 1.6); o, moves = strips.closed(t, STRtree([Point(20, 8.2)])); same_ground(t, o); assert o["sidewalk"].distance(o["road"]) < .02, "a narrow walk lost more of its width"
t = dict(road=shapely.union(box(0, 0, 60, 8), box(0, 8.5, 60, 16)), grass=box(0, 8, 60, 8.5)); o, moves = strips.closed(t); assert not moves, "the island between two roadways is gone"
t = street(.5); final = dict(t); o, moves = strips.closed(dict(road=t["road"], brickwalk=t["sidewalk"], grass=t["grass"])); f = strips.everywhere(final, moves); same_ground(final, f); assert f["sidewalk"].distance(f["road"]) < .02, "the plain surfaces don't follow"
t = dict(road=box(0, 0, 60, 8), paved=box(0, 8, 60, 10), grass=box(0, 10, 60, 10.5), sidewalk=box(0, 10.5, 60, 12.6)); o, moves = strips.closed(t); same_ground(t, o); assert o["grass"].area < .5, "lawn is left between a walk and the bare paving at the curb"
def split(lawn, bare): w = 8 + bare + lawn; return dict(road=box(0, 0, 60, 8), paved=box(0, 8, 60, 8 + bare), sidewalk=box(0, w, 60, w + 2.1), grass=shapely.union(box(0, 8 + bare, 60, w), box(0, w + 2.1, 60, 20)))
t = split(1.2, 1.3); o, moves = strips.closed(t); same_ground(t, o); assert o["paved"].area < .5 and o["grass"].contains(Point(30, 8.5)), "the strip along the street is half lawn and half paving"
t = split(1.2, 3); o, moves = strips.closed(t); same_ground(t, o); assert o["grass"].distance(o["road"]) > 5 and o["paved"].contains(Point(30, 11.5)), "a ribbon of lawn splits the paving between walk and curb"
t = split(2.5, 1.3); o, moves = strips.closed(t); assert not moves, "paving beside a real lawn is not a strip"
t = split(1.2, 9); o, moves = strips.closed(t); assert not moves, "a planted strip in front of a car park is gone"
t = dict(road=box(0, 0, 60, 8), paved=box(0, 8, 60, 9.3), grass=box(0, 9.3, 60, 20)); o, moves = strips.closed(t); assert not moves, "the unmapped walk between a street and a park is gone"
t = dict(sidewalk=box(0, 0, 60, 2), path=box(0, 2, 60, 2.4), sand=box(0, 2.4, 60, 9)); o, moves = strips.closed(t); same_ground(t, o); assert o["path"].area < .5, "a sliver of path is left beside the sidewalk that lies over it"
t = dict(path=box(0, 2, 60, 2.7), grass=shapely.union(box(0, 0, 60, 2), box(0, 2.7, 60, 9))); o, moves = strips.closed(t); assert not moves, "a narrow trail through a lawn is gone"

# A pocket beside a cycleway and a bank. Only the short gap at its left has the same returns as paving.
wall = shapely.LineString([(10, 32), (120, 32)])
band = wall.buffer(.23, cap_style="flat"); cycle = box(10, 36, 120, 39)
empty = shapely.Polygon()
def bank_to(end):
    bank = shapely.Polygon([(12, 32.23), (12, 35), (12, 36), (14, 36), (14, 35), (16, 35), (16, 36), (end, 36), (end, 35), (end, 32.23)])
    plain = shapely.union_all([box(10, 32.23, 12, 36), box(14, 35, 16, 36), box(end, 32.23, 120, 36)])
    return bank, plain
bank, plain = bank_to(18)
scan = np.full((80, 240), 140, np.uint8)
scan[70:72, 24:32] = 100
echo = strips.echoes(scan, 0, 0, .5)
def cuts(p=bank, q=plain, bike=cycle, base=band, trees=()):
    return strips.by_wall(p, q, bike, base, [wall], echo, trees)
((original, strip),) = cuts()
assert original.equals(bank) and strip.equals(box(12, 35, 14, 36)), "paved the planted end or missed the join"
assert not cuts(q=box(14, 35, 16, 36)), "a bank clipped at the sides"
assert not cuts(bike=empty) and not cuts(base=empty)
assert not cuts(q=plain.union(box(14, 36, 16, 40))), "connected paving"
assert not cuts(trees=STRtree([Point(13, 35.5)])), "street tree paved over"
assert not cuts(trees=strips.street_trees([], np.array([[13, 35.5, 6, 0, 2]]))), "unlisted park tree paved over"
scan[70, 25] = 0
assert not cuts(), "missing returns"
scan[70, 25] = 100
long = box(12, 32.23, 108, 36); pocket = box(59, 35.3, 61, 36)
ends = shapely.union_all([box(10, 32.23, 12, 36), box(108, 32.23, 120, 36)])
scan[70:72, :] = 100
assert not cuts(long.difference(pocket), ends.union(pocket)), "one small pocket set the width for a whole bank"
scan[70:72, 32:] = 140

# Two small notches in a long bank. Even clean paving returns between them do not justify a long cut.
def between(gap=4, depth=1, contrast=15, clearance=3):
    y = 36 - depth; h = y - clearance
    edge = shapely.LineString([(10, h), (120, h)])
    a, b = 30, 30 + gap
    pockets = box(a - 2, y, a, 36).union(box(b, y, b + 2, 36))
    land = box(12, h + .23, 108, 36).difference(pockets)
    plain = shapely.union_all([pockets, box(10, h + .23, 12, 36), box(108, h + .23, 120, 36)])
    m = np.full_like(scan, 100 + contrast); m[round(2 * y):72, :] = 100
    return strips.by_wall(land, plain, cycle, edge.buffer(.23), [edge], strips.echoes(m, 0, 0, .5), ())

assert between() and between(depth=1.6) and between(clearance=1.6)
assert not between(gap=65) and not between(gap=4.01), "joined distant pockets"
assert not between(depth=1.61), "followed the edge too far"
assert not between(contrast=14), "too little contrast between the two surfaces"
assert not between(clearance=1.59), "left too little bank above the wall"

# Recut across the grid without moving the cycleway or the wall.
ground = import_module("05_ground")
grass, paving, bike, base = (ground.MAT[k] for k in ("grass", "paved", "bike", "band"))
_, _, _, tris = ground.cut_tile((0, 0, [(grass, bank), (paving, plain), (bike, cycle), (base, band)]))
assert ground.quay_banks(0, 0, tris, [wall], None) is tris
fixed = ground.quay_banks(0, 0, tris, [wall], (echo, ()))
def shape(k):
    v, i = fixed[k]
    return shapely.union_all(shapely.polygons(v[i] / 100))
assert shape(grass).equals(bank.difference(strip))
assert shape(paving).equals(plain.union(strip))
assert fixed[bike] is tris[bike] and fixed[base] is tris[base]
assert ground.quay_banks(0, 0, fixed, [wall], (echo, ())) is fixed
# Only an empty bench pad over one known surface can go. A curb uses the very same concrete.
from benches import slab_at
slab = ground.MAT["slab"]
seats = [(x, 6, 0) for x in (4, 8, 12, 16, 20, 24)]
pads = [slab_at(*q) for q in seats]
curb = box(30, 7, 35, 7.4)
plain = dict(grass=box(0, 0, 20, 12), paved=box(20, 0, 40, 12))
props = np.array([[29, 8.2, 6, 0], [128, 12, 6, 0], [43, 16, 6, 0], [1, 4, 6, 0]])
unused = ground.empty_pads([*seats, (32, 7, 0)], props, plain, shapely.union_all(pads))
_, _, _, tris = ground.cut_tile((0, 0, [(slab, shapely.union_all([*pads, curb])), (bike, cycle)]))
fixed = ground.restore_pads(0, 0, tris, unused)
assert not ground.empty_pads(seats[:1], np.array([[0, 6.4, 6, 0]]), plain, pads[0]), "a moved bench may still use it"
assert shape(grass).equals(pads[0]) and shape(paving).equals(pads[-1])
assert shape(slab).equals(shapely.union_all([*pads[1:-1], curb]))
assert fixed[bike] is tris[bike]
assert ground.restore_pads(0, 0, fixed, unused) is fixed

# A guessed row of parking bays crossed two mapped walks. Only the one
# with a bench gets its paving back, through both a full and a cut cell.
from types import SimpleNamespace
lane = ground.MAT["alley"]; carpark = box(0, 0, 14, 8); other = box(1, 1, 12, 2); walk = box(1, 5, 12, 7)
layers = SimpleNamespace(lay=[("alley", walk.union(other), ("path",)), ("alley", carpark, ("paved",))])
walks = ground.parking_walks(layers, np.array([[29, 6, 6, 0], [1, 6, 1.5, 0]]))
assert walks.equals(walk)
_, _, cells, tris = ground.cut_tile((0, 0, [(lane, carpark), (bike, box(14, 0, 15, 8))]))
assert cells[0, 0] == lane
cc, fixed = ground.repave(0, 0, cells, tris, walks)
assert cc[0, 0] == 255 and fixed[bike] is tris[bike] and shape(paving).equals(walk)
assert shape(lane).equals(carpark.difference(walk)) and shape(lane).covers(other)
assert sum(shapely.area(shapely.polygons(v[t] / 100)).sum() for v, t in (fixed[lane], fixed[paving])) == carpark.area
assert ground.repave(400, 0, cells, tris, walks)[1] is tris

# scraps of paving that touch nothing of their own kind
def lawn(*cut, w=60): return box(0, 0, w, 20).difference(shapely.union_all(cut))
walk = box(0, 8, 60, 10); blob = Point(30, 10).buffer(1.2).difference(walk); t = dict(sidewalk=walk, alley=blob, grass=lawn(walk, blob)); (o,), moves = strips.crumbs([t]); same_ground(t, o); assert not o["alley"].area and [m[:2] for m in moves] == [("alley", "grass")], "a blob of asphalt lies beside a walk"
t = dict(road=box(0, 0, 60, 8), alley=box(20, 8, 24, 8.4), sidewalk=box(0, 8.4, 60, 11), grass=shapely.union(box(0, 8, 20, 8.4), box(24, 8, 60, 8.4))); (o,), moves = strips.crumbs([t]); same_ground(t, o); assert o["sidewalk"].contains(Point(22, 8.2)) and abs(o["road"].area - 480) < .01, "a splinter of a driveway lies between street and walk"
t = dict(road=box(0, 0, 60, 8), alley=box(20, 8, 23.6, 10), sidewalk=box(0, 10, 60, 12), grass=shapely.union(box(0, 8, 20, 10), box(23.6, 8, 60, 10))); (o,), moves = strips.crumbs([t]); assert not moves, "the driveway between street and walk is gone"
t = dict(road=lawn(Point(30, 10).buffer(.9)), sidewalk=Point(30, 10).buffer(.9)); (o,), moves = strips.crumbs([t]); assert not moves, "an island in the street is gone"
a, b = dict(alley=box(0, 0, 60, 4), grass=box(0, 4, 60, 20)), dict(alley=box(60, 0, 61, 4), grass=shapely.union(box(61, 0, 120, 4), box(60, 4, 120, 20))); (o, q), moves = strips.crumbs([a, b]); assert not moves, "the end of a lane beyond the side of a tile is gone"
a, b = dict(paved=box(59, 5, 60, 6), grass=lawn(box(59, 5, 60, 6))), dict(paved=box(60, 5, 61, 6), sidewalk=box(61, 0, 63, 20), grass=box(60, 0, 61, 20).difference(box(60, 5, 61, 6))); l, moves = strips.crumbs([a, b]); [same_ground(*x) for x in zip((a, b), l)]; assert not any(x["paved"].area for x in l) and len({m[1] for m in moves}) == 1, "one half of a scrap at the side of a tile became something else"
t = dict(alley=box(0, 0, 60, 4), path=box(20, 4, 21, 5), grass=shapely.union(box(0, 4, 20, 20), box(21, 4, 60, 20)).union(box(20, 5, 21, 20))); p = t["path"]; f = strips.everywhere(t, [("path", "alley", p), ("alley", "grass", p)]); same_ground(t, f); assert f["grass"].contains(Point(20.5, 4.5)) and abs(f["alley"].area - 240) < .01, "a piece that was moved twice lies in both places"
w = shapely.union(box(0, 5, 60, 7), box(0, 9, 60, 11)); t = dict(sidewalk=w, path=box(20, 7, 21.5, 9), grass=lawn(w, box(20, 7, 21.5, 9))); (o,), moves = strips.crumbs([t]); assert not moves, "the path between two sidewalks is gone"
w = shapely.union(w, box(56, 5, 60, 11)); t = dict(sidewalk=w, path=box(20, 7, 21.5, 9), grass=lawn(w, box(20, 7, 21.5, 9))); (o,), moves = strips.crumbs([t]); assert not moves, "the path between two sidewalks that meet round the corner is gone"
print("strips ok")
