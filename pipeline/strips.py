# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Leftover strips between two paved surfaces. Streets, sidewalks and most paths are lines with a guessed width. Where two of them run side by side, 25 to 50 cm
of lawn are left over between them, all along the street, and nobody lays or mows such a strip. The walk beside it then reaches the curb. Where the City has a
street tree in it, the strip is real and only our widths are off: it gets the width a tree needs, if the walk can spare it. And where a mapped lawn ends in the middle of the strip between walk and curb, one half was lawn
and the other bare paving: such a strip is one thing, see halves(). Used by step 05."""
import itertools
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
CRUMB = {"alley": 8., "paved": 5., "path": 4., "sidewalk": 4., "bike": 4., "plaza": 4.}      # m2: a piece of paving that is smaller and touches none of its own kind is a scrap, see crumbs()
WAYS = ("road", "sidewalk", "bike", "path", "plaza", "seawalk", "brickwalk", "pebble", "brick", "boards")      # what a short piece of a drive or a path can lead from and to
ROUND = 2.       # m around a piece within which two walks have to meet to be one and the same
STEP = 1.        # m of common edge with each of them that such a piece needs at least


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
    """Strips along a street that are lawn at the walk and bare paving at the curb: [(surface, new surface, piece)]. Estimate the surface from the width.
    A narrow bare strip may be lawn the scan missed. Along a wider one we assume the mapped lawn extends too far. Bare ground can be unmapped."""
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


def crumbs(tiled):
    """Scraps of paving. Each surface is cut by the ones before it, and what is left of a lane beside a walk, or of bare paving at the rounded corner of a lawn, may be a splinter
    or a blob that belongs to nothing. It becomes part of what lies along most of its edge, but never of the roadway, whose edge is the curb. A short piece of a drive or a path that leads
    from the street to the walk stays, and so does an island in the street. A scrap may lie across the side of a tile, so this looks at all of them together.
    -> the tiles, and what changed: [(from, to, piece)]."""
    tiled = [dict(t) for t in tiled]; moves = []
    for _ in range(2):      # a scrap beside another scrap
        P, at = [], []
        for i, t in enumerate(tiled):
            for k, g in t.items():
                q = [p for p in shapely.get_parts(shapely.make_valid(g)) if p.geom_type == "Polygon" and not p.is_empty]; P += q; at += [(i, k)] * len(q)
        P = np.array(P, object); area = shapely.area(P); tree = STRtree(P); small = np.flatnonzero([k in CRUMB for _, k in at] & (area < max(CRUMB.values()))); done = set(); change = {}
        for n in small:
            if n in done: continue
            k, group, new = at[n][1], {n}, [n]
            while new and sum(area[list(group)]) < CRUMB[k]:      # the rest of it beyond the side of the tile
                near = {int(j) for j in tree.query(P[new], "dwithin", .011)[1]} - group; new = [j for j in near if at[j][1] == k and any(shapely.area(P[j].buffer(.02).intersection(P[m].buffer(.02))) > .004 for m in group)]; group |= set(new)
            done |= {j for j in group if area[j] < CRUMB[k]}
            if sum(area[list(group)]) >= CRUMB[k]: continue
            group = sorted(group); piece = shapely.union_all(P[group], grid_size=.01) if len(group) > 1 else P[n]
            if piece.is_empty or not piece.length: continue
            line = piece.boundary.buffer(.03).difference(piece); by = {}; ways = {}; around = piece.buffer(ROUND)
            for j in tree.query(line, "intersects"):
                if j not in group: by[at[j][1]] = by.get(at[j][1], 0) + P[j].intersection(line).area / .03; ways.setdefault(at[j][1], []).append(P[j])
            # two walks are two ends, also where they meet somewhere round the corner
            ends = [e for w in WAYS if by.get(w, 0) > STEP for q in shapely.get_parts(shapely.union_all([r.intersection(around) for r in ways[w]], grid_size=.01)) if (e := q.intersection(line)).area > .03 * STEP]
            if k != "paved" and any(a.distance(b) > THIN - .06 for a, b in itertools.combinations(ends, 2)): continue      # it leads from one to the other
            to = {w: l for w, l in by.items() if w not in ("road", "band", "slab", k)}
            if not to or max(to.values()) < .15 * piece.length: continue
            to = max(to, key=to.get)
            for j in group: i = at[j][0]; change.setdefault((i, k), [[], []])[0].append(j); change.setdefault((i, to), [[], []])[1].append(j); moves.append((k, to, P[j]))
        if not change: break
        for (i, k), (less, more) in change.items():
            g = [p for p in shapely.get_parts(tiled[i][k]) if p.geom_type == "Polygon"] if k in tiled[i] else []; gone = {P[j].wkb for j in less}; g = [p for p in g if p.wkb not in gone]
            tiled[i][k] = whole(polys(shapely.union_all([*g, *P[more]], grid_size=.01))) if more else whole(g)
    return tiled, moves


def everywhere(final, moves):
    """The plain surfaces of the whole city after the same moves. What became paving of a special kind counts as sidewalk."""
    if not moves: return final
    # what was moved again later lies only where it came to rest
    P = [p for *_, p in moves]; tree = STRtree(P); rest = []
    for i, p in enumerate(P): later = [P[j] for j in tree.query(p, "intersects") if j > i]; rest.append(p.difference(shapely.union_all(later, grid_size=.01), grid_size=.01) if later else p)
    to = {}; [to.setdefault(n if n in final else "sidewalk", []).append(p) for (_, n, _), p in zip(moves, rest) if not p.is_empty]; moved = whole(polys(shapely.union_all([p for *_, p in moves], grid_size=.01))); shapely.prepare(moved)
    gave = {a for a, *_ in moves}; gave |= set() if gave <= set(final) else {"sidewalk", "path", "plaza"}      # a street keeps its edge point by point: the curbs are made from it
    out = {k: whole([r for q in polys(g) for r in (polys(q.difference(moved, grid_size=.01)) if q.intersects(moved) else [q])]) if k in gave else g for k, g in final.items()}
    for n, l in to.items(): out[n] = whole(polys(shapely.union_all([out[n], *l], grid_size=.01)))
    return out


def street_trees(rows, mapped=()):
    points = [r["g"] for r in rows if r["genus_name"] not in ("STUMP", None)]
    if len(mapped): points.extend(shapely.points(mapped[:, :2]))
    return STRtree(points)


# one tile at a time on several cores: each of them reads the list of trees once
TREES = ()
def ready(rows): global TREES; TREES = street_trees(rows)
def close(tile): return closed(tile, TREES)


def echoes(patch, x, y, res):
    """Strengths at the scan cell centres inside a piece of ground. Zero means no return."""
    def inside(p):
        lo, hi = np.array(p.bounds).reshape(2, 2) - [x, y]
        i, j = np.maximum(0, np.floor(lo / res).astype(int))
        r, t = np.ceil(hi / res).astype(int)
        a = patch[j:t, i:r]
        return a[shapely.contains_xy(p, x + (np.arange(a.shape[1]) + i + .5) * res, y + (np.arange(a.shape[0])[:, None] + j + .5) * res)]
    return inside


def joins(p, bike, paved, pockets, echo, trees):
    """Bridge a short break between two paved edges on the cycleway. Use only existing corners of those
    edges, so a cut does not move the cycleway. Every scan sample in the join must look more like paving
    than the bank. Neither a single pocket nor the width at one end can set the whole bank's width."""
    pts = np.asarray(p.exterior.coords)[:-1]
    ends = np.roll(pts, -1, axis=0); lengths = np.linalg.norm(ends - pts, axis=1)
    along = shapely.dwithin(shapely.points((pts + ends) / 2), bike, .01)
    bank = echo(p); bank = bank[bank > 0]
    if len(bank) < 3: return
    for start in np.flatnonzero(along & ~np.roll(along, 1)):
        n = np.flatnonzero(~np.roll(along, -start))[0]
        v = np.roll(pts, -start, axis=0); size = np.roll(lengths, -start)
        if size[:n].sum() > CURB: continue
        sides = [shapely.Point(v[i]) for i in (0, n)]
        close = [q for q in pockets if any(q.distance(t) < .01 for t in sides)]
        if not close: continue
        sample = echo(shapely.union_all(close).intersection(p.buffer(CURB))); sample = sample[sample > 0]
        if len(sample) < 3: continue
        light, grass = np.median(sample), np.median(bank)
        # Do not infer a boundary when the two surfaces have little contrast.
        if grass < 1.15 * light: continue
        # Follow existing paving for at most one ribbon width on either side of the gap.
        def corners(i, step):
            reach = 0
            for _ in range(len(v) - n):
                k = (i + step) % len(v); reach += size[i if step > 0 else k]
                if reach > HALF + 1e-9 or paved.distance(shapely.Point((v[i] + v[k]) / 2)) > .01: break
                yield k
                i = k
        best = None
        for a in corners(0, -1):
            for b in corners(n, 1):
                if b >= a or a == 0: continue
                cut = shapely.Polygon(np.vstack([v[a:], v[:b + 1]]))
                if cut.area <= LEAST or not cut.is_valid or not p.covers(cut): continue
                if len(trees) and len(trees.query(cut, predicate="dwithin", distance=.4)): continue
                hits = echo(cut)
                if len(hits) < 3 or np.any((hits == 0) | (hits >= (light + grass) / 2)): continue
                if best is None or cut.area > best.area: best = cut
        if best is not None: yield best


def by_wall(lawn, paved, bike, band, walls, echo, trees):
    """Pairs of (lawn, part to pave) above a seat wall. The wall has the land on its left."""
    out = []
    def shared(p, g): return p.boundary.intersection(g, grid_size=.01).length

    for wall in walls:
        back = wall.buffer(6, single_sided=True)
        for p in shapely.get_parts(lawn):
            if p.geom_type != "Polygon" or p.interiors or p.area < LEAST or p.distance(wall) > .25: continue
            base = shared(p, band)
            if base < .2 * p.length: continue
            if not back.covers(p.centroid) or not wall.buffer(6).covers(p): continue
            if base + shared(p, paved) + shared(p, bike) < p.length - .25: continue
            pockets = []
            for q in shapely.get_parts(paved):
                if q.geom_type != "Polygon" or q.interiors or q.area < LEAST or not p.touches(q): continue
                edge = shared(q, bike)
                if edge > .15 * q.length and edge + shared(q, p) >= q.length - .01: pockets.append(q)
            if pockets:
                cut = shapely.union_all(list(joins(p, bike, paved, pockets, echo, trees)))
                if not cut.is_empty and cut.distance(wall) >= HALF - 1e-9: out.append((p, cut))
    return out
