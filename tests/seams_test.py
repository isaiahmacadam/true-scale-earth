# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Run: python3 tests/seams_test.py. A lawn behind a beach has no open edge, also where the seawall path lifts it, and nothing rises beside a wall."""
import sys, pathlib; sys.path[:0] = [str(pathlib.Path(__file__).resolve().parents[1] / "pipeline")]
import numpy as np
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
print("seams ok")
