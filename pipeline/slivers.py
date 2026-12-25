# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Takes slivers of land out of the water of a finished map, with the wall round each, which stands there like a pillar.

A repair for maps whose step 05 ran before ponds.soften() knew that the pieces of a creek meet. A map built after that has none, and this
changes nothing then. Seconds: python pipeline/slivers.py vancouver [--look]"""
import sys
import numpy as np
import shapely

LAND, NARROW = 1., .5                                           # m²: the smallest rock that the map knows has 7. m: and wider


def rings(d):
    """The closed or cut outlines in the arrays of a tile that go round almost nothing: index and outline."""
    v = d["shore"].reshape(-1, 2) / 50; o = 0; out = []
    for i, n in enumerate(d["shoren"]):
        c = v[o:o + n]; o += int(n)
        if n < 3: continue
        shut = np.hypot(*(c[0] - c[-1])) < .05; edge = [(abs(c[[0, -1], k] - e) < .05).all() for k in (0, 1) for e in (0, 400)]
        if not shut and not any(edge): continue                                     # one that the rim of the tile cuts ends there twice
        p = shapely.make_valid(shapely.Polygon(c if len(c) > 3 or not shut else [*c, c[0]]))
        if p.area < LAND and 2 * p.area / max(p.length, .1) < NARROW and p.length < 60: out.append((i, p))
    return out


def clear(d):
    """The arrays without these slivers, and how many there were."""
    l = rings(d)
    if not l: return d, 0
    gone = {i for i, _ in l}; n = d["shoren"].astype(int); keep = np.repeat([i not in gone for i in range(len(n))], n); d = dict(d); d["shore"] = d["shore"].reshape(-1, 2)[keep].reshape(-1); own = np.array([i not in gone for i in range(len(n))]); d["shoren"] = d["shoren"][own]
    if len(d.get("shorek", [])) == len(own): d["shorek"] = d["shorek"][own]
    area = shapely.union_all([p for _, p in l]).buffer(.06); shapely.prepare(area); gi, gni, v0, i0 = [], d["gni"].copy(), 0, 0
    for k, (a, b) in enumerate(zip(d["gnv"], d["gni"])):
        v = d["gv"][v0:v0 + a * 2].reshape(-1, 2) / 100; t = d["gi"][i0:i0 + b].reshape(-1, 3); v0 += int(a) * 2; i0 += int(b); m = v[t].mean(1); stay = ~shapely.contains_xy(area, m[:, 0], m[:, 1]) if len(t) else np.ones(0, bool); gi.append(t[stay].reshape(-1)); gni[k] = stay.sum() * 3
    d["gi"], d["gni"] = np.concatenate(gi).astype(d["gi"].dtype), gni; return d, len(l)


if __name__ == "__main__":
    from importlib import import_module
    import seams
    from common import OUT
    B = import_module("18_beaches"); n = 0
    for i, j, *_ in B.MAN["tiles"]:
        p = OUT / f"tiles/{i}_{j}.bin"; m, d = B.read(p)
        for _, q in rings(d) if "--look" in sys.argv else []: print(f"  {m['x'] + q.centroid.x:.0f}, {m['y'] + q.centroid.y:.0f}: {q.area:.1f} m2, {q.length:.0f} m of wall")
        new, k = clear(d); n += k
        if k and "--look" not in sys.argv: seams.pack(p, m, new)
    print("slivers of land in the water", n)
