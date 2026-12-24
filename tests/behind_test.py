# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""python tests/behind_test.py: step 19 puts no door behind a wall that stands right before the house."""
import importlib, sys
from pathlib import Path
import numpy as np
from shapely import STRtree
from shapely.geometry import LineString
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "pipeline"))
behind = importlib.import_module("19_street").behind

# a house wall of 20 m along x, its street to the south
a, d, o = np.array([0., 0.]), np.array([1., 0.]), np.array([0., -1.]); say = lambda *l: behind(STRtree([LineString(q) for q in l]), a, d, 20., o)
assert say([(5, -1), (9, -1)]) == [(4.7, 9.3)], "a wall along the house"
(u, v), = say([(12, 0), (12, -8)]); assert abs(u - 11.7) < .01 and abs(v - 12.3) < .01, "one that runs into it"
assert not say([(5, -2), (9, -2)]) and not say([(5, 1), (9, 1)]) and not say([(-6, -1), (-2, -1)]), "one further off, inside the house or beside it"
print("behind: ok")
