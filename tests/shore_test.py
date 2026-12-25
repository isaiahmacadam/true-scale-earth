# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Run: python3 tests/shore_test.py. A slope of rock below a quay wall goes under the water before it ends, and nothing changes elsewhere."""
import sys, pathlib; sys.path[:0] = [str(pathlib.Path(__file__).resolve().parents[1] / "pipeline")]
import numpy as np
from shore import runout, slopes

SEA = .35; n = 40; x = np.arange(n); land = np.zeros((n, n), bool); land[:, :10] = True
z = np.where((x > 9) & (x < 16 + np.arange(n)[:, None] % 3), 2.2 - .25 * (x - 9), 0).astype(np.float32); have = np.broadcast_to((x > 9), (n, n)) & (z > 0)      # its outer edge is ragged, and dry
on = slopes(have, z, land, np.zeros_like(land)); assert on.sum() > 100, "the slope is not found"
near = np.zeros_like(land); near[:, 8:26] = True; full, new = runout(have, z, land, near)
edge = full & ~np.pad(full, 1)[1:-1, 2:]; assert (z[have & ~np.pad(have, 1)[1:-1, 2:]] > SEA).any() and (new[edge] < SEA).all(), "the slope ends in the air"
assert np.array_equal(new[have], z[have]) and not full[land].any(), "what the scan saw has moved"
assert np.array_equal(runout(have, z, land, np.zeros_like(land))[0], have), "it also grew away from the slopes"
print("shore ok")
