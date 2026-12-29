# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Run python tests/quay_trees_test.py. A walk may swing inland around a building."""
import pathlib, sys
import numpy as np
from shapely import LineString, Polygon, box
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1] / "pipeline"))
from paving import Paving


def trace(trees):
    p = object.__new__(Paving)
    p.quays = [(LineString([(0, 0), (40, .5)]), 4, 1, Polygon(), "walk")]
    p.lines = []
    p.dry = box(-10, -1, 50, 22)
    p.road = Polygon()
    p.b = box(12, -1, 28, 8)
    p.path = box(0, 9, 40, 15)
    p.trace([], np.array(trees))
    return LineString(p.lines[0]["line"])


plain = trace([])
tree = plain.interpolate(plain.length / 2)
assert tree.y > 6.5
around = trace([tree.coords[0]])
assert around.distance(tree) > 1.15
assert around.coords[0] == plain.coords[0] and around.coords[-1] == plain.coords[-1]
assert plain.equals_exact(trace([(20, 21)]), 0)
