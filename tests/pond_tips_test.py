# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""The needle-sharp tip of a pond becomes round, in the list of ponds and in the ground of a finished map"""
import sys
from pathlib import Path
import numpy as np
sys.path.insert(0, str(Path(__file__).parent.parent / "pipeline"))
import ponds

# a pond like a needle in the lawn of one tile: the tip at (50, 50) goes, the ground fills exactly what the water leaves
tip, a, b = [50, 50], [70, 47], [70, 53]; area = lambda p: abs(ponds._area(np.array(p, float).reshape(-1, 2)))
for turned in (False, True):
    p = [*tip, *a, *b] if not turned else [*b, *a, *tip]; at = 0 if not turned else 2; lakes = [dict(z=3., p=[float(v) for v in p], bank=[2, (at + 2) % 3, (at + 2) % 3 + 2])]; [(k, i, arc)] = ponds.tips(lakes); assert (k, i) == (0, at)
    lawn = np.array([[40, 40], [50, 50], [70, 47], [70, 40], [40, 60], [70, 60], [70, 53]]) * 100; tris = [0, 3, 1, 3, 2, 1, 0, 1, 4, 1, 5, 4, 1, 6, 5]
    tile = dict(gmat=np.array([2], np.uint8), gnv=np.array([7], np.uint32), gni=np.array([15], np.uint32), gv=lawn.reshape(-1).astype(np.uint16), gi=np.array(tris, np.uint16), shore=np.array([70, 53, 60, 51.5, 50, 50, 60, 48.5, 70, 47]).__mul__(50).astype(np.int16), shoren=np.array([5], np.uint16), shorek=np.array([1], np.uint8))
    before = area(lakes[0]["p"]); new, places = ponds.round_tips(lakes, [0, 0], 400, lambda k: tile); assert places == [tip] and list(new) == [(0, 0)]; d = new[0, 0]
    v = d["gv"].reshape(-1, 2) / 100; t = v[d["gi"].reshape(-1, 3)]; e = (t[:, 1, 0] - t[:, 0, 0]) * (t[:, 2, 1] - t[:, 0, 1]) - (t[:, 1, 1] - t[:, 0, 1]) * (t[:, 2, 0] - t[:, 0, 0])
    gone = before - area(lakes[0]["p"]); assert gone > 1 and (e > 0).all() and abs(e[5:].sum() / 2 - gone) < .05, (gone, e[5:].sum() / 2)
    shore = d["shore"].reshape(-1, 2) / 50; assert len(shore) == d["shoren"].sum() and np.hypot(*(shore - tip).T).min() > .5; w, n = lakes[0]["bank"], len(lakes[0]["p"]) // 2; assert w[0] == 2 and w[2] - w[1] == n - 1 and w[1] % n == (at + n - 1) % n; assert not ponds.tips(lakes)
    # The same corner at a change of shore material. The two edges must
    # continue to meet at the bank index, also when the pool runs backwards.
    split = dict(tile, shore=np.insert(tile["shore"], 4, tile["shore"][4:6]), shoren=np.array([3, 3], np.uint16), shorek=np.array([0, 1], np.uint8))
    d = ponds.blunt(split, 0, 0, np.array(tip), arc)
    joint = d["shoren"][0]; edges = d["shore"].reshape(-1, 2) / 50
    assert np.array_equal(edges[joint - 1], edges[joint]) and np.hypot(*(edges[joint] - arc[0])) < .02
    assert np.array_equal(d["shorek"], split["shorek"]) and np.hypot(*(edges - tip).T).min() > .5
# earth on both sides: a square corner becomes round too, one that points into the water, or has stone on one side, stays
bend = [0., 0., 30., 0., 30., 20., 15., 20., 15., 10., 0., 10.]; assert sorted(i for _, i, _ in ponds.tips([dict(z=3., p=bend, bank=[2, 0, 6])])) == [0, 1, 2, 3, 5]; assert [i for _, i, _ in ponds.tips([dict(z=3., p=bend, bank=[2, 0, 2])])] == [1] and not ponds.tips([dict(z=3., p=bend)])
two = [dict(z=3., p=[50., 50., 70., 47., 70., 53.]), dict(z=2., p=[30., 40., 50., 40., 50., 60., 30., 60.])]; assert not ponds.tips(two), "where the next pool begins the corner is a weir"
print("ok")
