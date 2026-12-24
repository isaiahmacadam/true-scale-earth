# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Where a bridge comes down to the ground, the room below it gets too low to stand in. Real bridges end at a wall there, the abutment.
Without one, whoever rode in below a ramp was squeezed up through its deck."""
import numpy as np, shapely
from common import *
from raster import burn
import terraces

HEAD = 3.4          # metres from the ground up to the roadway: 1.5 of bridge and a rider's height
LEAST = 2.2         # a way that the map leads through below a bridge stays open down to this


def lines(spans, deck, land, ways):
    """The walls across below the bridges. `spans`: the bridges, `deck`, `land`: heights on the grid of 1 m, `ways`: what leads through on the ground."""
    room = deck - land; inside = (burn([spans], 1.0) > 0) & np.isfinite(room); shut = inside & (room < HEAD) & ~((burn([w.buffer(3) for w in ways if w.intersects(spans)], 1.0) > 0) & (room > LEAST))
    low = terraces.runs(shut, X0 - OX, Y0 - OY).buffer(.8).buffer(-1.6).buffer(.8).simplify(.5); inner = spans.buffer(-.3); shapely.prepare(inner)
    out = [l for l in shapely.get_parts(shapely.line_merge(shapely.union_all([p.boundary.intersection(inner) for p in shapely.get_parts(low) if p.area > 6]))) if l.geom_type == "LineString" and l.length > 1.5]
    print("walls below the ends of bridges:", len(out), round(sum(l.length for l in out)), "m"); return out
