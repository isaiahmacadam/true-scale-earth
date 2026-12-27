# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Run: python3 tests/brims_test.py. Two bridges side by side at different heights are two surfaces, and where they are level they stay one."""
import sys, pathlib; sys.path[:0] = [str(pathlib.Path(__file__).resolve().parents[1] / "pipeline")]
import numpy as np, shapely
import brims, raster
from common import OX, OY, X0, Y0

N = 160; at = lambda x, y: (X0 - OX + x, Y0 - OY + y); box = lambda a, b, c, d: shapely.box(*at(a, b), *at(c, d))
brims.burn = lambda polys, res: raster.burn(polys, res)[:N, :N]
deck = np.full((N, N), 10.); deck[40:50] = np.clip(10 - (np.arange(N) - 40) / 10, 2, 10); deck[:40] = deck[62:] = np.nan      # a ramp leaves a level bridge on its south side and goes down, 1 m in 10
both = box(10, 40, 150, 62); far = box(10, 100, 30, 104); left = brims.apart(shapely.union_all([both, far]), deck)
a, b, c = [left.intersection(box(x, 40, x + 6, 62)) for x in (20, 80, 130)]
assert a.geom_type == "Polygon", "where the two are level there is a gap"
assert all(g.geom_type == "MultiPolygon" and len(g.geoms) == 2 for g in (b, c)), "two bridges at different heights are one surface"
for g in (b, c): lo, hi = sorted(g.geoms, key=lambda q: q.bounds[1]); assert 1.5 < lo.distance(hi) < 2.5 and lo.bounds[3] < at(0, 50)[1] < hi.bounds[1], (lo.bounds, hi.bounds)
assert left.contains(far.buffer(-.01)) and abs(left.intersection(far).area - far.area) < .01, "another bridge has changed"

# one cell of a raised lawn with a height of its own is a mistake, the edge between two terraces and a step in a narrow walk are not
d2 = np.zeros((20, 20), np.uint16); d2[2:12, 2:12] = 4900; d2[2:12, 12:18] = 5300; d2[14:16, 2:18] = 4000; d2[14:16, 10:] = 4200; was = d2.copy(); d2[6, 6] = 5100; d2[2, 4] = 4700; d2[7, 15] = 4950
new = brims.alone(d2); assert (new == was).all() and d2[6, 6] == 5100, "single places stay, or something else has changed"; assert brims.alone(was) is was
print("brims ok")
