# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Everything on the street stands on something: the ground, a bridge deck or a dock. Never in the water, never on the
ground below the bridge that it belongs to.

A prop's kind carries the answer to the game: + DECK stands on the bridge above that spot, + DOCK on a floating dock."""
import math
import numpy as np
import shapely
import shapely.ops
from shapely import STRtree
from shapely.geometry import Point, Polygon
from common import OX, OY, X0, X1, Y0, Y1, built, drawn

DECK, DOCK = 64, 128
POSTS = (3, 8, 9, 10, 11, 15)      # stops, lamps, poles, signals and signs: nobody puts one in the middle of a bike path
FIRM = (9, 8, 1, 3, 5, 10, 15, 13, 6, 4, 2)      # poles, lamps and hydrants were measured, signals and signs moved to the curb by us: who steps aside for whom, see apart()
ROOM, SAME = .75, .45      # metres between two different things, and below which two of a kind are one thing that is listed twice
ALONE = {1: 3., 13: 1.}    # the same for what never stands in pairs: hydrants and drinking fountains
RAILS = (16, 17, 18, 19)      # prop kinds that make one long line
EDGES = (*RAILS, 20, 21, 27, 30)      # the same with low walls, chains and stone edges
STEP = 1.2             # metres: no such line climbs as much from one piece to the next
FLAT = (0, 1, 2, 3, 4, 5, 6)     # benches, hydrants, bins, stops, bicycle racks and stations, post boxes: nobody puts one on a steep bank
BANK = .4               # rise per metre
HIGH = {8: 9, 9: 11, 10: 7, 11: 9}     # metres, of what reaches up to a low bridge; other things end below 4
EDGE = .45              # metres from the railing of a deck or the rim of a dock
CREST = .06            # the middle of the wall at the edge of a deck, where a lamp stands that has no room beside the lanes
CLEAR, ONTO, FAR = .45, 6., 8.   # metres from the edges of a sidewalk on a bridge, how far a lamp may move to get onto it, and how far out of the traffic


def lane_area(r):
    """The ground that moving traffic uses on this street."""
    import lanes
    g, l = lanes.course(r), r["lay"]; side = lambda x: g.offset_curve(-x) if abs(x) > .02 else g; a, b = side(l["x0"]), side(l["x1"])
    if any(q.geom_type != "LineString" or q.is_empty for q in (a, b)): return None
    q = shapely.Polygon([*a.coords, *b.coords[::-1]]); return q if q.is_valid else shapely.make_valid(q)


