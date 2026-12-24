# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Paving beside a raised bed lies as the scan has it, and never gets steeper than it was. Run: python tests/floors_test.py"""
import sys
from pathlib import Path
import numpy as np, scipy.ndimage as ndi
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "pipeline"))
import floors

n = 60; true = np.full((n, n), 3., np.float32); true[:, 40:] = 4.2                                # a walk at 3 m beside a bed that is 1.2 m higher
grid = ndi.gaussian_filter(true, 4); walk = np.zeros((n, n), bool); walk[:, 10:39] = True; z = np.where(walk, true, np.nan); free = np.ones((n, n), np.float32)
new = floors.mend(z, grid, walk, free); after = np.where(np.isfinite(new), new, grid)
assert np.abs(grid - true)[20:40, 34:37].max() > .2, "the grid bulges beside the bed"
assert np.abs(after - true)[20:40, 34:37].max() < np.abs(grid - true)[20:40, 34:37].max() * .6, "the paving lies lower now"
assert np.abs(after - grid)[:, :20].max() < .01, "level paving further away stays as it is"
roof = np.where(walk, true + 5, np.nan); assert not np.isfinite(floors.mend(roof, grid, walk, free)).any(), "a roof above the walk is no paving"
stairs = np.where(walk, 3 + np.clip(np.arange(n)[:, None] - 28, 0, 3) * .5, np.nan); flat = np.full((n, n), 3.75, np.float32)
assert not np.isfinite(floors.mend(stairs, flat, walk, free)).any(), "stairs in the scan must not make a smooth walk steep"
print("floors: ok")
