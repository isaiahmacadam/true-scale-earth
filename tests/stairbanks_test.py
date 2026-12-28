# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Run with python3 tests/stairbanks_test.py. Two levels of paving, with steps between them."""
import pathlib, sys
import numpy as np
import shapely as sh
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1] / "pipeline"))
import camber, stairbanks


def way(kind, a, b, width=None):
    return dict(id="example", subtype="road", subclass=None, geometry=sh.LineString([a, b]), road_flags=[], level_rules=[],
                width_rules=[dict(value=width, between=None)] if width else [], **{"class": kind})


walk = way("footway", (5, 20), (75, 20))
ride = way("cycleway", (75, 26), (5, 26), 2.4)
seg = [walk, ride, *(way("steps", (x, 26), (x, 20)) for x in (26, 36, 46))]
read = lambda x, y: np.where(y < 23, 4., 4.7)
banks = stairbanks.find(seg, read)
assert len(banks) == 1 and len(banks[0]) == 3
assert not stairbanks.find(seg[:-1], read)
assert not stairbanks.find(seg, lambda x, y: x * 0 + 4)
assert not stairbanks.find([walk, dict(ride, width_rules=[dict(value=2.4, between=[0, .1])]), *seg[2:]], read)
bike, path = stairbanks.divide(sh.box(5, 23, 75, 28), sh.box(5, 18, 75, 23), banks)
assert bike.intersection(sh.LineString([(36, 20), (36, 26)])).length < 1.21
assert bike.contains(sh.Point(36, 25)) and path.contains(sh.Point(36, 24))
assert bike.union(path).equals(sh.box(5, 18, 75, 28))
mat = np.full((100, 160), 2, np.uint8); mat[36:50] = 3; mat[50:56] = 6
low = np.full((50, 80), 4.35)
rows, *_ = camber.pieces([walk["geometry"], ride["geometry"]], low, mat, 0, 0, [], banks=banks)
assert len(rows) == 2
for (c, z, f, _), want in zip(rows, [4., 4.7]):
    assert np.max(np.abs(z[(c[:, 0] >= 26) & (c[:, 0] <= 46)] - want)) < .015
    assert np.max(np.abs(np.diff(z))) < .06
    assert f[np.argmin(abs(c[:, 0] - 36))] == 1
