# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Run: python3 tests/rock_apron_test.py. An exposed bank beside a deck at Olympic Village."""
import pathlib, sys, tempfile
from unittest.mock import patch
import numpy as np

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1] / "pipeline"))
import overhead

# Two metres of raised rock ending at the submerged rim. The low-tide scan
# sees rock at 1.2 m and .8 m in front of the deck, gravel below, then water.
h = np.zeros((25, 25), np.uint16); h[8:10, 5:21] = 445; h[10:12, 5:21] = 25
cap = np.full(h.shape, 99.); cap[8, 5:12] = 3.6; cap[8, 6] = .9
raw = np.full((48, 48), np.nan); wet = np.zeros(raw.shape, bool)
for j, z in [(8, 1.2), (9, .8), (10, .2)]: raw[2 * j - 1:2 * j + 1] = z
# One water return is fine. Two dry samples are too few.
wet[17, 13] = True; wet[17, 15:17] = True
raw[17:19, 17:19] = 3.9                     # the deck itself
raw[17:19, 23:25] = np.nan                  # no scan
h[9, 10] |= 2048; h[9, 11] |= 1024          # under the land, and sand
with tempfile.TemporaryDirectory() as name, patch.object(overhead, "CACHE", pathlib.Path(name)), patch.object(overhead, "caps", return_value=cap):
    np.save(overhead.CACHE / "dsm_raw.npy", raw); np.save(overhead.CACHE / "wet.npy", wet)
    out = overhead.rock(h, 1024, 2048)
assert list(out[8:12, 7]) == [220, 180, 120, 25], out[8:12, 7]
assert out[8, 6] == 190                   # existing deck clearance still wins
assert np.array_equal(out[9, 8:13], h[9, 8:13])
assert np.array_equal(out[:, 17:], h[:, 17:])
assert h[9, 7] == 445
