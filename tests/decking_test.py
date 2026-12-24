# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Run: python3 tests/decking_test.py. On a bridge the roadway ends where the track for bikes begins, the sidewalk lies beside it, and lanes that nobody counted follow from the room."""
import sys, pathlib; sys.path[:0] = [str(pathlib.Path(__file__).resolve().parents[1] / "pipeline")]
import numpy as np, shapely
from shapely.geometry import LineString, Point, box
import decking, lanes

line = lambda y, a=0, b=100: LineString([(a, y), (b, y)])
road = dict(g=line(0), cls="primary", name="Test Bridge", ow=True, link=False, tags={}, hw=[4., 10.])
bike, foot = dict(g=line(-6.2), cls="cycleway", ow=False), dict(g=line(-9), cls="footway")
decking.widths([road], [bike, foot])
assert road["nf"] == 2 and road["wl"] == 4, "two lanes fit between the edge and the track"
assert abs(road["wr"] - (6.2 - decking.BOTH - decking.GAP)) < .01, "the roadway ends before the track"
road["lay"] = {}; deck = box(0, -10, 100, 4); track, walk, edges = decking.split(deck, [bike, foot], [road])
assert track.contains(Point(50, -6.2)) and walk.contains(Point(50, -9)) and not track.intersects(line(0)) and not walk.intersects(line(0))
assert track.intersection(walk).area < .01 and deck.contains(track.union(walk).buffer(-.01)), "each has its own place on the deck"
assert not walk.contains(Point(50, -4.1)), "no sidewalk between the cars and the track"
assert edges and all(k == decking.CURB for k, _ in edges), "a curb where nobody listed a barrier"
decking.told = lambda: {"Test Bridge": ["road"]}; edges = decking.split(deck, [bike, foot], [road])[2]
wall = [g for k, g in edges if k == decking.BARRIER]; assert wall and max(g.length for g in wall) > 80 and all(g.distance(Point(0, 0)) > 3 for g in wall), "the barrier runs along the roadway and leaves its ends open"
assert decking.split(box(0, -10, 100, -8), [foot], [road])[0].is_empty, "a bridge for walkers alone stays as it is"
wide = dict(road, tags={"lanes": "6"}, hw=[4., 4.]); decking.widths([wide], [foot]); assert wide["nf"] == 2, "no more lanes than fit"
track, walk, _ = decking.split(box(0, -10, 104, 4), [bike, foot], [road]); assert not walk.contains(Point(102, 0)) and track.contains(Point(102, -6.2)) and walk.contains(Point(102, -9)), "lanes, track and sidewalk go on to the end of the deck, past the end of their lines"
# the sidewalk keeps one width where the roadway beside it gets narrower: the room that is left belongs to the cars
narrow = dict(road, g=line(0), wr=2.); walk = decking.split(box(0, -10, 100, 4), [foot], [narrow])[1]; wide_ = [walk.intersection(shapely.LineString([(x, -10), (x, 4)])).length for x in (20, 50, 80)]; assert max(wide_) - min(wide_) < .05 and max(wide_) < 4, wide_
# a crosswalk is painted on the roadway: no raised sidewalk across the lanes or the track, and the barrier is open there
zebra = dict(g=LineString([(50, -9), (50, 4)]), cls="footway"); track, walk, edges = decking.split(box(0, -10, 100, 4), [bike, foot, zebra], [road]); wall = [g for k, g in edges if k == decking.BARRIER]
assert not walk.intersects(LineString([(50, -3), (50, 4)])) and track.contains(Point(50, -6.2)), "no sidewalk across the lanes"
assert wall and all(g.distance(Point(50, -4.5)) > 1 for g in wall) and any(g.distance(Point(50, -4.5)) < 4 for g in wall), "the barrier opens for the crosswalk"
# the lines of a street run on past the end of its bridge: cut there, never lost. An arrow is whole or gone
deck, ends = box(0, -5, 60, 5), box(-6, -5, 0, 5); two = lambda k, y, a, b: (k, [[a, y], [b, y]])
got = decking.painted([two(16 + lanes.WHITE, -4, -3, 63), two(16 + lanes.YDASH, 0, -3, 40), two(lanes.WHITE, 9, 0, 10), two(16 + lanes.STOP, 2, 58, 63)], deck, ends); long_ = lambda kind, y: sum(LineString(c).length for k, c in got if k == kind and c[0][1] == y)
assert abs(long_(16 + lanes.WHITE, -4) - 60) < .5 and abs(long_(lanes.WHITE, -4) - 3) < .3 and abs(long_(16 + lanes.YDASH, 0) - 40) < .5, "the line lies on the whole bridge, and on the ground before it"
assert (lanes.WHITE, [[0, 9], [10, 9]]) in got and not any(k in (lanes.STOP, 16 + lanes.STOP) for k, _ in got)
slit = deck.difference(box(20, 1.9, 50, 2.1)); got = decking.painted([two(16 + lanes.WHITE, 2.2, 1, 59)], slit, ends); assert got and not any(LineString(c).distance(box(20, 1.9, 50, 2.1)) < .3 for _, c in got), "no line along the foot of a wall"
# a sidewalk that nobody mapped: brighter than the asphalt and a hand higher, from 6 m left of the middle line on. A deck without one stays without
cells = np.meshgrid((np.arange(400) + .5) / 2 - 50, (np.arange(120) + .5) / 2 - 30); beside = cells[1] > 6; noise = np.random.default_rng(3); raw = 9 + .1 * beside + noise.normal(0, .02, beside.shape); shine = np.where(beside, 150, 80) + noise.normal(0, 5, beside.shape)
at = lambda a, x, y: a[np.clip(((np.asarray(y) + 30) * 2).astype(int), 0, 119), np.clip(((np.asarray(x) + 50) * 2).astype(int), 0, 399)]; bridge = dict(g=line(0), hw=[9.5, 9.5], z=np.full(34, 9.))
(side, wide_, a, b), = decking.curbs(bridge, at, shine, raw); assert side == 1 and abs(wide_ - 6) < .6 and a < 12 and b > 88, (side, wide_, a, b)
new, = decking.unmapped(bridge, [line(-8)], at, shine, raw); assert abs(new.centroid.y - 7.5) < .7 and new.length > 80; assert not decking.unmapped(bridge, [line(7.4, -10, 110)], at, shine, raw), "that one is mapped already"
assert not decking.curbs(bridge, at, np.full_like(shine, 80), raw) and not decking.curbs(bridge, at, shine, raw * 0 + 9), "one sign alone is not enough"
# what lies outside of a sidewalk is no roadway, though it is as wide as a lane
far = dict(road, g=line(0), hw=[4., 4.], wl=4, wr=4); walk = decking.split(box(0, -12, 100, 4), [dict(g=line(-5.7), cls="footway")], [far])[1]; assert walk.contains(Point(50, -10)) and not walk.intersects(line(0)), "the outer edge belongs to those on foot"
# a track that goes straight on over the end of the bridge keeps its curb up to there, one that begins on the bridge has an opening
first = lambda past: min((q[0] for k, g in decking.split(box(0, -10, 100, 4), [dict(g=line(-6.3, 6, 100), cls="cycleway", w=1.5, past=past)], [road])[2] for q in g.coords), default=99); assert first([6, 0]) < 1.5 and first([0, 0]) > 8, (first([6, 0]), first([0, 0]))
print("decking ok")
