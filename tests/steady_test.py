# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""When GEOS gives up on a grid, the polygons still come together. Nothing changes where it gets through, and no other error is hidden."""
import sys; from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "pipeline"))
import numpy as np, shapely
from shapely.geometry import Point, box
from steady import on_grid
rng = np.random.default_rng(4); shapes = [Point(*p).buffer(r, quad_segs=5) for p, r in zip(rng.uniform(0, 60, (300, 2)), rng.uniform(.3, 4, 300))]
want = shapely.union_all(shapes, grid_size=.01); assert on_grid(shapes, .01).equals_exact(want, 0)

def breaks(text):
    calls = []
    def union(g, grid_size=None):
        calls.append(grid_size)
        if grid_size is not None: raise shapely.errors.GEOSException(text)
        return shapely.union_all(g)
    return union, calls
RING = "TopologyException: Ring edge missing at 1 1"; union, calls = breaks(RING); got = on_grid(shapes, .01, union)
assert calls == [.01, None] and got.is_valid and shapely.get_precision(got) == shapely.get_precision(want)
xy = shapely.get_coordinates(got); assert np.allclose(xy, xy.round(2), atol=1e-9)
assert abs(got.area - want.area) < .002 * want.area and got.symmetric_difference(want).area < .02 * want.length

# another error is no reason to try again, and a shape that the grid swallows or turns into a line is not handed on
for text, these, tries in (("IllegalArgumentException: Overlay input is mixed-dimension", shapes, 1), (RING, [box(0, 0, .004, 200)], 2), (RING, [box(0, 0, .004, .004)], 2)):
    union, calls = breaks(text)
    try: on_grid(these, .01, union)
    except shapely.errors.GEOSException as e: assert str(e) == text and len(calls) == tries
    else: raise AssertionError(f"went through: {text}")
print("steady: ok")
