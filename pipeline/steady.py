# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Now and then GEOS stops on sound polygons while it puts them together on a grid ("TopologyException: Ring edge missing"), and hours of
work on the ground are lost. on_grid() then does the same without the grid and sets the result on it. Every other error stays one."""
import shapely


def on_grid(shapes, grid, union=None):
    """The union of polygons on a grid of so many metres."""
    union = union or shapely.union_all
    try: return union(shapes, grid_size=grid)
    except shapely.errors.GEOSException as e:
        if "Ring edge missing" not in str(e): raise
        free = union(shapes); got = shapely.set_precision(shapely.set_precision(free, grid), 0)      # on the grid, but free for what comes next, like every other result
        off = got.symmetric_difference(free).area
        if not got.is_valid or got.geom_type not in ("Polygon", "MultiPolygon") or off > min(grid * free.length, .01 * free.area): raise      # no edge moves further than the grid is wide, and nothing thin is swallowed
        print(f"put together without the grid, then set on it: {free.area:.1f} m2, {off:.3f} m2 different: {e}", flush=True); return got
