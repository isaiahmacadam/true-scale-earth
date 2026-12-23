"""One building in one place. The map holds some buildings two, three or four times: once by itself, once as a part of the block
around it, once more from another source. Copies stand in the same walls and take turns in front of each other: they flicker.

Of two outlines that are nearly the same, the one that we know more about stays. A smaller building that stands inside the
outline of a larger one keeps its ground, because its height was measured there and nowhere else, and the larger one is cut
round it. Where two merely overlap, the taller keeps the ground: the lower one is hidden inside it there. This looks at the
whole city at once, so it finds copies on both sides of the border between two map tiles as well."""
import shapely
from shapely import STRtree
from shapely.geometry import Polygon

EVEN = .6               # metres: roofs closer than this count as equally tall
THIN = 1.6              # half the width of a strip that is only left because two outlines of one building differ
SAME = .7               # share of the ground of both together that two outlines of one building have in common
WITHIN = .85            # share of a small building that has to lie inside the larger outline
COPY = .35              # a building that keeps less than this share of its ground was a copy
LEAST = 3               # square metres shared before it matters: neighbours may lean on each other


def parts(g):
    return [q for q in shapely.get_parts(g) if q.geom_type == "Polygon" and q.area > LEAST]


def sort_out(B, given):
    """B: buildings from step 04. given: the entries of landmarks.json. Returns the buildings without copies, and a list of what went."""
    P = [[Polygon(p["o"], p["i"]).buffer(0) for p in b["prisms"]] for b in B]; foot = [shapely.union_all(p) for p in P]; tree = STRtree(foot)
    known = lambda b: given.get(b["id"]) or given.get(b["name"] or "") or {}
    worth = [(bool(known(b)), bool(b["name"]), bool(b["sub"] or b["cls"]), bool(b["floors"]), -f.area, b["id"]) for b, f in zip(B, foot)]; out, gone, cut = [], [], 0
    share = lambda m, n: foot[m].intersection(foot[n]).area; lost = set(); beside = [[m for m in tree.query(f, "intersects") if m != n and share(m, n) > LEAST] for n, f in enumerate(foot)]
    for n in sorted(range(len(B)), key=lambda n: worth[n]):                  # the least known ones first
        if any(m not in lost and worth[m] > worth[n] and share(m, n) > SAME * (foot[m].area + foot[n].area - share(m, n)) for m in beside[n]) and "model" not in known(B[n]): lost.add(n)
    within = lambda m, n: foot[m].area < foot[n].area and share(m, n) > WITHIN * foot[m].area
    for n, b in enumerate(B):
        near = [m for m in beside[n] if m not in lost]
        if n in lost: gone.append((b["id"], *(round(v) for v in foot[n].centroid.coords[0]))); continue
        if not near or "model" in known(b): out.append(b); continue
        inner = [foot[m] for m in near if within(m, n)]; near = [m for m in near if not within(m, n) and not within(n, m)]; left, kept, touched = [], [], False
        for p, g in zip(b["prisms"], P[n]):
            top = p["z"][1]; hide = inner + [q for m in near for r, q in zip(B[m]["prisms"], P[m]) if r["z"][1] > top + EVEN or r["z"][1] > top - EVEN and worth[m] > worth[n]]
            rest = g.difference(shapely.union_all(hide)) if hide else g
            if g.area - rest.area < LEAST: left.append(p); kept.append(g); continue
            touched = True; rest = rest.intersection(rest.buffer(-THIN, join_style="mitre").buffer(THIN * 1.05, join_style="mitre"))
            for q in parts(rest): q = shapely.geometry.polygon.orient(q.simplify(.05)); kept.append(q); left.append(dict(p, o=[list(v[:2]) for v in q.exterior.coords[:-1]], i=[[list(v[:2]) for v in h.coords[:-1]] for h in q.interiors]))
        if not touched: out.append(b); continue
        if shapely.union_all(kept).area < COPY * foot[n].area: gone.append((b["id"], *(round(v) for v in foot[n].centroid.coords[0]))); continue
        cut += 1; out.append(dict(b, prisms=left))
    return out, gone, cut
