# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Run python tests/footbridge_landing_test.py. Mark the landing without changing the railing alongside it."""
import pathlib, sys
from shapely import LineString, box
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1] / "pipeline"))
from spans import landings

edge = LineString([(0, 0), (10, 0)])
path = box(3, -1, 7, 1)
for kind in (0, 4, 11):
    parts = landings([(edge, kind)], path)
    assert [(l.length, k) for l, k in parts] == [(4, kind | 64), (3, kind), (3, kind)]
    assert landings([(edge, kind)], box(0, 1, 10, 2)) == [(edge, kind)]
assert landings([(edge, 2)], path) == [(edge, 2)]
