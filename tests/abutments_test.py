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
print("abutments ok")
