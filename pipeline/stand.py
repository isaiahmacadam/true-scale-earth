# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Nothing of a building hangs in the air: a part that touches nothing below it gets a column down to the part beneath."""
import shapely
from shapely.geometry import Polygon

GAP, LOW = .6, 1.2      # metres, the same limits as in tools/check-floating.mjs


def stand(prisms, base, beside=None):
    """prisms: [{o: outline, i: holes, z: [bottom, top]}] of one building. Adds what is missing between two parts.

    The column has the outline that both parts share, so a wide lookout on a narrow shaft stays wide on narrow.
    beside(outline) says whether another building touches a part; a walkway between two buildings is held by them.
    """
    P = [Polygon(p["o"], p["i"]).buffer(0) for p in prisms]; Z = [p["z"] for p in prisms]; out = list(prisms); up = {k for k, z in enumerate(Z) if z[0] <= base + LOW}
    while True:
        grown = True
        while grown:
            grown = [n for n in range(len(P)) if n not in up and any(Z[n][0] <= Z[k][1] + GAP and Z[k][0] <= Z[n][1] + GAP and P[n].distance(P[k]) < .3 for k in up)]; up |= set(grown)
        free = sorted((n for n in range(len(P)) if n not in up), key=lambda n: Z[n][0])
        if not free: return out
        for n in free:                                                  # the lowest one first: what stands on it is then held too
            up.add(n)
            if beside and beside(P[n]): break
            under = [(Z[k][1], P[n].intersection(P[k])) for k in range(len(P)) if k != n and k in up and Z[k][1] <= Z[n][0]]; under = [(z, g) for z, g in under if g.area > 1]
            if not under: break                                         # nothing below but the street: tools/check-floating.mjs reports it
            top, shape = max(under, key=lambda u: u[0])
            for g in shapely.get_parts(shape):
                if g.geom_type == "Polygon" and g.area > 1: g = shapely.geometry.polygon.orient(g.simplify(.05)); out.append(dict(prisms[n], o=[list(q[:2]) for q in g.exterior.coords[:-1]], i=[[list(q[:2]) for q in h.coords[:-1]] for h in g.interiors], z=[top, Z[n][0]]))
            break
