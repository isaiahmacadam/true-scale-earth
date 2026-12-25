# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Low land beside the sea comes up above it, sand stays"""
import sys
from pathlib import Path
import numpy as np
sys.path.insert(0, str(Path(__file__).parent.parent / "pipeline"))
import above_sea

rng = np.random.default_rng(3); q = rng.integers(1500, 3000, (40, 50)).astype(np.int64); d = dict(ground=above_sea.packed(q)); assert (above_sea.unpack(d, 50, 40) == q).all()
# a lawn 15 cm below a sea at .35 m, between x 40 and 80: all of it comes up, by no more than it has to, and nothing far from it changes
q = np.full((40, 50), 2020); x, y = [a.ravel() for a in np.meshgrid(np.arange(40, 80) + .5, np.arange(60, 90) + .5)]; new, low = above_sea.lift(q, x, y, .35)
assert low == len(x) and above_sea.level(new, x, y).min() >= 2044 and new.max() == 2045 and (new[:, :8] == q[:, :8]).all() and above_sea.lift(new, x, y, .35)[1] == 0
sand = np.zeros(q.shape, bool); sand[:, 15:] = True; new, _ = above_sea.lift(q, x, y, .35, sand); assert (new[:, 15:] == q[:, 15:]).all() and new.max() == 2045
high = np.full((40, 50), 2300); assert (above_sea.lift(high, x, y, .35)[0] == high).all()

print("ok")
