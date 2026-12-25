# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Run: python3 tests/pieces_test.py. Trees on a low roof don't grow with the tower beside them, real twin towers do, a piece above the scan is found,
and trees in a roof garden are no rooms."""
import sys, pathlib; sys.path[:0] = [str(pathlib.Path(__file__).resolve().parents[1] / "pipeline")]
import numpy as np, shapely
from shapely.geometry import box
from pieces import apart, excess, leaves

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
print("pieces ok")
