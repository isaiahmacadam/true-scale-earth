# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Bike lanes: what is painted on them -> added to the marks in the tiles.

Which street has a lane, what kind it is and which way it leads comes from the city's list of bikeways, separately for each direction of travel. Where
a track lies that is separate from the road, and whether it leads one way, comes from OpenStreetMap (through Overture). A lane on the road has no mapped
place: it lies at the curb, or beside the parked cars where there are any, as is usual in the city. So its distance from the curb is a guess, and so is
the place of every single symbol. Parked cars that the map only guesses give way to a lane that the city lists. Where a street still has no room for one
beside its mapped car lanes, it gets the symbol of a shared lane instead of a lane that cars drive on. Runs after step 09, on the finished tiles; running it again replaces only its own marks."""
import collections, math
import shapely, shapely.ops
from shapely import STRtree
from shapely.geometry import LineString, Point, box
from open_data import city_layer
from tiles import *

# kinds of marks, must match `bikes` in src/city/tile.worker.js. OWN tells them from the marks of the road, DECK is as for those
OWN, DECK = 32, 16
LINE, MIDDLE, SYMBOL, GREEN, FEET, SHARED, SHORT, CURB = range(8)
EVERY = dict(lane=60, track=45, shared=80)                # metres from one symbol to the next


def turn(g, d, reach=3.):
    a, b = g.interpolate(max(0, d - reach)), g.interpolate(min(g.length, d + reach)); return math.atan2(b.y - a.y, b.x - a.x)


def apart(a, b): d = abs(a - b) % math.pi; return min(d, math.pi - d)


def rightward(p, h, q): return (q.x - p.x) * math.sin(h) - (q.y - p.y) * math.cos(h)      # metres from p to q across the heading h


def lines(g, least=1.): return [q for q in shapely.get_parts(g) if q.geom_type == "LineString" and q.length > least]


def roads():
    """The pieces of road between junctions, as traffic follows them, with all that crosses each one."""
    m, a = read("network.bin"); u, out, o = m["unit"], [], 0
    for r in a["rec"].reshape(-1, 12).tolist():
        g = LineString(a["pts"][o:o + 2 * r[11]].reshape(-1, 2) * u); o += 2 * r[11]
        out.append(dict(g=g, ends=(r[0], r[1]), right=r[2] / 100, left=r[3] / 100, n=r[4], off=r[5] / 100, nb=r[6], offb=r[7] / 100, lw=r[8] / 100, ow=bool(r[10] & 1), deck=bool(r[10] & 2), link=bool(r[10] & 4), body=g.buffer(max(r[2], r[3]) / 100, cap_style="flat")))
    tree = STRtree([r["g"] for r in out])
    for i, r in enumerate(out):
        r["cross"] = []
        for j in tree.query(r["g"], "dwithin", 1.):
            o = out[j]
            if i != j and o["deck"] == r["deck"]:
                p = shapely.shortest_line(r["g"], o["g"]).centroid
                if apart(turn(r["g"], r["g"].project(p), 5), turn(o["g"], o["g"].project(p), 5)) > .5: r["cross"].append(j)
    return out, a["ctrl"]


def tracks():
    """Tracks for bikes only, from Overture -> (line, one way in its direction, on a bridge, somebody walks here too)."""
    out = []
    for s in layer("segment"):
        if s["class"] != "cycleway": continue
        flag = lambda name: [f["between"] or [0, 1] for f in s["road_flags"] or [] if name in f["values"]]; no = [q for q in s["access_restrictions"] or [] if q["access_type"] == "denied" and not (q["when"] or {}).get("mode")]; way = {(q["when"] or {}).get("heading") for q in no}
        if flag("is_tunnel") or flag("is_under_construction") or any(q in way for q in (None,)): continue
        g = s["geometry"].reverse() if "forward" in way else s["geometry"]; walk = any("foot" in ((q["when"] or {}).get("mode") or []) and q["access_type"] != "denied" for q in s["access_restrictions"] or [])
        cuts = sorted({0., 1., *(v if "forward" not in way else 1 - v for f in flag("is_bridge") for v in f)})
        for a, b in zip(cuts, cuts[1:]):
            m = (a + b) / 2; m = 1 - m if "forward" in way else m
            for q in lines(shapely.ops.substring(g, a, b, normalized=True)): out.append((q, bool(way & {"forward", "backward"}), any(x <= m <= y for x, y in flag("is_bridge")), walk))
    return out


def places(name):
    """Where everything of one kind stands in the tiles, and which it is: tile and number."""
    at = [a[name].reshape(-1, 2) / 50 + [m["x"], m["y"]] for m, a in INDEX.values()]; return np.concatenate(at), [(k, n) for k, q in zip(INDEX, at) for n in range(len(q))]


def strips():
    """The ground that the map gives to bikes alone, as the tiles have it."""
    out = []
    for m, a in INDEX.values():
        v0 = t0 = 0
        for mat, nv, ni in zip(a["gmat"], a["gnv"].astype(int), a["gni"].astype(int)):
            if mat == 6: v = a["gv"][v0 * 2:(v0 + nv) * 2].reshape(-1, 2) / 100 + [m["x"], m["y"]]; out.append(shapely.polygons(v[a["gi"][t0:t0 + ni].astype(int).reshape(-1, 3)]))
            v0 += nv; t0 += ni
    return shapely.get_parts(shapely.union_all(shapely.make_valid(np.concatenate(out)), grid_size=.01).buffer(.03).buffer(-.03))


def centred(g, bed, bt, half=3.2, least=1.7):
    """Pieces of a track's line, moved to the middle of the strip that is really there: road and sidewalk may cover a part of it. -> (line, width)"""
    out, run = [], []
    def end():
        if len(run) > 1:
            v = np.array([r[0] for r in run]); w = float(np.median([r[1] for r in run])); v[1:-1] = (v[:-2] + v[1:-1] * 2 + v[2:]) / 4; out.append((LineString(v), w))
        run.clear()
    n = max(2, math.ceil(g.length / 3))
    for d in np.linspace(.05, g.length - .05, n):
        p, h = g.interpolate(d), turn(g, d); u = np.array([math.sin(h), -math.cos(h)]); c = np.array([p.x, p.y]); ray = LineString([c - u * half, c + u * half]); best = None
        for k in bt.query(ray, "intersects"):
            for q in lines(bed[k].intersection(ray), .4):
                far = q.distance(p)
                if best is None or (far, -q.length) < best[0]: best = ((far, -q.length), q)
        if best and best[1].length >= least and best[0][0] < 1.6: m = best[1].centroid; run.append(((m.x, m.y), best[1].length))
        else: end()
    end(); return out


