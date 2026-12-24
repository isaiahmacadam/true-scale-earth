# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Trees end below bridges and walkways, and rock keeps clear of the ramps in walks.json. usage: python tests/overhead_test.py"""
import json, sys
from pathlib import Path
import numpy as np
sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "pipeline"))
import overhead
from common import OX, OY, X0, Y0

E = 100 + X0 - OX, 100 + Y0 - OY
class Here:                                     # a ramp 20 m long and 2 m wide that falls from 4 m to 1 m, east of a corner of the map
    def exists(self): return True
    def read_text(self): x, y = E; a, b, c, d = [x, y, 4], [x + 20, y, 1], [x + 20, y + 2, 1], [x, y + 2, 4]; return json.dumps([[a, b, c], [a, c, d]])
class Folder:
    def __truediv__(self, name): return Here()
overhead.CACHE = Folder(); z = overhead.lowest(); at = lambda u, v: z[100 + v, 100 + u]
assert abs(overhead.lowest(0)[101, 110] - 2.5) < .1, "the height halfway along the ramp"
assert at(10, 4) < 2.5 and at(10, -2) < 2.5, "two metres beside the ramp count"
assert at(10, 7) == overhead.NONE and at(30, 1) == overhead.NONE, "further off nothing is in the way"
T = np.array([[E[0] + 300, E[1] + 300, 20, 0], [E[0] + 310, E[1] + 300, 20, 0], [E[0] + 320, E[1] + 300, 20, 0], [E[0] + 330, E[1] + 300, 6, 0]], float)
h = overhead.trees(T, lambda x, y: np.array([10, 3, np.nan, 10.]), lambda x, y: np.zeros(4)); assert list(h) == [9, 0, 20, 6], h
x, y = E; assert overhead.boats([[x + 18, y + 1, 0, 8, 3], [x + 18, y + 12, 0, 8, 3]], .35) == [[x + 18, y + 12, 0, 8, 3]], "a boat lies beside the ramp, not in it"
print("ok")
