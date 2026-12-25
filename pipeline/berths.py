# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""A berth for every moored boat: in the water beside its dock, with room for fenders and lines, clear of docks, piles, sheds, the shore
and other boats.

The laser scan sees boats from above: ropes, awnings and the dock itself run into each other, so a boat found there can reach over a
dock or into its neighbour. Each one is turned along its dock and moved to the nearest free water, at most REACH metres away, a little
smaller if need be. What finds no room is left out. Rows that are still packed full get an empty berth here and there, as in a real marina.

Step 14 calls this. On its own it puts right the marinas.bin that is there, from the finished tiles alone, in some seconds:
python pipeline/berths.py"""
import json, math
import numpy as np, shapely, shapely.affinity
from scipy import ndimage as ndi
from shapely import STRtree
from shapely.geometry import LineString, Point

DOCK, SIDE, POST, SHED, GUEST = .32, .55, .3, .6, 5.       # m of water to a dock, to another boat, a pile, a building, and the boats that anyone can take out
SLIDE = 1.2                                                 # how far a boat may be moved along its berth under a roof
REACH, SIZES = 3.6, (1, .93, .86, .78, .7)                 # how far a boat may be moved, and how much smaller it may get
FULL, EMPTY = 1.5, .3                                      # neighbours on both sides nearer than this: a packed row, and so many of its berths fall empty
SHAPE = np.array([(-.5, .5), (.12, .5), (.3, .45), (.42, .29), (.5, .04), (.5, -.04), (.42, -.29), (.3, -.45), (.12, -.5), (-.5, -.5)])      # the outline of a hull, stern to bow, in lengths and beams


def hulls(b):
    """Outlines of boats [x, y, bow, length, beam ...], one polygon each."""
    b = np.atleast_2d(np.asarray(b, float)); c, s = np.cos(b[:, 2, None]), np.sin(b[:, 2, None]); u, v = SHAPE[:, 0] * b[:, 3, None], SHAPE[:, 1] * b[:, 4, None]
    return shapely.polygons(np.stack([b[:, 0, None] + c * u - s * v, b[:, 1, None] + s * u + c * v], -1))


def beamy(l, w):
    """A beam that the models of this length can have without being drawn out of shape."""
    least, most = (.34, .46) if l < 4.4 else (.30, .42) if l < 9 else (.27, .37) if l < 16 else (.21, .30); return min(max(w, least * l), most * l)


def berths(fleet, docks, sheds, ground, posts=(), guests=(), log=print):
    """`docks` and `sheds` are polygons, `ground(x, y)` its height at arrays of points, `guests` the berths of cities/*/boats.json."""
    B = [[*b[:3], b[3], beamy(b[3], b[4]), b[5]] for b in fleet]; D = STRtree(docks); S = STRtree(sheds); P = STRtree([Point(p) for p in posts]); shapely.prepare(D.geometries); shapely.prepare(S.geometries)
    edges = [LineString(p) for d in docks for r in (d.exterior, *d.interiors) for c in [np.asarray(r.simplify(.3).coords)] for p in zip(c, c[1:])]; edges = [e for e in edges if e.length > 2.5]; E = STRtree(edges); turn = np.array([math.atan2(e.coords[1][1] - e.coords[0][1], e.coords[1][0] - e.coords[0][0]) for e in edges])
    G = shapely.multipoints([(x + math.sin(a) * v + math.cos(a) * u, y - math.cos(a) * v + math.sin(a) * u) for x, y, a, *_ in guests for v in (0, 1.6, 3.2) for u in (-3, 0, 3)]) if guests else None
    lying, placed = [], []                                 # what already lies there: outlines, and the boats they belong to
    cell = {}; key = lambda x, y: (int(x // 40), int(y // 40))
    def clear(b, late=True):
        """Which of these places for one boat are free."""
        h = hulls(b); ok = np.ones(len(h), bool); zone = shapely.box(*shapely.total_bounds(h)).buffer(1)
        for tree, gap in ((D, DOCK), (S, SHED), (P, POST)):
            for k in tree.query(zone): ok &= ~shapely.dwithin(tree.geometries[k], h, gap)
        if G is not None and G.dwithin(zone, GUEST): ok &= shapely.distance(h, G) >= GUEST
        if late:
            i, j = key(b[0][0], b[0][1]); near = [lying[k] for u in (-1, 0, 1) for v in (-1, 0, 1) for k in cell.get((i + u, j + v), ())]
            for o in near:
                if zone.intersects(o): ok &= ~shapely.dwithin(o, h, SIDE)
        if ok.any(): p = shapely.get_coordinates(h).reshape(len(h), -1, 2)[:, ::2]; ok &= (ground(p[..., 0].ravel(), p[..., 1].ravel()).reshape(p.shape[:2]) < .35).all(1)
        return ok
    def lay(b, i): cell.setdefault(key(b[0], b[1]), []).append(len(lying)); lying.append(hulls(b)[0]); placed.append((i, b))
    for b in B:                                            # along the dock, if it lies nearly so already
        k = E.query_nearest(Point(b[0], b[1]), max_distance=b[3] / 2 + 2)
        if len(k): off = (turn[k[0]] - b[2] + math.pi / 4) % (math.pi / 2) - math.pi / 4; b[2] += off if abs(off) < .3 else 0
        b[2] = round(b[2] * 128 / math.pi) * math.pi / 128             # as finely as the file keeps it
    steps = sorted(((u, v) for u in np.arange(-REACH, REACH + .01, .3) for v in np.arange(-REACH, REACH + .01, .3) if math.hypot(u, v) <= REACH), key=lambda q: math.hypot(*q)); steps = np.array(steps); far = np.hypot(*steps.T)
    alone = [clear([b], False)[0] for b in B]; order = sorted(range(len(B)), key=lambda i: (not alone[i], -B[i][3])); gone = moved = smaller = 0
    for i in order:
        b = B[i]
        if alone[i] and clear([b])[0]: lay(b, i); continue
        best = None
        for q, k in enumerate(SIZES):
            use = far <= (best[0] - q * .8 if best else 99)
            if not use.any() or b[3] * k < 3.4: break
            t = np.repeat([[*b[:3], b[3] * k, beamy(b[3] * k, b[4] * k)]], use.sum(), 0); t[:, :2] += steps[use]; ok = clear(t)
            if ok.any(): j = int(np.argmax(ok)); c = far[use][j] + q * .8; best = (c, t[j], k) if not best or c < best[0] else best
        if not best: gone += 1; continue
        lay([*best[1], b[5]], i); moved += 1; smaller += best[2] < 1
    T = STRtree(lying); out = []; empty = set(); sink = 0      # packed rows: a boat with a close neighbour on each side makes room, but never two in a row
    for n in sorted(range(len(placed)), key=lambda n: placed[n][0]):
        i, b = placed[n]; c, s = math.cos(b[2]), math.sin(b[2]); by = [k for k in T.query(lying[n], "dwithin", FULL) if k != n]; side = [-s * (placed[k][1][0] - b[0]) + c * (placed[k][1][1] - b[1]) for k in by]
        v = math.sin(i * 12.9898 + b[0]) * 43758.5453
        if any(q > .8 for q in side) and any(q < -.8 for q in side) and not any(k in empty for k in by) and v - math.floor(v) < EMPTY: empty.add(n)
    out = [b for n, (i, b) in sorted(enumerate(placed), key=lambda q: q[1][0]) if n not in empty]
    for b in out:
        if b[5] == 2 and b[3] < 12: b[5] = 0                    # a yacht that became smaller to fit in is a motorboat, see tools/classes.json
    log("berths", len(out), "of", len(fleet), "boats | moved", moved, "of them smaller", smaller, "| no room", gone, "| berths left empty", len(empty)); return out


PILE, RAIL, PEDESTAL, CHEST, RING = range(5)               # as in 14_marinas.py
ALONG, INTO = {PEDESTAL: .27, CHEST: 1.11, RING: .5}, {PEDESTAL: .27, CHEST: .56, RING: .2}      # m, along the edge and into the dock
WALK, WIDER, LIP = 1.5, 2.6, .25                                    # m that stay free beside whatever stands on a dock: a bike and its rider, what counts as the same spot, and the timber along the edge
BOXES = .4                                                 # so many berths with a post have a box as well


def apart(stuff, fleet):
    """Without the piles that a boat would lean on: fenders make it a tenth broader than its hull."""
    if not len(fleet): return stuff
    wide = [shapely.affinity.translate(shapely.affinity.rotate(shapely.box(-l / 2, -w * .55, l * .3, w * .55), a, (0, 0), use_radians=True), x, y) for x, y, a, l, w, *_ in fleet]; T, H = STRtree(wide), STRtree(hulls([b[:5] for b in fleet]))
    return [f for f in stuff if f[3] != PILE or not len(T.query(p := Point(f[0], f[1]), "dwithin", .2)) and not len(H.query(p, "dwithin", POST))]


def tidy(stuff, docks, fleet, ways=(), stops=(), calls=()):
    """Power posts, boxes and life rings [x, y, direction, kind] at the edge of the dock, with a clear way past them for a bike, near a
    berth that is taken, and nothing where a gangway comes down or a ferry stops. Piles stay where they are,
    except where a ferry comes alongside: `calls`."""
    T = STRtree(hulls(fleet)); clear = [Point(w[2], w[3]).buffer(3.5) for w in ways] + [Point(p[0], p[1]).buffer(4.5) for p in (*stops, *calls)]; C = STRtree(clear); D = STRtree(docks); S = STRtree([shapely.affinity.translate(shapely.affinity.rotate(shapely.box(-7, -4.5, 7, 1), p[2], (0, 0), use_radians=True), p[0], p[1]) for p in calls]); out = [f for f in stuff if f[3] == PILE and not len(S.query(Point(f[0], f[1]), "within"))]; stands = []
    for k, dock in enumerate(docks):
        shapely.prepare(dock); mine = [f for f in stuff if f[3] != PILE and dock.dwithin(Point(f[0], f[1]), .1)]; sides = []
        for ring in (dock.exterior, *dock.interiors):
            c = np.asarray(ring.simplify(.06).coords)
            for p, q in zip(c, c[1:]):
                l = math.hypot(*(q - p))
                if l >= 2.6: sides.append((p, (q - p) / l, l))
        if not sides: continue
        for x, y, _, kind in sorted(mine, key=lambda f: f[3]):
            if kind == CHEST: continue
            best = None
            for p, d, l in sides:
                n = np.array([-d[1], d[0]]); n = n if dock.contains(Point(p + d * l / 2 + n * .15)) else -n; t = float(np.dot([x - p[0], y - p[1]], d))
                for u in np.clip([t, t - 1.5, t + 1.5, t - 3, t + 3], 1, l - 1):
                    e = p + d * u; far = math.hypot(e[0] - x, e[1] - y)
                    if far > 5 or best and far >= best[0]: continue
                    if len(C.query(Point(e), "within")) or kind == PEDESTAL and not len(T.query(Point(e), "dwithin", 2.5)): continue
                    if room(dock, e, d, n, ALONG[kind], INTO[kind]) and not any(math.hypot(e[0] - q[0], e[1] - q[1]) < (WIDER if q[2] is not d else ALONG[kind]) + 1 for q in stands): best = (far, e, d, n, l, u, kind)
            if not best: continue
            _, e, d, n, l, u, _ = best; a = math.atan2(-n[1], -n[0]); m = e + n * (INTO[kind] / 2 + LIP); out.append([*m, a, kind]); stands.append((e[0], e[1], d)); v = math.sin(e[0] * 12.9898 + e[1] * 78.233) * 43758.5453
            if kind == PEDESTAL and v - math.floor(v) < BOXES:
                for side in (.85, -.85):
                    g = e + d * side
                    if .7 < u + side < l - .7 and room(dock, g, d, n, ALONG[CHEST], INTO[CHEST]) and not len(C.query(Point(g), "within")) and not any(q[2] is not d and math.hypot(g[0] - q[0], g[1] - q[1]) < WIDER + 1 for q in stands): out.append([*(g + n * (INTO[CHEST] / 2 + LIP)), a, CHEST]); stands.append((g[0], g[1], d)); break
    for _ in range(6):                                                                    # rather nothing than something in the way
        bad = blocked(docks, out)
        if not bad: break
        out = [f for f in out if f[3] == PILE or not any(near(f, d) for d in bad)]
    return out


def room(dock, e, d, n, along, into):
    """Is there WALK metres of dock left behind something at the point `e` of an edge that runs along `d`, with the dock on the side `n`?"""
    a, b = e - d * (along / 2 + .1), e + d * (along / 2 + .1); w = into + LIP + (WALK if along > .3 else WALK - .15); return dock.buffer(.05).contains(shapely.Polygon([a + n * .02, b + n * .02, b + n * w, a + n * w]))


def blocked(docks, stuff, wide=(1.2, 1.3, 1.4, 1.5)):
    """[dock, places] where something keeps a bike from getting from end to end: what is left of the way, `wide` metres broad, falls into more pieces than without it."""
    B = [shapely.affinity.translate(shapely.affinity.rotate(shapely.box(-INTO[k] / 2, -ALONG[k] / 2, INTO[k] / 2, ALONG[k] / 2), a, (0, 0), use_radians=True), x, y) for x, y, a, k in stuff if k in INTO]; T = STRtree(B); out = []
    parts = lambda g: [p for p in shapely.get_parts(g) if p.area > .5]
    for d in docks:
        on = T.query(d, "intersects"); places = []
        for w in wide if len(on) else ():
            full = shapely.union_all([B[k].buffer(w / 2) for k in on])
            for way in parts(d.buffer(-w / 2)):
                left = parts(way.difference(full)); here = [k for k in on if B[k].dwithin(way, w / 2)]
                if len(left) > 1: places += [B[k].centroid for k in here if sum(p.dwithin(B[k], w / 2 + .05) for p in left) > 1] or [B[k].centroid for k in here]
        if places: out.append([d, places])
    return out


def near(thing, blocked):
    """Is this one of the things in the way?"""
    p = Point(thing[0], thing[1]); return any(p.dwithin(q, .2) for q in blocked[1])


def crowded(fleet, docks, posts=(), sheds=()):
    """Pairs of boats that touch, and boats that touch a dock, a pile or a building: all four are to be 0."""
    H = hulls(fleet); T = STRtree(H); i, j = T.query(H, "intersects"); return int((i < j).sum()), *(len(set(T.query(np.array(q, object), "intersects")[1])) if len(q) else 0 for q in (docks, [Point(p) for p in posts], sheds))


def roofed(boats, docks, posts=()):
    """Boats under the roof of a boathouse stay where they are, or lie up to SLIDE metres further forward or back where a walk crosses the end of
    their berth. Where a dock, a gangway or a pile goes right through it there is none."""
    if not boats: return []
    D = STRtree(docks); P = STRtree([Point(p) for p in posts] or [Point(1e9, 1e9)]); lying = hulls(boats); keep = []
    for n, b in enumerate(boats):
        for u in sorted((round(float(v), 1) for v in np.arange(-SLIDE, SLIDE + .01, .3)), key=abs):
            c = [b[0] + math.cos(b[2]) * u, b[1] + math.sin(b[2]) * u, *b[2:]]; h = hulls(c)[0]; wide = h.buffer(.3)
            if len(D.query(wide, "intersects")) or len(P.query(wide, "intersects")): continue
            if u and any(k != n for k in STRtree(lying).query(h, "dwithin", .4)): continue
            lying[n] = h; keep.append(c); break
    return keep


def finished(out):
    """What a finished map says: docks, buildings over the water's edge, and the height of the ground."""
    import importlib; m14 = importlib.import_module("14_marinas"); docks = m14.docks(.3); near = STRtree(docks); sheds = []
    for f in sorted((out / "tiles").glob("*.bin")):
        m, d = m14.read(f)
        if not len(d["rn"]): continue
        p = d["xy"].reshape(-1, 2) / 50 + [m["x"], m["y"]]; o = 0
        for n in d["rn"]:
            r = p[o:o + n]; o += n
            if n > 2 and len(near.query(g := shapely.Polygon(r), "dwithin", 60)): sheds.append(shapely.make_valid(g))
    return docks, sheds, m14.heights()


def bridges(root, city):
    """Where no boat can lie because people walk above the water: gangways, and piers on piles."""
    get = lambda f, k: json.loads((root / "cities" / city / "models" / f).read_text()).get(k, []) if (root / "cities" / city / "models" / f).exists() else []
    return [LineString([w[:2], w[2:4]]).buffer(max(1.1, (w[5] if len(w) > 5 else 0) / 2 + .3), cap_style="flat") for w in get("gangways.json", "ways")] + [shapely.make_valid(shapely.Polygon(p[1])) for p in get("wharves.json", "wharves")]


def ferries(root, city):
    """Where the small ferries stop: [x, y, heading] on the edge of a dock."""
    f = root / "cities" / city / "models/ferry-stops.json"; return list(json.loads(f.read_text())["stops"].values()) if f.exists() else []


def around(root, city):
    """What people walk on and board: gangways [x, y on the quay, x, y on the dock] and berths of the boats for everyone."""
    base = root / "cities" / city; get = lambda f, k: json.loads((base / f).read_text()).get(k, []) if (base / f).exists() else []
    return get("models/gangways.json", "ways"), get("boats.json", "berths")


if __name__ == "__main__":
    import importlib, sys, overhead
    from common import CFG, CITY, OUT, ROOT
    m14 = importlib.import_module("14_marinas"); d = m14.read(OUT / "marinas.bin")[1]; docks, sheds, ground = finished(OUT); fleet, stuff, loose = m14.unpacked(d); posts = [f[:2] for f in stuff if f[3] == 0]; ways, guests = around(ROOT, CITY)
    housed = m14.sheltered(); own = STRtree([Point(b[:2]) for b in housed]); mine = [len(own.query(Point(b[:2]), "dwithin", SLIDE + .1)) > 0 for b in fleet]; loose = [l for l, m in zip(loose, mine) if not m]; fleet = [b for b, m in zip(fleet, mine) if not m]; housed = roofed(housed, docks + bridges(ROOT, CITY), posts)      # under the roof of a boathouse, where they belong
    sheds += [h.buffer(.3) for h in hulls(housed)] if housed else []      # and nobody else is moored where they lie
    print("touching before: boats, docks, piles, buildings", crowded(fleet, docks, posts, sheds), "| docks blocked", len(blocked(docks, stuff))); anchored = {tuple(np.round(b[:2], 1)) for b, l in zip(fleet, loose) if l}
    new = overhead.boats(berths(fleet, docks, sheds + bridges(ROOT, CITY), ground, posts, guests), CFG.get("sea_level", .35)); things = tidy(apart(stuff, new + housed), docks, new, ways, guests, ferries(ROOT, CITY))
    print("after", crowded(new, docks, posts, sheds), "| docks blocked", len(blocked(docks, things)), "| piles, posts, boxes, rings", [sum(f[3] == k for f in stuff) for k in (0, 2, 3, 4)], "->", [sum(f[3] == k for f in things) for k in (0, 2, 3, 4)])
    if "--dry" not in sys.argv: m14.save(new + housed, things, [int(tuple(np.round(b[:2], 1)) in anchored) for b in new] + [0] * len(housed))
