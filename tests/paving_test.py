# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Run: python3 tests/paving_test.py. Where a deck or a terrace ends level with the land, the two meet without a step."""
import sys, pathlib; sys.path[:0] = [str(pathlib.Path(__file__).resolve().parents[1] / "pipeline")]
import numpy as np, shapely
import brims, terraces

# a terrace on a slope: level with the land on its left side, up to 25 cm off, and 3 m above it on the right
N = 80; x, y = np.meshgrid(np.arange(N) + .5, np.arange(N) + .5); land = (10 + y * .08).astype(np.float32); land[x > 50] -= 3; area = shapely.box(20, 10, 50, 70)
high = np.where(shapely.contains_xy(area.buffer(3), x, y), 10.25 + y * .08 * .97, np.nan).astype(np.float32); soft = high.copy(); terraces.meet(area, soft, land, 0, 0); exact = soft.copy(); terraces.meet(area, exact, land, 0, 0, exact=True)
gap = lambda h: np.abs(h - land)[12:68, 20].max(); assert gap(high) > .2 and gap(exact) < .005, (gap(high), gap(exact)); assert np.abs(exact - high)[12:68, 45:50].max() < .3, "the edge above the wall has moved"
jump = np.abs(np.diff(exact[12:68, 20:50], axis=1)).max(); assert jump < .15, f"a step of {jump:.2f} m inside the terrace"

# a deck that ends on level land is known a few metres further, one that ends high above it is not
d2 = np.zeros((40, 40), np.uint16); d2[10:20, 10:20] = 3000; flat = np.full((40, 40), 10 - .13); no = np.zeros((40, 40), bool); on = brims.onward(d2, flat, no, no)
assert (on[10:20, 20:22] == 3000).all() and not on[10:20, 24:].any() and (on[10:20, 10:20] == 3000).all(); assert (brims.onward(d2, flat - 2, no, no) == d2).all(), "a deck went on over a drop"
print("paving ok")
