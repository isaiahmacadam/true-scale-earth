# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Give every shop in cities/<city>/shops.json (one entry per name, with its places: street, number, x, y and, where it differs, the
text on the sign) its piece of wall, and write one small file per map tile, shops/<tile>.bin, which loads with its tile. shops.bin only
lists the tiles that have one, so more streets cost nothing at the start. Runs on the finished city files, so no tile is packed again. A shop belongs to the walls of its parcel that face its street. Shops of one parcel stand in the order of their
house numbers and share the wall by what their kind of business usually needs."""
import collections, functools, itertools, math, shutil
import shapely
from shapely import STRtree
from shapely.geometry import LineString, Point, Polygon
from open_data import city_layer
from tiles import *
from houses import words
from modelled import without

# must match TYPES in src/city/shopfronts.js; metres of wall a business usually takes, and the most it takes
TYPES = dict(cafe=(7, 14), food=(8, 16), quick=(5.5, 11), bar=(8, 18), sweets=(5.5, 11), fashion=(9, 24), shoes=(8, 18), beauty=(6.5, 13), salon=(5, 9), optical=(6, 11), jewel=(5.5, 10), grocery=(12, 28), conv=(6, 11),
             pharmacy=(12, 30), liquor=(9, 18), smoke=(5, 9), phone=(6.5, 13), bank=(10, 20), home=(10, 22), sport=(9, 20), books=(8, 20), gifts=(6, 12), flowers=(5, 9), clinic=(6, 11), gym=(8, 18), club=(9, 20), service=(5, 9),
             office=(7, 14), car=(7, 12), gallery=(6, 11), vacant=(6, 14))
KINDS = list(TYPES); LEAST = 2.6
LOW = 2.2       # the game raises the roof over a shop to at least 3.4 m (roomy in tile.worker.js)
NEXT = 20.      # metres from the edge of the surveyed parcel, including the allowance for misaligned outlines


def opposite(a, b, road):
    """Crossing a bend twice stays on the same side. Count a vertex only when the road goes through the line."""
    path = LineString([a, b])
    if not path.crosses(road): return False
    d = np.subtract(b, a); normal = [-d[1], d[0]]; count = 0
    for part in shapely.get_parts(road):
        if not path.intersects(part): continue
        q = shapely.get_coordinates(part) - a; h = q @ normal
        for i in np.flatnonzero((h[:-1] > 0) != (h[1:] > 0)):
            p = q[i] + (q[i + 1] - q[i]) * (h[i] / (h[i] - h[i + 1]))
            if 0 < p @ d < d @ d: count += 1
    return count % 2 == 1


def left(w, u, used):
    """What the pieces of wall in `used` leave of the wall w from u[0] to u[1]. Two buildings on one lot can have a wall in the same place."""
    free = [list(u)]
    for a, b in used:
        if abs(np.dot(a - w["a"], w["n"])) > 1.2 or abs(np.dot(b - w["a"], w["n"])) > 1.2: continue
        f, t = sorted(float(np.dot(q - w["a"], w["d"])) for q in (a, b)); free = [p for x, y in free for p in ([[x, min(y, f)], [max(x, t), y]] if f < y and t > x else [[x, y]])]
    return [p for p in free if p[1] - p[0] >= LEAST]


def sign(e):
    """The sign and posters of a well-known place. `neutral`: true in shops.json gives it an ordinary sign again, with its line and posters but without colours, lettering and emblem."""
    f = e.get("front"); return {k: v for k, v in f.items() if k in ("posters", "few", "always")} if f and e.get("neutral") else f


def main():
    data = [dict(street=p[0], no=p[1], at=p[2:4], type=e["kind"], name="" if e["kind"] == "vacant" else p[4] if len(p) > 4 else e["name"], line=e.get("line"), front=sign(e)) for e in json.loads((ROOT / "cities" / CITY / "shops.json").read_text()) for p in e["at"]]; ways = collections.defaultdict(list)
    for s in streets(): ways[s["name"]].append(s)
    ways = {n: ([LineString(s["line"]) for s in l if len(s["line"]) > 1], max(s["w"] for s in l)) for n, l in ways.items() if n}; ways = {n: v for n, v in ways.items() if v[0]}
    parcels = [r["g"] for r in city_layer("parcels")]; ptree = STRtree(parcels); T, _ = None, None
    B = buildings(); solid, owners, walls = [], [], []
    for b in B:
        for rings, z0, z1 in b["parts"]:
            if z0 >= b["front"] + 1.5: continue
            owners.append((b["tile"], b["n"])); solid.append(Polygon(rings[0]).buffer(0)); r = rings[0]; n = len(r); ring = len(solid)
            for i in range(n):
                a, c = r[i], r[(i + 1) % n]; L = math.hypot(*(c - a))
                if L > .8: walls.append(dict(a=a, d=(c - a) / L, L=L, n=np.array([(c - a)[1], -(c - a)[0]]) / L, z1=z1, b=b, ring=ring, i=i, of=n))
    btree = STRtree(solid); wtree = STRtree([LineString([w["a"], w["a"] + w["d"] * w["L"]]) for w in walls])
    # shops on one parcel share its walls, wherever inside it the survey put their points
    lots, plots = collections.defaultdict(list), {}
    for s in data:
        p = Point(s["at"]); hit = ptree.query(p, "within"); key = int(hit[0]) if len(hit) else tuple(s["at"]); plots[key] = parcels[key] if len(hit) else p.buffer(9); lots[(s["street"], key)].append(s)
        s["parcel"] = plots[key] if len(hit) else p
    # Several parcels can have the same civic address. A point on a building
    # identifies its other wings too, even when the parcel outline is missing.
    addresses = collections.defaultdict(list)
    for r in city_layer("addresses"):
        if str(r["civic_number"]).isdigit(): addresses[words(r["std_street"]), int(r["civic_number"])].append(r["g"])

    def own(s):
        points = [Point(s["at"]), *addresses[words(s["street"]), s["no"]]]
        return frozenset(owners[i] for p in points for i in btree.query(p, "intersects"))

    # house numbers grow in one direction along a street
    grow = {}
    for name in {k[0] for k in lots}:
        k = [s for q, l in lots.items() if q[0] == name for s in l]; g = np.linalg.lstsq(np.array([[*s["at"], 1] for s in k]), np.array([s["no"] for s in k], float), rcond=None)[0][:2]; grow[name] = g / (np.hypot(*g) or 1)
    # a street closed to cars, such as a plaza, has no line on the map: for shops there its line goes on straight. Which side has the odd numbers comes from the survey
    def longer(l):
        c = shapely.get_coordinates(l); a, b = (c[0] - c[1]) / np.hypot(*(c[0] - c[1])), (c[-1] - c[-2]) / np.hypot(*(c[-1] - c[-2])); return LineString([c[0] + a * 90, *c, c[-1] + b * 90])

    def side(name, p): l = min(ways[name][0], key=lambda l: l.distance(Point(p))); d = l.project(Point(p)); a, b = (shapely.get_coordinates(l.interpolate(max(0, min(l.length, d + k))))[0] for k in (-4, 4)); t = b - a; g = grow.get(name.rstrip("~"), t); return np.sign((t[0] * (p[1] - a[1]) - t[1] * (p[0] - a[0])) * (np.dot(t, g) or 1))
    @functools.cache
    def street(name): return shapely.union_all(ways[name][0])

    for name in list(grow): ways[name + "~"] = ([longer(l) for l in shapely.get_parts(shapely.line_merge(street(name)))], ways[name][1])
    sides = {(name, odd): np.sign(sum(side(name + "~", s["at"]) for s in data if s["street"] == name and s["no"] % 2 == odd)) for name in grow for odd in (0, 1)}
    # All surveyed numbers above still tell us the order and side of the street.
    # Only an individual building with its own shop fronts takes their place.
    marks = json.loads((ROOT / "cities" / CITY / "landmarks.json").read_text())
    fronts = {k: v for k, v in marks.items() if isinstance(v, dict) and v.get("own_shops")}
    if fronts:
        _, modelled = without(data, marks=fronts)
        for s in modelled: s["modelled"] = True
        print("  shop fronts in hand-made buildings", [(s["no"], s["street"], s["type"]) for s in modelled])
    out, lost, rest, taken = [], [], [], []

    def runs(plot, at, name, far, face=.8, extra=0., only=None, known=()):
        """The free pieces of wall of a parcel that look at a street, first number first."""
        near, wide = min(ways[name][0], key=lambda l: l.distance(Point(at))), ways[name][1]; line = street(name); d = near.project(Point(at)); t = np.diff(shapely.get_coordinates([near.interpolate(max(0, d - 4)), near.interpolate(min(near.length, d + 4))]), axis=0)[0]; t = t / (np.hypot(*t) or 1)
        # the strip in front of the parcel: outlines of buildings and parcels come from different maps and can be a few metres apart
        s_ = (shapely.get_coordinates(plot) - at) @ t; off = np.array([-t[1], t[0]]) * 60
        e0, e1 = at + t * (s_.min() - extra), at + t * (s_.max() + extra)
        strip = Polygon([e0 - off, e1 - off, e1 + off, e0 + off])
        lot = plot.buffer(extra if only else min(6 + extra, NEXT)).intersection(strip); got = []
        # Do not clip a confirmed building at the neighbour limit. The
        # alignment allowance can reach the front of the shop's own wing.
        search = plot.buffer(6 + extra).intersection(strip) if known else lot
        for i in wtree.query(search, "intersects"):
            w = walls[i]
            if only and owners[w["ring"] - 1] not in only: continue
            cut = wtree.geometries[i].intersection(search if owners[w["ring"] - 1] in known else lot)
            if cut.is_empty or cut.geom_type != "LineString" or cut.length < 1.2: continue
            u = sorted(float(np.dot(np.array(c) - w["a"], w["d"])) for c in (cut.coords[0], cut.coords[-1])); u = [0 if u[0] < 1.2 else u[0], w["L"] if u[1] > w["L"] - 1.2 else u[1]]; m = w["a"] + w["d"] * sum(u) / 2; q = shapely.get_coordinates(line.interpolate(line.project(Point(m))))[0]; to = q - m; D = math.hypot(*to)
            if D > far or D < 3 or np.dot(to / D, w["n"]) < face: continue
            sight = LineString([m + w["n"] * .4, m + w["n"] * max(1., D - wide / 2 - 1)])
            if any(solid[k].intersection(sight).length > 2.5 for k in btree.query(sight, "intersects")): continue
            if w["z1"] - w["b"]["front"] > LOW: got += [[w, v, i, float(np.dot(w["a"] + w["d"] * sum(v) / 2, grow.get(name, t))), (w["a"] + w["d"] * v[0], w["a"] + w["d"] * v[1])] for v in left(w, u, taken + [r[4] for r in got])]
        return sorted(got, key=lambda r: r[3])

    def allowed(s, m, w):
        # With no parcel the 9 m stand-in above must not buy another 9 m.
        if opposite(s["at"], m, street(s["street"])): return False
        return s["parcel"].distance(Point(m)) <= NEXT or owners[w["ring"] - 1] in own(s)

    def stand(shops, got, name):
        """Shops go to the walls in order, each wall taking its share of them, and split it by what they need. Gives back who found no place."""
        shops, back = sorted(shops, key=lambda s: s["no"]), []; line, wide = street(name), ways[name][1]
        # Even a wall facing this street can be on the opposite pavement. Check the
        # actual address street also when looking round the corner or beyond its end.
        road = street(shops[0]["street"])
        got = [r for r in got if not any(opposite(s["at"], sum(r[4]) / 2, road) for s in shops)]

        # A short roof is usable, but raising it on a different building can
        # take a shop away from its own corner on a shared lot.
        if any(r[0]["z1"] - r[0]["b"]["front"] <= 3 for r in got):
            known = frozenset.intersection(*(own(s) for s in shops))
            preferred = [r for r in got if r[0]["z1"] - r[0]["b"]["front"] > 3 or owners[r[0]["ring"] - 1] in known]
            if known or preferred: got = preferred

        def leave(l): k = next((k for k in range(len(l) - 1, -1, -1) if l[k]["type"] == "vacant"), -1); back.append(l.pop(k))      # an empty shop is missed least
        while shops and len(shops) > sum(int((r[1][1] - r[1][0]) / LEAST) for r in got): leave(shops)
        if not shops: return back
        need = [TYPES[s["type"]][0] for s in shops]; total = sum(need); acc = 0; share = collections.defaultdict(list); ends = np.cumsum([r[1][1] - r[1][0] for r in got])
        for s, v in zip(shops, need): at = (acc + v / 2) / total * ends[-1]; acc += v; share[int(np.searchsorted(ends, at))].append(s)
        for k in range(len(got)):                                         # what is too much for one wall goes on to the next, then back
            while len(share[k]) * LEAST > got[k][1][1] - got[k][1][0]:
                room = [j for j in range(len(got)) if (len(share[j]) + 1) * LEAST <= got[j][1][1] - got[j][1][0]]; j = min(room, key=lambda j: abs(j - k)); share[j].insert(0 if j > k else len(share[j]), share[k].pop(-1 if j > k else 0))
        for k, l in share.items():
            if not l: continue
            w, u = got[k][:2]; L = u[1] - u[0]; forward = np.dot(w["d"], grow.get(name, w["d"])) > 0; l = l if forward else l[::-1]; v = np.array([TYPES[s["type"]][0] for s in l], float); v = LEAST + v * (L - LEAST * len(l)) / v.sum(); most = np.array([TYPES[s["type"]][1] for s in l], float); v = np.minimum(v, most); gap = (L - v.sum()) / len(l); at = u[0]
            for s, width in zip(l, v):
                a, b = at + gap / 2, at + gap / 2 + width; at = b + gap / 2; A_, B_ = w["a"] + w["d"] * a, w["a"] + w["d"] * b; m = (A_ + B_) / 2
                if not allowed(s, m, w): back.append(s); continue
                taken.append((A_, B_)); q = shapely.get_coordinates(line.interpolate(line.project(Point(m))))[0]
                out.append(dict(s, p=[*A_, *B_], walk=max(0, math.hypot(*(q - m)) - wide / 2), tile=w["b"]["tile"], n=w["b"]["n"], w=w, u=(a, b)))
        return back

    for (name, key), shops in lots.items():
        shops = [s for s in shops if not s.get("modelled")]
        if not shops: continue
        if name not in ways: lost += shops; continue
        at = np.mean([s["at"] for s in shops], axis=0); got = runs(plots[key], at, name, 34) or runs(plots[key], at, name, 75); rest.append((key, name, at, stand(shops, got, name)))
    # who found no place stands round the corner, where the side wall looks at the other street, or next door, where the survey put a whole row on one parcel
    still = []
    for key, name, at, shops in rest:
        near = sorted((min(l.distance(plots[key]) for l in v[0]), n) for n, v in ways.items() if n != name and n[-1] != "~")[:2] if shops else []
        for d, n in near:
            if shops and d < 25: shops = stand(shops, runs(plots[key], at, n, 34), n)
        if shops and plots[key].area < 3000:
            known = frozenset.intersection(*(own(s) for s in shops))
            got = runs(plots[key], at, name, 26, extra=NEXT, known=known)
            if known:
                shops = stand(shops, [r for r in got if owners[r[0]["ring"] - 1] in known], name)
                got = [r for r in got if owners[r[0]["ring"] - 1] not in known]
            if shops: shops = stand(shops, got, name)
        still.append((key, name, at, shops))
    # last, when all others stand: a plaza, a building at an angle, or a survey point in the middle of the block. Walls on the right side of the street, farther along it
    for key, name, at, shops in still:
        for wide in (6, NEXT):
            for odd in (0, 1):
                those = [s for s in shops if s["no"] % 2 == odd]
                if those and plots[key].area < 3000: left_ = stand(those, [r for r in runs(plots[key], at, name + "~", 34, .6, wide) if side(name + "~", sum(r[4]) / 2) == sides[name, odd]], name); shops = [s for s in shops if s["no"] % 2 != odd] + left_
        # Beyond the neighbour limit, try only the actual building. Never
        # lend a shop the address of another shop that happens to share its lot.
        groups = collections.defaultdict(list)
        for s in shops: groups[own(s)].append(s)
        for buildings_, group in groups.items():
            got = runs(plots[key], at, name + "~", 34, .6, 60, buildings_) if buildings_ else []
            lost += stand(group, got, name)
    # a corner shop has windows on its other street too: round the corner that its front reaches, up to 12 m deep, if that wall is free and looks at a street
    around, lines = {(w["ring"], w["i"]): w for w in walls}, [(v[0], v[1]) for n, v in ways.items() if n[-1] != "~"]; every = [(l, wide) for ls, wide in lines for l in ls]; roads, corners = STRtree([l for l, _ in every]), 0; f = ROOT / "cities" / CITY / "rooms.json"; halls = [r["at"] for r in json.loads(f.read_text())["rooms"]] if f.exists() else []
    for s in list(out):
        w, (a, b) = s["w"], s["u"]
        if any(math.dist(np.array(s["p"]).reshape(2, 2).mean(0), h) < 1 for h in halls): continue      # a room you can walk into has its own walls
        for step, room in ((-1, a), (1, w["L"] - b)):
            if room > 1.2: continue
            v = next((x for k in (1, 2) if (x := around.get((w["ring"], (w["i"] + step * k) % w["of"]))) and x["L"] >= LEAST + .3), None)      # past the short wall of a cut corner
            if not v or step * (w["d"][0] * v["d"][1] - w["d"][1] * v["d"][0]) < .5 or v["z1"] - v["b"]["front"] <= LOW: continue
            end = 0 if step > 0 else v["L"]; free = [q for q in left(v, (0, v["L"]), taken) if abs(q[0 if step > 0 else 1] - end) < .3]
            if not free: continue
            L = min(free[0][1] - free[0][0], 12.); x, y = (end, end + L) if step > 0 else (end - L, end)
            if L < LEAST: continue
            A_, B_ = v["a"] + v["d"] * x, v["a"] + v["d"] * y; m = (A_ + B_) / 2; l, wide = every[int(roads.nearest(Point(m)))]; q = shapely.get_coordinates(l.interpolate(l.project(Point(m))))[0]; D = math.hypot(*(q - m)); sight = LineString([m + v["n"] * .4, m + v["n"] * max(1., D - wide / 2 - 1)])
            if not 3 < D < 30 or np.dot((q - m) / D, v["n"]) < .8 or any(solid[k].intersection(sight).length > 2.5 for k in btree.query(sight, "intersects")): continue
            u = (0, b) if step < 0 else (a, w["L"])
            if not allowed(s, m, w) or not allowed(s, w["a"] + w["d"] * sum(u) / 2, w): continue
            s["p"] = [*(w["a"] + w["d"] * u[0]), *(w["a"] + w["d"] * u[1])]; a, b = s["u"] = u      # both reach the corner itself
            taken.append((A_, B_)); corners += 1; out.append(dict(s, no=-s["no"], p=[*A_, *B_], walk=max(0, D - wide / 2)))
    order, ids, size = sorted(out, key=lambda s: (s["tile"], s["no"])), [], 0; shutil.rmtree(OUT / "shops", ignore_errors=True); (OUT / "shops").mkdir()
    for (i, j), l in itertools.groupby(order, key=lambda s: s["tile"]):
        l, names = list(l), {}; text = lambda t: names.setdefault(t or "", len(names)); ids.append(f"{i}_{j}")
        rec = [[KINDS.index(s["type"]), text(s["name"]), text(s["line"]), min(255, round(s["walk"] * 10)), s["no"], i, j, s["n"]] for s in l]
        size += write(f"shops/{i}_{j}.bin", dict(wall=np.round(np.array([s["p"] for s in l]) * 100).astype(np.int32).reshape(-1), rec=np.array(rec, np.int16).reshape(-1)), dict(names=list(names), step=.01, **({"fronts": own} if (own := {s["name"]: s["front"] for s in l if s["front"]}) else {})))
    size += write("shops.bin", {}, dict(types=KINDS, tiles=ids)); by = lambda l: dict(collections.Counter(s["street"] for s in l)); print(len(order) - corners, "shop fronts and", corners, "side windows of corner shops", by(order), "without a wall", by(lost), size >> 10, "KB in", len(ids), "tiles")
    print(f"  no free wall on the survey side on the addressed building or within {NEXT:g} m of the parcel for", [(s["no"], s["street"], s["type"]) for s in lost]); return order


if __name__ == "__main__": main()
