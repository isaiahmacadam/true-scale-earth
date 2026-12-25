# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Run: python3 tests/abutments_test.py. Below the end of a bridge stands a wall, as wide as the bridge, and a path keeps its way through."""
import sys, pathlib; sys.path[:0] = [str(pathlib.Path(__file__).resolve().parents[1] / "pipeline")]
import numpy as np, shapely
import abutments, raster
from common import OX, OY, X0, Y0

N = 120; at = lambda x, y: (X0 - OX + x, Y0 - OY + y); box = lambda a, b, c, d: shapely.box(*at(a, b), *at(c, d)); land = np.zeros((N, N)); deck = np.tile(np.clip((110 - np.arange(N) - .5) / 10, 0, 9), (N, 1))
abutments.burn = lambda polys, res: np.pad(raster.burn(polys, res)[:N, :N], 0) if len(polys) else np.zeros((N, N))
bridge = box(10, 40, 110, 52)      # it comes down from 9 m to the ground, 1 m in 10
wall, = abutments.lines(bridge, deck, land, []); x = shapely.get_coordinates(wall)[:, 0] - X0 + OX
assert abs(np.median(x) - (110 - abutments.HEAD * 10)) < 2, f"the wall stands at {np.median(x)}"
assert wall.length > 10, "the wall is narrower than the bridge"
path = shapely.LineString([at(82, 0), at(82, 119)]); assert all(l.distance(path) > 2 for l in abutments.lines(bridge, deck, land, [path])), "a wall shuts a path below a bridge"
low = [(*at(94, y), 0) for y in np.arange(40, 53, 2)]
gate = abutments.lines(bridge, deck, land, [], low); assert all(l.distance(shapely.LineString([p[:2] for p in low])) > 1.4 for l in gate) and gate, "a wall shuts a low passage that the scan shows"

# the asphalt of a street that goes over the bridge ends where the bridge begins. What a street passes on, or a yard below a high bridge, stays
over = shapely.LineString([at(10, 46), at(90, 46)]); street, cross = (shapely.LineString([at(90, 46), at(119, 46)]), 5), (shapely.LineString([at(40, 0), at(40, 119)]), 5); yard = box(20, 42, 30, 50)
road = shapely.union_all([box(84, 41, 119, 51), cross[0].buffer(5, cap_style="flat"), yard]); gone = abutments.scraps(road, box(10, 40, 90, 52), deck, land, [street, cross], [over])
assert abs(gone.area - 55) < 12 and gone.within(box(83, 40, 90.2, 52)), f"the end of the street below its bridge: {gone.area:.0f} m2"
print("abutments ok")
