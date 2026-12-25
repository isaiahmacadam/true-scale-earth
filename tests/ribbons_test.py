# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Run: python3 tests/ribbons_test.py. Two bike paths a step apart become one, two that lie apart stay two, and a verge stays a verge."""
import sys, pathlib; sys.path[:0] = [str(pathlib.Path(__file__).resolve().parents[1] / "pipeline")]
from shapely import LineString, Point, Polygon, box
from ribbons import as_one, straight_ends

none = Polygon(); strip = lambda y, w=3: box(0, y, 50, y + w)
bike, path, m2 = as_one(strip(0).union(strip(3.9)), none, none, none); assert bike.covers(box(1, 0, 49, 6.9)) and path.is_empty and 40 < m2 < 47, "a ribbon stays between the two directions"
assert as_one(strip(0).union(strip(5)), none, none, none)[2] == 0, "two paths with a lawn between them became one"
bike, path, m2 = as_one(strip(0), strip(3.8, 2), none, none); assert path.intersects(Point(25, 3.4)) and not bike.intersects(Point(25, 3.4)), "a ribbon stays beside the walk"
assert as_one(strip(0), none, none, strip(3.8))[2] == 0, "the verge along a street is paved"
fork = LineString([(0, 0), (50, 0)]).buffer(1.5).union(LineString([(0, 0), (50, 20)]).buffer(1.5)); one = as_one(fork, none, none, none)[0]
assert one.area > fork.area and not one.covers(Point(40, 8)), "the wedge at a fork"
line, other = LineString([(0, 0), (20, 0)]), LineString([(0, -9), (0, 9)]); area = straight_ends([dict(g=line, w=1.5)], [line, other])
assert area.intersects(Point(-1, 0)) and not area.intersects(Point(20.2, 0)) and area.covers(Point(19.9, 1.4)), "a dead end is round, or a junction is cut"
print("ribbons ok")