def crosswalks():
    out = []
    for m, a in INDEX.values():
        o = 0
        for n, k in zip(a["markn"], a["markk"]):
            if k & 15 in (3, 4) and not k & OWN: out.append(LineString(a["mark"][o:o + 2 * n].reshape(-1, 2) / 50 + [m["x"], m["y"]]).buffer(.5 if k & 15 == 4 else 1.6))
            o += 2 * int(n)
    return out


def rims():
    """The edges of bridge decks."""
    out = []
    for m, a in INDEX.values():
        o = 0
        for n in a["dedgen"].astype(int): out.append(LineString(a["dedge"][o:o + 2 * n].reshape(-1, 2) / 50 + [m["x"], m["y"]])); o += 2 * n
    return out


def beside(g, x): return g if abs(x) < .02 else g.offset_curve(-x)      # x metres to the right


class Marks:
    def __init__(self): self.all = []; self.km = collections.Counter(); self.n = collections.Counter()
    def line(self, kind, g, least=1.):
        for q in lines(g, least): self.all.append((kind, np.asarray(q.simplify(.03).coords)[:, :2]))
    def symbols(self, g, x, every, kind=SYMBOL, back=False, first=7.):
        """Symbols along a line, x metres to its right, that point along it or back."""
        n = max(1, round((g.length - 2 * first) / every) + 1) if g.length > 2 * first else int(g.length > 5)
        for d in np.linspace(first, g.length - first, n) if n > 1 else [first if g.length > 2 * first else g.length / 2]:
            d = g.length - d if back else d; p, h = g.interpolate(d), turn(g, d); u = np.array([math.cos(h), math.sin(h)]); c = np.array([p.x, p.y]) + [u[1] * x, -u[0] * x]; u = -u if back else u; self.all.append((kind, np.array([c - u, c + u]))); self.n["shared" if kind & 15 == SHARED else "symbols"] += 1


