# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Nobody falls off an open edge. Two places where the map draws none and a railing or a stone edge belongs:
where one deck lies beside a lower one, and where a path runs right along the top of a quay. What tools/check-edges.mjs finds."""
import math
import numpy as np, shapely, shapely.ops
from shapely import LineString, Point, Polygon, box
from scipy import ndimage as ndi
from common import *
from raster import burn
import shore

STEP = .9               # metres between two decks that need a railing
QUAY = 1.1              # height of a walk above the water from which its edge is marked
ASIDE, GATE = 3.2, 6.   # how far from the edge a path still counts as running along it, and how wide a way down to a dock may be
ONWARD, LEVEL = 5., .3   # metres past its edge that a deck's height is known, and up to which difference to the land the two are one surface
GORE = 1.               # metres that are left free on each side between two decks at different heights
EDGES = (16, 17, 18, 19, 20, 21, 30)        # prop kinds that are railings, granite blocks and timber kerbs
CHAIN = 27                                  # and a chain between posts, which closes a way just the same
BLOCKS, PIECE = 20, 2.  # the row of granite blocks in src/world/edges.js, and the length of one piece
parts = lambda g: [l for l in shapely.get_parts(shapely.line_merge(g) if g.geom_type == "MultiLineString" else g) if l.geom_type == "LineString" and l.length > 1]


def whole(deck, reach=3):
    """The deck heights with their frayed rim filled in from the nearest cell, up to `reach` metres. Without it the floor of some
    bridges ends in holes half a metre inside the railing. The outline of the decks decides afterwards what is deck."""
    away, at = ndi.distance_transform_edt(~np.isfinite(deck), return_indices=True); return np.where(away <= reach, deck[tuple(at)], np.nan)


def onward(d2, land, road, step):
    """The heights of the decks, one every 2 m as in the game, carried on past their edge over land that is level with them. The game
    takes a mean of the heights around each spot. Where they end at the edge, all of them lie on one side of it, and on a slope the
    deck or the terrace stood 10 to 18 cm above or below the sidewalk that goes on from it, open below. `land`: as the game draws it,
    `road`: roadway, everything else lies a curb higher, `step`: the terraces, whose paving has a curb of its own beside a roadway."""
    far, (j, i) = ndi.distance_transform_edt(d2 == 0, return_indices=True); own = d2[j, i] / 100. - 20; level = land + np.where(road & ~step[j, i], 0, .13)
    on = (far > 0) & (far <= ONWARD / 2) & (np.abs(level - own) < LEVEL); return np.where(on, np.clip(np.round((level + 20) * 100), 1, 65535), d2).astype(np.uint16)


def alone(d2, least=.8, even=1.2):
    """No single place of a deck stands out: a cell of 2 m that differs by more than `least` metres from every one around it gets their middle
    height, if those lie within `even` metres of it. Beside a corner between two walls one cell of a raised lawn had the height of the other wall's
    terrace, up to 4 m off, and stood there as a spike or a pit. `d2`: as the game reads it, cm above -20 m, 0 for none."""
    a = np.pad(d2.astype(np.float32), 1); a[a == 0] = np.nan; j, i = np.nonzero(d2); n = np.stack([a[j + v, i + u] for v in (0, 1, 2) for u in (0, 1, 2) if (v, u) != (1, 1)]) / 100; own = d2[j, i] / 100.
    k = (np.isfinite(n).sum(0) >= 5) & ~(np.abs(n - own) <= least).any(0); j, i, n = j[k], i[k], n[:, k]
    if not len(j): return d2
    mid = np.nanmedian(n, 0); k = np.nanmax(np.abs(n - mid), 0) < even; out = d2.copy(); out[j[k], i[k]] = np.round(mid[k] * 100); print("single places of decks set to the height around them:", [(int(x * 2 + X0 - OX), int(y * 2 + Y0 - OY), round(float(d2[y, x] / 100. - m), 1)) for y, x, m in zip(j[k], i[k], mid[k])]); return out


def upper(d2):
    """Where two decks at different heights lie side by side: the edges between their cells, and the outline of the higher one there.
    `d2` is the deck grid of the game: cells of 2 m, cm above -20 m."""
    h = d2.astype(np.float32); seen = h > 0; hi = ndi.maximum_filter(h, 3); lo = ndi.minimum_filter(np.where(seen, h, 1e6), 3); near = seen & (hi - lo > STEP * 100); up = near & (h > (hi + lo) / 2)
    at = lambda j, i: (i * 2 - .5 + X0 - OX, j * 2 - .5 + Y0 - OY); edge = []
    for dj, di in ((0, 1), (0, -1), (1, 0), (-1, 0)):
        low = np.roll(seen & ~up, (-dj, -di), (0, 1)) & (h - np.roll(h, (-dj, -di), (0, 1)) > STEP * 100)
        for j, i in zip(*np.nonzero(up & low)): x, y = at(j, i); a, b = x + (di > 0) * 2, y + (dj > 0) * 2; edge.append(LineString([(a, y), (a, y + 2)] if di else [(x, b), (x + 2, b)]))
    if not edge: return shapely.Polygon(), shapely.Polygon()
    top = shapely.union_all([box(*at(j, i), at(j, i)[0] + 2, at(j, i)[1] + 2) for j, i in zip(*np.nonzero(ndi.binary_dilation(up, iterations=3, mask=seen & ~(near & ~up))))])
    return shapely.union_all(edge).buffer(1.9), top.buffer(1.2).buffer(-2.4).buffer(1.2).simplify(.5)


def apart(road_deck, deck):
    """Leaves a gap between two bridges at different heights, or between a bridge and the stairs beside it. Drawn as one surface, the higher
    one hung down to the lower one like a curtain. The gap is as wide as the cells of the game need to tell the two apart."""
    on = (burn([road_deck.buffer(1.)], 1.0) > 0) & np.isfinite(deck); d2 = np.where(on, np.clip(np.round((np.nan_to_num(whole(deck)) + 20) * 100), 1, 65535), 0)[::2, ::2]
    near, top = upper(d2); gap = top.boundary.intersection(near).buffer(GORE, cap_style="flat").simplify(.1); left = road_deck.difference(gap)
    thin = left.intersection(gap.buffer(3)); thin = thin.difference(thin.buffer(-.4).buffer(.45)); left = left.difference(thin.buffer(.01)); print("gaps between two bridges at different heights:", round(gap.intersection(road_deck).area), "m2")
    return shapely.union_all([p for p in shapely.get_parts(left) if p.area > 6 or not p.intersects(gap.buffer(.1))])


def between_decks(d2, G):
    """Lines along the edge between two decks that lie side by side, where the outline of the decks doesn't show it, because the two touch or overlap."""
    near, top = upper(d2)
    if top.is_empty: return []
    stairs = [r["g"].buffer(2) for r in G["decks"] if r["cls"] == "steps"]
    # one on each side: from the lower deck, a rider would otherwise go in under the upper one, where there is no floor
    line = shapely.union_all([top.buffer(k).boundary.intersection(near) for k in (-.35, .35)]).intersection(G["road_deck"].buffer(-.3))
    if stairs: line = line.difference(shapely.union_all(stairs))
    out = [l for l in parts(line) if l.length > 1.5]; print("railings between two decks:", len(out), "pieces,", round(sum(l.length for l in out)), "m"); return out