class Driven:
    """The lanes of all streets on the ground, to ask whether a parked car stands in one of them."""
    def __init__(self, streets):
        self.areas = [q.buffer(-.25) for r in streets if r["cls"] != "living_street" and "lay" in r and (q := lane_area(r)) is not None]; self.tree, self.cars = STRtree(self.areas), {}
    def under(self, x, y, a, half=(2.35, .95)):
        c, s = math.cos(a), math.sin(a); body = Polygon([(x + c * u * half[0] - s * v * half[1], y + s * u * half[0] + c * v * half[1]) for u, v in ((1, 1), (1, -1), (-1, -1), (-1, 1))])
        return len(self.tree.query(body, "intersects")) > 0
    def park(self, x, y, a, room=4.7):
        """Takes the spot if it is out of the lanes and no other parked car stands there."""
        i, j = int(x // room), int(y // room); near = [c for u in (-1, 0, 1) for v in (-1, 0, 1) for c in self.cars.get((i + u, j + v), ())]
        if self.under(x, y, a) or any(math.hypot(x - p, y - q) < room for p, q in near): return False
        self.cars.setdefault((i, j), []).append((x, y)); return True


EXTENT = (X0 - OX, Y0 - OY, X1 - OX, Y1 - OY)                        # a city without a shore is dry everywhere


class Footing:
    def __init__(self, G, deck_height, ground_height, seen_height):      # seen: the ground as the game draws it, smoother than the measured one
        self.deck, self.rail, self.dock, self.high, self.low, self.seen = G["road_deck"], G["rail_deck"], G["pier"], deck_height, ground_height, seen_height
        # what is drawn as land: the mapped shore, the surfaces that reach past it, and the ground that hand-made models lay
        solid = [*G["final"].values(), *[area for _, area, _ in G["paving"].lay], built()]
        self.dry, self.road = shapely.box(*(EXTENT if G["sea"].is_empty else G["sea"].bounds)).difference(G["sea"]).union(shapely.union_all(solid, grid_size=.01)), G["final"]["road"]
        self.walk = shapely.union_all([g for m, g in G["on_deck"] if m == 1]).buffer(-CLEAR); shapely.prepare(self.walk)
        self.crest = self.deck.buffer(-CREST).boundary; self.inner, self.rim, self.beside = self.deck.buffer(-EDGE), self.dock.buffer(-EDGE), self.rail.buffer(1.6).boundary
        for g in (self.deck, self.rail, self.dock, self.dry, self.road, self.inner, self.rim): shapely.prepare(g)
        areas = lambda rows: [q for r in rows if "lay" in r and r["cls"] != "living_street" and (q := lane_area(r)) is not None]
        tracks = [q for m, g in G["on_deck"] if m == 6 for q in shapely.get_parts(g)]; self.lanes = [*areas(G["decks"]), *tracks]; self.tree = STRtree(self.lanes); self.room = self.inner.difference(shapely.union_all([*self.lanes, *(l.buffer(CLEAR) for _, l in G["dividers"])])).intersection(shapely.union_all([self.deck.boundary, *(l for _, l in G["dividers"])]).buffer(3 * CLEAR)).buffer(-.05); shapely.prepare(self.room)      # beside the traffic, close to a wall or a curb
        self.below = areas(G["streets"]); self.streets = STRtree(self.below); self.kerb = self.road.boundary; shapely.prepare(self.kerb)

    def stand(self, x, y, high=0):
        """Where a mapped object `high` metres tall really stands: (level, x, y), or None if nothing there can carry it."""
        p = Point(x, y); off = self.deck.distance(p); wet = not self.dry.contains(p)
        if off < 2.5:
            up = self.high(x, y) - self.low(x, y)
            # over land the map may mean the street below: it does where that street's kerb is close and the railing is not
            below = not wet and (off > .6 or (self.road.distance(p) < 2.5 and self.deck.boundary.distance(p) > 2) or not up > 1.2)
            if not below: return (DECK, *self.aside(x, y))
            # what is too tall to stand below belongs to the railing above, if that is near, or was mapped in the wrong place
            if off == 0 and -.4 < up <= 1.2: return (DECK, *self.aside(x, y))           # where the bridge begins, it is the ground
            if off < 1.1 and .3 < self.high(x, y) - self.seen(x, y) < high: return (DECK, *self.aside(x, y)) if self.deck.boundary.distance(p) < 3 else None
        if self.rail.distance(p) < .5 and .3 < self.high(x, y) - self.seen(x, y) < high:      # beside a railway bridge, not up through it
            q = shapely.ops.nearest_points(self.beside, p)[0]
            if q.distance(p) > 6: return None
            p, x, y = q, q.x, q.y; wet = not self.dry.contains(p)
        if not wet:                                                     # nothing stands in a lane: off to the kerb with it, or away
            if not self.road.contains(p) or not any(self.below[k].contains(p) for k in self.streets.query(p, "intersects")): return 0, x, y
            q = shapely.ops.nearest_points(self.kerb, p)[0]; d = p.distance(q); return (0, q.x + (q.x - x) / d * .6, q.y + (q.y - y) / d * .6) if 0 < d < 5 else None
        if self.dock.distance(p) < 3: q = self.near(self.rim, self.dock, p); return DOCK, q.x, q.y
        if self.dry.distance(p) < 3: q = self.near(self.dry, self.dry, p, .4); return 0, q.x, q.y
        return None

    @staticmethod
    def near(inner, whole, p, further=0):
        """p itself where it already stands inside, else the closest spot that does."""
        if inner.contains(p): return p
        g = inner if not inner.is_empty and inner.distance(p) < 4 else whole; q = shapely.ops.nearest_points(g, p)[0]; d = p.distance(q)
        return Point(q.x + (q.x - p.x) / d * further, q.y + (q.y - p.y) / d * further) if further and d > 1e-6 else q

    def aside(self, x, y):
        """On a deck, and out of its lanes: at the railing if it was mapped in the traffic."""
        p = Point(x, y); q = self.near(self.walk, self.walk, p) if not self.walk.is_empty else None
        if q is not None and q.distance(p) < ONTO: return q.x, q.y            # on the sidewalk, clear of the parapet, of the barrier and of the track for bikes
        if self.room.contains(p): return p.x, p.y
        q = shapely.ops.nearest_points(self.room, p)[0] if self.room.distance(p) < FAR else None
        if q is None: p = self.near(self.inner, self.deck, p); q = shapely.ops.nearest_points(self.crest, p)[0] if any(self.lanes[k].contains(p) for k in self.tree.query(p, "intersects")) else p      # no room beside the lanes: on the railing itself
        return q.x, q.y


def tilt(z, x, y, r=1.5):
    """Rise per metre at x, y where the ground goes on rising through the place. One step beside it, such as the edge of a quay, is no slope."""
    h = z(x, y); return max(min(a * b > 0 and abs(a), a * b > 0 and abs(b)) / r for a, b in ((z(x + u, y + v) - h, h - z(x - u, y - v)) for u, v in ((r, 0), (0, r))))


def free(P, G, deck, at):
    """Leaves out what was moved off a road or a path afterwards and now reaches up through a bridge."""
    over = shapely.union_all([G["road_deck"], G["rail_deck"]]); shapely.prepare(over); seen = drawn()
    hit = lambda k, x, y: k < DECK and over.dwithin(Point(x, y), 1) and .3 < float(at(deck, x, y)) - float(at(seen, x, y)) < HIGH.get(int(k), 1.5)
    out = [q for q in P if not hit(*q[:3])]; print("no room below a bridge, left out", len(P) - len(out)); return out


def aside(P, G, houses):
    """A post in the middle of a bike path goes to its nearest side. Signals are mapped at the crossing and moved to the kerb, where a
    track beside the road may run. Bollards stay: they stand in a path on purpose. houses: a tree of the buildings."""
    bike = shapely.STRtree(shapely.get_parts(G["final"]["bike"])); road = shapely.STRtree(shapely.get_parts(G["final"]["road"])); at = [k for k, q in enumerate(P) if q[0] in POSTS]; n, stuck = 0, []
    if not at or not len(bike.geometries): return P
    within = np.unique(bike.query(shapely.points([P[k][1:3] for k in at]), "within")[0]); turn = np.linspace(0, 2 * np.pi, 24, endpoint=False); ring = np.column_stack([np.cos(turn), np.sin(turn)])
    for k in (at[i] for i in within):
        for r in np.arange(.3, 4.6, .3):
            c = shapely.points(np.asarray(P[k][1:3], float) + ring * r); bad = np.zeros(len(c), bool)
            for tree, gap in ((bike, .3), (road, .3), (houses, .2)): bad[tree.query(c, "dwithin", gap)[0]] = True
            if not bad.all(): i = int(np.argmin(bad)); P[k][1:3] = [float(c[i].x), float(c[i].y)]; n += 1; break
        else: stuck.append((round(P[k][1]), round(P[k][2])))
    print("posts moved out of bike paths", n, "no room", stuck[:20]); return P


def apart(P, G, houses):
    """Two things on the street never stand inside each other. The city's lists, what volunteers mapped and the signals and signs that we move to
    the curb know nothing of each other, so a stop sign stood in a lamp post, and what is in a list twice stood there twice. The measured thing stays,
    the other one steps aside by as little as it takes, on the same kind of ground. houses: a tree of the buildings."""
    rank = {k: i for i, k in enumerate(FIRM)}; at = [k for k, q in enumerate(P) if int(q[0]) & 63 in rank]; at.sort(key=lambda k: rank[int(P[k][0]) & 63])      # the firm ones first
    if not at: return P
    road, bike, walk = (shapely.STRtree(shapely.get_parts(g)) for g in (G["final"]["road"], G["final"]["bike"], shapely.union_all([G["final"][k] for k in ("sidewalk", "path", "plaza", "paved") if k in G["final"]], grid_size=.01)))
    turn = np.linspace(0, 2 * np.pi, 24, endpoint=False); ring = np.column_stack([np.cos(turn), np.sin(turn)]); cells, cell, twice, moved, stuck = {}, max(ALONE.values()), set(), 0, []
    near = lambda x, y: [q for u in (-1, 0, 1) for v in (-1, 0, 1) for q in cells.get((int(x // cell) + u, int(y // cell) + v), ())]
    for k in at:
        kind, x, y = P[k][:3]; close = [(math.hypot(x - q[1], y - q[2]), q) for q in near(x, y) if q[0] - (int(q[0]) & 63) == kind - (int(kind) & 63)]      # on one level only: a lamp on a bridge is not in the way of one below it
        if any(d < ALONE.get(int(kind) & 63, SAME) and q[0] == kind for d, q in close): twice.add(k); continue
        if any(d < ROOM and q[0] != kind for d, q in close) and kind < DECK:
            on = lambda c: np.isin(np.arange(len(c)), walk.query(c, "within")[0]); here = on(shapely.points([[x, y]]))[0]
            for r in np.arange(.1, 1.6, .1):
                c = np.array([x, y]) + ring * r; p = shapely.points(c); bad = on(p) != here
                for tree, gap in ((road, .3), (bike, .3), (houses, .2)): bad[tree.query(p, "dwithin", gap)[0]] = True
                for _, q in close: bad |= np.hypot(*(c - q[1:3]).T) < ROOM
                for i in np.flatnonzero(~bad): bad[i] = any(math.hypot(c[i, 0] - q[1], c[i, 1] - q[2]) < ROOM for q in near(*c[i]))
                if not bad.all(): i = int(np.argmin(bad)); x, y = P[k][1:3] = [float(v) for v in c[i]]; moved += 1; break
            else: stuck.append((int(kind), round(x), round(y)))
        cells.setdefault((int(x // cell), int(y // cell)), []).append((kind, x, y))
    print("things on the street that stood inside another: moved", moved, "| there twice, left out", len(twice), "| no room", len(stuck), stuck[:12]); return [q for k, q in enumerate(P) if k not in twice]


def grounded(out, home, over, base, count):
    """The edge of a quay runs on under a high bridge: what stands in line with neighbours on the ground doesn't jump up onto the
    deck above. A line that goes onto a deck without a step stays there. home: where each thing was mapped, over(x, y) and
    base(x, y): the height of the deck and of the ground."""
    line = [k for k, q in enumerate(out) if q[0] & 63 in EDGES]
    if not line: return
    tree = STRtree([Point(home[k]) for k in line]); top = {k: over(*home[k]) for k in line if out[k][0] & DECK}; done = {}
    near = lambda k: [m for i in tree.query(Point(home[k]), "dwithin", 2.6) if (m := line[i]) != k and out[m][0] & 63 == out[k][0] & 63]
    for k in top:                                  # done: the height at which the line runs on
        low = [z for m in near(k) if not out[m][0] & 192 and top[k] - (z := base(*home[m])) > STEP]
        if low: done[k] = min(low)
    todo = list(done)
    while todo:
        k = todo.pop()
        for m in near(k):
            if m in top and m not in done and top[m] - done[k] > STEP: done[m] = done[k]; todo.append(m)
    for k in done: out[k][0] -= DECK; out[k][1:3] = home[k]; count[DECK] -= 1; count[0] += 1
    if done: print("edges of quays and railings that stay below a bridge", len(done), "pieces", sorted({(round(out[k][1] / 40) * 40, round(out[k][2] / 40) * 40) for k in done})[:30])


def stand_all(P, G, deck, ground, at):
    """P: rows of [kind, x, y, angle]. Returns the rows with their level added to the kind; what nothing can carry is left out."""
    seen = drawn(); f = Footing(G, *[lambda x, y, a=a: float(at(a, x, y)) for a in (deck, ground, seen)]); out, home, lost, steep, count = [], [], [], [], {0: 0, DECK: 0, DOCK: 0}
    for kind, x, y, a in P:
        s = f.stand(x, y, HIGH.get(int(kind), 1.5))
        if s is None: lost.append((int(kind), round(x), round(y))); continue
        level, u, v = s
        if level == 0 and kind in FLAT and tilt(lambda x, y: float(at(ground, x, y)), u, v) > BANK: steep.append((int(kind), round(u), round(v))); continue
        count[level] += 1; out.append([kind + level, u, v, a]); home.append((x, y))
    grounded(out, home, lambda x, y: float(at(deck, x, y)), lambda x, y: float(at(seen, x, y)), count)
    # A railing is one line: a piece at a corner of a quay that reaches out over a dock stays up with its neighbours.
    rails = [k for k, q in enumerate(out) if q[0] & 63 in RAILS]
    if rails:
        import numpy as np; from scipy.spatial import cKDTree
        level = np.array([out[k][0] - (out[k][0] & 63) for k in rails]); tree = cKDTree([out[k][1:3] for k in rails])
        for i, k in enumerate(rails):
            near = [j for j in tree.query_ball_point(out[k][1:3], 2.6) if j != i and out[rails[j]][0] & 63 == out[k][0] & 63]
            if level[i] == DOCK and len(near) > 1 and not level[near].any(): out[k][0] -= DOCK; count[DOCK] -= 1; count[0] += 1
    print("street furniture on the ground", count[0], "on bridges", count[DECK], "on docks", count[DOCK], "| in open water, left out:", len(lost), lost[:8], "| on a steep bank, left out:", len(steep), steep[:40]); return out