if __name__ == "__main__":
    INDEX = {(i, j): read(f"tiles/{i}_{j}.bin") for i, j, *_ in json.loads((OUT / "city.json").read_text())["tiles"]}; bed = strips(); bt = STRtree(bed); R, ctrl = roads(); T = tracks(); W = [r for r in city_layer("bikeways", inside=False) if r["status"] == "Active"]; out = Marks()
    if not W: raise SystemExit("this city has no list of bikeways")
    ways = [(q, r) for r in W for q in lines(r["g"], 3)]; wt = STRtree([q for q, _ in ways]); road = STRtree([r["g"] for r in R]); body = STRtree([r["body"] for r in R]); car_at, car_id = places("cxy"); parked = STRtree(shapely.points(car_at)); gone = set(); zebra = crosswalks(); zt = STRtree(zebra)
    built = CACHE / "built.json"; own = shapely.union_all([shapely.Polygon(q) for q in json.loads(built.read_text())], grid_size=.01).buffer(.2) if built.exists() else shapely.Polygon(); shapely.prepare(own)
    def told(g, far, street):
        """What the city's list says about the way here: the nearest line that runs along with it."""
        best = None
        for t in (.5, .25, .75):
            p = g.interpolate(t, normalized=True); h = turn(g, g.length * t)
            for k in wt.query(p, "dwithin", far):
                q, r = ways[k]
                if (r["street_segment_type"] != "Off-street" or not street) and apart(turn(q, q.project(p)), h) < .4 and (best is None or p.distance(q) < best[0]): best = (p.distance(q), r)
        return best and best[1]

    def track(p, h, side, far):
        """Can one see a track along here on this side of the road?"""
        for j in tt.query(p, "dwithin", far):
            q = seen[j]; c = q.interpolate(q.project(p))
            if apart(turn(q, q.project(p)), h) < .4 and rightward(p, h, c) * side > -1: return True
        return False

    # --- tracks beside the road and paths of their own. Where the road covers one, its bikes get a lane on the road, further below
    seen = []; high = STRtree([r["g"] if r["deck"] else shapely.Point() for r in R])
    for g, one, deck, walk in T:
        r = told(g, 20, False); k = OWN + DECK * deck
        cross = [R[j] for j in road.query(g, "intersects") if R[j]["deck"] == deck and apart(turn(g, g.project(shapely.shortest_line(g, R[j]["g"]).centroid)), turn(R[j]["g"], R[j]["g"].project(shapely.shortest_line(g, R[j]["g"]).centroid))) > .5]
        over = shapely.union_all([o["body"] for o in cross]) if cross else shapely.Point()
        if deck: free = [] if one and any(apart(turn(R[j]["g"], R[j]["g"].project(p)), turn(g, g.length / 2)) < .4 for p in [g.interpolate(.5, normalized=True)] for j in high.query(p, "dwithin", 14)) else [(q, 3.) for q in lines(g, 5)]
        else: free = [e for q in lines(g.difference(over.buffer(.6)) if cross else g, 5) for e in centred(q, bed, bt)]
        for q in lines(g.intersection(over), 3.5):          # where cars cross it: green, between two rows of white squares
            if q.length < 45 and any(q.distance(e) < 5 for e, _ in free): out.line(k + GREEN, q); out.line(k + FEET, q); out.km["over a road"] += q.length / 1000
        shared = walk or r is not None and r["subtype"] == "OSS"
        for q, wide in free:
            if q.length < 5: continue
            seen.append(q)
            both = not one and wide > 1.9; out.km["track, both ways" if both else "track, one way"] += q.length / 1000
            if both and not shared: out.line(k + MIDDLE, q)
            if both: out.symbols(q, .75, EVERY["track"] * (2 if shared else 1), k + SYMBOL); out.symbols(q, -.75, EVERY["track"] * (2 if shared else 1), k + SYMBOL, back=True)
            else: out.symbols(q, 0, EVERY["track"], k + SYMBOL)

    # --- lanes on the road
    tt = STRtree(seen); rim = STRtree(edges := rims()); short = collections.Counter(); ends = collections.defaultdict(list)
    for r in R:
        g = r["g"]
        if r["link"] or g.length < 12: continue
        w = told(g, 16, True)
        if not w: continue
        stop = [R[j]["body"].buffer(1) for j in r["cross"]] + [zebra[k] for k in zt.query(g, "dwithin", 3)]; free = lines(g.difference(shapely.union_all(stop)) if stop else g, 9)
        k = OWN + DECK * r["deck"]
        for side in (1,) if r["ow"] and w["bikeway_direction"] != "CFlow" else (1, -1):          # with the line on its right, against it on its left
            h = turn(g, g.length / 2) + (0 if side == 1 else math.pi); first = math.sin(h) > 0 if w["overall_direction"] == "NS" else math.cos(h) < 0; kind = w["w_n_bound_type" if first else "e_s_bound_type"] or w["bikeway_type"]; against = side == -1 and r["ow"]
            curb = r["right"] if side == 1 else r["left"]; n, off = (r["n"], r["off"]) if side == 1 or against else (r["nb"], r["offb"]); edge = -(off - r["lw"] / 2) if against else off + (n - .5) * r["lw"]; middle = edge - r["lw"] / 2
            if r["deck"]:                                # on a bridge the room goes as far as the railing
                far = [min((abs(rightward(p, e, Point(c))) for k_ in rim.query(ray, "intersects") for c in shapely.get_coordinates(edges[k_].intersection(ray))), default=curb) for t in np.linspace(.1, .9, 9) for p, e in [(g.interpolate(t, normalized=True), turn(g, g.length * t))] for ray in [LineString([(p.x + math.sin(e) * side * s, p.y - math.cos(e) * side * s) for s in (max(edge - 1, 1), curb + 7)])]]; curb = max(curb, float(np.median(far)) - .3)
            if kind == "Local Street":
                if not against:
                    for q in free: out.symbols(q, side * max(middle, .9), 200, k + SHARED, back=side == -1, first=10)
                continue
            if any(track(g.interpolate(t, normalized=True), turn(g, g.length * t), side, curb + 9) for t in (.3, .7)): short["has a track"] += g.length; continue
            if kind == "Protected Bike Lanes" and w["bikeway_direction"] == "Bidirectional": short["track that is not on the map"] += g.length; continue
            for q in free:
                near = [c for c in parked.query(q, "dwithin", curb + 1) if c not in gone]; x = []
                for c in near:
                    p = parked.geometries[c]; d = q.project(p); f = q.interpolate(d); v = rightward(f, turn(q, d), p) * side
                    if 0 < d < q.length and curb - 3.4 < v < curb + .6: x.append((v - 1.05, c))
                far = min([curb - .15, *([min(x)[0] - .3] if x else [])]); room = far - edge
                if room < 1.1 <= curb - .15 - edge and kind != "Shared Lanes": gone |= {c for _, c in x}; x = []; far = curb - .15; room = far - edge
                if kind == "Shared Lanes" or room < 1.1: short["shared by the list" if kind == "Shared Lanes" else "no room"] += q.length; out.symbols(q, side * middle, EVERY["shared"], k + SHARED, back=side == -1); continue
                wide = min(max(room, 1.4), 1.9); a = far - wide; out.km["lane"] += q.length / 1000; back = (side == -1)
                out.line(k + LINE, beside(q, side * a), 3)
                if kind == "Protected Bike Lanes": out.line(k + CURB, beside(q, side * (a - .3)), 6)
                if x or curb - far > .8: out.line(k + LINE, beside(q, side * far), 3)
                out.symbols(q, side * (a + wide / 2), EVERY["lane"], k + SYMBOL, back=back)
                for node, d in ((r["ends"][0], 0.), (r["ends"][1], q.length)):
                    c, t_ = q.interpolate(d), turn(q, d); ends[node].append((np.array([c.x + math.sin(t_) * side * (a + wide / 2), c.y - math.cos(t_) * side * (a + wide / 2)]), t_ + (0 if side == 1 else math.pi), (d > 0) == (side == 1), k, ctrl[node] >= 0))
    # through a junction with lights the lane goes on in green
    for node, l in ends.items():
        for p, h, comes, k, lit in l:
            if not comes or not lit: continue
            on = [(math.dist(p, q), q) for q, h2, c2, *_ in l if not c2 and math.cos(h - h2) > .9 and 6 < math.dist(p, q) < 45 and abs(rightward(Point(p), h, Point(q))) < 3]
            if on: q = min(on, key=lambda e: e[0])[1]; out.line(k + SHORT, LineString([p, q])); out.km["over a road"] += math.dist(p, q) / 1000

    # --- into the tiles
    per = collections.defaultdict(list); size = 0; whole = lambda k: k & 15 in (SYMBOL, SHARED)
    boxes = {k: box(m["x"], m["y"], m["x"] + 400, m["y"] + 400) for k, (m, _) in INDEX.items()}; keys = list(boxes); bt = STRtree([boxes[k] for k in keys])
    for kind, c in out.all:
        l = LineString(c)
        if not own.is_empty and own.intersects(l): l = shapely.Point() if whole(kind) else l.difference(own)
        if whole(kind):
            if not l.is_empty: [per[keys[t]].append((kind, c)) for t in bt.query(l.centroid, "intersects")[:1]]
            continue
        for t in bt.query(l, "intersects"): per[keys[t]] += [(kind, np.asarray(q.coords)) for q in lines(l.intersection(boxes[keys[t]]), .3)]
    taken = collections.defaultdict(list); [taken[car_id[c][0]].append(car_id[c][1]) for c in gone]
    for key_, (m, a) in INDEX.items():
        a = dict(a); n, k, xy = a["markn"].astype(int), a["markk"], a["mark"].reshape(-1, 2); road_ = (k & OWN) == 0; new = per[key_]
        if road_.all() and not new and not taken[key_]: continue
        if taken[key_]: stay = np.ones(len(a["ca"]), bool); stay[taken[key_]] = False; a["cxy"] = a["cxy"][np.repeat(stay, 2)]; a["ca"] = a["ca"][stay]; a["cs"] = a["cs"][stay]
        a["mark"] = np.concatenate([xy[np.repeat(road_, n)], *(np.round((c - [m["x"], m["y"]]) * 50).astype(np.int16) for _, c in new)]).astype(np.int16).reshape(-1); a["markn"] = np.concatenate([n[road_], [len(c) for _, c in new]]).astype(np.uint16); a["markk"] = np.concatenate([k[road_], [q for q, _ in new]]).astype(np.uint8)
        write(f"tiles/{key_[0]}_{key_[1]}.bin", a, m); size += sum(4 * len(c) + 3 for _, c in new)
    print("km:", {k: round(v, 1) for k, v in out.km.items()}, "|", dict(out.n), "| metres without a lane:", {k: round(v) for k, v in short.items()}, f"| parked cars that gave way: {len(gone)} | {len(out.all)} marks, {size >> 10} KB before packing")