def open_heads(P, G):
    """Railings and stone blocks along a quay leave the way free where a footbridge begins or ends. Only the pieces whose middle
    stands on the bridge's own width go, so nothing beside it is left open."""
    from shapely import STRtree
    from lanes import RANK
    rows = [k for k, p in enumerate(P) if int(p[0]) & 63 in EDGES]; tree = STRtree([Point(P[k][1], P[k][2]) for k in rows]); gone = set()
    for d in G["decks"]:
        if d["cls"] in ("subway", "standard_gauge", "light_rail", "steps") or d["cls"] in RANK or d["cls"] == "service": continue
        c = np.asarray(d["c"])
        for k, k2 in ((0, 1), (-1, -2)):
            u = c[k] - c[k2]; u = u / (math.hypot(*u) or 1); way = LineString([c[k] - u, c[k] + u * 2.5]).buffer(max(d["w"], 1.6) + .1, cap_style="flat")
            for i in tree.query(way, "intersects"):
                a = P[rows[i]][3]                       # a piece runs across its own heading
                if abs(-math.sin(a) * u[0] + math.cos(a) * u[1]) < .7: gone.add(rows[i])
    print("railings that stood across the end of a footbridge:", len(gone), [(round(P[k][1]), round(P[k][2])) for k in sorted(gone)][:40]); return [p for k, p in enumerate(P) if k not in gone]


