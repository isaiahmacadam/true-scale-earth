# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""A path beside the water levels the land, not the bed of the sea: python tests/bed_test.py"""
import sys, pathlib; sys.path[:0] = [str(pathlib.Path(__file__).resolve().parents[1] / "pipeline")]
import numpy as np
import camber, seams

low = np.full((30, 30), 3., np.float32); low[:, 16:] = -.85; y = np.arange(2, 28.); c = np.column_stack([np.full(len(y), 14.), y]); rows = [(c, np.full(len(y), 3.2), np.ones(len(y)), 0)]
r = camber.drawn(low, rows, 0, 0, -.8); assert (r[:, 16:] == low[:, 16:]).all() and r[14, 13] > 3.1, "the path lies level, the bed stays"
assert (camber.drawn(low, rows, 0, 0)[14, 16:] > low[14, 16:] + .1).any(), "without the limit the bed beside the path came up"
h = np.full((31, 31), 260 + 2048, np.uint16); assert (seams.sink(h, r)[5:25, 17] >= 240 + 2048).all(), "so the rock below the edge of the land keeps its height"
print("bed ok")
