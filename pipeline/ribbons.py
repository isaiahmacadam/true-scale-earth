# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Ways that run a step apart are paved as one. The map draws the two directions of a bike path as two lines, and the walk beside them as
a third. Drawn at their widths they leave ribbons of lawn or slabs between them that nobody would build, and long pointed wedges where they part.
And where a way leads nowhere it ends straight across, not in a half circle."""
import numpy as np, shapely
from shapely import LineString, Point, STRtree

GAP = 1.3               # m: anything narrower than this between two ways is paved
LEAST = .02             # m2: crumbs of the arithmetic


def pieces(g): return [p for p in shapely.get_parts(shapely.make_valid(g)) if p.geom_type == "Polygon" and p.area > LEAST]


def as_one(bike, path, walk, road, gap=GAP):
    """The bike paths, the footpaths and how many m2 joined them. What lies between two bike paths becomes bike path, what lies between
    any of them and a path or a sidewalk (`walk`) becomes path. `road` stays as it is: a verge beside a street is meant."""
    close = lambda g: g.buffer(gap / 2, quad_segs=3).buffer(-gap / 2 - .01, quad_segs=3)
    a = shapely.union_all(pieces(close(bike).difference(shapely.union_all([bike, road, walk, path])))); bike_ = bike.union(a.buffer(.02)) if not a.is_empty else bike
    near = shapely.union_all([bike_, path]); beside = walk.intersection(near.buffer(gap)); every = near.union(beside)
    b = [p for p in pieces(close(every).difference(shapely.union_all([every, road, walk]))) if p.distance(near) < .05]; b = shapely.union_all(b)
    return bike_, path.union(b.buffer(.02)) if not b.is_empty else path, round(a.area + b.area)


def straight_ends(rows, every):
    """The area of the ways in `rows` (g: the line, w: half its width, or what the scan shows of it: its area, and half of its greatest width, see widths.py). `every`: all lines of the map. An end that no other line touches is cut straight."""
    tree = STRtree(every); out = []
    for r in rows:
        g, w = r["g"], r.get("half", r["w"]); area = r.get("area") or g.buffer(w, quad_segs=5)
        for line in shapely.get_parts(g):
            c = shapely.get_coordinates(line)
            if line.geom_type != "LineString" or line.length < w: continue
            for end, back in ((c[0], line.interpolate(min(1., line.length / 2))), (c[-1], line.interpolate(-min(1., line.length / 2)))):
                p = Point(end); near = [every[k] for k in tree.query(p, "dwithin", .5)]
                if len(near) != 1 or near[0].geom_type != "LineString" or near[0].boundary.is_empty or near[0].boundary.distance(p) > .5: continue        # a crossing, a branch, or the line goes on as a bridge
                d = end - np.array([back.x, back.y]); d /= max(np.hypot(*d), 1e-6); area = area.difference(LineString([end, end + d * (w + .1)]).buffer(w + .1, cap_style="flat"))
        out.append(area)
    return shapely.union_all(out)
