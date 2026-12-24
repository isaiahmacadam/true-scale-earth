# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Where a bench stands and what it looks at. The map knows where benches are, but only 1 in 30 says which way it faces.

Nobody puts a bench with its back to the sea: near the water it looks at the water, anywhere else at the path it belongs to. It
stands beside the path, not on it, on a small slab of concrete, and next to a bench there is room for legs.
Used by 05_ground.py, which lays the slabs, and by 06_nature_props.py, which puts the benches on them."""
import math
import numpy as np, shapely
from shapely import STRtree
from shapely.geometry import LineString, Point, Polygon
from common import OX, OY, X0, X1, Y0, Y1, layer

VIEW = 45               # m: water closer than this is what one looks at
BACK, FRONT = .55, .95      # m of slab behind and before the middle of a bench
HALF, APART = 1.1, 2.3      # half the length of the slab; two benches are at least this far apart
OFF = .75               # m from the edge of a path to the middle of a bench beside it


def compass(tag):
    """The mapped direction as an angle from east, or None."""
    names = {n: i * 22.5 for i, n in enumerate("N NNE NE ENE E ESE SE SSE S SSW SW WSW W WNW NW NNW".split())}
    try: d = names[tag] if tag in names else float(tag)
    except (TypeError, ValueError): return None
    return math.radians(90 - d)


def toward(edge, p):
    """Direction from p to the nearest part of a line, judged from more than one point so that a dent in the shore does not turn a bench."""
    q = shapely.ops.nearest_points(edge, p)[0]; near = edge.intersection(q.buffer(9)); c = near.centroid if not near.is_empty else q
    return math.atan2((q.y + c.y) / 2 - p.y, (q.x + c.x) / 2 - p.x)


def slab_at(x, y, a):
    c, s = math.cos(a), math.sin(a); return Polygon([(x + c * u - s * v, y + s * u + c * v) for u, v in ((-BACK, -HALF), (FRONT, -HALF), (FRONT, HALF), (-BACK, HALF))])


def off_roads(seats, wheels, taken):
    """Nobody sits where others drive or ride: a bench on a roadway or a bike path (`wheels`) steps to the nearest place beside it, at most 6 m away and not in a
    house, in the water or in `taken`. Without such a place it is left out. The map draws many of them a little off, and road widths are estimates."""
    only = lambda g: [p for p in shapely.get_parts(g) if p.geom_type == "Polygon"]; parts = only(wheels); tree, no, out, moved, lost = STRtree(parts), STRtree(only(taken)), [], 0, 0
    stands = STRtree([Point(q[:2]) for q in seats]); free = lambda q, i: not len(tree.query(q, "dwithin", .8)) and not len(no.query(q, "dwithin", .4)) and all(k == i for k in stands.query(q, "dwithin", APART))
    for i, (x, y, a, slab) in enumerate(seats):
        p = Point(x, y); on = tree.query(p, "dwithin", .75)      # its feet, too, stay off the road, and the map of the ground knows it by whole metres
        if not len(on): out.append((x, y, a, slab)); continue
        best = None
        for r in (.75, 1.5, 2.25, 3, 4, 5, 6):
            near = [q for k in range(24) if free(q := Point(x + r * math.cos(k * math.pi / 12), y + r * math.sin(k * math.pi / 12)), i)]
            if near: best = min(near, key=lambda q: abs(math.remainder(math.atan2(q.y - y, q.x - x) - a - math.pi, math.tau))); break      # rather back than forward
        if best is None: lost += 1; continue
        moved += 1; out.append((best.x, best.y, a, slab_at(best.x, best.y, a)))
    print("benches that stood on a road or a bike path:", moved, "stepped beside it,", lost, "left out", flush=True); return out


def place(water, walks, houses, streets):
    """[(x, y, angle, slab or None)]. water: open water and lakes. walks: everything one walks or rides on. A house hides the water
    from a bench, and so does a street, unless the water is right behind it. On a pier one looks out, away from the land."""
    shores = STRtree([l for l in shapely.get_parts(shapely.segmentize(water.boundary, 60)) for l in [l]]) if not water.is_empty else None
    pieces = [p for p in shapely.get_parts(walks) if p.geom_type == "Polygon"]; tree = STRtree(pieces); rim = [p.boundary for p in pieces]; only = lambda g: [p for p in shapely.get_parts(g) if p.geom_type == "Polygon"]; no, walls = STRtree(only(houses) + only(streets)), len(only(houses)); bad = no.geometries; shapely.prepare(water)
    out, taken, sea_, tagged, moved = [], {}, 0, 0, 0
    for r in layer("infrastructure"):
        g = r["geometry"]
        if r["class"] != "bench" or g.geom_type != "Point" or not (X0 - OX + 3 < g.x < X1 - OX - 3 and Y0 - OY + 3 < g.y < Y1 - OY - 3): continue
        a = compass(dict(r["source_tags"] or []).get("direction")); tagged += a is not None; view = None
        if shores is not None:
            k = shores.query(g, "dwithin", VIEW)
            if len(k):
                s = shores.geometries[k[np.argmin(shapely.distance(shores.geometries[k], g))]]; view = toward(s, g); q = shapely.ops.nearest_points(s, g)[0]
                gaze = LineString([g, q]); hides = [k for k in no.query(gaze, "intersects") if bad[k].intersection(gaze).length > 1.5 and (k < walls or gaze.length > 14) and bad[k].distance(g) > 1.5]      # what is right beside a bench is a shelter without walls, not a house in its way
                if water.contains(g): view += math.pi
                elif hides: view = None
        on = tree.query(g, "within"); p = g
        if len(on):                                          # mapped on the path: to its edge, on the side away from the view
            i = on[0]; e = rim[i]; face_ = a if a is not None else view; q = shapely.ops.nearest_points(e, g)[0]
            if face_ is not None:
                ray = LineString([g, (g.x - math.cos(face_) * 12, g.y - math.sin(face_) * 12)]).intersection(e); hit = [c for c in shapely.get_parts(ray) if c.geom_type == "Point"]
                if hit and min(h.distance(g) for h in hit) < 6: q = min(hit, key=lambda h: h.distance(g))
            d = q.distance(g)
            if d > 6: slab_ok = False
            else:
                u = ((q.x - g.x) / d, (q.y - g.y) / d) if d > .05 else (-math.cos(face_ or 0), -math.sin(face_ or 0)); p = Point(q.x + u[0] * OFF, q.y + u[1] * OFF); moved += 1; slab_ok = True
                if len(tree.query(p, "within")) or len(no.query(p, "within")) or water.distance(p) < 1: p = g; slab_ok = False
            if a is None: a = view if view is not None else (math.atan2(q.y - g.y, q.x - g.x) + math.pi if d > .05 else 0)
        else:
            k = tree.query(g, "dwithin", 14); slab_ok = True
            if a is None and view is not None: a = view
            if len(k):
                i = k[np.argmin(shapely.distance(tree.geometries[k], g))]; q = shapely.ops.nearest_points(rim[i], g)[0]; d = q.distance(g); u = ((q.x - g.x) / max(d, .01), (q.y - g.y) / max(d, .01))
                if a is None: a = math.atan2(u[1], u[0])
                if d < OFF: p = Point(q.x - u[0] * OFF, q.y - u[1] * OFF)
            elif a is None: a = r.get("a", 0.)
        sea_ += view is not None
        if any(math.hypot(p.x - x, p.y - y) < APART for i in (-1, 0, 1) for j in (-1, 0, 1) for x, y in taken.get((int(p.x // 3) + i, int(p.y // 3) + j), ())): continue
        taken.setdefault((int(p.x // 3), int(p.y // 3)), []).append((p.x, p.y))
        slab = slab_at(p.x, p.y, a) if slab_ok else None
        out.append((p.x, p.y, a, slab))
    print("benches", len(out), "that look at water", sea_, "with a mapped direction", tagged, "moved off the path", moved, flush=True); return out
