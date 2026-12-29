# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""A contour across a bridge follows the bank. The abutment itself has a straight front."""
import sys, pathlib
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1] / "pipeline"))
import shapely as s
import abutments

# The two old faces on Ravine Bridge in along / across coordinates.
deck = s.box(-12, -4.93, 21, 3.56)
a = s.LineString([(3.83, -4.62), (2.74, -4.11), (2.25, -2.09), (4.45, -.69), (9.16, -.46), (9.19, 3.25)])
b = s.LineString([(-5.18, 3.30), (-4.72, 3.02), (-3.06, -.84), (-4.60, -4.61)])
trail = s.LineString([(1, -4), (-1, 4)])
for old in (a, b):
    line, = abutments.fronts([old], deck, [trail], [(1, -4, 2.7)])
    assert len(line.coords) == 2 and line.length > 8.4
    assert line.distance(trail) > 2.2
    assert max(s.Point(q).distance(deck.boundary) for q in line.coords) < .01

# On a fork, the chord might cut off a second way through underneath.
cross = s.LineString([(5, -2), (6, -2)])
assert abutments.fronts([a], deck, [cross], []) == [a]
assert abutments.fronts([a], deck, [], [(6.5, -.7, 2)]) == [a]
assert abutments.fronts([a], deck.difference(s.box(5, -3, 7, 4)), [], []) == [a]
