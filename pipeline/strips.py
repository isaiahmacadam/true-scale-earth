# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Leftover strips between two paved surfaces. Streets, sidewalks and most paths are lines with a guessed width. Where two of them run side by side, 25 to 50 cm
of lawn are left over between them, all along the street, and nobody lays or mows such a strip. The walk beside it then reaches the curb. Where the City has a
street tree in it, the strip is real and only our widths are off: it gets the width a tree needs, if the walk can spare it. And where a mapped lawn ends in the middle of the strip between walk and curb, one half was lawn
and the other bare paving: such a strip is one thing, see halves(). Used by step 05."""
import numpy as np, shapely
from shapely import STRtree

THIN = .9        # m: narrower than this, nobody plants anything between two paved surfaces
LEAST = .3       # m2: smaller ones are the insides of corners
WALK = 1.5       # m that a walk keeps beside a tree
HALF = 1.6       # m: a ribbon of lawn beside a walk, and the paving behind it that is too narrow for the scan to judge (lawns.SLIVER)
CURB = 4         # m: how wide the paving between such a ribbon and the street may be to be part of the same strip
GREEN = ("grass", "forest", "gravel", "paved")
OTHER = (*GREEN, "sand", "turf", "band", "shorerock", "shoresand", "riprap")      # what is neither a strip's neighbour nor a strip
RIDE = ("road", "alley")
PLAIN = ("path", "paved", "alley", "plaza")


def polys(g): return [p for p in shapely.get_parts(shapely.make_valid(g)) if p.geom_type == "Polygon" and p.area > .003]
def whole(l): return shapely.multipolygons(l) if len(l) else shapely.Polygon()


def found(tile):
    """The strips in one tile, { surface: geometry }: [(surface it is now, piece)]. Beside a lawn, bare ground between two walks is paving like any other."""
    out = []
    for greens, no in ((GREEN[:-1], OTHER[:3] + OTHER[4:]), (GREEN[-1:], OTHER)):
        hard = [g for k, g in tile.items() if k not in no and not g.is_empty]
        if not hard or not any(k in tile for k in greens): continue
        hard = whole(polys(shapely.union_all(hard, grid_size=.01))); shut = hard.buffer(THIN / 2, quad_segs=3).buffer(-THIN / 2 - .01, quad_segs=3); near = whole(polys(whole(polys(shapely.set_precision(shapely.make_valid(shut), .01))).difference(hard, grid_size=.01)))
        out += [(k, p) for k in greens if k in tile for p in polys(whole(polys(tile[k])).intersection(near, grid_size=.01)) if p.area > LEAST]
    return out


def slivers(tile):
    """What is left of a paving where another one lies over most of it, narrower than anybody lays it: [(surface, piece)]."""
    out = []
    for k in PLAIN:
        if k not in tile or tile[k].is_empty: continue
        g = whole(polys(tile[k])); wide = whole(polys(shapely.set_precision(shapely.make_valid(g.buffer(-THIN / 2, quad_segs=3).buffer(THIN / 2 + .02, quad_segs=3)), .01))); out += [(k, p) for p in polys(g.difference(wide, grid_size=.01)) if p.area > LEAST]
    return out


def beside(tile, p, no=OTHER):
    """What runs along a strip: { surface: metres of common edge }."""
    line = p.boundary.buffer(.03); at = {}
    for k, g in tile.items():
        if k not in no and g.intersects(line): at[k] = sum(q.area for q in shapely.get_parts(g.intersection(line)) if q.geom_type == "Polygon") / .03
    return at


def narrow(g, wide):
    """The parts of an area that are narrower than `wide`."""
    return polys(g.difference(whole(polys(shapely.set_precision(shapely.make_valid(g.buffer(-wide / 2, quad_segs=3).buffer(wide / 2 + .02, quad_segs=3)), .01))), grid_size=.01))


def halves(tile, keep=None):
    """Strips along a street that are lawn at the walk and bare paving at the curb: [(surface, new surface, piece)]. Where the paved half is too narrow for the scan to
    tell what it is, all of it is lawn. Where it is wider, the scan has seen paving there, and the ribbon of lawn is only the ragged edge of what somebody mapped."""
    if "paved" not in tile or tile["paved"].is_empty or "grass" not in tile or tile["grass"].is_empty: return []
    x0, y0, x1, y1 = shapely.total_bounds(np.array(list(tile.values()), object)); rim = shapely.box(x0, y0, x1, y1).boundary
    ribbons = [p for p in narrow(tile["grass"], HALF) if p.area > LEAST]; bare = [p for p in narrow(tile["paved"], CURB) if p.area > 2 and p.intersection(rim).length < 2 * CURB]; near = STRtree(ribbons); out = []
    for p in bare:
        at = beside(tile, p); side = sum(at.get(k, 0) for k in (*RIDE, "bike"))
        if side < .15 * p.length or keep is not None and p.intersects(keep): continue
        mine = [q for q in (ribbons[i] for i in near.query(p, "dwithin", .03)) if q.intersection(p.buffer(.05)).area > .05 * .25 * q.length and sum(l for k, l in beside(tile, q, (*OTHER, *RIDE, "bike")).items()) > .25 * q.length]
        if sum(q.length for q in mine) < .3 * p.length: continue
        if 2 * p.area / p.length < HALF: out.append(("paved", "grass", p))
        else: out += [("grass", "paved", q) for q in mine if keep is None or not q.intersects(keep)]
    return out


def closed(tile, trees=(), keep=None):
    """-> the tile without its strips, and what changed: [(from, to, piece)]. `trees`: STRtree of street trees. `keep`: ground that a model or a person laid."""
    tile = {k: whole(polys(g)) for k, g in tile.items()}; out, moves = dict(tile), []; cut = lambda k, g: out.__setitem__(k, whole(polys(out[k].difference(g, grid_size=.01)))); add = lambda k, g: out.__setitem__(k, whole(polys(shapely.union_all([out[k], g], grid_size=.01))))
    for k, to, p in halves(out, keep): cut(k, p); add(to, p); moves.append((k, to, p))
    tile = dict(out)
    for k, p in found(tile):
        if keep is not None and p.intersects(keep): continue
        at = beside(tile, p, OTHER if k == "paved" else OTHER[:3] + OTHER[4:]); walks = {n: l for n, l in at.items() if n not in RIDE}
        if not walks or max(walks.values()) < .15 * p.length: continue      # between two roadways it is a traffic island
        to = max(walks, key=walks.get)
        if k != "paved" and len(trees) and len(trees.query(p, predicate="dwithin", distance=.4)):
            wide = 2 * p.area / p.length; more = polys(p.buffer(THIN + .1 - wide, join_style="mitre").intersection(out[to], grid_size=.01)); walk = out[to].intersection(p.buffer(6)); rest = walk.difference(whole(more)); firm = rest.buffer(-WALK / 2).buffer(WALK / 2)
            if more and firm.area > .9 * rest.area: cut(to, whole(more)); add(k, whole(more)); moves += [(to, k, q) for q in more]
            else: cut(k, p); add(to, p); moves.append((k, to, p))
        else: cut(k, p); add(to, p); moves.append((k, to, p))
    for k, p in slivers(out):
        if keep is not None and p.intersects(keep): continue
        at = {n: l for n, l in beside(out, p, OTHER[4:]).items() if n not in ("road", "bike", k)}
        if at and max(at.values()) > .3 * p.length and (k != "path" or max(at, key=at.get) not in GREEN): to = max(at, key=at.get); cut(k, p); add(to, p); moves.append((k, to, p))      # a trail through a lawn may be narrow
    return out, moves


def everywhere(final, moves):
    """The plain surfaces of the whole city after the same moves. What became paving of a special kind counts as sidewalk."""
    if not moves: return final
    to = {}; [to.setdefault(n if n in final else "sidewalk", []).append(p) for _, n, p in moves]; moved = whole(polys(shapely.union_all([p for *_, p in moves], grid_size=.01))); shapely.prepare(moved)
    gave = {a for a, *_ in moves}; gave |= set() if gave <= set(final) else {"sidewalk", "path", "plaza"}      # a street keeps its edge point by point: the curbs are made from it
    out = {k: whole([r for q in polys(g) for r in (polys(q.difference(moved, grid_size=.01)) if q.intersects(moved) else [q])]) if k in gave else g for k, g in final.items()}
    for n, l in to.items(): out[n] = whole(polys(shapely.union_all([out[n], *l], grid_size=.01)))
    return out


def street_trees(rows): return STRtree([r["g"] for r in rows if r["genus_name"] not in ("STUMP", None)])


# one tile at a time on several cores: each of them reads the list of trees once
TREES = ()
def ready(rows): global TREES; TREES = street_trees(rows)
def close(tile): return closed(tile, TREES)
