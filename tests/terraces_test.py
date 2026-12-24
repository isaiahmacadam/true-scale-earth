# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Run: python3 tests/terraces_test.py. A sharp edge between two levels in the scan becomes a terrace on a wall, a bank stays a bank."""
import sys, pathlib; sys.path[:0] = [str(pathlib.Path(__file__).resolve().parents[1] / "pipeline")]
import numpy as np, scipy.ndimage as ndi, shapely
import terraces
from common import OX, OY, X0, Y0

N = 120; x = np.arange(N * 2) / 2; none = np.zeros((N, N), bool)


def build(line, taken=shapely.Polygon(), ways=()):
    """One 7 m rise across a square of 120 m, scanned every half metre, and the smooth ground that the pipeline makes of it."""
    scan = np.tile(line.astype(np.float32), (N * 2, 1)); land = ndi.gaussian_filter(scan.reshape(N, 2, N, 2).mean(axis=(1, 3)), 3); return land, *terraces.build(land, scan, none, none, [], taken, lambda low: low, list(ways), none)


wall, bank = np.where(x < 60, 13., 6.), np.interp(x, [48, 72], [13, 6])
land, area, high, low = build(wall); mid = slice(30, 90)
assert area.area > 1000, "no terrace where the scan has a wall"
assert abs(area.bounds[2] - (X0 - OX + 60)) < 1, f"the wall stands at {area.bounds[2] - X0 + OX}, not at 60"
assert np.nanmin(high[mid, 50:59]) > 12.8, "the terrace sags towards its edge"
assert low[mid, 61:].max() < 6.3, "a slope is left at the foot of the wall"
assert np.allclose(low[mid, :40], land[mid, :40]), "the ground changed far from the wall"
rim = terraces.rim(area, high, low); assert abs(rim.intersection(shapely.box(X0 - OX + 59, Y0 - OY + 30, X0 - OX + 61, Y0 - OY + 90)).length - 60) < 1, "the edge has no parapet"
assert build(bank)[1].is_empty, "a bank of 24 m became a wall"
road = shapely.box(X0 - OX + 40, Y0 - OY, X0 - OX + 80, Y0 - OY + 60); assert build(wall, road)[1].intersection(road).area < 1, "a terrace covers a road"
across = lambda y, x0, x1: shapely.LineString([(X0 - OX + x0, Y0 - OY + y), (X0 - OX + x1, Y0 - OY + y)])
assert build(wall, ways=[across(60, 20, 100)])[1].is_empty, "a wall shuts a path that goes straight over the edge"
assert build(wall, ways=[across(60, 20, 55)])[1].area > 1000, "a path that stays on the upper level costs the wall"
# the wall ends where the lower side has climbed up to the terrace: from there on nobody rides over an edge
up = np.clip((np.arange(N * 2) / 2 - 45) / 35, 0, 1)[:, None] * 7; scan = np.where(x < 60, 13., 6 + up).astype(np.float32); land = ndi.gaussian_filter(scan.reshape(N, 2, N, 2).mean(axis=(1, 3)), 3)
area, high, low = terraces.build(land, scan, none, none, [], shapely.Polygon(), lambda low: low, [], none); rim = terraces.rim(area, high, low); mine = shapely.contains_xy(area, *(g + .5 + o for g, o in zip(np.meshgrid(np.arange(N), np.arange(N)), (X0 - OX, Y0 - OY))))
far, (j, i) = ndi.distance_transform_edt(mine, return_indices=True); at = np.argwhere((far > 0) & (far < 1.1)); at = [(a, b) for a, b in at if 2 < a < N - 3 and 2 < b < N - 3]; step = {(a, b): abs(high[a, b] - low[j[a, b], i[a, b]]) for a, b in at}
assert area.area > 300 and max(step.values()) > 4, "no terrace where the wall is high"
bare = [k for k, s in step.items() if s > .35 and rim.distance(shapely.Point(k[1] + .5 + X0 - OX, k[0] + .5 + Y0 - OY)) > 1.6]; assert not bare, f"steps without a wall beside a terrace: {[(k, round(float(step[k]), 2)) for k in bare[:5]]}"
# two walls, one 14 m behind the other: there is no room for two terraces, and no cliff in the middle of one
stairs = np.where(x < 46, 19., np.where(x < 60, 13., 6.)); land, area, high, low = build(stairs)
assert area.area > 500 and terraces.cliffs(area, high).is_empty, "a terrace has a cliff in it"
# a road runs through the wall into a tunnel: above it the wall goes on, elsewhere a gap stays a gap
half = lambda a, b: dict(p=np.column_stack([np.full(b - a, 60.), np.arange(a, b)]).astype(float), up=np.full(b - a, 13.), down=np.full(b - a, 6.))
assert len(terraces.join([half(10, 40), half(50, 90)], [shapely.Point(63, 45)])) == 1 and len(terraces.join([half(10, 40), half(50, 90)], [])) == 2, "walls beside a tunnel"
print("terraces ok")
