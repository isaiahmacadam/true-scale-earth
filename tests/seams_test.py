# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Run: python3 tests/seams_test.py. A lawn behind a beach has no open edge, also where the seawall path lifts it, and nothing rises beside a wall."""
import sys, pathlib; sys.path[:0] = [str(pathlib.Path(__file__).resolve().parents[1] / "pipeline")]
import numpy as np
from shapely.geometry import LineString
import camber, seams
from seams import FINE, SAND, SHUT, close, edges

N = 40; land = np.zeros((N * FINE, N * FINE), bool); land[:, :20 * FINE] = True; none = np.zeros_like(land); lie = np.arange(N + 1)
code = lambda z, kind=SAND: np.where(np.arange(N + 1) >= 17, np.clip(np.round((z + 1) * 100), 1, 1000).astype(int) | kind, 0).astype(np.uint16) * np.ones((N + 1, 1), np.uint16)
fall = 2 - np.maximum(lie - 20, 0) * .12; ground = lambda z: np.where(np.arange(N) < 20, z, -1.) * np.ones((N, 1))
worst = lambda h, g: edges(land, none, h, g)[1][8:-8].max()

high = ground(3.2); sand = code(fall); assert worst(sand, high) > 1, "the test has no open edge"
done = close(land, none, sand, high); assert worst(done, high) < .35, f"{worst(done, high):.2f} m stay open behind a beach"
rock = code(fall, 0); assert np.array_equal(close(land, none, rock, high), rock), "a bank of rock rose against high land"

# in the lower half stands a wall: no sand climbs up to the height that only stands for it
part = high.copy(); part[20:, :20] = SHUT; done = close(land, none, sand, part); assert ((done & 1023) / 100 - 1).max() < 3.3, "a spike beside the wall"

# a path 1 m above the ground lifts it for 2.6 m to both sides, and not at all 7 m away. The bed of the sea stays
way = dict(wayn=np.array([2]), wayk=np.array([0]), way0=np.array([[10 * 20, 0]]), wayd=np.array([0, 0, 0, 40 * 20]), wayz=np.array([2300, 2300]), wayf=np.array([63, 63]))
low = np.full((N, N), 2.15, np.float32); low[:, 14:] = -3; up = camber.walked(low, way, 0, 0); assert abs(up[20, 10] - 3.15) < .01 and abs(up[20, 8] - 3.15) < .01 and abs(up[20, 2] - 2.15) < .01 and (up[:, 14:] == -3).all(), "the land doesn't follow the path"
low[:, 14:] = -.85; up = camber.walked(low, way, 0, 0); assert (up[:, 14:] == low[:, 14:]).all(), "the bed as it is drawn came up beside the path"
# a walk of measured height (kind 3) lies level between a wall and a slope, whatever the ground and the seawall beside it say. Its rim is hard, and where it counts less it is soft
low = np.full((N, N), 2.15, np.float32); own = dict(wayn=np.array([2, 2]), wayk=np.array([0, 3]), way0=np.array([[10 * 20, 0], [12 * 20 + 10, 0]]), wayd=np.array([0, 0, 0, 0, 0, 40 * 20, 0, 40 * 20]), wayz=np.array([2300, 2300, 2150, 2150]), wayf=np.array([63, 63, 63, 63])); up, was = camber.walked(low, own, 0, 0), camber.walked(low, way, 0, 0)
assert abs(up[20, 11:14] - 1.65).max() < .01 and np.array_equal(np.delete(up, (11, 12, 13), 1), np.delete(was, (11, 12, 13), 1)), "a walk of measured height is lifted by its neighbour, or pulls that down"
soft = camber.walked(low, dict(own, wayk=np.array([2, 3]), wayf=np.array([63, 63, 63, 0])), 0, 0)[:, 12]; assert abs(np.diff(soft)).max() < .03 and abs(soft[0] - 1.65) < .02 and abs(soft[-1] - 2.15) < .02, "it ends with a step"
assert len(camber.known(own, 0, 0)) == 2 and list(camber.pack(own, [], 0, 0)["wayk"]) == [0, 3], "other paths near it lose their heights, or it is lost when they get them"
# A buried pocket where the rock runs out. It comes up only under land
# and only to the lower of the rim and a deck. Sand stays as it was.
h = np.zeros((11, 11), np.uint16); h[:7] = seams.UNDER | 390; h[5:7, 4:7] = seams.UNDER | 249
g = np.full((10, 10), 4.); top = np.full(h.shape, 99.); top[5, 5] = 2.
up = seams.pockets(h, g, top)
assert up[6, 5] == seams.UNDER | 390 and up[5, 5] == seams.UNDER | 300 and not up[7:].any()
assert np.array_equal(seams.pockets(h | SAND, g, top), h | SAND)
exposed = h & np.uint16(1023); assert np.array_equal(seams.pockets(exposed, g, top), exposed)


