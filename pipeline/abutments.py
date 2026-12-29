# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Where a bridge comes down to the ground, the room below it gets too low to stand in. Real bridges end at a wall there, the abutment.
Without one, whoever rode in below a ramp was squeezed up through its deck."""
import numpy as np, shapely
from common import *
from raster import burn
import terraces

HEAD = 3.4          # metres from the ground up to the roadway: 1.5 of bridge and a rider's height
LEAST = 2.2         # a way that the map leads through below a bridge stays open down to this


LITTLE = 2          # square metres: what is smaller lies along the edge of a street that passes there
SCRAP = .8          # metres below a bridge from which on somebody sees what lies there


def scraps(road, spans, deck, land, streets, bridges):
    """Roadway that no street leads to: the street goes over the bridge, and the end of its asphalt stuck out below it, a scrap with a curb on the bank beside an underpass.
    `streets`: (line, half its width) of all that run on the ground, `bridges`: the lines of the bridges. Only where one goes on in the other: asphalt below a high bridge may be a yard or a car park."""
    heads = [(e, w) for g, w in streets for e in (shapely.get_point(g, 0), shapely.get_point(g, -1)) if any(b.distance(e) < 1 for b in bridges)]
    under = road.intersection(spans); seen = np.isfinite(deck) & (np.nan_to_num(deck) - land > SCRAP) & (burn(shapely.get_parts(under), 1.0) > 0); area = terraces.runs(seen, X0 - OX, Y0 - OY).buffer(.8).simplify(.5); shapely.prepare(area); out = []
    for p in shapely.get_parts(road.intersection(area).buffer(0)):       # cut straight across where the line of the street ends, and nothing where a street runs through
        heads_ = [e.buffer(w + 4) for e, w in heads if e.distance(p) < w + 4]; near = [g.buffer(w + .5, cap_style="flat") for g, w in streets if g.distance(p) < w + 1]; out += [q for q in shapely.get_parts(p.intersection(shapely.union_all(heads_)).difference(shapely.union_all(near))) if q.area > LITTLE and q.buffer(-.4).area > 0]
    print("scraps of roadway below bridges:", len(out), [(round(p.centroid.x), round(p.centroid.y), round(p.area)) for p in out]); return shapely.union_all(out)


def fronts(walls, spans, ways, floors):
    """Fit a straight abutment only across a single deck, between opposing edges.
    Leave the contour where a chord would narrow a passage or reach across a fork."""
    keep = shapely.STRtree([*ways, *(shapely.Point(x, y) for x, y, *_ in floors)])
    decks = shapely.STRtree(shapely.get_parts(spans))

    def fit(wall):
        a, b = np.array(wall.coords)[[0, -1]]
        length = np.linalg.norm(b - a)
        if length < 3 or length > 25: return wall
        candidates = decks.query(wall, predicate="within")
        if len(candidates) != 1: return wall
        deck = decks.geometries[candidates[0]]
        boundary = deck.boundary
        # The room contour ends 30 cm inside the outline. Stop the two returns at the actual edge.
        step = (b - a) / length
        ends = []
        for p, d in ((a, -step), (b, step)):
            hits = shapely.LineString([p, p + .75 * d]).intersection(boundary)
            if hits.geom_type != "Point" or hits.is_empty: return wall
            ends.append(hits)
        chord = shapely.LineString(ends)
        if not deck.covers(shapely.LineString([a, b])) or chord.hausdorff_distance(wall) > 3: return wall
        for i in keep.query(chord, predicate="dwithin", distance=3):
            path = keep.geometries[i]
            if chord.distance(path) < max(2.4, wall.distance(path)): return wall
        return chord

    return [fit(wall) for wall in walls]


def lines(spans, deck, land, ways, floors=()):
    """The walls across below the bridges. `spans`: the bridges, `deck`, `land`: heights on the grid of 1 m, `ways`: what leads through on the ground,
    `floors`: places on the floor of a passage that the scan shows (edges.passages). Such a passage stays open 4 m wide, however low it is."""
    room = deck - land; inside = (burn([spans], 1.0) > 0) & np.isfinite(room); shut = inside & (room < HEAD) & ~((burn([w.buffer(3) for w in ways if w.intersects(spans)], 1.0) > 0) & (room > LEAST))
    if len(floors): shut &= ~(burn([shapely.multipoints(np.asarray(floors)[:, :2]).buffer(2.2)], 1.0) > 0)
    low = terraces.runs(shut, X0 - OX, Y0 - OY).buffer(.8).buffer(-1.6).buffer(.8).simplify(.5); inner = spans.buffer(-.3); shapely.prepare(inner)
    out = [l for l in shapely.get_parts(shapely.line_merge(shapely.union_all([p.boundary.intersection(inner) for p in shapely.get_parts(low) if p.area > 6]))) if l.geom_type == "LineString" and l.length > 1.5]
    out = fronts(out, spans, ways, floors)
    print("walls below the ends of bridges:", len(out), round(sum(l.length for l in out)), "m"); return out
