# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""A street beside a wall is drawn level up to its edge, though the land has only one height every 4 m. Run: python tests/hold_test.py"""
import json, os, sys
from pathlib import Path
os.environ.setdefault("CITY", "vancouver"); sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "pipeline"))
import numpy as np
import above_sea, common, hold

N = 160; Y, X = np.mgrid[:N, :N] + .5; none = np.zeros((N, N), bool); no_deck = np.full((N, N), np.nan, np.float32)


def drawn(q):
    """What common.drawn does, for a map of this size."""
    j, w = hold.parts(0, q.shape[0] * 4, q.shape[0]); i, u = hold.parts(0, q.shape[1] * 4, q.shape[1])
    return np.einsum("ya,xb,yaxb->yx", w, u, q[j][:, :, i])


def sag(q, ground, way): return float(np.abs(drawn(q) - ground)[way].max())


# Same curved ground as Land.grid in paving.test.js. The middle mixes all nine samples.
curve = json.loads(Path(__file__).with_name("ground-curve.json").read_text())
x, y, want = np.array(curve["samples"]).T
assert np.array_equal(above_sea.level(np.array(curve["cm"]), x, y), want)
assert np.array_equal(common.drawn(0, 1, heights=np.array(curve["cm"]))[y.astype(int), x.astype(int)], want)

# The saddle in tests/paving.test.js. The slope out to each edge changes with the other coordinate.
y, x = np.mgrid[-14:16:4, -14:16:4]; cm = 2000 + x * y
y, x = np.mgrid[:32, :32] + .5; want = 2000 + (x - 16) * (y - 16)
assert np.array_equal(drawn(cm), want)
assert np.array_equal(common.drawn(heights=cm), want)
assert np.array_equal(above_sea.level(cm, x, y), want)
y, x = np.mgrid[:33, :33]
assert np.array_equal(common.drawn(0, 1, heights=cm), 2000 + (x - 16) * (y - 16))
# The middle stays quadratic. Beyond the map the slope stops at the boundary.
q = np.broadcast_to([0, 8, 0], (3, 3))
assert np.array_equal(above_sea.level(q, [-1, 0, 2, 4, 6, 8, 10, 12, 13], 6), [-4, -4, 0, 4, 6, 4, 0, -4, -4])


coarse = lambda g: g.reshape(N // 4, 4, N // 4, 4).mean(axis=(1, 3)).astype(np.float32); rim = lambda m: m & (X > 30) & (X < 130)

for turn in (0, .3, 1):                             # along the grid and across it
    side = (Y - 80 - (X - 80) * turn) / np.hypot(1, turn); road = (side > 0) & (side < 9); ground = np.where(side > 0, 12., 7.).astype(np.float32); q = coarse(ground); mid = road & (np.hypot(X - 80, Y - 80) < 45)
    was = sag(q, ground, mid); new, done = hold.streets(q, ground, drawn(q), road, no_deck, none); now = np.abs(drawn(new) - ground)[mid]
    assert was > 1.5 and len(done) >= 1, "without help the edge of the road sinks"
    assert now.mean() < .12 and np.quantile(now, .95) < .4, "the road keeps its height"
    far = np.abs(side) > 30; assert np.abs(drawn(new) - drawn(q))[far].max() < .03, "land further off stays as it is"

# a road at the foot of the wall is not buried
road = (Y > 70) & (Y < 80); ground = np.where(Y > 80, 12., 7.).astype(np.float32); q = coarse(ground); new, _ = hold.streets(q, ground, drawn(q), road, no_deck, none); assert sag(new, ground, rim(road)) < .5 * sag(q, ground, rim(road))

# ways right above and right below a wall that both want to be level do not swing the land beside them into mounds and pits
for turn in (0, .3, .6, 1):
    side = (Y - 80 - (X - 80) * turn) / np.hypot(1, turn); ground = np.where(side > 0, 5.5, 1.5).astype(np.float32); q = coarse(ground); new, done = hold.streets(q, ground, drawn(q), none, no_deck, none, walk=np.abs(side) < 3)
    mid = np.hypot(X - 80, Y - 80) < 45; assert done and drawn(new)[mid & (side < -6)].max() < 2 and drawn(new)[mid & (side > 6)].min() > 5, "a mound at the foot, or a pit at the top"

# where a bridge goes on from the road, the ground stays below it
deck = np.where(Y < 78, 12., np.nan).astype(np.float32); road = (Y > 78) & (Y < 86); ground = np.where(Y > 77, 12., 5.).astype(np.float32); q = coarse(ground); new, _ = hold.streets(q, ground, drawn(q), road, deck, none)
assert sag(new, ground, rim(road)) < .2 and (drawn(new) - deck)[rim(Y < 74)].max() < -.2, "no hill comes through the bridge"

# a path below a bridge keeps its floor between two banks, though the bridge lies above it
gap = np.abs(X - 80) < 2.5; over = np.where(np.abs(Y - 80) < 8, 14., np.nan).astype(np.float32); ground = np.where(gap, 9., 12.).astype(np.float32); q = coarse(ground); mid = (np.abs(X - 80) < 1.5) & (np.abs(Y - 80) < 12)
new, _ = hold.streets(q, ground, drawn(q), none, over, none, below=(np.abs(X - 80) < 1.6) & (np.abs(Y - 80) < 20)); assert sag(q, ground, mid) > .4 and sag(new, ground, mid) < .25, (sag(q, ground, mid), sag(new, ground, mid))

# level ground, an even slope and the sea stay exactly as they were
for ground in (np.full((N, N), 5., np.float32), (Y * .08).astype(np.float32)):
    q = coarse(ground); new, done = hold.streets(q, ground, drawn(q), Y > 60, no_deck, none); assert not done and np.abs(new - q).max() < .011, (done, np.abs(new - q).max())
ground = np.where(Y > 80, 3., -5.).astype(np.float32); q = coarse(ground); new, done = hold.streets(q, ground, drawn(q), Y < 80, no_deck, Y < 80); assert not done, "nobody drives on the sea"
print("ok: streets keep their height beside a wall")
