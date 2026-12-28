# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Raised bike paths and walkways keep their slope to the very end, as the scan shows it. Run: python tests/walkway_ends_test.py"""
import importlib.util, sys
from pathlib import Path
import numpy as np
ROOT = Path(__file__).resolve().parents[1]; sys.path.insert(0, str(ROOT / "pipeline"))
spec = importlib.util.spec_from_file_location("ground", ROOT / "pipeline/05_ground.py"); ground = importlib.util.module_from_spec(spec); spec.loader.exec_module(ground)

x = np.arange(40) * 3.; ramp = 9.4 + .055 * x; noise = np.random.default_rng(1).normal(0, .02, (40, 3)); seen = ramp[:, None] + noise; seen[12:15] += 6      # a tree over it
got = ground.track(ramp - 3 - .02 * x, seen, 3., .2)
off = np.abs(got - ramp); assert off.max() < .2 and off[[*range(8), *range(20, 40)]].max() < .08, off.round(2)      # only below the tree it has to guess
assert np.abs(ground.track(ramp - 3, seen, 3., .2, (9.4, None))[0] - 9.4) < .08, "a fixed end stays where it is"
assert np.allclose(ground.slope_on(ramp, 2.5), ramp) and np.abs(ground.slope_on(np.r_[ramp[:20], ramp[19] * np.ones(20)], 2.5)[[0, -1]] - [ramp[0], ramp[19]]).max() < .02

# Two arcs joining the same two points. The first found trees at both ends.
a, b = (0, 0), (40, 0)
tree = dict(tips=[None, None])
met = {a: (20., tree), b: (19.95, tree)}
def join(ends, tips, heights):
    return ground.walk_tips(ends, tips, met, lambda: np.array(heights))

assert join([b, a], [None, None], [10.38, 10.43]) == [None, None], "the tree above one arc lifted the whole loop"
assert join([a, b], [None, None], [20.2, 20.1]) == [20., 19.95]
assert join([a, b], [None, None], [30., 30.]) == [20., 19.95], "a crown above the second arc took the first off its floor"
assert join([a, b], [None, 10.], [10., 10.]) == [20., 10.]
assert join([a, (50, 2)], [None, None], [10., 10.]) == [20., None]
tree["tips"][0] = 20.
assert join([a, b], [None, None], [10., 10.]) == [20., 19.95], "lost a known height"
met[b] = (19.95, dict(tips=[None, None]))
tree["tips"][0] = None
assert join([a, b], [None, None], [10., 10.]) == [20., 19.95], "two independent neighbours must still pin the ends"
print("walkway ends ok")
