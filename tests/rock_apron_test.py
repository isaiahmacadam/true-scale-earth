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

# The wall turns at a deck. Two hidden corners share a square with the
# submerged rim. Behind them the scan sees the boards above the rock.
h = np.zeros((11, 11), np.uint16); cap = np.full(h.shape, 99.)
h[4:6, 3:5] = 2048 + 360; h[5, 5:7] = [445, 25]; h[6, 3:7] = 25
cap[4:7, 3:7] = 3.6
raw = np.full((20, 20), np.nan); wet = np.zeros(raw.shape, bool)
raw[7:11, 5:9] = 4.15; raw[9:11, 9:11] = 1.2
raw[11:13, 5:7] = [[4.34, -.15], [-.34, -.17]]
# On the other side the slope continues. Two of its four readings exceed
# the usual limit of 1.35 m, but all four agree with the ground model.
raw[9:11, 11:13] = [[1.36, 1.45], [1.10, 1.17]]
ground = np.full_like(raw, .57); ground[9:11, 11:13] = [[1.56, 1.56], [.95, 1.03]]


def bank():
    out = h.copy(); overhead.beside_decks(out, cap, 1024, 2048, raw, wet)
    return out


with tempfile.TemporaryDirectory() as name, patch.object(overhead, "CACHE", pathlib.Path(name)):
    expect = h.copy(); expect[5, 5] = 220; expect[6, 3] = 0
    assert np.array_equal(bank(), expect)       # trim the tip, keep the backing
    np.save(overhead.CACHE / "dtm.npy", ground)
    expect[5, 6] = 227
    assert np.array_equal(bank(), expect)       # restore the slope beside the deck
    wet[10, 12] = True                         # require all four on the slope
    expect[5, 6] = 25
    assert np.array_equal(bank(), expect)
    wet[10, 12] = False
    expect[5, 6] = 227; expect[6, 3] = 25
    wet[12, 6] = True                          # only two low returns at the tip
    assert np.array_equal(bank(), expect)
    wet[12, 6] = False
    for neighbour in (1024 + 25, 180):          # sand or exposed rock must still meet the bank
        h[6, 4] = expect[6, 4] = neighbour
        assert np.array_equal(bank(), expect)
    h[6, 4] = expect[6, 4] = 25
    h[7, 3:5] = expect[7, 3:5] = 25            # shared by a second square
    assert np.array_equal(bank(), expect)
    ground[9, 12] = .57                        # one high reading no longer agrees
    np.save(overhead.CACHE / "dtm.npy", ground)
    expect[5, 6] = 25
    assert np.array_equal(bank(), expect)
