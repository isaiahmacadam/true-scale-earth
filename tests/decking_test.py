# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Run: python3 tests/decking_test.py. On a bridge the roadway ends where the track for bikes begins, the sidewalk lies beside it, and lanes that nobody counted follow from the room."""
import sys, pathlib; sys.path[:0] = [str(pathlib.Path(__file__).resolve().parents[1] / "pipeline")]
from shapely.geometry import LineString, Point, box
import decking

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
print("decking ok")
