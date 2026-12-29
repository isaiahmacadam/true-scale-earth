# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Run: python3 tests/promenade_bank_test.py. The walk stays level, the bank falls towards the water."""
import pathlib, sys
from unittest.mock import patch
import numpy as np
from shapely import LineString, box

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1] / "pipeline"))
import promenade as p

# English Bay in section. The walk is 7 m inland. Beyond the bank the
# walk continues along a wall at the same distance from the water.
for side, flag in [(1, 64), (-1, 128)]:
    sea = box(-10, 7 * side, 80, 20 * side)
    bank = box(20, 5 * side, 50, 8 * side)
    with (patch.dict(p.shore.SPEC, bike=["Seawall"]), patch.object(p.shore, "natural", return_value=bank),
          patch.object(p, "ways", return_value=(LineString(), LineString([(0, 0), (70, 0)]))),
          patch.object(p, "level_of", lambda c, read: np.full(len(c), 4.1))):
        rows = p.profile(np.empty(0), sea)
    (_, c, z, f, _), = rows
    bits = p.packed(rows)["wayf"]
    for x in (15, 35, 55):
        i = np.argmin(abs(c[:, 0] - x))
        assert bits[i] & 63 == 63 and z[i] == 4.1
        assert bits[i] & 192 == (0 if x == 35 else flag), (x, bits[i])

# A stair leading onto sand breaks the wall. The walk cannot lend its
# height to the beach beside the last step, even when the cut counts as sea.
stairs = [(LineString([(30, 1), (30, 5)]), 1.8)]
with (patch.dict(p.shore.SPEC, bike=["Seawall"]), patch.object(p.shore, "natural", return_value=LineString()),
      patch.object(p.shore, "down", return_value=stairs),
      patch.object(p, "ways", return_value=(LineString(), LineString([(0, 0), (70, 0)]))),
      patch.object(p, "level_of", lambda c, read: np.full(len(c), 3.))):
    rows = p.profile(np.empty(0), box(-10, 7, 80, 20), sand=box(28, 6, 32, 18))
    (_, c, _, _, _), = rows
    flags = p.packed(rows)["wayf"] & 192
    assert [flags[np.argmin(abs(c[:, 0] - x))] for x in (24, 30, 36)] == [64, 0, 64]
