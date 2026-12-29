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

# A footway reaches a bank. The metre beyond its end is sampled too. Here
# that sample lay below ground and 81 cm below its neighbour, so the game
# switched between two decks on a single walk.
x0, y0 = brims.X0 - brims.OX, brims.Y0 - brims.OY
walk = dict(cls="footway", w=1.2, g=shapely.LineString([(x0 + 20, y0 + 36), (x0 + 20, y0 + 30)]), past=[0., 1.])
rim = np.zeros_like(d2); rim[14:18, 10] = 2371; rim[14, 10] = 2290
area = shapely.box(x0 + 18.5, y0 + 29, x0 + 21.5, y0 + 36)
def packed(ground, floor=area, ways=(walk,)):
    return brims.onward(rim, np.full(flat.shape, ground), no, no, ways, floor)
assert packed(3.10)[14, 10] == 2323 and rim[14, 10] == 2290
assert packed(2.1)[14, 10] == 2290, "a real drop beyond the walk"
assert packed(3.10, area.buffer(1))[14, 10] == 2290, "another deck continues here"
assert packed(3.10, ways=[dict(walk, past=[0., 0.])])[14, 10] == 2290, "no landing on the bank"
rim[15, 10] = 2370
assert packed(3.10)[14, 10] == 2290, "the game already treats these heights as one deck"
rim[15, 10] = 2371; rim[14, 11] = 2050
assert packed(3.10, area.union(shapely.box(x0 + 22, y0 + 28, x0 + 24, y0 + 30)))[14, 10] == 2290, "a separate lower deck beside the walk"

# A seat wall follows the bank through a staircase. End it either side of the steps, including a short return.
import promenade
wall = shapely.LineString([(0, 0), (10, 0)])
across = shapely.LineString([(6, -.5), (6, .7)])
by = shapely.LineString([(1, .02), (1, 2)])
beside = shapely.LineString([(2, .12), (4, .12)])
assert promenade.at_stairs([wall], [(by, 1.2), (beside, 2)]) == [wall]
left, right = promenade.at_stairs([wall], [(across, 1.2), (by, 1.2)])
assert abs(left.length - 4.7) < .001 and abs(right.length - 2.7) < .001
assert left.coords[0] == (0, 0) and right.coords[-1] == (10, 0)
assert promenade.at_stairs([wall], [(across, 7)]) == []

# The map draws one fence along a straight quay of 60 m, and paving.json has a railing on its first 20 m: it goes on to the end, without a gap or a double piece.
# A fence without any railing of ours takes the look of the next one, up to 150 m away. Further off nobody knows which one it is.
import paving; from shapely import LineString, Polygon, Point
def quay(fences, railed=20, **kwargs):
    P = object.__new__(paving.Paving); P.sea = shapely.box(-50, -50, 110, 0); P.dry = shapely.box(-50, 0, 110, 40); P.hole = Polygon(); P.props = []
    P.edge(LineString([(0, 0), (railed, 0)]), 17, 1); had = len(P.props); P.fenced(fences, **kwargs); return P.props[:had], P.props[had:]
had, new = quay([LineString([(0, .3), (60, .3)])]); x = np.sort([p[1] for p in had + new])
assert len(new) and {p[0] for p in new} == {17} and x[-1] > 58 and 1.6 < np.diff(x).min() and np.diff(x).max() < 2.7, f"the railing doesn't go on evenly along the fence: {np.diff(x)}"
assert np.ptp([p[2] for p in had + new]) < .02 and np.ptp([np.sin(p[3]) for p in had + new]) < .02, "the new pieces stand elsewhere, or face the other way"
# A fixed deck above the quay already has its own railing along the water.
pier = [[4.6, [[39, .25], [61, .25], [61, 2], [39, 2]]]]
run = [LineString([(40, .3), (60, .3)])]
assert not quay(run, piers=pier, level=lambda x, y: 3.6)[1], "a second railing below the deck"
assert quay(run, piers=pier, level=lambda x, y: 4.5)[1] == quay(run)[1], "lost the railing on a level quay"
assert not quay([LineString([(0, 6), (60, 6)])])[1], "a railing on a fence away from the water"
def quays(at, railed=20): return quay([LineString([(at, .3), (at + 40, .3)])], railed)[1]
x = [p[1] for p in quays(40)]; assert {p[0] for p in quays(40)} == {17} and 40 < min(x) < 42.5 and 77.5 < max(x) < 80, f"a mapped railing without one of ours stays bare: {x}"
import unittest.mock as mock
with mock.patch.object(paving, "NEXT", 15.): assert not quays(40) and quays(30), "a railing takes its look from one too far away"
both = [LineString([(70, .3), (100, .3)]), LineString([(0, .3), (60, .3)])]
with mock.patch.object(paving, "NEXT", 15.): assert max(p[1] for p in quay(both)[1]) > 97 and quay(both[::-1])[1] == quay(both)[1], "the order of the fences in the map decides"
chain = [LineString([(x, .3), (x + 20, .3)]) for x in (30, 60, 90)]
with mock.patch.object(paving, "NEXT", 15.): assert max(p[1] for p in quay(chain)[1]) < 51 and quay(chain[::-1])[1] == quay(chain)[1], "one estimated railing gives its look to the next"
fence = LineString([(0, .3), (60, .3)]); assert quay([fence, fence.reverse()])[1] == new and quay([fence, LineString([(5, .34), (59, .34)])])[1] == new, "a fence that is mapped twice got two railings"
x = np.sort([p[1] for p in sum(quay([fence, LineString([(40, .3), (80, .3)])]), [])]); assert x[-1] > 78 and 1.6 < np.diff(x).min() and np.diff(x).max() < 2.7, f"two fences that overlap got two railings, or a gap: {np.diff(x)}"
assert max(p[1] for p in quay([LineString([(0, .3), (30, .3), (32, 2.1), (60, 2.1)])])[1]) < 33, "a railing 2 m outside the fence it belongs to, or on the walk"
print("paving ok")
