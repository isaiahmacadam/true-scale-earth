# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""A footbridge with a short, visible rise. Keep both landings and reject a tree or a higher crossing."""
import pathlib, sys
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1] / "pipeline"))
import numpy as np
import spans

# Stanley Park, near (-1823, 1232). The middle three sections are level across, but climb and fall along the bridge.
step = 19.71 / 5
seen = np.array([[3.13, 3.23, 3.24], [3.65, 3.66, 3.68], [4.04, 4.05, 4.06], [3.56, 3.58, 3.62],
                 [3.05, 3.10, 5.59], [2.86, 5.12, 9.36]])
old = np.array([2.42, 2.59, 2.70, 2.78, 2.80, 2.79])
new = spans.crown(old, seen, step)
assert np.max(np.abs(new[1:4] - seen[1:4, 1])) < .5
assert abs(new[2] - 4.05) < .1
assert np.array_equal(new[[0, -1]], old[[0, -1]])
assert np.abs(np.diff(new)).max() <= step * .2 + 1e-8
assert np.allclose(new, spans.crown(old[::-1], seen[::-1], step)[::-1])
for q in ([np.nan] * 3, [3, 4, 5], [7, 7, 7], [3.6, 3.6, 3.6]):
    v = seen.copy(); v[2] = q
    assert np.array_equal(spans.crown(old, v, step), old)
assert np.array_equal(spans.crown(old, seen + 4, step), old)
assert np.array_equal(spans.crown(old[:3], seen[:3], step), old[:3])

# A single level overhead crossing and a narrow spike must not lift the walk.
for z in ([4., 4., 4.], [3.4, 4.5, 3.4]):
    v = seen.copy(); v[1:4] = np.array(z)[:, None]
    assert np.array_equal(spans.crown(old, v, step), old)

# Two openings through the trees over a low, mapped boardwalk. Its fitted
# deck never clears the 90 cm used to separate high bridges from paths.
bed = np.full(12, 6.3); fit = np.full(12, 6.95)
top = np.full((12, 7), 26.)
top[1:3, 1:4] = [7.11, 7.13, 7.03]
top[8:10, :3] = [6.99, 6.97, 7.02]
assert spans.low_walk(top, fit, bed), "two clear parts of a low deck were lost"
assert not spans.low_walk(top[:8], fit[:8], bed[:8]), "a single patch is not enough"
assert not spans.low_walk(top, fit, fit), "the path runs on the ground"
assert not spans.low_walk(top + 10, fit, bed), "the tops of trees are not a floor"
assert not spans.low_walk(np.full_like(top, 6.49), bed + .4, bed), "low ground returns cannot confirm a raised fit"
top[8:10, 1] = np.nan
assert not spans.low_walk(top, fit, bed), "missing returns cannot fill a cross section"
