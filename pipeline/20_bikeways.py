# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Bike lanes: what is painted on them -> added to the marks in the tiles.

Which street has a lane, what kind it is and which way it leads comes from the city's list of bikeways, separately for each direction of travel. Where
a track lies that is separate from the road, and whether it leads one way, comes from OpenStreetMap (through Overture). A lane on the road has no mapped
place: it lies at the curb, or beside the parked cars where there are any, as is usual in the city. So its distance from the curb is a guess, and so is
the place of every single symbol. Parked cars that the map only guesses give way to a lane that the city lists. Where a street still has no room for one
beside its mapped car lanes, it gets the symbol of a shared lane instead of a lane that cars drive on. Where the city lists a track for both ways that the map lacks, it is painted on the side of the road where the city draws its line. Runs after step 09, on the finished tiles; it replaces the bike marks, then trims the street paint at the completed crossings.
Restart at step 05 when crossings change. To restore just the original street strokes, rerun 09, 20, 21 and 23 in order."""
import collections, math
import shapely, shapely.ops
from shapely import STRtree
from shapely.geometry import LineString, Point, box
from open_data import city_layer
from tiles import *
from crossings import sections
import footing, markings

# kinds of marks, must match `bikes` in src/city/tile.worker.js. OWN tells them from the marks of the road, DECK is as for those
OWN, DECK = 32, 16
LINE, MIDDLE, SYMBOL, GREEN, FEET, SHARED, SHORT, CURB, LOW = range(9)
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


def tracks(limits=None):
    """Tracks for bikes only, from Overture -> (line, one way in its direction, on a bridge, somebody walks here too)."""
    out = []
    for s in layer("segment"):
        if s["class"] != "cycleway": continue
        flag = lambda name: [f["between"] or [0, 1] for f in s["road_flags"] or [] if name in f["values"]]; no = [q for q in s["access_restrictions"] or [] if q["access_type"] == "denied" and not (q["when"] or {}).get("mode")]; way = {(q["when"] or {}).get("heading") for q in no}
        if tunnels(s) or flag("is_under_construction") or any(q in way for q in (None,)): continue
        if limits is not None:
            limits.extend(p.line for p in sections(s) if p.role == "cycle_crossing" and p.level == "ground")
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


GROUND = {"road": (0, 5, 27, 28), "soft": (2, 9, 10)}      # numbers of materials, see MAT in 05_ground.py: what cars drive on, and what nobody paves
HALF, FAR = 1.35, 6.                                      # half the width of the green, and how far a mapped line may stop short of the curb, metres


def chained(pieces):
    """Pieces of tracks that lead on into each other become one line. Where more than two meet, those that lead straight on belong together."""
    pieces = [np.asarray(q.coords)[:, :2] for q in pieces]; at = collections.defaultdict(list); to = {}
    for i, c in enumerate(pieces):
        for e in (0, 1): p = c[-e]; u = c[1] - c[0] if e == 0 else c[-2] - c[-1]; at[tuple(np.round(p * 5).astype(int))].append((i, e, math.atan2(u[1], u[0])))
    for l in at.values():
        for bend, a, b in sorted((abs(math.remainder(a[2] - b[2] + math.pi, math.tau)), a[:2], b[:2]) for n, a in enumerate(l) for b in l[n + 1:] if a[0] != b[0]):
            if bend < .8 and a not in to and b not in to: to[a] = b; to[b] = a
    done, out = set(), []
    for first in [(i, e) for i in range(len(pieces)) for e in (0, 1) if (i, e) not in to] + [(i, 0) for i in range(len(pieces))]:
        run, now = [], first
        while now and now[0] not in done: i, e = now; done.add(i); run.append(pieces[i][::-1] if e else pieces[i]); now = to.get((i, 1 - e))
        if run: c = np.concatenate(run); c = c[np.r_[True, np.hypot(*np.diff(c, axis=0).T) > .05]]; out += [LineString(c)] if len(c) > 1 else []
    return out


def bounded(g, rules, routes):
    """Only shorten a candidate that already reached two curbs. Never seed green from a crossing label.

    Work after chaining and duplicate removal so a discarded line cannot reveal a new one underneath it.
    A metre allows for the mapped kerb and the one the ground builder drew being slightly apart.
    """
    p = g.interpolate(.5, normalized=True)
    along = [rules.geometries[i] for i in rules.query(g, "dwithin", 1.)
             if apart(turn(g, g.project(p)), turn(rules.geometries[i], rules.geometries[i].project(p))) < math.radians(28)]
    if not along:
        if len(rules.query(p, "dwithin", 25)): return None, "no matching crossing"
        # Sparse mapping. Retain an inferred crossing only with a continuing track at each end.
        for i, j in ((0, 1), (-1, -2)):
            a, b = g.coords[i], g.coords[j]
            if math.dist(a, b) < .01: return None, "short connector"
            q = Point(np.array(a) + (np.array(a) - b) * (3 / math.dist(a, b)))
            if not len(routes.query(q, "dwithin", 1.5)): return None, "short connector"
        return g, "inferred"
    cover = shapely.union_all([l.buffer(1.) for l in along])
    if cover.covers(g): return g, "mapped"
    parts = lines(g.intersection(cover), 2.5)
    if len(parts) != 1 or parts[0].distance(p) > .05: return None, "disjoint crossing"
    return parts[0], "shortened"


def crossings(pieces, limits, routes):
    """The green for bikes: from one curb to the other, with paving to ride on behind both. A track that comes off a lane or ends in one crosses nothing and gets none.
    The mapped lines only say where a track crosses. Where the crossing begins and ends comes from the ground as it is drawn. -> lines, and why others were left out"""
    tri, mat = [], []
    for m, a in INDEX.values():
        v0 = t0 = 0; j, i = np.divmod(np.arange(2500), 50); x, y = i * 8 + m["x"], j * 8 + m["y"]; whole = np.stack([np.stack([x, y], 1), np.stack([x + 8, y], 1), np.stack([x + 8, y + 8], 1), np.stack([x, y + 8], 1)], 1); own = a["cells"] != 255      # squares of 8 m that are one material all over
        for n in ((0, 1, 2), (0, 2, 3)): tri.append(whole[own][:, n]); mat.append(a["cells"][own])
        for k, nv, ni in zip(a["gmat"], a["gnv"].astype(int), a["gni"].astype(int)):
            if ni: v = a["gv"][v0 * 2:(v0 + nv) * 2].reshape(-1, 2) / 100 + [m["x"], m["y"]]; q = v[a["gi"][t0:t0 + ni].astype(int).reshape(-1, 3)]; tri.append(q); mat.append(np.full(len(q), k))
            v0 += nv; t0 += ni
    tri, mat = shapely.polygons(np.concatenate(tri)), np.concatenate(mat); tree = STRtree(tri); drive = np.isin(mat, GROUND["road"]); soft = np.isin(mat, GROUND["soft"]); found, why = [], collections.Counter()
    def lands(p, u):                                       # paving behind the curb, at the latest where the curb ramp of step 21 ends
        for d in (.5, .9, 1.4, 1.8):
            k = tree.query(Point(p + u * d), "intersects")
            if len(k) and drive[k].any(): return False
            if len(k) and not soft[k].all(): return True
        return False
    for q in chained(pieces):
        c = np.asarray(q.coords); near = tree.query(q.buffer(FAR + 2), "intersects"); asphalt = shapely.union_all(tri[near[drive[near]]], grid_size=.01).buffer(.03).buffer(-.03); shapely.prepare(asphalt); ends = []
        for e, back in ((c[0], min(2, q.length)), (c[-1], max(0, q.length - 2))):      # on straight ahead to the curb. A track that has come to a curb at an angle ends there
            w = e - np.array(q.interpolate(back).coords[0]); w = w / math.hypot(*w); on = e + w * FAR
            if asphalt.covers(LineString([e, on])) and (d := asphalt.boundary.distance(Point(e))) < 1.5: r = asphalt.boundary.interpolate(asphalt.boundary.project(Point(e))); w = (np.array(r.coords[0]) - e) / max(d, .01); on = e + w * (d + .4)
            ends.append(on)
        long = LineString([ends[0], *c, ends[1]]); reach = [Point(e) for e in ends]
        for g in lines(long.intersection(asphalt), 2.5):
            if g.intersection(q.buffer(.1)).length < 1.5: continue
            if g.distance(reach[0]) < .1 or g.distance(reach[1]) < .1: why["begins or ends in the road"] += 1; continue
            a, b = (np.array(g.coords[e])[:2] for e in (0, -1)); chord = LineString([a, b]); n = max(2, round(g.length / 1.6)); bent = max(chord.distance(Point(x)) for x in g.coords) > 1.2 or chord.difference(asphalt).length > .3
            if bent:                                       # an even curve in place of the corners of the map
                p = np.array([g.interpolate(t, normalized=True).coords[0][:2] for t in np.linspace(0, 1, n + 1)])
                for _ in range(8): p[1:-1] = (p[:-2] + p[1:-1] * 2 + p[2:]) / 4
                g = LineString(p)
            else: g = chord
            if chord.length < g.length * .85: why["turns back"] += 1; continue
            p = np.asarray(g.coords); u, v = p[0] - p[1], p[-1] - p[-2]; u, v = u / math.hypot(*u), v / math.hypot(*v)
            if not lands(a, u) or not lands(b, v): why["no paving behind the curb"] += 1; continue
            cut = []                                       # the paint stops where its first corner meets the curb
            for e, w in ((a, u), (b, v)):
                k = [0.]
                for side in (-HALF, HALF):
                    o = e + np.array([w[1], -w[0]]) * side; ray = lines(LineString([o + w * .5, o - w * min(4, g.length / 2)]).intersection(asphalt), .2); k += [min((float((e - np.array(x)) @ w) for l in ray for x in l.coords), default=0.)]
                cut.append(min(max(k), 1.6) + .05)
                on_ = g if e is a else shapely.reverse(g)       # in a bend it stops nearer, where straight ahead still leads to the curb and not along it
                while cut[-1] > .05 and asphalt.covers(LineString([(s := np.asarray(shapely.ops.substring(on_, cut[-1], g.length).coords))[0], s[0] + (s[0] - s[1]) / math.dist(s[0], s[1]) * 1.6])): cut[-1] = max(cut[-1] - .2, .05)
            if g.length - sum(cut) < 2.5: why["too short"] += 1; continue
            if g.length > 45: why["too long"] += 1; continue
            found.append((bent, shapely.ops.substring(g, cut[0], g.length - cut[1])))
    out, bands = [], []
    for bent, g in sorted(found, key=lambda e: (e[0], -e[1].length)):      # two on top of each other: the straight one stays
        area = g.buffer(HALF + .2, cap_style="flat")
        if any(area.intersection(o).area > .5 for o in bands): why["on top of another"] += 1; continue
        out.append(g); bands.append(area)
    rules = STRtree(limits)
    def reaches(g, i, j):
        a, b = np.asarray(g.coords[i]), np.asarray(g.coords[j])
        if math.dist(a, b) < .01: return False
        u = (a - b) / math.dist(a, b)
        for d in np.arange(.1, 1.71, .1):
            k = tree.query(Point(a + d * u), "intersects")
            if len(k) and not drive[k].any(): return not soft[k].all() or lands(a + d * u, u)
        return False
    kept = []
    for g in out:
        q, reason = bounded(g, rules, routes)
        if q is None: why[reason] += 1; continue
        if reason == "shortened" and not (reaches(q, 0, 1) and reaches(q, -1, -2)):
            why["mapped interval ends in road"] += 1
            continue
        kept.append(q)
    surface = STRtree(tri[mat == 0])
    def paved(g):
        # A bar moved upstream must lie completely on ordinary road, away from curbs and special paving.
        band = g.buffer(.25, cap_style="flat")
        near = surface.query(band, "intersects")
        return shapely.union_all(surface.geometries[near], grid_size=.01).covers(band)
    return kept, why, paved


def rims():
    """The edges of bridge decks."""
    out = []
    for m, a in INDEX.values():
        o = 0
        for n in a["dedgen"].astype(int): out.append(LineString(a["dedge"][o:o + 2 * n].reshape(-1, 2) / 50 + [m["x"], m["y"]])); o += 2 * n
    return out


# Bollards, stubs, planters and bike lights may stand between the two directions.
# A railing, chain, wall or coping is one line. Moving a single panel breaks it
# and can put it across the track (PIECES in src/world/props.js).
STAYS = {7, 28, 41, 42, *range(16, 22), 27, 30}
PLANTER, LONG, STEP, DEEP = 41, 2.2, 3.7, .56              # number of the planter in KINDS (src/world/props.js), its length, metres from one to the next, how deep it is

LIGHT = 42                                                # number of the light for bikes in KINDS


def lights_for_bikes(over_road, lit, body, zebra):
    """A light where a track for both directions crosses a road at a junction with lights: past the road, on the right of whoever comes, or on the left where cars drive on the right. Against a one-way street no other light
    faces the bikes. That Hornby has them: https://council.vancouver.ca/20101005/documents/ttra2.pdf. Which junctions have one, and the place of each, is a guess.
    over_road: (line over the road, width of the track). lit: junctions with lights. -> [x, y, heading]"""
    at, who = places("oxy"); own = np.array([INDEX[key][1]["ok"][n] in (PLANTER, LIGHT) for key, n in who]); stand = STRtree(shapely.points(np.concatenate([at[~own], places("txy")[0]]))); lt, out, lost = STRtree([Point(p) for p in lit]), [], 0
    for g, wide in over_road:
        if not len(lt.query(g, "dwithin", 24)): continue
        for q in (g, g.reverse()):
            h = turn(q, q.length); u = np.array([math.cos(h), math.sin(h)]); n = np.array([u[1], -u[0]]); end = np.array(q.coords[-1])[:2]
            for side, off, past in ((s, o, q) for s in (1, -1) for o in (.45, .8, 1.3) for q in (3, 3.8, 4.8, 2.2, 1.4)):
                c = end + u * past + n * side * (wide / 2 + off); p = Point(c)
                if len(body.query(p, "dwithin", .25)) or len(zebra.query(p, "dwithin", .3)) or len(stand.query(p, "dwithin", .7)) or any(math.dist(c, o[:2]) < .7 for o in out): continue
                out.append((*c, h)); break
            else: lost += 1
    return out, lost


def planters(rows, lights):
    """Planters between the cars and a track, on the streets that cities/<city>/separators.json names. rows: (line of the track, its width, row of the city's list). -> [x, y, heading]"""
    f = ROOT / "cities" / CITY / "separators.json"; told = [e for e in json.loads(f.read_text())["list"] if e["kind"] == "planters"] if f.exists() else []; kerb, stand, out = [], [], []
    for m, a in INDEX.values():
        o = 0; at = [m["x"], m["y"]]; stand += [a["oxy"].reshape(-1, 2)[~np.isin(a["ok"], (PLANTER, LIGHT))] / 50 + at, a["txy"].reshape(-1, 2) / 50 + at]
        for n in a["kerbn"].astype(int): kerb.append(LineString(a["kerb"][o:o + 2 * n].reshape(-1, 2) / 50 + at)) if n > 1 else None; o += 2 * n
    ways = crosswalks(); zt, kt, st = STRtree(ways), STRtree(kerb), STRtree(shapely.points(np.concatenate([*stand, np.array([q[:2] for q in lights]).reshape(-1, 2)])))
    for g, wide, r, deck in rows:
        if deck or r is None or not any(e["street"] == r["street_name"] and ("within" not in e or box(*e["within"]).contains(g.centroid)) for e in told): continue
        for d in np.arange(4, g.length - 4, STEP):
            p, h = g.interpolate(d), turn(g, d); u = np.array([math.cos(h), math.sin(h)]); n = np.array([u[1], -u[0]]); c = np.array([p.x, p.y])
            def edge(s, side):                        # how far the road is from the track's middle, s metres further along
                ray = LineString([c + u * s, c + u * s + n * side * 3.4]); near = [kerb[k].intersection(ray).distance(Point(c + u * s)) for k in kt.query(ray, "intersects")]; return min(near, default=None)
            for side in (1, -1):
                e = [edge(s, side) for s in (-2.6, -LONG / 2, 0, LONG / 2, 2.6)]
                if None in e or max(e) - min(e) > .25 or e[2] < 1.2: continue      # it ends here, or bends into a side street
                q = c + n * side * (e[2] - DEEP / 2 - .06); spot = LineString([q - u * LONG / 2, q + u * LONG / 2])
                if len(st.query(spot, "dwithin", .75)) or len(zt.query(spot, "dwithin", 1.5)): continue
                out.append((*q, math.atan2(n[1] * side, n[0] * side))); break
    return out


def aside(rows, body):
    """Lamps, signals and other things that stand on a track step to its edge: the map has them a little off, or the track. rows: as for planters(). -> {tile: {number: (x, y)}}"""
    at, who = places("oxy"); tree = STRtree(shapely.points(at)); out = collections.defaultdict(dict); moved = []
    taken = lambda q, i: any(k != i for k in tree.query(q, "dwithin", 1.)) or any(q.distance(o) < 1 for o in moved)
    for g, wide, _, deck in rows:
        for i in tree.query(g, "dwithin", wide / 2 + .15):
            (key, n), p = who[i], tree.geometries[i]; d = g.project(p)
            # A track on a bridge cannot move the granite blocks on the quay below.
            kind = INDEX[key][1]["ok"][n]
            if kind & 63 in STAYS or bool(kind & footing.DECK) != deck or kind & footing.DOCK or not .1 < d < g.length - .1: continue
            side = 1 if rightward(g.interpolate(d), turn(g, d), p) > 0 else -1; new = []
            for along in (0, 1, -1, 2, -2):
                e = min(max(d + along, 0), g.length); c, h = g.interpolate(e), turn(g, e); new += [Point(c.x + math.sin(h) * k * (wide / 2 + .4), c.y - math.cos(h) * k * (wide / 2 + .4)) for k in (side, -side)]
            free = [q for q in new if not len(body.query(q, "within"))]; best = min([q for q in free if not taken(q, i)] or free or new, key=p.distance); moved.append(best); out[key][n] = best.coords[0]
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


def tile_marks(road, bikes, clear, tile, paved):
    """Trim the two levels separately after both kinds of paint are in place."""
    new = road + bikes
    for dk, space in clear.items(): new = list(space.finish(new, tile, paved, bool(dk)))
    return new


if __name__ == "__main__":
    INDEX = {(i, j): read(f"tiles/{i}_{j}.bin") for i, j, *_ in json.loads((OUT / "city.json").read_text())["tiles"]}; bed = strips(); bt = STRtree(bed); R, ctrl = roads(); limits = []; T = tracks(limits); W = [r for r in city_layer("bikeways", inside=False) if r["status"] == "Active"]; out = Marks()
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
    seen, rows, paired, under, above = [], [], [], [], []
    for g, one, deck, walk in T:
        r = told(g, 20, False); k = OWN + DECK * deck
        cross = [R[j] for j in road.query(g, "intersects") if R[j]["deck"] == deck and apart(turn(g, g.project(shapely.shortest_line(g, R[j]["g"]).centroid)), turn(R[j]["g"], R[j]["g"].project(shapely.shortest_line(g, R[j]["g"]).centroid))) > .5]
        over = shapely.union_all([o["body"] for o in cross]) if cross else shapely.Point()
        if deck: free = [(q, 2.3 if one else 3.7) for q in lines(g, 5)]      # a bridge has a surface of its own for it, see decking.py
        else: free = [e for q in lines(g.difference(over.buffer(.6)) if cross else g, 5) for e in centred(q, bed, bt)]
        if cross: (above if deck else under).extend(lines(g.intersection(over), .3))
        shared = walk or r is not None and r["subtype"] == "OSS"
        for q, wide in free:
            if q.length < 5: continue
            seen.append(q); rows.append((q, wide, r, deck)); both = not one and wide > 1.9; paired.append(both and not deck and not walk and r is not None and r["bikeway_type"] == "Protected Bike Lanes"); out.km["track, both ways" if both else "track, one way"] += q.length / 1000
            if both and not shared: out.line(k + MIDDLE, q)
            if both: at = min(.75, max(wide / 2 - .72, .5)); out.symbols(q, at, EVERY["track"] * (2 if shared else 1), k + SYMBOL); out.symbols(q, -at, EVERY["track"] * (2 if shared else 1), k + SYMBOL, back=True)      # a symbol is 1.2 m wide and stays on the track
            else: out.symbols(q, 0, EVERY["track"], k + SYMBOL)

    # --- where cars cross a track: green, between two rows of white squares
    tt = STRtree(seen); green, left_out, paved = crossings(under, limits, STRtree([g for g, _, deck, _ in T if not deck])); over_road = []
    for deck, q in [(0, q) for q in green] + [(DECK, LineString([q.coords[0], q.coords[-1]])) for q in above if 3.5 < q.length < 45 and len(tt.query(q, "dwithin", 5))]:
        out.line(OWN + deck + GREEN, q); out.line(OWN + deck + FEET, q); out.km["over a road"] += q.length / 1000; near = min(tt.query(q, "dwithin", 5), key=lambda j: q.distance(seen[j]), default=None)
        if near is not None and paired[near]: over_road.append((q, rows[near][1]))

    # --- lanes on the road
    rim = STRtree(edges := rims()); short = collections.Counter(); ends = collections.defaultdict(list)
    for r in R:
        g = r["g"]
        if r["link"] or g.length < 12: continue
        w = told(g, 16, True)
        if not w: continue
        p = g.interpolate(.5, normalized=True); c = w["g"].interpolate(w["g"].project(p))      # a street below a bridge, or the bridge above it, may be the one that the list means
        if any(R[j]["deck"] != r["deck"] and R[j]["g"].distance(c) < g.distance(c) - 1 and apart(turn(R[j]["g"], R[j]["g"].project(c)), turn(g, g.length / 2)) < .4 for j in road.query(c, "dwithin", 16)): short["the list means the street above or below"] += g.length; continue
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
            if kind == "Protected Bike Lanes" and w["bikeway_direction"] == "Bidirectional":
                # both ways on one side of the road: the city draws its line on that side of the middle
                p = g.interpolate(.5, normalized=True); lean = rightward(p, turn(g, g.length / 2), w["g"].interpolate(w["g"].project(p))) * side; room = curb - .15 - edge; wide = min(room, 2.8)
                if lean < .4: short["the other side of a track both ways" if lean < -.4 else "track that is not on the map"] += g.length; continue
                if room < 1.9: short["no room for a track both ways"] += g.length; continue
                for q in free:
                    gone |= {c for c in parked.query(q, "dwithin", curb + 1) if 0 < q.project(parked.geometries[c]) < q.length and curb - 3.4 < rightward(q.interpolate(q.project(parked.geometries[c])), turn(q, q.project(parked.geometries[c])), parked.geometries[c]) * side < curb + .6}
                    a = curb - .15 - wide; mid = a + wide / 2; out.km["track on the road, both ways"] += q.length / 1000; out.line(k + LINE, beside(q, side * a), 3); out.line(k + CURB, beside(q, side * (a - .3)), 6); out.line(k + MIDDLE, beside(q, side * mid))
                    for e in (-1, 1): out.symbols(q, side * mid + e * (max(.62, wide / 4) if wide > 2.6 else .47), EVERY["track"], k + SYMBOL, back=e == -1, first=7 if e > 0 or wide > 2.6 else 12)
                continue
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

    # no curb and no post where bikes cross
    over = shapely.union_all([LineString(c).buffer(2.2, cap_style="flat") for k, c in out.all if k & 15 in (GREEN, SHORT)]); shapely.prepare(over)
    out.all = [(k, np.asarray(q.coords)) for k, c in out.all for q in (lines(LineString(c).difference(over), 3) if k & 15 == CURB and over.intersects(LineString(c)) else [LineString(c)])]

    # the low curb between a walk and a bike path, where the laser scan shows one: see widths.py
    f = CACHE / "curbs.json"; low = shapely.union_all([LineString(c) for c in (json.loads(f.read_text()) if f.exists() else [])]); low = low.difference(shapely.union_all([over, *[r["body"] for r in R if not r["deck"]]])) if not low.is_empty else low
    for q in lines(low, 3): out.all.append((OWN + LOW, np.asarray(q.coords)[:, :2])); out.km["low curbs beside a walk"] += q.length / 1000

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
    moved = aside(rows, STRtree([r["body"] if not r["deck"] else Point() for r in R]))
    for key_, l in moved.items(): m, a_ = INDEX[key_]; a_["oxy"] = a_["oxy"].copy(); [a_["oxy"].__setitem__(slice(2 * n, 2 * n + 2), np.round((np.array(q) - [m["x"], m["y"]]) * 50)) for n, q in l.items()]
    boxed = collections.defaultdict(list); lit = [r["g"].coords[e] for r in R for e, node in zip((0, -1), r["ends"]) if ctrl[node] >= 0]; lamps, lost = lights_for_bikes(over_road, lit, STRtree([r["body"] for r in R if not r["deck"]]), zt); [boxed[keys[t]].append((*q, kind)) for kind, l in ((PLANTER, planters(rows, lamps)), (LIGHT, lamps)) for q in l for t in bt.query(Point(q[:2]), "intersects")[:1]]
    taken = collections.defaultdict(list); [taken[car_id[c][0]].append(car_id[c][1]) for c in gone]
    # Index across tile boundaries. Step 23 reads the resulting bars when it calls stoplines.main().
    roads_by_tile = {key: list(markings.road_marks(m, a)) for key, (m, a) in INDEX.items()}
    clear = {dk: markings.Clearances((int(k), c) for key in INDEX for k, c in roads_by_tile[key] + per[key] if k & DECK == dk)
             for dk in (0, DECK)}
    for key_, (m, a) in INDEX.items():
        a = dict(a)
        new = tile_marks(roads_by_tile[key_], per[key_], clear, boxes[key_], paved)
        old = np.isin(a["ok"], (PLANTER, LIGHT)); more = boxed[key_]
        if not len(a["markn"]) and not new and not taken[key_] and not more and not old.any() and key_ not in moved: continue
        if more or old.any():
            a["oxy"] = np.concatenate([a["oxy"].reshape(-1, 2)[~old], np.round((np.array([q[:2] for q in more]).reshape(-1, 2) - [m["x"], m["y"]]) * 50)]).astype(a["oxy"].dtype).reshape(-1); a["ok"] = np.concatenate([a["ok"][~old], np.array([q[3] for q in more], np.uint8)])
            a["oa"] = np.concatenate([a["oa"][~old], [round(q[2] % (2 * math.pi) / (2 * math.pi) * 65535) for q in more]]).astype(np.uint16)
        if taken[key_]: stay = np.ones(len(a["ca"]), bool); stay[taken[key_]] = False; a["cxy"] = a["cxy"][np.repeat(stay, 2)]; a["ca"] = a["ca"][stay]; a["cs"] = a["cs"][stay]
        a["mark"] = np.concatenate([np.empty((0, 2)), *(np.round((c - [m["x"], m["y"]]) * 50) for _, c in new)]).astype(np.int16).reshape(-1)
        a["markn"] = np.array([len(c) for _, c in new], np.uint16); a["markk"] = np.array([q for q, _ in new], np.uint8)
        write(f"tiles/{key_[0]}_{key_[1]}.bin", a, m); size += sum(4 * len(c) + 3 for _, c in new)
    print("stop bars set back:", clear[0].moved, "left in place for lack of room:", sum(c.held for c in clear.values()))
    print("km:", {k: round(v, 1) for k, v in out.km.items()}, "|", dict(out.n), "| metres without a lane:", {k: round(v) for k, v in short.items()}, f"| parked cars that gave way: {len(gone)} | planters: {sum(q[3] == PLANTER for l in boxed.values() for q in l)}, lights for bikes: {len(lamps)} and {lost} without a place, things that stood on a track: {sum(map(len, moved.values()))} | green left out: {dict(left_out)} | {len(out.all)} marks, {size >> 10} KB before packing")
