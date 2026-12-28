# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Run: python3 tests/terraces_test.py. A sharp edge between two levels in the scan becomes a terrace on a wall, a bank stays a bank."""
import sys, pathlib; sys.path[:0] = [str(pathlib.Path(__file__).resolve().parents[1] / "pipeline")]
import numpy as np, scipy.ndimage as ndi, shapely
import terraces
from common import H, OX, OY, W, X0, Y0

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
# broad steps go through the wall: the gap is as wide as they are, and the wall goes on to both sides
rise = [(across(60, 50, 70), 5.)]; edge = [p for r in terraces.find(ndi.gaussian_filter(np.tile(wall.reshape(N, 2).mean(axis=1), (N, 1)), 3), np.tile(wall.reshape(N, 2).mean(axis=1), (N, 1)), none, none, [], X0 - OX, Y0 - OY, rise) for p in r["p"]]; away = [abs(p[1] - (Y0 - OY + 60)) for p in edge if abs(p[0] - (X0 - OX + 60)) < 3]
assert away and 5 < min(away) < 8, "a wall runs across broad steps, or stops too early"
stub = [(across(60, 59.5, 60.5), 2.)]; assert min(abs(p[1] - (Y0 - OY + 60)) for r in terraces.find(ndi.gaussian_filter(np.tile(wall.reshape(N, 2).mean(axis=1), (N, 1)), 3), np.tile(wall.reshape(N, 2).mean(axis=1), (N, 1)), none, none, [], X0 - OX, Y0 - OY, stub) for p in r["p"]) < 1, "a stub of steps, 1 m long on the map, takes a high wall away"
# trees hide where a wall ends, and its line goes on across a sunken yard to the house behind: the floor that the scan sees along the house stays free
low_ = np.where(x < 60, 13., 6.); scan = np.tile(low_.astype(np.float32), (N * 2, 1)); X, Y = np.meshgrid(x, x); scan[(Y > 60) & (X > 50) & (X < 60)] = 6; scan[(Y > 62) & (X > 50) & (X < 57)] = 20; house = np.zeros((N, N), bool); house[:, 60:] = True; scan[:, 120:] = 30
line = dict(p=np.column_stack([np.full(80, X0 - OX + 60.), Y0 - OY + 20. + np.arange(80)]), up=np.full(80, 13.), down=np.full(80, 6.)); left = shapely.LineString(line["p"]).buffer(terraces.DEPTH, single_sided=True); top = terraces.surface(scan, (N, N)); yard = terraces.yards(line, left, top, house, X0 - OX, Y0 - OY)
assert yard.contains(shapely.Point(X0 - OX + 58, Y0 - OY + 80)) and yard.area > 60, f"a terrace covers the yard: {yard.area:.0f} m2 of it are known"; assert yard.intersection(shapely.box(X0 - OX, Y0 - OY, X0 - OX + 60, Y0 - OY + 58)).area < 1, "the terrace beside the yard went too"
assert terraces.yards(line, left, terraces.surface(np.tile(low_.astype(np.float32), (N * 2, 1)), (N, N)), house, X0 - OX, Y0 - OY).is_empty, "a yard where the wall stands right"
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
# a terrace 6 m high beside a bridge 37 m high: the cells between them hold the bridge's height, and the terrace takes its own back
import spans
x0, y0 = X0 - OX, Y0 - OY; ground, bridge = shapely.box(x0 + 40, y0 + 40, x0 + 80, y0 + 60), shapely.box(x0 + 40, y0 + 61, x0 + 80, y0 + 75); deck = np.full((H // 2, W // 2), np.nan, np.float32); deck[38:59, 38:82] = 6; deck[59:77, 38:82] = 37
new = terraces.margin(deck, ground, bridge); assert (new[40:61, 40:80] == 6).all() and (new[62:75, 40:80] == 37).all(), "each keeps its own height"
grazed = shapely.box(x0 + 40, y0 + 60.9, x0 + 80, y0 + 75); assert (terraces.margin(deck, ground, grazed)[40:61, 40:80] == 6).all(), "a cell that the bridge only just touches is still the terrace's"
flat = np.where(np.isfinite(deck), 6, np.nan); assert np.array_equal(terraces.margin(flat, ground, bridge), flat, equal_nan=True) and spans.ledges(bridge, ground, flat[::2, ::2]) == [], "at one height nothing changes"
# it runs out in a point between a slanting bridge and its own wall: the point is far from everything that lies well inside, and still is no bridge
tip = shapely.Polygon([(x0 + 40, y0 + 40), (x0 + 40, y0 + 90), (x0 + 60, y0 + 90)]); slant = shapely.Polygon([(x0 + 39, y0 + 36.5), (x0 + 61, y0 + 91.5), (x0 + 72, y0 + 38)]); gx, gy = np.meshgrid(np.arange(W // 2) + .5 + x0, np.arange(H // 2) + .5 + y0)
held = np.where(shapely.contains_xy(slant.buffer(2), gx, gy), 37, np.where(shapely.contains_xy(tip.buffer(2), gx, gy), 6, np.nan)).astype(np.float32); mine = shapely.contains_xy(tip.difference(slant.buffer(.3)), gx, gy); own = shapely.contains_xy(slant.buffer(-1), gx, gy)
taken = terraces.margin(held, tip, slant); assert (held[mine] == 37).any() and (taken[mine] == 6).all() and (taken[own] == 37).all(), f"{int((taken[mine] != 6).sum())} cells at the tip of a terrace hold the height of the bridge"
slit = shapely.union_all(spans.ledges(bridge, ground, new[::2, ::2])); line = shapely.LineString([(x0 + 41, y0 + 60.75), (x0 + 79, y0 + 60.75)]); assert line.within(slit.buffer(.05)) and slit.length < 48 and slit.intersection(bridge).length < .1, "the slit runs between the two, beside the bridge and a little way round its corners"
turned = ground.difference(shapely.box(x0 + 60, y0 + 57.5, x0 + 81, y0 + 61)); slit = shapely.union_all(spans.ledges(bridge, turned, new[::2, ::2])); assert 61 < slit.bounds[2] - x0 < 81, "and on past the corner where the terrace turns away, as long as its heights reach the bridge"
# a belt of shrubs has a flat top and a sharp edge too, but it is leaves
line = np.column_stack([np.full(30, 60.), np.arange(30, 60)]).astype(float); belt = np.zeros((N, N), bool); belt[:, 52:60] = True; assert terraces.hedge(line, belt, 0, 0) and not terraces.hedge(line[::-1], belt, 0, 0) and not terraces.hedge(line, none, 0, 0), "leaves behind the edge are a hedge, leaves at its foot are not"
# the scan is confused for a few metres at a corner or under a tree: the terrace stays level there, and one that slopes keeps its slope
z = np.full(60, 13.); z[20:29] -= .8; z[40:46] += .5; assert np.ptp(terraces.level(z)) < 1e-9, "a terrace dips where the scan is confused"
z = np.linspace(10, 16, 60); assert np.abs(terraces.level(z) - z)[8:-8].max() < 1e-9, "a sloping terrace lost its slope"
z = np.where(np.arange(60) < 30, 10., 11.); assert np.array_equal(terraces.level(z), z), "a step in the wall is gone"

# The walk below a mapped retaining wall is too narrow for the ordinary five-metre search.
edge = shapely.LineString([(60, 10), (60, 110)])
paths = [shapely.LineString([(x, 10), (x, 110)]) for x in (58, 62)]
scan = np.tile(np.where(x < 60, 7.5, np.where(x < 63, 4., 1.)).astype(np.float32), (2 * N, 1))
def along(wall, ways, heights): return terraces.retained([wall], shapely.STRtree(ways), heights, 0, 0)
for l in [edge, edge.reverse()]:
    r, = along(l, paths, scan)
    assert np.all(r["up"] == 7.5) and np.all(r["down"] == 4.) and r["p"][0, 1] == 10
assert not along(edge, paths[:1], scan), "one path alone is no evidence for two levels"
assert not along(edge, paths, np.full_like(scan, 4.)), "no rise along the wall"
assert not along(edge, paths, scan + np.arange(2 * N)[:, None] / 10), "two slopes are not level walks"
lost = scan.copy(); lost[:90] = np.nan
assert not along(edge, paths, lost), "the scan stops far short of one end"

rough = scan.copy(); rough[::6] += .6; rough[2::6] -= .6
assert not along(edge, paths, rough), "a metre of scatter was mistaken for a level walk"
few = scan.copy(); few[np.arange(len(few)) % 8 >= 2] = np.nan
assert not along(edge, paths, few), "a quarter of the scan cannot establish both paths"
short = [shapely.LineString([(a, 10), (a, 35)]) for a in (58, 62)]
assert not along(edge, short, scan), "the ways stop a quarter of the way along the wall"

# The cycleway looks like the rest of the paving beside the upper walk.
local = lambda l: shapely.LineString(np.asarray(l.coords) + [X0 - OX, Y0 - OY])
track = local(shapely.LineString([(52, 0), (52, 120)]))
base = ndi.gaussian_filter(scan.reshape(N, 2, N, 2).mean(axis=(1, 3)), 3)
area, high, low = terraces.build(base, scan, none, none, list(map(local, paths)), shapely.Polygon(), lambda z: z,
                                [], np.broadcast_to(np.arange(N) >= 63, base.shape), mapped=[local(edge)], cycleways=[track])
assert area.contains(shapely.Point(X0 - OX + 58, Y0 - OY + 60)), "the upper walk lost its wall"
assert area.distance(track) > 2.1, "the terrace reaches into the cycleway"
assert np.array_equal(base[:, 50:54], low[:, 50:54]), "the ground under the cycleway sank"
# On the lower side the wall flattens the foot of the bank, except on the cycleway itself.
track = local(paths[1])
area, high, low = terraces.build(base, scan, none, none, list(map(local, paths)), shapely.Polygon(), lambda z: z,
                                [], np.broadcast_to(np.arange(N) >= 63, base.shape), mapped=[local(edge)], cycleways=[track])
assert not area.is_empty and base[60, 60] > 4.
assert np.array_equal(base[:, 60:64], low[:, 60:64]), "levelling the foot of the wall lowered the cycleway"
print("terraces ok")
