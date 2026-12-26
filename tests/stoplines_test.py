# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""The traffic knows where its stop line is painted: on its own side of the street, across its lane, and the one next to the junction"""
import sys
from pathlib import Path
import numpy as np
sys.path.insert(0, str(Path(__file__).parent.parent / "pipeline"))
import stoplines

# a street of 100 m to the east with a bend of 10 m to the north at its end, one lane each way, 3 m wide
U = stoplines.UNIT; net = dict(pts=np.array([0, 0, 500, 0, 500, 50]), rec=np.array([0, 1, 350, 350, 1, 150, 1, 150, 300, 50, 0, 3])); far = lambda *m: (stoplines.find(net, .2, np.array(m, float).reshape(-1, 4))[0] * U).round(1).tolist()
assert far() == [0, 0]
assert far([90, -.3, 90, -3]) == [20, 0]                    # the right side of the way there: 10 m along, and 10 m round the corner
assert far([12, .3, 12, 3]) == [0, 12]                      # the other side belongs to the way back
assert far([90, -.3, 90, -3], [70, -.3, 70, -3]) == [20, 0]  # the last one counts
assert far([60, -1.5, 80, -1.5]) == [0, 0]                  # a line along the street is none
assert far([20, -.3, 20, -3]) == [0, 0]                     # too far from the end: it belongs to a junction before
net["rec"][10] = 1; assert far([12, .3, 12, 3]) == [0, 0]   # nobody drives back on a one-way street

d = dict(markn=np.array([2, 3, 2]), markk=np.array([6, 0, 22]), mark=np.array([0, 0, 0, 150, 5, 5, 6, 6, 7, 7, 500, 500, 650, 500])); assert stoplines.lines(d, 400, 800).tolist() == [[400, 800, 400, 803], [410, 810, 413, 810]]
# The short green blocks across a cycleway carry the same low bits, on a road or a bridge.
for k in (38, 54):
    assert not len(stoplines.lines(dict(markn=np.array([2]), markk=np.array([k], np.uint8), mark=np.array([0, 0, 0, 150])), 0, 0))

# At the outside of a bend the paint crosses the gap between the two offset straight pieces.
bend = dict(pts=np.array([0, 0, 100, 0, 200, 50]), rec=np.array([0, 1, 500, 0, 1, 300, 0, 0, 300, 50, 1, 3]))
paint = np.array([[20.6, -1, 20.6, -4]])
assert stoplines.find(bend, .2, paint).tolist() == [[round(np.hypot(20, 10) / U), 0]]
assert not stoplines.find(bend, .2, paint + [0, 6, 0, 6]).any()
print("ok")
