# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Run: python3 tests/setback_test.py. The walk begins at the top of a slope of stones, at the water where a wall stands, and a railing changes nothing."""
import sys, pathlib; sys.path[:0] = [str(pathlib.Path(__file__).resolve().parents[1] / "pipeline")]
import numpy as np
from setback import edge

off = np.arange(-1, 13.1, .5); rows = lambda z: np.repeat(np.asarray(z, float)[None], 60, 0)
slope = rows(np.interp(off, [0, 4, 13], [.6, 2.8, 3.1])); far, _ = edge(slope, slope, off); assert np.all(np.abs(far - 4) < .8), f"the top of the slope is at {far[30]:.1f} m, not 4"
wall = rows(np.where(off < 0, .2, 3.1)); bump = wall + np.where(off == 0, 1., 0); far, _ = edge(wall, bump, off); assert np.all(far < .6), "a wall with a railing became a slope"
low = rows(np.interp(off, [-.5, 0, 5, 9, 13], [.3, 2., 2.05, 3.1, 3.6])); far, _ = edge(low, low, off); assert np.all(far < .6), "a low walk below a lawn became a slope"
trees = slope.copy(); trees[20:24] = 12; far, _ = edge(slope, trees, off); assert np.all(np.abs(far - 4) < 1), "a tree moved the edge"
wide = np.arange(-1, 24.1, .5); bank_ = rows(np.interp(wide, [0, 15, 24], [.6, 3.4, 3.7])); far, _ = edge(bank_, bank_, wide, reach=20); assert np.all(np.abs(far - 15) < 1.2), "a long natural slope is not followed to its top"; far, _ = edge(bank_, bank_, wide); assert np.all(far == 0), "a slope longer than its reach is used"
print("setback ok")
