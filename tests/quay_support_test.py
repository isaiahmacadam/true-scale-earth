# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Run: python3 tests/quay_support_test.py. A canopy is no quay and a terrace stops at the lower path."""
import importlib, pathlib, sys
from unittest.mock import patch
import numpy as np

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1] / "pipeline"))
terrain = importlib.import_module("03_terrain")


def shore(height, approach, house=False):
    v = np.full((60, 48), 3., np.float32); sea = np.zeros_like(v, bool); sea[:, :8] = True
    inside = np.zeros_like(sea); top = v.copy()
    v[25:35, 8:16] = 2.; top[25:35, 8:16] = height
    top[25:35, 16:22] = approach; v[25:35, 16:22] = approach; inside[25:35, 16:22] = house
    dsm = top.repeat(2, 0).repeat(2, 1)
    with patch.multiple(terrain, H=120, W=96), patch.object(terrain.edges, "banks", return_value=np.zeros_like(sea)), patch.object(terrain.bluffs, "cells", return_value=np.zeros_like(sea)):
        return terrain.quays(v, dsm, inside, sea, np.ones_like(sea))[0]


assert abs(shore(3., 3.)[30, 11] - 3.) < .001, "the ground under a real deck fell to the water"
assert abs(shore(4., 4.)[30, 11] - 4.) < .001, "the same level continues onto raised paving"
assert shore(4., 3.)[30, 11] == 2., "a flat canopy borrowed the even paving a metre below"
assert shore(4., 4., True)[30, 11] == 2., "a roof on the building behind the quay counted as paving"


def terrace(height, mapped=True):
    """A raised terrace beside a separately scanned, level path at 3.1."""
    v = np.full((64, 64), 3.1, np.float32); v[:, 24:] = height
    sea = np.zeros_like(v, bool); sea[:, :10] = True
    top = v.copy(); top[8:56, 20:24] = height; top[29:32, 15:20] = 9.     # branches across the path
    top[40:42, 15:19] = height     # a narrow landing, too thin to be classified as a deck
    walks = np.zeros_like(sea); walks[:, 15:20] = mapped
    with patch.multiple(terrain, H=128, W=128), patch.object(terrain.edges, "banks", return_value=np.zeros_like(sea)), patch.object(terrain.bluffs, "cells", return_value=np.zeros_like(sea)):
        fixed, lower = terrain.quays(v, top.repeat(2, 0).repeat(2, 1), np.zeros_like(sea), sea, walks)
        assert abs(fixed[30, 22] - height) < .01, "cut into the measured terrace"
        assert not lower[40, 17], "the surface scan agrees with the upper landing here"
        return terrain.edges.brink(fixed, sea, np.ones_like(sea), np.zeros_like(sea), lower=lower)


fixed, lost = terrace(4.4)
assert not lost[30, 17], "the second pass filled the lower path back in"
assert abs(fixed[30, 17] - 3.1) < .05, fixed[30, 17]
assert abs(terrace(4.4, False)[0][30, 17] - 4.4) < .05, "changed ground without a mapped way"
assert abs(terrace(5.1)[0][30, 17] - 5.1) < .05, "cut the edge off a high terrace"
