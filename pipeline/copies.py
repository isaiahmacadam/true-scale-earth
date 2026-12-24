# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""One building in one place. The map holds some buildings two, three or four times: once by itself, once as a part of the block
around it, once more from another source. Copies stand in the same walls and take turns in front of each other: they flicker.

Of two outlines that are nearly the same, the one that we know more about stays. A smaller building that stands inside the
outline of a larger one keeps its ground, because its height was measured there and nowhere else, and the larger one is cut
round it. Where two merely overlap, the one that is taller at that place keeps the ground, from the bottom to its top: the other
one is hidden inside it there. This looks at the
whole city at once, so it finds copies on both sides of the border between two map tiles as well."""
import shapely
from shapely import STRtree
from shapely.geometry import Polygon

EVEN = .6               # metres: roofs closer than this count as equally tall
THIN = 1.6              # half the width of a strip that is only left because two outlines of one building differ
SAME = .7               # share of the ground of both together that two outlines of one building have in common
WITHIN = .85            # share of a small building that has to lie inside the larger outline
REST = .4               # a part of a building that keeps less than this share of its ground beside a taller copy goes altogether: no slivers
COPY = .35              # a building that keeps less than this share of its ground was a copy
STAND = 6.              # metres above a building's lowest floor where a part of it still counts as standing on the ground
LEAST = 3               # square metres shared before it matters: neighbours may lean on each other


def parts(g):
    return [q for q in shapely.get_parts(g) if q.geom_type == "Polygon" and q.area > LEAST]


def sort_out(B, given):
    """B: buildings from step 04. given: the entries of landmarks.json. Returns the buildings without copies, and a list of what went."""
    P = [[Polygon(p["o"], p["i"]).buffer(0) for p in b["prisms"]] for b in B]; foot = [shapely.union_all(p) for p in P]; tree = STRtree(foot); B = [dict(b) for b in B]
    known = lambda b: given.get(b["id"]) or given.get(b["name"] or "") or {}
    worth = [(bool(known(b)), bool(b["name"]), bool(b["sub"] or b["cls"]), bool(b["floors"]), -f.area, b["id"]) for b, f in zip(B, foot)]; out, gone, cut = [], [], 0
    share = lambda m, n: foot[m].intersection(foot[n]).area; lost = set(); beside = [[m for m in tree.query(f, "intersects") if m != n and share(m, n) > LEAST] for n, f in enumerate(foot)]
    for n in sorted(range(len(B)), key=lambda n: worth[n]):                  # the least known ones first
        if any(m not in lost and worth[m] > worth[n] and share(m, n) > SAME * (foot[m].area + foot[n].area - share(m, n)) for m in beside[n]) and "model" not in known(B[n]): lost.add(n)
    within = lambda m, n: foot[m].area < foot[n].area and share(m, n) > WITHIN * foot[m].area
    def taller(m, n, own):
        """Where building m stands on the ground and rises above everything that building n has there. Whole columns are compared, never
        single storeys: otherwise two towers cut each other in pieces, and the top of one is left in the air."""
        low = min(p["z"][0] for p in B[m]["prisms"]) + STAND; base = shapely.union_all([q for r, q in zip(B[m]["prisms"], P[m]) if r["z"][0] < low]); by = EVEN if (worth[m], m) > (worth[n], n) else -EVEN
        return shapely.union_all([q.intersection(base).difference(shapely.union_all([g for p, g in own if p["z"][1] > r["z"][1] + by])) for r, q in zip(B[m]["prisms"], P[m])])
    rivals = lambda n: [m for m in beside[n] if m not in lost and not within(m, n) and not within(n, m)]
    for n, b in enumerate(B):                            # what is left of a tower beside a taller copy of itself
        if n in lost or "model" in known(b) or len(P[n]) < 2 or not rivals(n): continue
        all_ = list(zip(b["prisms"], P[n])); hide = shapely.union_all([taller(m, n, all_) for m in rivals(n)]); bare = lambda g: g.difference(hide).buffer(-THIN).buffer(THIN).area; bad = [(p, g) for p, g in all_ if g.intersects(hide) and bare(g) < REST * g.area]
        keep = [(p, g) for p, g in all_ if not any(p is q or p["z"][0] > q["z"][1] - .3 and h.intersection(g).area > .5 * g.area for q, h in bad)]      # and what stood on it
        if keep and len(keep) < len(all_): b["prisms"], P[n] = [p for p, _ in keep], [g for _, g in keep]
    for n, b in enumerate(B):
        near = [m for m in beside[n] if m not in lost]
        if n in lost: gone.append((b["id"], *(round(v) for v in foot[n].centroid.coords[0]))); continue
        if not near or "model" in known(b): out.append(b); continue
        inner = [foot[m] for m in near if within(m, n)]; left, kept, touched = [], [], False; hide = shapely.union_all(inner + [taller(m, n, list(zip(b["prisms"], P[n]))) for m in rivals(n)])
        for p, g in zip(b["prisms"], P[n]):
            rest = g.difference(hide)
            if g.area - rest.area < LEAST: left.append(p); kept.append(g); continue
            touched = True; rest = rest.intersection(rest.buffer(-THIN, join_style="mitre").buffer(THIN * 1.05, join_style="mitre"))
            for q in parts(rest): q = shapely.geometry.polygon.orient(q.simplify(.05)); kept.append(q); left.append(dict(p, o=[list(v[:2]) for v in q.exterior.coords[:-1]], i=[[list(v[:2]) for v in h.coords[:-1]] for h in q.interiors]))
        if not touched: out.append(b); continue
        if shapely.union_all(kept).area < COPY * foot[n].area: gone.append((b["id"], *(round(v) for v in foot[n].centroid.coords[0]))); continue
        cut += 1; out.append(dict(b, prisms=left))
    return out, gone, cut


def stand(B, land, free=.5, high=8.):
    """Parts that the map puts in the air, on a lower part that nobody has drawn: they get their walls down to the ground. `land(x, y)`:
    the height of the ground. A part that rests on others, a roof on two shafts for example, stays. Returns the ids of the ones that changed."""
    P = [(n, p, Polygon(p["o"], p["i"]).buffer(0)) for n, b in enumerate(B) for p in b["prisms"]]; tree = STRtree([g for *_, g in P]); out = []
    for k, (n, p, g) in enumerate(P):
        c = g.representative_point(); down = land(c.x, c.y)
        if g.area < LEAST or p["z"][0] - down < high: continue
        under = [P[m][2] for m in tree.query(g, "intersects") if m != k and P[m][1]["z"][0] < p["z"][0] - .3 and P[m][1]["z"][1] > p["z"][0] - high]
        if g.difference(shapely.union_all(under)).area > free * g.area: out.append((B[n]["id"], k, min(q["z"][0] for q in B[n]["prisms"])))
    for i, k, z in out: P[k][1]["z"][0] = min(z, P[k][1]["z"][0])
    return [(i, *(round(v) for v in P[k][2].centroid.coords[0])) for i, k, _ in out]