def open_ways(P, G, lines):
    """And wherever else a mapped path leads through such a railing, as long as there is floor on both sides of it. A path that the
    map draws on into the water, to a dock that isn't there, does not open the edge."""
    from shapely import STRtree
    rows = [k for k, p in enumerate(P) if int(p[0]) & 63 in (*EDGES, CHAIN)]; bars = [LineString([(P[k][1] + math.sin(P[k][3]) * .8, P[k][2] - math.cos(P[k][3]) * .8), (P[k][1] - math.sin(P[k][3]) * .8, P[k][2] + math.cos(P[k][3]) * .8)]) for k in rows]; tree = STRtree(bars); gone = set(); wet = shapely.union_all([G["sea"], G["lake"]])
    floor = [G["road_deck"], G["pier"], G.get("wharf", Polygon())]; [shapely.prepare(g) for g in (wet, *floor)]; stands = lambda q: not wet.contains(q) or any(g.contains(q) for g in floor)
    for l in lines:
        for i in tree.query(l, "crosses"):
            t = l.project(shapely.get_parts(l.intersection(bars[i]))[0]); a, b = l.interpolate(max(t - 1.6, 0)), l.interpolate(min(t + 1.6, l.length)); u = np.array([b.x - a.x, b.y - a.y]); h = P[rows[i]][3]
            if abs(math.cos(h) * u[0] + math.sin(h) * u[1]) > .35 * np.hypot(*u) and stands(a) and stands(b): gone.add(rows[i])
    print("railings that stood across a path elsewhere:", len(gone), [(round(P[k][1]), round(P[k][2])) for k in sorted(gone)][:40]); return [p for k, p in enumerate(P) if k not in gone]


def quay_edges(G, ground, props, taken):
    """Granite blocks where a path, a sidewalk, a plaza or other paving runs along the top of a drop to the sea or to a dock. Nobody has
    looked at these places, so they get the plain edge that most of the harbour has. Left alone: beaches, the loop path that pipeline/shore.py
    gives an edge of its own, every place where `props` has a railing or an edge already, and `taken`, the ground of the models."""
    F = G["final"]; of = lambda *k: shapely.union_all([F[q] for q in k if q in F]); hard = shapely.union_all([of("path", "bike", "sidewalk", "plaza").buffer(ASIDE), of("paved").buffer(.4)])
    rim = G["sea"].buffer(.35).boundary; there = shapely.union_all([shapely.points(p[1], p[2]).buffer(2.4) for p in props if p[0] in EDGES])
    gates = [l.buffer(.3) for l in parts(rim.intersection(G["pier"].buffer(.6))) if l.length < GATE] + [l.buffer(.3) for l in parts(rim.intersection(G.get("wharf", Polygon()).buffer(.6)))]          # where a gangway comes ashore, and no wider, and where a pier begins
    shore_ = np.load(CACHE / "fore.npy", mmap_mode="r"); loop = getattr(G["paving"], "loop", Polygon()).buffer(8)
    # where the walk swings away from the edge for a few metres, the stones go on behind the lawn: an edge doesn't stop in the middle
    more = []; shapely.prepare(hard)
    for l in parts(rim.intersection(hard.buffer(20))):
        q = np.arange(0, l.length, 1.); on = shapely.contains(hard, shapely.line_interpolate_point(l, q)); gap, n = ndi.label(~on)
        more += [shapely.ops.substring(l, max(q[o[0].start] - 1.5, 0), q[o[0].stop - 1] + 1.5) for o in ndi.find_objects(gap) if o[0].start > 0 and o[0].stop < len(on) and o[0].stop - o[0].start <= 40]
    line = shapely.union_all([rim.intersection(hard), *more]).difference(shapely.union_all([of("sand").buffer(5), taken, there, loop, shore.stone().buffer(6), *gates])); out = []
    deck = np.load(CACHE / "deck1.npy", mmap_mode="r"); decks = G["road_deck"].buffer(1.); shapely.prepare(decks)
    for l in parts(line):
        l = l.simplify(.4); n = round(l.length / PIECE)
        if n < 2: continue
        c = [l.interpolate(k / n, normalized=True) for k in range(n + 1)]
        for a, b in zip(c, c[1:]):
            x, y, a_ = (a.x + b.x) / 2, (a.y + b.y) / 2, math.atan2(b.y - a.y, b.x - a.x); nx, ny = -math.sin(a_), math.cos(a_)
            if G["sea"].contains(Point(x + nx, y + ny)): nx, ny, a_ = -nx, -ny, a_ + math.pi
            j, i = int(y + ny * 2 + OY - Y0), int(x + nx * 2 + OX - X0)
            if not (0 <= j < ground.shape[0] and 0 <= i < ground.shape[1]): continue
            if decks.contains(Point(x, y)) and not np.nanmin(np.append(deck[max(0, j - 2):j + 3, max(0, i - 2):i + 3], np.inf)) - ground[j, i] > 3: continue      # the bridge itself begins here. A quay below a high one has its edge
            foot = int(shore_[min(max(int(y - ny * 2 + OY - Y0), 0), shore_.shape[0] - 1), min(max(int(x - nx * 2 + OX - X0), 0), shore_.shape[1] - 1)]) & 1023; foot = max(foot / 100 - 1, CFG["sea_level"]) if foot else CFG["sea_level"]      # rock or sand below the edge, where the scan saw it
            if ground[j, i] - foot > QUAY: out.append([BLOCKS, x, y, a_ - math.pi / 2])
    print("stone edge along quays that nobody described:", len(out) * PIECE, "m"); return out
