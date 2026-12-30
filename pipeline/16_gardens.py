# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""What stands on the lots round the houses: hedges, fences, low walls, front walks, shrubs, and the poles, bins and fences of the lanes.

usage: python pipeline/16_gardens.py        writes gardens.bin, a file of its own, which src/world/gardens.js draws

Facts: the property lines (parcels, City of Vancouver), the houses (step 04) and what covers the ground (step 05). Guesses, made
by rules from the place, so that they stay the same in every build: which lot has a hedge, a fence or an open lawn, how high they
are, where a walk leads to the door, how wide the paving
before a garage door is, what grows beside it, and where the poles of a lane stand. Needs steps 04 and 05."""
import collections, gzip, json, math, pickle, struct
import numpy as np, shapely
from PIL import Image, ImageDraw
from shapely import LineString, Point, Polygon, STRtree
from common import *
from open_data import city_layer
import houses, shore
from looks import silent_home

RES, SEEK = .5, 14                                              # m of a cell, m from the edge of a lot to its street
FREE, LAWN, YARD, WALK, LANE, ROAD, HOUSE = range(7)            # what covers a cell: something else, grass, paving, a way for people, a lane, a street, a building
COVER = dict(grass=LAWN, turf=FREE, paved=YARD, gravel=YARD, plaza=WALK, sidewalk=WALK, path=WALK, bike=WALK, alley=LANE, road=ROAD)
HEDGE, CEDAR, BOARDS, PICKETS, STONE, CONCRETE, SLAB, BED = range(8)  # kinds of lines, see KINDS in src/world/gardens.js
BUSH, BLOOM, BALL, GRASSES, BIN, LOWS, THICKET, FLOWERING = range(8)      # kinds of single things
BY_WATER = 75                                                   # m from the edge of a quay: homes there look at the water
LOW, SHARE = 15, .45                                            # m: houses up to this height have gardens; a front yard has at least this much lawn


def dice(x, y, k=0, j=0):
    v = math.sin(x * 12.9898 + y * 78.233 + k * 37.719 + j * 11.137) * 43758.5453; return v - math.floor(v)


class Cover:
    """What covers the ground, in cells of half a metre, tile by tile."""
    def __init__(self, G, houses):
        w, h = round((X1 - X0) / RES), round((Y1 - Y0) / RES); self.a = np.zeros((h, w), np.uint8); self.x0, self.y0 = X0 - OX, Y0 - OY; n = round(400 / RES)
        parts = [(v, shapely.get_parts(G["final"][k])) for k, v in COVER.items()] + [(HOUSE, np.array(houses))]; trees = [(v, g, STRtree(g)) for v, g in parts]
        for j in range(0, h, n):
            for i in range(0, w, n):
                x, y = self.x0 + i * RES, self.y0 + j * RES; box = shapely.box(x - 1, y - 1, x + 401, y + 401); out = np.zeros((n, n), np.uint8)
                for v, g, t in trees:
                    for p in shapely.get_parts(shapely.clip_by_rect(g[t.query(box)], x - 1, y - 1, x + 401, y + 401)): self.draw(out, p, x, y, v)
                self.a[j:j + n, i:i + n] = out[:h - j, :w - i]

    def draw(self, out, p, x, y, v):
        if p.geom_type == "MultiPolygon" or p.geom_type == "GeometryCollection": [self.draw(out, q, x, y, v) for q in p.geoms]; return
        if p.geom_type != "Polygon" or p.is_empty: return
        q = lambda r: [((a - x) / RES - .5, (b - y) / RES - .5) for a, b in np.asarray(r.coords)[:, :2]]; m = Image.new("1", out.shape[::-1], 0); d = ImageDraw.Draw(m); d.polygon(q(p.exterior), fill=1)
        for r in p.interiors: d.polygon(q(r), fill=0)
        out[np.asarray(m)] = v

    def at(self, x, y): return self.a[np.clip(((np.asarray(y) - self.y0) / RES).astype(int), 0, self.a.shape[0] - 1), np.clip(((np.asarray(x) - self.x0) / RES).astype(int), 0, self.a.shape[1] - 1)]


class Gardens:
    def __init__(self):
        self.G = pickle.load(open(CACHE / "ground.pkl", "rb")); self.homes = []
        for b in json.loads((CACHE / "buildings.json").read_text()):
            g = shapely.make_valid(shapely.union_all([shapely.make_valid(Polygon(p["o"])) for p in b["prisms"] if len(p["o"]) > 2]))
            if not g.is_empty: self.homes.append(dict(g=g, high=b["top"] - b["base"], area=g.area, c=g.centroid, door=b.get("door"), garage=b.get("home") in ("garage", "park"), ring=b["prisms"][0]["o"] if b.get("home") == "garage" else None, lives=b["sub"] == "residential" or silent_home(b, *b["c"]), flats=b.get("home") != "house" and b["top"] - b["front"] > 7 and g.area > 180))
        self.cover = Cover(self.G, [h["g"].buffer(.35) for h in self.homes]); self.tree = STRtree([h["g"] for h in self.homes]); self.taken = np.zeros(self.cover.a.shape, bool)
        self.lines, self.things, self.poles, self.count = [], [], [], collections.Counter(); self.walks = []; self.aprons = []

    # --- lines --------------------------------------------------------------------------------------------------------
    def along(self, a, b, step=RES): n = max(2, int(math.dist(a, b) / step) + 1); t = np.linspace(0, 1, n); return a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t

    def line(self, a, b, kind, high, on=(LAWN, YARD), gaps=(), least=1.4):
        """A hedge, fence or wall from a to b, wherever there is room: not through houses, ways, or one that already stands there."""
        x, y = self.along(a, b); L = math.dist(a, b); s = np.linspace(0, L, len(x)); ok = np.isin(self.cover.at(x, y), on); j = ((y - self.cover.y0) / RES).astype(int).clip(1, self.taken.shape[0] - 2); i = ((x - self.cover.x0) / RES).astype(int).clip(1, self.taken.shape[1] - 2)
        near = np.zeros(len(x), bool)
        for dj in (-1, 0, 1):
            for di in (-1, 0, 1): near |= self.taken[j + dj, i + di]
        inner = (s > .8) & (s < L - .8); ok &= ~(near & inner)
        for u, v in gaps: ok &= (s < u) | (s > v)
        cut = np.flatnonzero(np.diff(np.concatenate([[0], ok.astype(int), [0]]))); u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; got = 0
        for p, q in zip(cut[::2], cut[1::2] - 1):
            if s[q] - s[p] < least: continue
            self.lines.append((a[0] + u[0] * s[p], a[1] + u[1] * s[p], a[0] + u[0] * s[q], a[1] + u[1] * s[q], kind, high)); self.taken[j[p:q + 1], i[p:q + 1]] = True; self.count[kind] += s[q] - s[p]; got += s[q] - s[p]
        return got

    def thing(self, x, y, kind, size, turn=None):
        if self.cover.at(x, y) != LAWN and kind != BIN or self.taken[int((y - self.cover.y0) / RES), int((x - self.cover.x0) / RES)] and kind != BIN: return
        self.things.append((x, y, kind, size, turn if turn is not None else dice(x, y, 9))); self.count["thing%d" % kind] += 1

    # --- one house ----------------------------------------------------------------------------------------------------
    def door(self, h, out):
        """From the wall that faces the street to the sidewalk: the front walk, or None where another house stands in front."""
        if h["door"]:                                           # step 04 knows the door, and where its lowest step stands
            (x, y), (u, v), r = h["door"]["at"], h["door"]["out"], h["door"]["reach"]; s = np.arange(r, r + 26, .25); at = self.cover.at(x + u * s, y + v * s); stop = np.flatnonzero(np.isin(at, (WALK, ROAD))); n = stop[0] if len(stop) else 0
            return (x + u * r, y + v * r, x + u * s[n], y + v * s[n], float(s[n] - r), float((at[:n] == LAWN).mean())) if n and not np.isin(at[:n], (LANE,)).any() else None
        c = h["c"]; side = (-out[1], out[0]); g = h["g"]; far = 60; best = None
        for o in (0, 1.6, -1.6, 3.2, -3.2):
            p = (c.x + side[0] * o, c.y + side[1] * o); ray = LineString([p, (p[0] + out[0] * far, p[1] + out[1] * far)]); hit = shapely.intersection(ray, g)
            if hit.is_empty: continue
            e = max((q for q in shapely.get_coordinates(hit)), key=lambda q: (q[0] - p[0]) * out[0] + (q[1] - p[1]) * out[1]); s = np.arange(.8, 26, .25); at = self.cover.at(e[0] + out[0] * s, e[1] + out[1] * s); stop = np.flatnonzero(np.isin(at, (WALK, ROAD)))
            if not len(stop) or (at[:stop[0]] == HOUSE).any() or (at[:stop[0]] == LANE).any(): continue
            d = float(s[stop[0]]); lawn = float((at[:stop[0]] == LAWN).mean()) if stop[0] else 0
            if best is None or d > best[4]: best = (e[0], e[1], e[0] + out[0] * d, e[1] + out[1] * d, d, lawn)
            break
        return best

    def plant(self, h, out, walk, seed):
        """Shrubs and flowers at the foot of the wall that faces the street, and a few by the walk."""
        side = (-out[1], out[0]); g = shapely.simplify(h["g"], .3); r = max(shapely.get_parts(g), key=lambda q: q.area).exterior; c = np.asarray(r.coords); ccw = r.is_ccw; mood = dice(*seed, 3); lush = .3 + .7 * dice(*seed, 4); way = LineString([walk[:2], walk[2:4]]) if walk else None
        for a, b in zip(c, c[1:]):
            L = math.dist(a, b); n = ((b[1] - a[1]) / max(L, .01), -(b[0] - a[0]) / max(L, .01)); n = n if ccw else (-n[0], -n[1])
            if L < 1.6 or n[0] * out[0] + n[1] * out[1] < .7: continue
            u = ((b[0] - a[0]) / L, (b[1] - a[1]) / L); bed = lambda s, d: (a[0] + u[0] * s + n[0] * d, a[1] + u[1] * s + n[1] * d); free = lambda s: not (walk and shapely.distance(Point(bed(s, .9)), way) < (walk[6] if len(walk) > 6 else .6) + .35 or self.porch(h, *bed(s, .9)) or self.cover.at(*bed(s, .95)) != LAWN or self.cover.at(*bed(s, 1.35)) != LAWN)
            if lush > .42:                                       # a bed of earth along the wall, with low flowers in front of the shrubs
                run = [s for s in np.arange(.1, L, .4) if free(s)]; parts = np.split(run, np.flatnonzero(np.diff(run) > .6) + 1) if run else []
                for q in parts:
                    if len(q) > 3: self.lines.append((*bed(q[0], .78), *bed(q[-1], .78), BED, 1.35)); self.count["beds"] += 1; [self.thing(*bed(t + .3 * dice(t, *seed), 1.22), LOWS, .28 + .16 * dice(t, *seed, 2)) for t in np.arange(q[0] + .2, q[-1], .5 + .5 * mood) if dice(t, *seed, 1) < .75]
            s = .7
            while s < L - .5:
                x, y = a[0] + (b[0] - a[0]) * s / L + n[0] * .75, a[1] + (b[1] - a[1]) * s / L + n[1] * .75; k = dice(x, y, 5); s += .85 + dice(x, y, 6) * .7
                if walk and shapely.distance(Point(x, y), way) < 1.15 or k > lush or self.porch(h, x, y): continue
                kind = BLOOM if mood < .4 and k < .22 else BALL if mood > .75 else GRASSES if k < .06 else BUSH; self.thing(x, y, kind, .55 + .75 * dice(x, y, 7))

    def border(self, w, wide, seed):
        """Low plants along the front walk, on both sides or one."""
        t = dice(*seed, 11); u = ((w[2] - w[0]) / w[4], (w[3] - w[1]) / w[4])
        if t > .5: return
        for s in np.arange(.6, w[4] - .5, .7 + t):
            for side in ((1, -1) if t < .3 else (1,)): x, y = w[0] + u[0] * s - u[1] * side * (wide / 2 + .32), w[1] + u[1] * s + u[0] * side * (wide / 2 + .32); self.thing(x, y, LOWS if t < .36 else BALL, (.26 if t < .36 else .4) + .14 * dice(x, y, 1))

    def porch(self, h, x, y):
        d = h["door"]
        if not d: return False
        x, y, (u, v) = x - d["at"][0], y - d["at"][1], d["out"]; return -.5 < x * u + y * v < d["reach"] + .5 and abs(x * v - y * u) < d["wide"] / 2 + .5

    def house(self, k):
        h = self.homes[k]
        if h["high"] > LOW or h["area"] < 38 or h["garage"]: return
        # towards the nearest street, square to the wall that faces it
        c = h["c"]; hit = self.streets.query_nearest(c, max_distance=60, all_matches=False)
        if not len(hit): return
        l = self.roads[hit[0]]; q = l.interpolate(l.project(c)); a, b = l.interpolate(max(0, l.project(c) - 2)), l.interpolate(l.project(c) + 2); L = math.dist((a.x, a.y), (b.x, b.y)) or 1; out = (-(b.y - a.y) / L, (b.x - a.x) / L)
        if (q.x - c.x) * out[0] + (q.y - c.y) * out[1] < 0: out = (-out[0], -out[1])
        if h["door"]: out = tuple(h["door"]["out"])
        w = self.door(h, out)
        if not w or w[5] < SHARE or w[4] < 1.6: return
        h["out"], h["walk"] = out, w; wide = 1.2 if h["area"] < 260 else 1.7; self.border(w, wide, (round(c.x), round(c.y))); self.lines.append((*w[:4], SLAB, wide)); self.count["walks"] += 1; self.walks.append((LineString([w[:2], w[2:4]]), k)); self.plant(h, out, w, (round(c.x), round(c.y)))

    # --- homes at a walk by the water ---------------------------------------------------------------------------------
    def waterside(self):
        """Where a tall apartment house looks onto a walk by the water instead of a street, homes with small terraces fill its ground
        floor: a low wall with a hedge on it, a gate for each home, a screen between neighbours. Walls with a listed shop stay as
        they are. Which homes have one is a guess, the kind is the usual one along False Creek and Coal Harbour."""
        quays = [q[0] for q in self.G["paving"].quays]
        if not quays: return
        near = shapely.union_all(quays).buffer(BY_WATER); shapely.prepare(near); shops = STRtree([Point(p[2], p[3]) for e in json.loads((ROOT / "cities" / CITY / "shops.json").read_text()) for p in e["at"] if len(p) > 3]); n = 0
        for h in self.homes:
            if not h["lives"] or h["high"] <= 8 or h["area"] < 250 or not near.contains(h["c"]): continue
            for part in shapely.get_parts(shapely.simplify(h["g"], .25)):
                if part.geom_type != "Polygon" or part.area < 120: continue
                c = np.asarray(shapely.geometry.polygon.orient(part).exterior.coords)
                for a, b in zip(c, c[1:]):
                    L = math.dist(a, b)
                    if L < 5: continue
                    u, m = ((b[0] - a[0]) / L, (b[1] - a[1]) / L), ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2); out = (u[1], -u[0]); far = np.arange(.75, 26, .5); at = self.cover.at(m[0] + out[0] * far, m[1] + out[1] * far); stop = np.flatnonzero(np.isin(at, (LANE, ROAD, HOUSE)))
                    # a walk before any street, and room for a terrace
                    walk = np.flatnonzero(at == WALK)
                    if not len(walk) or len(stop) and stop[0] < walk[0] + 4 or len(shops.query(LineString([a, b]), "dwithin", 6)): continue
                    n += self.terraces(a, b, u, out, L)
        print("homes with a terrace at a walk by the water", n, flush=True)

    def terraces(self, a, b, u, out, L):
        bed = lambda s, d: (a[0] + u[0] * s + out[0] * d, a[1] + u[1] * s + out[1] * d); k = max(1, round(L / 6.8)); w = L / k; got = 0
        for i in range(k):
            s, t = i * w + (.35 if i == 0 else 0), (i + 1) * w - (.35 if i == k - 1 else 0); row = lambda d: self.cover.at(*self.along(bed(s, d), bed(t, d)))
            deep = next((d for d in (3.4, 2.8, 2.2) if all(np.isin(row(q), (LAWN, YARD)).all() for q in (.6, d * .5, d, d + .5))), None)
            if deep is None: continue
            gate = s + (t - s) * (.22 if i % 2 else .78); self.lines.append((*bed(s + .06, deep / 2), *bed(t - .06, deep / 2), SLAB, deep - .1)); high = .95 + .25 * dice(*bed(s, 0), 3)
            for p, q in ((s, gate - .55), (gate + .55, t)):
                if q - p > .5: self.lines.append((*bed(p, deep), *bed(q, deep), CONCRETE, .42)); self.lines.append((*bed(p, deep - .42), *bed(q, deep - .42), HEDGE, high)); self.count["terrace hedge"] += q - p
            if i < k - 1: self.lines.append((*bed(t, .15), *bed(t, deep - .75), CEDAR, 1.55))
            got += 1
        return got

    def plantings(self):
        """Beds with a clipped hedge that somebody described by hand, see plantings in paving.json."""
        for r in json.loads((ROOT / "cities" / CITY / "paving.json").read_text()).get("plantings", []):
            g = Polygon(r["outline"]) if "outline" in r else Point(r["at"]).buffer(r["radius"], 4); c = shapely.geometry.polygon.orient(g).exterior.coords
            for a, b in zip(c, c[1:]): self.lines.append((*a, *b, HEDGE, r["high"])); self.count["hedge around a bed"] += math.dist(a, b)
            if not r.get("flowers"): continue
            inner = g.buffer(-.75); x0, y0, x1, y1 = inner.bounds
            for x in np.arange(x0, x1, .95):
                for y in np.arange(y0, y1, .95):
                    p = Point(x + .5 * dice(x, y, 1), y + .5 * dice(x, y, 2))
                    if inner.contains(p): self.things.append((p.x, p.y, BLOOM, .7 + .35 * dice(x, y, 3), dice(x, y, 9))); self.count["thing%d" % BLOOM] += 1

    def drives(self):
        """Paving from the door of each garage to the lane or street behind it. Nothing is planted or built on it later."""
        cars = [h for h in self.homes if h["ring"]]
        for h, k in zip(cars, houses.gates([h["ring"] for h in cars], [r["g"] for r in self.G["alleys"]], [r["g"] for r in self.G["streets"]])):
            if k is None: continue
            t = math.radians(12 * k); u, v = math.cos(t), math.sin(t); c = np.asarray(shapely.geometry.polygon.orient(Polygon(h["ring"]).simplify(.3)).exterior.coords)[:, :2]
            a, b = max(zip(c, c[1:]), key=lambda e: math.hypot(*(e[1] - e[0])) if ((e[1] - e[0])[1] * u - (e[1] - e[0])[0] * v) > .9 * math.hypot(*(e[1] - e[0])) else 0); m = (a + b) / 2; L = math.hypot(*(b - a)); u, v = (b - a)[1] / L, -(b - a)[0] / L
            s = np.arange(1, 9, .25); at = self.cover.at(m[0] + u * s, m[1] + v * s); stop = np.flatnonzero(np.isin(at, (LANE, ROAD, WALK))); n = stop[0] if len(stop) else 0
            if (at[:n] == HOUSE).any() or not len(stop): continue
            far = float(s[n]) if n else 0; self.aprons.append((LineString([m, m + np.array([u, v]) * (far + .8)]), L / 2)); parts = math.ceil((L - .4) / 5); wide = (L - .4) / parts      # a line is 5 m wide at most
            if far > .8:
                for i in range(parts): p = m + (b - a) / L * wide * (i - (parts - 1) / 2); self.lines.append((float(p[0] + u * .02), float(p[1] + v * .02), float(p[0] + u * far), float(p[1] + v * far), SLAB, wide))
                self.count["drives"] += 1
        self.apron_tree = STRtree([w.buffer(r, cap_style="flat") for w, r in self.aprons])

    # --- one lot ------------------------------------------------------------------------------------------------------
    def lot(self, g):
        if not 110 < g.area < 5200: return
        own = [k for k in self.tree.query(g, "intersects") if shapely.intersection(self.homes[k]["g"], g).area > .5 * self.homes[k]["area"]]; main = [k for k in own if "walk" in self.homes[k]]
        if not main or any(self.homes[k]["high"] > LOW for k in own): return
        h = self.homes[max(main, key=lambda k: self.homes[k]["area"])]; out = h["out"]; side = (-out[1], out[0]); r = max(shapely.get_parts(shapely.simplify(shapely.normalize(g), .3)), key=lambda q: q.area).exterior; c = np.asarray(r.coords); ccw = r.is_ccw; seed = tuple(round(v) for v in g.centroid.coords[0]); m = g.centroid
        deep = lambda p: (p[0] - m.x) * out[0] + (p[1] - m.y) * out[1]; wall = max(deep(p) for p in shapely.get_coordinates(h["g"])); front = max(deep(p) for p in c)
        style = dice(*seed); high = dice(*seed, 1)
        for a, b in zip(c, c[1:]):
            L = math.dist(a, b)
            if L < 2: continue
            n = ((b[1] - a[1]) / L, -(b[0] - a[0]) / L); n = n if ccw else (-n[0], -n[1]); facing = n[0] * out[0] + n[1] * out[1]; mid = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
            beyond = self.cover.at(mid[0] + n[0] * np.arange(.5, 5, .5), mid[1] + n[1] * np.arange(.5, 5, .5)); move = lambda p, d: (p[0] - n[0] * d, p[1] - n[1] * d)
            if h["flats"] and (facing > .75 or abs(facing) < .45 and np.isin(beyond, (WALK, ROAD)).any()): continue      # no garden fence before a block of flats: 22_yards.py plants there
            if facing > .75:                                     # along the street, open where walks lead in
                if front - deep(mid) > 3: continue
                inset = next((d for d in (.4, .8, 1.2, 1.7, 2.3) if np.isin(self.cover.at(*self.along(move(a, d), move(b, d))), (LAWN, YARD)).mean() > .7), None)
                if inset is None or style < .24: continue
                p, q = move(a, inset), move(b, inset); l = LineString([p, q]); gaps = [(s - 1.0, s + 1.0) for w, _ in self.walks_near(l) if l.intersects(w) for s in [l.project(shapely.intersection(l, w).centroid)]]
                kind, tall = (HEDGE, .75 + high * .6) if style < .62 else (STONE, .4 + high * .25) if style < .72 else (CONCRETE, .4 + high * .3) if style < .8 else (PICKETS, .9 + high * .15) if style < .9 else (CEDAR, 1.1 + high * .7); self.line(p, q, kind, tall, on=(LAWN,), gaps=gaps)
            elif facing < -.6 and (beyond == LANE).any():        # along the lane: boards, with room to drive in
                p, q = move(a, .35), move(b, .35); u = ((q[0] - p[0]) / L, (q[1] - p[1]) / L); door = len(self.apron_tree.query(LineString([p, q]), "intersects")); room = min(L * .55, 3.2 + 2.6 * high); s = (L - room) * (0 if dice(*seed, 2) < .5 else 1)
                e = self.beside(p, u, L) if door else s + .8 if s else s + room - 1.6; gap = (s, s + room) if not door else (e - .45, e + 1.2) if e is not None else (0, 0)      # beside the paving of a garage only the bins need a gap
                if style > .2: self.line(p, q, BOARDS, 1.5 + .3 * high, gaps=[gap])
                if L > 5 and e is not None: turn = math.atan2(n[1], n[0]); [self.thing(*at, BIN, i, turn / math.tau % 1) for i in range(2) for at in [(p[0] + u[0] * (e + .75 * i) - n[0] * .3, p[1] + u[1] * (e + .75 * i) - n[1] * .3)] if self.cover.at(*at) in (LAWN, YARD)]
            elif abs(facing) < .45:                              # between neighbours: a fence behind the front of the house, sometimes a low hedge before it
                da, db = deep(a), deep(b); at = lambda d: tuple(a[i] + (b[i] - a[i]) * (d - da) / (db - da) for i in (0, 1))
                if abs(db - da) < 1.5: continue
                lo, hi = min(da, db), max(da, db); back = min(hi, wall - 1.2); street = np.isin(beyond, (WALK, ROAD)).any(); inset = .5 if street else .05
                if back - lo > 2: self.line(move(at(lo), inset), move(at(back), inset), CEDAR if dice(*seed, 5) < .18 else BOARDS, 1.45 + .35 * dice(*mid, 2))
                if hi - back > 3 and dice(*mid, 3) < (.55 if street else .3): self.line(move(at(back + 1), inset), move(at(hi - .6), inset), HEDGE, .7 + .5 * high, on=(LAWN,))
                elif hi - back > 3 and dice(*mid, 4) < .5:
                    for s in np.arange(back + 1.2, hi - 1, 1.5 + dice(*mid, 5)): x, y = move(at(s), .75); self.thing(x, y, BLOOM if dice(x, y, 1) < .35 else BUSH, .5 + .6 * dice(x, y, 7)) if dice(x, y, 2) < .7 else None

    def beside(self, p, u, L):
        """Where two bins stand along the lane, next to the paving of the garage and not on it."""
        row = lambda e: LineString([(p[0] + u[0] * (e - .4), p[1] + u[1] * (e - .4)), (p[0] + u[0] * (e + 1.15), p[1] + u[1] * (e + 1.15))]).buffer(.4)
        return next((e for e in np.arange(.5, L - 1.2, .4) if not len(self.apron_tree.query(row(e), "intersects"))), None)

    def walks_near(self, l): return [self.walks[k] for k in self.walk_tree.query(l.buffer(1))]

    # --- one lane -----------------------------------------------------------------------------------------------------
    def lane(self, r, n):
        """Wooden poles with wires along the lanes between gardens. That they stand there is well known, where each one stands is a guess."""
        l = r["g"]
        if l.length < 45: return
        known = sorted((l.project(q), q) for q in (self.known[k] for k in self.known_tree.query(l.buffer(r["w"] + 3), "intersects")))      # poles that somebody mapped, which step 06 has set up already
        keep, w = 1 if dice(*l.coords[0]) < .5 else -1, r["w"] + .35; row = []; d = 9
        while d < l.length - 4 and len(known) < 3:
            for t in (0, 2, -2, 4, -4, 6, 8):
                p, q = l.interpolate(d + t - .5), l.interpolate(d + t + .5); a = math.atan2(q.y - p.y, q.x - p.x)
                spot = next(((x, y) for o in (w, w + .5, w + 1) for x, y in [((p.x + q.x) / 2 + math.sin(a) * o * keep, (p.y + q.y) / 2 - math.cos(a) * o * keep)] if self.cover.at(x, y) in (LAWN, YARD, FREE) and not len(self.apron_tree.query(Point(x, y), "dwithin", .3))), None)
                if spot: break
            if spot and not any(math.dist(spot, q.coords[0]) < 22 for _, q in known):
                x, y = spot; u, v = np.meshgrid(np.arange(-28, 29, 4), np.arange(-28, 29, 4))
                if (self.cover.at(x + u, y + v) == LAWN).mean() > .16: row.append((x, y, a / math.tau % 1, n * 2))
                elif len(row) < 2: row = []
            d += 36 + 5 * dice(d, n)
        for d, q in known: a, b = l.interpolate(max(0, d - 1)), l.interpolate(min(l.length, d + 1)); row.append((q.x, q.y, math.atan2(b.y - a.y, b.x - a.x) / math.tau % 1, n * 2 + 1))      # these only get wires
        if len(row) > 1: self.poles += row; self.count["poles"] += len(row)

    def run(self):
        S = [r for r in self.G["streets"] if not r["link"] and r["name"]]; self.roads = np.array([r["g"] for r in S]); self.streets = STRtree(self.roads)
        self.drives()
        for k in range(len(self.homes)): self.house(k)
        self.walk_tree = STRtree([w for w, _ in self.walks]); lots = {shapely.to_wkb(shapely.set_precision(r["g"], .1)): r["g"] for r in city_layer("parcels")}
        for g in lots.values(): self.lot(g)
        self.waterside(); self.plantings()
        self.known = [q["geometry"] for q in layer("infrastructure") if q["class"] in ("power_pole", "utility_pole") and q["geometry"].geom_type == "Point"]; self.known_tree = STRtree(self.known)
        for n, r in enumerate(self.G["alleys"]):
            if r["sub"] == "alley": self.lane(r, n)
        self.lines = [piece for l in self.lines for piece in self.open(l)]; self.things = [t for t in self.things if not len(self.apron_tree.query(Point(t[:2]), "intersects"))]
        return self

    def open(self, l):
        """Whatever was planned from another lot still leaves a gap for every front walk and every garage door."""
        if l[4] >= SLAB: return [l]
        a = LineString([l[:2], l[2:4]]); near = [w.buffer(1, cap_style="flat") for w, _ in self.walks_near(a) if w.intersects(a)] + [self.apron_tree.geometries[k] for k in self.apron_tree.query(a, "intersects")]
        if not near: return [l]
        return [(*p.coords[0], *p.coords[-1], *l[4:]) for p in shapely.get_parts(a.difference(shapely.union_all(near))) if p.length > 1]


def write(g, S=400, name="gardens.bin", source="property lines: parcels, City of Vancouver open data. Hedges, fences, walks, plants, poles and bins are guesses made by rules."):
    """Grouped by the tiles of the map. Places in centimetres / 5 from the corner of the tile. No plant stands on a path: the rules see lawns, this sees the ground as it is drawn."""
    grown = [t for t in g.things if t[2] != BIN]; on = shore.trodden([Point(t[:2]) for t in grown], pickle.load(open(CACHE / "ground.pkl", "rb"))["tiles"]); lost = {id(grown[k]) for k in on}; print("plants on a way, left out:", len(lost)); g.things = [t for t in g.things if id(t) not in lost]
    x0, y0 = CFG["grid"][0] - OX, CFG["grid"][1] - OY; key = lambda x, y: (math.floor(x / S - x0 / S), math.floor(y / S - y0 / S)); tiles = collections.defaultdict(lambda: ([], [], []))
    for l in g.lines: tiles[key(*l[:2])][0].append(l)
    for t in g.things: tiles[key(*t[:2])][1].append(t)
    for p in g.poles: tiles[key(*p[:2])][2].append(p)
    ids = sorted(t for t in tiles if X0 - OX <= x0 + t[0] * S < X1 - OX and Y0 - OY <= y0 + t[1] * S < Y1 - OY); q = lambda v, o: round((v - o) * 20); rows = [[], [], []]; ends = []
    for i, j in ids:
        X, Y = x0 + i * S, y0 + j * S; L, T, P = tiles[i, j]; L.sort(key=lambda l: (l[4], l[0])); T.sort(key=lambda t: (t[2], t[0]))
        rows[0] += [(q(a, X), q(b, Y), q(c, X), q(d, Y), k, round(h * 50)) for a, b, c, d, k, h in L]; rows[1] += [(q(a, X), q(b, Y), k, round(s * 100), round(t * 255)) for a, b, k, s, t in T]; rows[2] += [(q(a, X), q(b, Y), round(t * 255), n) for a, b, t, n in P]; ends.append((i, j, *(len(r) for r in rows)))
    L, T, P = (np.array(r).reshape(-1, n) for r, n in zip(rows, (6, 5, 4))); near = lambda a: np.diff(a, axis=0, prepend=a[:1] * 0)      # ends are stored as steps from the start, which are small
    arrays = dict(tiles=np.array(ends, np.int32), lx=L[:, 0].astype(np.int16), ly=L[:, 1].astype(np.int16), lu=(L[:, 2] - L[:, 0]).astype(np.int16), lv=(L[:, 3] - L[:, 1]).astype(np.int16), lk=L[:, 4].astype(np.uint8), lh=L[:, 5].astype(np.uint8),
                  tx=T[:, 0].astype(np.int16), ty=T[:, 1].astype(np.int16), tk=T[:, 2].astype(np.uint8), ts=T[:, 3].astype(np.uint8), ta=T[:, 4].astype(np.uint8), px=P[:, 0].astype(np.int16), py=P[:, 1].astype(np.int16), pa=P[:, 2].astype(np.uint8), pn=P[:, 3].astype(np.int32))
    head, blob = {"meta": {"source": source, "unit": .05}, "arrays": {}}, bytearray()
    for k, v in arrays.items(): v = v.reshape(-1); blob += b"\0" * (-len(blob) % 4); head["arrays"][k] = [v.dtype.name, len(blob), int(v.size)]; blob += v.astype(v.dtype.newbyteorder("<")).tobytes()
    h = json.dumps(head, separators=(",", ":")).encode(); h += b" " * (-(len(h) + 4) % 4); (OUT / name).write_bytes(gzip.compress(struct.pack("<I", len(h)) + h + bytes(blob), 9, mtime=0))
    print(len(g.lines), "lines,", len(g.things), "plants and bins,", len(g.poles), "poles,", (OUT / name).stat().st_size, "bytes")


if __name__ == "__main__":
    g = Gardens().run(); print({k: round(v) for k, v in g.count.items()}); write(g)