# A wall between two stretches where dry sand reaches the paving. The scan is
# low on the seaward side. Only some posts rose to the bank, leaving teeth.
def capped_beach():
    from unittest.mock import patch
    c = object.__new__(seams.City)
    c.T, c.E0, c.N0, c.data = N, 0, 0, {}
    c.L, c.W = land, none.copy()
    c.W[:, 20 * FINE - 1] = True
    c.low, c.high, c.top = high, np.zeros_like(high, bool), np.full_like(sand, 99)
    c.h = code(2.1 - np.maximum(lie - 20, 0) * .06)
    c.h[:, 17:20] = SAND | seams.UNDER | 400
    c.h[[16, 24], 20:22] = SAND | seams.shore.LEVEL | 419
    c.h[[18, 22], 20] = SAND | 397
    c.h[19, 21] = SAND | 365
    c.h[20, 25] = 275
    before = c.h.copy()
    with (patch.object(seams, "City", return_value=c), patch.object(seams.shore, "down", return_value=[]),
          patch.object(seams, "stones"), patch.object(seams, "off_ways")):
        seams.close_all(pathlib.Path(__file__).parent, {"seaLevel": .35}, None, c.low, None)
    z = (c.h & 1023).astype(int)
    assert np.abs(np.diff(z[16:25, 20])).max() < 30, "sharp peaks against the cap"
    assert np.abs(np.diff(z[16:25, 20:24], axis=1)).max() < 40, "steep face beside the opening"
    keep = (before & (seams.UNDER | seams.shore.LEVEL) > 0) | (before & SAND == 0)
    assert np.array_equal(before[keep], c.h[keep]), "changed rock, the paving or its clearance"


capped_beach()

# A final pass may let the neighbouring bank reach over the first tread.
# The two sides, a rock and the level join to a path must remain untouched.
h = np.full((9, 10), SAND | 252, np.uint16)
h[3, 3] = 268
h[4, 4] |= seams.shore.LEVEL
h[5, 5] |= seams.UNDER
h[3, 5] = SAND | 201
seams.landings(h, (100, 200), [(LineString([(100, 204), (104, 204)]), 1.8, 3.06, 1.16)])
assert list(h[4, 2:7]) == [SAND | 252, SAND | 231, SAND | seams.shore.LEVEL | 252, SAND | 231, SAND | 252]
assert h[3, 4] == h[5, 4] == SAND | 216
assert h[3, 3] == 268 and h[5, 5] == SAND | seams.UNDER | 252 and h[3, 5] == SAND | 201


# At a diagonal beach landing the metre square under the last riser can be
# part sand, part stone. Its buried corners still set the surface in between.
def beach_landing():
    line = LineString([(7.8, 7.6), (5.9, 5.5)])
    flight = [(line, 1.8, 2.78, 1.81)]
    h = np.full((11, 11), 247, np.uint16)
    h[5, 5:8] = [SAND | 256, SAND | 246, SAND | seams.UNDER | 247]
    h[6, 5:7] = [seams.UNDER | 247, 245]
    h[4, 5] = SAND | 264
    before = h.copy()
    seams.landings(h, (0, 0), flight)
    # The centre and both sides of the 1.8 m tread.
    p = np.array(line.coords)
    along = (p[1] - p[0]) / line.length
    feet = p[1] + np.linspace(-.9, .9, 19)[:, None] * along[::-1] * [1, -1]
    height = seams.ndi.map_coordinates((h & 1023) / 100 - 1, feet[:, ::-1].T, order=1)
    assert np.max(np.abs(height - 1.81)) < .05, "the sand falls away at the lowest tread"
    assert np.array_equal(h >> 10, before >> 10) and np.count_nonzero(h != before) == 5
    done = h.copy()
    seams.landings(h, (0, 0), flight)
    assert np.array_equal(h, done), "a second pass raised the landing again"
    # A rock landing has no beach to grade. Leave the bed, a pinned join,
    # deep rock and a corner under a low deck as they were.
    rock = before & ~np.uint16(SAND)
    h = rock.copy()
    seams.landings(h, (0, 0), flight)
    assert np.array_equal(h, rock)
    h = before.copy()
    h[5, 5], h[5, 7], h[6, 5] = SAND | 135, seams.shore.LEVEL | SAND | 247, 180
    limit = np.full(h.shape, 99.)
    limit[6, 6] = 1.5 - seams.CLEARANCE
    limit[5, 6] = 1.81 - seams.CLEARANCE
    seams.landings(h, (0, 0), flight, limit)
    assert h[5, 5] == SAND | 135 and h[5, 7] == seams.shore.LEVEL | SAND | 247
    assert h[6, 5] == 180 and h[6, 6] == 245 and h[5, 6] == SAND | 281


beach_landing()

# A corner marked as under the cap can show in the last exposed square.
# Lower the tall corner without raising a neighbouring one through paving.
h = code(1.2)
h[:, 17:21] |= seams.UNDER
h[20, 20] = SAND | seams.UNDER | 350
h[8, 21] |= seams.shore.LEVEL
wall = none.copy()
wall[:, 20 * FINE - 1] = True
q = seams.beach_wall(h, land, wall, np.zeros((N, N), bool))
assert q[20, 20] < h[20, 20] and (q[:, :21] <= h[:, :21]).all()
print("seams ok")
