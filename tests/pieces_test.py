# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Run: python3 tests/pieces_test.py. Trees on a low roof don't grow with the tower beside them, real twin towers do, a piece above the scan is found,
and trees in a roof garden are no rooms, also where a crown was cut into level slices."""
import sys, pathlib; sys.path[:0] = [str(pathlib.Path(__file__).resolve().parents[1] / "pipeline")]
import numpy as np, shapely
from shapely.geometry import box
from pieces import apart, court, excess, leaves, setback, terraces

gx, gy = np.meshgrid(np.arange(100) + .5, np.arange(80) + .5); z = np.full(gx.shape, 9.)
tower, twin, tree = box(0, 0, 50, 30), box(60, 0, 100, 30), box(10, 50, 20, 58)
inside = lambda g: shapely.contains_xy(g, gx, gy)
z[inside(tower)] = 100; z[inside(twin)] = 100; z[inside(tree)] = 14
up, low = apart([tower, tree], z > 50, gx, gy); assert up == [tower] and low == [tree], "the tree went up with the tower"
up, low = apart([tower, twin], z > 50, gx, gy); assert up == [tower, twin] and not low, "one of two real towers was cut off"
part = box(0, 0, 60, 30); up, low = apart([part], z > 50, gx, gy); assert up == [part] and not low, "a tower with a lower edge was cut off"
up, low = apart([tree], z > 50, gx, gy); assert up == [tree] and not low, "a building may not lose its last piece"
look = lambda g: z[inside(g)]; ring = lambda g: list(g.exterior.coords)
assert excess(ring(tree), [], 100, 0, look) == 86, "a pillar of 86 m was not found"; assert excess(ring(tower), [], 100, 0, look) == 0; assert excess(ring(part), [], 100, 0, look) == 0, "a real tower was called wrong"
crown = box(60, 50, 72, 60); z[inside(crown)] = 12 + np.random.default_rng(1).uniform(-2, 2, inside(crown).sum()); full, none = lambda g: .8, lambda g: .1
assert leaves(crown, look, full, 9, 3), "a crown on a low roof stayed as a room"
assert not leaves(crown, look, none, 9, 3), "a rough thing without holes was taken for a tree"; assert not leaves(tree, look, full, 9, 5), "a level roof was taken for a tree"
assert not leaves(crown, look, full, 80, 3), "machines on a tower were taken for trees"; assert not leaves(crown.boundary.buffer(.6), look, full, 9, 3), "the wall round the machines was taken for a tree"
# a slice cut out of a crown at one height looks level as a whole, and is still rough from one step to the next
rough, even = lambda g: .25, lambda g: .05
cut = lambda g: np.random.default_rng(3).uniform(13.4, 14.6, inside(g).sum())      # rough by .25 m from step to step, as `rough` says
assert leaves(tree, cut, full, 9, 5, rough), "a level slice of a crown stayed as a room"; assert not leaves(tree, look, full, 9, 5, even), "a level roof with a mast on it was taken for a tree"
assert not leaves(tree, look, full, 30, 5, rough), "the conveyor of a silo was taken for a tree"; assert not leaves(box(0, 60, 60, 66), look, full, 9, 3, rough), "a long level ridge of glass was taken for a tree"
# a level roof with railings and plants on it, and a roof of open beams, through which the scan sees the floor below
flat = lambda g: np.where(np.arange(inside(g).sum()) % 2, 9.9, 10.1); beams = lambda g: np.where(np.arange(inside(g).sum()) % 9 < 5, 12., np.random.default_rng(2).uniform(8, 11, inside(g).sum()))
assert not leaves(box(0, 0, 6, 6), flat, lambda g: .54, 7, 3, lambda g: .2), "a small level roof was taken for a tree"; assert not leaves(box(0, 0, 10, 2.5), flat, lambda g: .65, 7, 3, lambda g: .2), "a narrow level roof was taken for a tree"
assert not leaves(box(0, 0, 12, 8), beams, lambda g: .6, 9, 3, rough), "a roof of open beams was taken for a tree"
# A low terrace can be less than 16% of the floor. A fringe or scattered low returns cannot establish one.
x, y = gx / 2, gy / 2
floor = box(0, 0, 50, 40); high = np.full(x.shape, 22.)
check = lambda z: setback(floor, z, 12, z > 17, x, y)
assert check(np.where(x < 1., 12, high)) is None, "a single tower lost a narrow rim"
assert check(np.where((x % 3 < 1) & (y % 3 < 1), 12, high)) is None, "scattered points became a roof"
assert check(np.where((x < 6) & (y < 20), 12, high)) is not None, "a broad lower terrace was lifted"
strip = box(-1, -1, 6, 20); room = box(4, 14, 10, 18)
parts = [[floor, 1, 22], [room, 22, 25], [box(15, 10, 32, 23), 22, 90]]
level = lambda g: np.full(300, 12.)
split = terraces(parts, [(floor, 12, strip)], level, even, none)
assert len(split) == 4 and split[0] == [floor, 1, 12] and split[1][1:] == [12, 22]
assert split[1][0].covers(room) and split[2:] == parts[1:], "a tower or a roof room lost its place"
assert terraces(parts, [(floor, 12, box(0, 0, 30, 30))], level, even, none) == parts, "an uncertain cut took most of a floor"
assert terraces(parts, [(floor, 12, strip)], level, lambda g: .7, none) == parts, "striped scan returns cut through a roof"
assert terraces(parts, [(floor, 12, strip)], lambda g: np.full(300, 22.), even, none) == parts, "the trace ran past a terrace"
assert terraces(parts, [(floor, 12, box(2, -1, 5, 41))], level, even, none) == parts, "a separate wing disappeared"
# The 32 m² must be together, at the right height and with enough actual returns.
assert check(np.where(x < 8, 9., high)) is None
assert check(np.where((x > 10) & (x < 11.5), 12, high)) is None
small = (x < 4) & ((y < 6) | (y > 34))
assert check(np.where(small, 12, high)) is None
assert check(np.where((x < 8) & (np.arange(x.shape[1]) % 2 == 1), 12, high)) is None
assert not check(np.where(x < 6, 12, high))[x >= 6].any()
# Check the original grid on the proposed cut, including its roughness, missing cells and echo count.
def split_at(cut=strip, height=12, samples=level, step=even, echoes=none):
    return terraces([[floor, 1, 22]], [(floor, height, cut)], samples, step, echoes)
for samples in [lambda g: np.full(99, 12.), lambda g: np.full(300, 10.), lambda g: np.r_[np.full(210, 12.), np.full(90, 20.)]]:
    assert len(split_at(samples=samples)) == 1
assert len(split_at(step=rough, echoes=full)) == 1 and len(split_at(step=rough)) == 2
assert len(split_at(step=lambda g: .36)) == 1
for h in (2.4, 19.1): assert len(split_at(height=h, samples=lambda g: np.full(300, h))) == 1
for cut in (box(-1, -1, 3, 6), box(-1, -1, 22, 31), box(1.4, -1, 9, 21), box(.05, -1, 9, 21)):
    assert len(split_at(cut)) == 1, "a tiny cut, missing floor or strip of wall got through"
# A narrow tip is simplified before measuring clearance. A supported room cannot be simplified away.
notch = box(-1, -1, 6, 20).union(box(5, 9, 6.15, 9.5))
assert len(split_at(notch)[1][0].exterior.coords) == 7
# A failed first cut cannot veto a good second one. Two genuine levels are kept, whatever their input order.
cuts = [(floor, 12, strip), (floor, 16, box(44, 20, 51, 41))]
for order in (cuts, cuts[::-1]):
    run = lambda look: terraces([[floor, 1, 22]], order, look, even, none)
    assert [h for _, _, h in run(lambda g: np.full(300, 16.))] == [16, 22]
    assert [h for _, _, h in run(lambda g: np.full(300, 12. if g.centroid.x < 25 else 16.))] == [12, 16, 22]
for start in (.3, 4.7):
    beam = [[floor, 1, 22], [box(start, 10, 10, 10.24), 22, 25]]
    assert terraces(beam, [(floor, 12, strip)], level, even, none) == beam, "simplifying took the foot of a narrow room"
# A surveyed court can reach under a canopy. The floor stays joined to the walls above it.
record = dict(id="court", level=9.7, clear=list(strip.exterior.coords))
storeys = [[floor, 1, 10], [floor.buffer(-.5), 10, 30], [box(11, 11, 15, 15), 30, 45]]
opened = court(storeys, record)
assert opened[0][2] == opened[1][1] == 9.7 and opened[2] == storeys[2]
assert opened[1][0].intersection(strip).area == 0 and opened[0][0] == floor
aligned = court([[floor, 1, 10], [floor, 10, 30]], record)
assert aligned[1][1:] == [9.7, 30] and aligned[1][0].intersection(strip).area == 0
for changes in [dict(level=15), dict(clear=list(box(5, 5, 22, 21).exterior.coords))]:
    try: court(storeys, dict(record, **changes))
    except ValueError: pass
    else: raise AssertionError("a stale floor or a missing support passed")
print("pieces ok")
