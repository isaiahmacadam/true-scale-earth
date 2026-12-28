# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""One set of lanes for every real roadway: how wide it is on each side, where its lanes run, and what is painted.

The map gives a line per roadway, and two lines where a street is divided. Each line gets its own lanes here. Where two
roadways run side by side, the space left between them is a median. The facts come from OpenStreetMap tags (osm_tags.py)
where somebody recorded them; the rest follows from the kind of street and the room between its sidewalks. A place that
is unclear stays unpainted: no line is better than a line that crosses another.

Across a street, x is metres to the right of the mapped line, seen in its own direction. Traffic keeps right."""
import json, math
import numpy as np, shapely
from shapely import STRtree
from shapely.geometry import LineString, Point, Polygon
import spans
from common import *

RANK = dict(motorway=7, trunk=6, primary=5, secondary=4, tertiary=3, unclassified=2, residential=1, living_street=0)
WHITE, DASH, YELLOW, BAR, CROSS, YDASH, STOP, ARROW = 0, 1, 2, 3, 4, 5, 6, 8      # kinds of paint, see buildGround in tile.worker.js; an arrow adds its directions (TURNS)
TURNS = {"through": 1, "left": 2, "right": 4, "slight_left": 2, "slight_right": 4, "sharp_left": 2, "sharp_right": 4}
LANE, SIDE = 3.2, 2.2
FULL, LEAST, NARROW, PARK = 3.45, 2.8, 2.2, 1.97        # a lane with room to spare, the narrowest one of a larger street and of a small one, and the least room for a parked car: step 06 asks for 1.95
TRACK = 1.65                                             # from the middle line of a track for bikes to the road: half its width and the kerb
_tags = _fixes = None


def tags(s, at):
    """The OpenStreetMap tags of a segment at a share of its length."""
    global _tags
    if _tags is None: f = CACHE / "way_tags.json"; _tags = json.loads(f.read_text())["ways"] if f.exists() else {}
    for q in s["sources"] or []:
        b = q["between"] or [0, 1]
        if q["property"] == "" and (q["record_id"] or "").startswith("w") and b[0] <= at <= b[1]: return _tags.get(q["record_id"][1:].split("@")[0], {})
    return {}


def fixes():
    """Lanes that somebody checked by hand: cities/<city>/lanes.json."""
    global _fixes
    if _fixes is None: f = ROOT / "cities" / CITY / "lanes.json"; _fixes = json.loads(f.read_text())["list"] if f.exists() else []
    return _fixes


def fix(r):
    return next((q for q in reversed(fixes()) if r["name"] == q["street"] and bool(r["ow"]) == q["oneway"] and r["g"].distance(Point(q["at"])) < q.get("reach", 3)), None)


def trim_decks(deck):
    """Where a parapet has been located, the asphalt ends in the wall, not over the path below."""
    for q in fixes():
        if "trim" in q: deck = deck.difference(Polygon(q["trim"]))
    return deck


def to_docks():
    """Roadway up to the old loading docks (cities/<city>/docks.json): there the asphalt ends at the platform, without a curb. It reaches a little under the platform, so that no slit is left."""
    f = ROOT / "cities" / CITY / "docks.json"; out = []
    for d in json.loads(f.read_text())["docks"] if f.exists() else []:
        (ax, ay), (bx, by) = d["line"]; l = math.dist(*d["line"]); u, v = (bx - ax) / l, (by - ay) / l; put = lambda s, c: (ax + u * s + v * c, ay + v * s - u * c)
        out.append(Polygon([put(d["edge"][0][0], 0), *(put(s, c + .3) for s, c in d["edge"]), put(d["edge"][-1][0], 0)]).buffer(0))
    return out


def num(t, k):
    try: return int(float(t[k]))
    except (KeyError, ValueError, TypeError): return None


def heading(g, d, reach=2.):
    a, b = g.interpolate(max(0, d - reach)), g.interpolate(min(g.length, d + reach)); return math.atan2(b.y - a.y, b.x - a.x)


def between(a, b):
    """How far two headings are from parallel, 0 to 90 degrees, in radians."""
    d = abs(a - b) % math.pi; return min(d, math.pi - d)


def count(r):
    """Lanes for each direction, from the tags or from the kind of street. Counts leave out parking and cycle lanes."""
    t, ow = r.get("tags") or {}, r["ow"]; n = num(t, "lanes"); f, b, both = num(t, "lanes:forward"), num(t, "lanes:backward"), num(t, "lanes:both_ways") or 0
    r["told"] = n is not None
    if ow: r["nf"], r["nb"], r["nc"] = max(1, n or 0), 0, 0
    elif n:
        if n == 1: f = b = 1
        elif f and not b: b = max(1, n - f - both)
        elif b and not f: f = max(1, n - b - both)
        elif not f: both = both or (n % 2 if n > 2 else 0); f = b = max(1, (n - both) // 2)
        r["nf"], r["nb"], r["nc"] = f, b, both
    else: r["nf"] = r["nb"] = 1; r["nc"] = 0
    if t.get("oneway") == "-1": t = {}
    r["tf"] = t.get("turn:lanes") if ow else t.get("turn:lanes:forward"); r["tb"] = None if ow else t.get("turn:lanes:backward")


def extra(r):
    """Width wanted beside the lanes: (left, right) for parked cars and cycle lanes."""
    t = r.get("tags") or {}; out = []; r["cyc"] = []
    for side in ("left", "right"):
        v = lambda *k: next((t[q] for q in k if q in t), "")
        park = v(f"parking:{side}", "parking:both", f"parking:lane:{side}", "parking:lane:both"); bike = v(f"cycleway:{side}", "cycleway:both", "cycleway")
        r["cyc"].append(1.5 if bike in ("lane", "opposite_lane") else 0)
        out.append((SIDE if park in ("lane", "parallel", "street_side", "on_street", "half_on_kerb") else 0) + (1.9 if bike in ("lane", "track", "opposite_lane", "opposite_track") else 0))
    return out


def beside(r, bikes, tree):
    """How far to the left and to the right a track for bikes runs along with a street, infinite where there is none. A bend may bring it closer: the near quarter counts."""
    g = r["g"]; steps = np.arange(min(4, g.length / 2), g.length, max(4, g.length / 30)); out = ([], [])
    for d in steps:
        p, h = g.interpolate(d), heading(g, d); nx, ny = -math.sin(h), math.cos(h)
        for side, s in ((0, 1), (1, -1)):
            ray = LineString([(p.x + nx * s * .5, p.y + ny * s * .5), (p.x + nx * s * 13, p.y + ny * s * 13)]); near = []
            for j in tree.query(ray, "intersects"):
                q = bikes[j].intersection(ray).centroid
                if between(heading(bikes[j], bikes[j].project(q)), h) < .3: near.append(p.distance(q))
            if near: out[side].append(min(near))
    return [float(np.percentile(l, 25)) if l and len(l) >= .4 * len(steps) else math.inf for l in out]


def sides(streets, walk, bikes=()):
    """Give each street its width to the left (`wl`) and right (`w`), and return the pairs of roadways that run side by side. A track for bikes beside it keeps its room."""
    lines = [r["g"] for r in streets]; tree, wt, bt, pairs = STRtree(lines), STRtree(walk), STRtree(bikes), []
    for r in streets: count(r); r["next"] = [None, None]
    for i, r in enumerate(streets):
        g = r["g"]; steps = np.arange(min(5, g.length / 2), g.length, max(5, g.length / 24)); seen = ({}, {})
        for d in steps:
            p, h = g.interpolate(d), heading(g, d); nx, ny = -math.sin(h), math.cos(h)
            for side, s in ((0, 1), (1, -1)):
                ray = LineString([(p.x + nx * s * .6, p.y + ny * s * .6), (p.x + nx * s * 24, p.y + ny * s * 24)]); best = None
                for j in tree.query(ray, "intersects"):
                    if j == i: continue
                    c = lines[j].intersection(ray); q = c if c.geom_type == "Point" else c.centroid
                    if between(heading(lines[j], lines[j].project(q)), h) > .42: continue
                    e = p.distance(q)
                    if best is None or e < best[0]: best = (e, j)
                if best and not any(walk[k].distance(p) < best[0] - .5 for k in wt.query(LineString([(p.x, p.y), (p.x + nx * s * best[0], p.y + ny * s * best[0])]), "intersects")): seen[side].setdefault(int(best[1]), []).append(best[0])
        for side in (0, 1):
            tot = sum(len(v) for v in seen[side].values())
            if tot and tot >= .5 * len(steps): r["next"][side] = (float(np.median([e for v in seen[side].values() for e in v])), max(seen[side], key=lambda j: len(seen[side][j])))
    for r in streets:                                   # what each roadway needs for itself
        n = r["nf"] + r["nb"] + r["nc"]; r["wl"] = r["w"]
        if not r["told"] and r["ow"]: r["nf"] = n = max(1, round((2 * r["w"] - 2 * (SIDE if r["w"] > 4.2 else 0)) / LANE)) if not any(r["next"]) else 2 if RANK[r["cls"]] > 2 else 1
        if not r["told"] and not r["ow"] and RANK[r["cls"]] > 2: r["nf"] = r["nb"] = max(1, int((r["w"] - (1.4 if r["w"] > 4.2 else 0)) / LANE)); n = 2 * r["nf"]
        r["need"] = max(n * (3.05 if r["link"] is False else 3.6), 3.4) / 2 + .25; e = extra(r); r["want"] = e
    for i, r in enumerate(streets):
        out = []
        for side, own in ((0, r["wl"]), (1, r["w"])):
            nb = r["next"][side]; least = r["need"] + r["want"][side]
            if nb:
                o = streets[nb[1]]; mirror = between(0, 0); back = math.cos(heading(o["g"], o["g"].project(r["g"].interpolate(.5, normalized=True))) - heading(r["g"], r["g"].length / 2)) < 0; os_ = side if back else 1 - side
                theirs = o["need"] + o["want"][os_]; own = least if least + theirs <= nb[0] - .1 else nb[0] * least / (least + theirs); pairs.append((i, nb[1], side, nb[0]))
            elif r["told"] and not r["link"]: own = min(max(own, least), least + SIDE + 1.2)      # never far wider than its lanes and parked cars
            out.append(round(own, 2))
        if len(bikes) and not r["link"]:                  # the road ends where the kerb of the track begins, but keeps its lanes: 2.8 m each
            n = r["nf"] + r["nb"] + r["nc"]; floor = max(n * 2.8, 3) / 2 + .2
            for side, d in enumerate(beside(r, bikes, bt)):
                if d - TRACK < out[side]: out[side] = round(max(d - TRACK, min(floor, out[side])), 2); r["want"][side] = max(0., min(r["want"][side], out[side] - floor)); r["track"] = True
        r["wl"], r["w"] = out; q = fix(r)
        if q and "wide" in q: (r["wl"], r["w"]), (r["nf"], r["nb"]), r["nc"], r["told"], r["want"] = q["wide"], q["each"], 0, True, [0, 0]
    return pairs


def first(r):
    """Where cars stand on one side only: on the left of the mapped line? The tags say it, or it is the northern or eastern side, a guess that at least stays the same from block to block."""
    a, b = r["want"]; (x, y), *_, (u, v) = [c[:2] for c in r["g"].coords]; return a > b if abs(a - b) > 1 else (u - x) - (v - y) > 0


def layout(r):
    """Where the lanes run: x0 the left edge of the first lane, lw the lane width, and the line between directions."""
    left, right = r["wl"], r["w"]; n = r["nf"] + r["nb"] + r["nc"]; room = left + right; a, b = r["want"]
    small = RANK[r["cls"]] < 3 and not r["ow"] and (not r["told"] or n == 2 and not r.get("deck") and not (any(r["cyc"]) or any(r["next"]) or r["tf"] or r["tb"]))      # two lanes that somebody counted are two narrow ones as well
    if small:                                         # the lanes give way before the parked cars do: on a narrow street cars stand on one side, on a wider one on both, on a bridge on none
        cars = 0 if r.get("deck") else 2 if room >= 2 * (PARK + NARROW) else 1 if room >= PARK + 2 * NARROW else 0; lw = min(LANE, max(NARROW, (room - (cars * SIDE if room > 8.4 or cars < 2 else 2 * PARK)) / 2)); a = b = (room - 2 * lw) / 2
        if cars == 1: a, b = (room - 2 * lw, 0) if first(r) else (0, room - 2 * lw)
    else:
        lw = min(FULL, max(2.75, (room - a - b - .4) / n)); beside = [not q for q in r["next"]]; keep = 0      # beside: the sides that have a sidewalk and no other roadway
        if r.get("was") and any(beside) and not (a or b) and (r["was"] - n * FULL) / sum(beside) >= PARK:      # a curb moved in where cars stood (kerbs.follow): narrower lanes first, then cars on one side only
            keep = next((k for k in range(sum(beside), 0, -1) if room - k * PARK >= n * LEAST), 0); lw = min(lw, (room - keep * PARK) / n) if keep else lw
        rest = room - n * lw - a - b
        if keep == 1: a, b = (rest, 0) if beside == [True, False] or all(beside) and first(r) else (0, rest)
        elif beside == [False, True]: b += rest - min(.25, rest / 2); a += min(.25, rest / 2)
        elif beside == [True, False]: a += rest - min(.25, rest / 2); b += min(.25, rest / 2)
        else: a += rest / 2; b += rest / 2
    x0 = -left + a
    if q := fix(r): x0, lw = q.get("x0", x0), q.get("lane", lw)      # what somebody checked for one place wins
    r["lay"] = dict(x0=round(x0, 2), lw=round(lw, 2), cl=round(x0 + r["nb"] * lw, 2), cr=round(x0 + (r["nb"] + r["nc"]) * lw, 2), x1=round(x0 + n * lw, 2)); return r["lay"]


def course(r):
    """The line that the lanes of a roadway really follow, see `straighten`."""
    return r.get("way", r["g"])


def moved(r, coords):
    """Points of a street's mapped line, moved sideways with its lanes."""
    if not r.get("shift"): return [tuple(c[:2]) for c in coords]
    g = r["g"]; ds, ss = r["shift"]; out = []; at = [g.project(Point(c)) for c in coords]; lo, hi = min(at[0], at[-1]), max(at[0], at[-1]); steps = sorted({round(d, 2) for d in [*at, *(d for d, s in zip(ds, ss) if lo < d < hi)]})
    for d in steps if at[0] <= at[-1] else steps[::-1]:
        p, h, k = g.interpolate(d), heading(g, d), float(np.interp(d, ds, ss)); out.append((p.x + math.sin(h) * k, p.y - math.cos(h) * k))
    return out


def straighten(streets):
    """Lets lanes run straight through. The map draws both halves of a divided street into one point where the divided part
    begins; the real halves stay beside each other. So near such a point each roadway moves sideways until its lanes meet
    the lanes they come from. Where only the number of lanes changes, both pieces give way a little."""
    ends = {}; done = set()
    for i, r in enumerate(streets):
        r.pop("taper", None); r.pop("shift", None); r.pop("way", None); r.pop("mid", None); r["_s"] = []
        for k, c in ((0, r["g"].coords[0]), (1, r["g"].coords[-1])): ends.setdefault((round(c[0], 1), round(c[1], 1)), []).append((i, k))
    def away(i, k): g = streets[i]["g"]; return heading(g, 0, min(12, g.length)) if k == 0 else heading(g, g.length, min(12, g.length)) + math.pi
    def span(i, k):                                     # lanes that lead away from this end and lanes that lead here, seen looking away from it
        l = streets[i]["lay"]; f, b = (l["cr"], l["x1"]), (l["x0"], l["cl"]); return (f, b) if k == 0 else ((-b[1], -b[0]), (-f[1], -f[0]))
    def shift(i, k, by, fade): streets[i]["_s"].append((k, by, fade))      # by: metres to the right, looking away from the end
    for at, here in ends.items():
        for x in range(len(here)):
            for y in range(len(here)):
                (a, ka), (b, kb) = here[x], here[y]
                if a == b or not streets[a]["ow"] or not streets[b]["ow"]: continue
                ha, hb = away(a, ka), away(b, kb)
                if math.cos(ha - hb) < .5: continue
                u = math.atan2(math.sin(ha) + math.sin(hb), math.cos(ha) + math.cos(hb)); far = lambda i, k: streets[i]["g"].interpolate(14 if k == 0 else streets[i]["g"].length - 14); side = lambda i, k: (far(i, k).x - at[0]) * math.sin(u) - (far(i, k).y - at[1]) * math.cos(u)
                if min(streets[a]["g"].length, streets[b]["g"].length) < 14 or side(a, ka) >= side(b, kb): continue      # a is on the left, b on the right
                trunk = [(math.cos(away(i, k) - u), i, k) for i, k in here if i not in (a, b)]
                if not trunk or min(trunk)[0] > -.8: continue
                _, t, kt = min(trunk); out, into = [(-q[1], -q[0]) for q in span(t, kt)][::-1]      # the trunk's lanes, seen looking away from it
                wide = lambda i: streets[i]["lay"]["x1"] - streets[i]["lay"]["x0"]; mid = lambda i, k: (streets[i]["lay"]["x0"] + streets[i]["lay"]["x1"]) / 2 * (1 if k == 0 else -1)
                if ka == 1 and kb == 0 and out[1] > out[0] and into[1] > into[0]: ta, tb = into[1] - wide(a) / 2, out[0] + wide(b) / 2
                elif ka == kb: q = out if ka == 0 else into; ta, tb = q[0] + wide(a) / 2, q[1] - wide(b) / 2
                else: continue
                if (ka == kb and q[1] <= q[0]) or tb <= ta: continue
                other = {a: b, b: a}; need = tb - ta
                for i, k, by in ((a, ka, ta - mid(a, ka)), (b, kb, tb - mid(b, kb))):
                    g, o = streets[i]["g"], streets[other[i]]["g"]; fade = [(0, 1.)]
                    for d in np.arange(2, min(g.length, 90), 2):
                        f = 1 - g.interpolate(d if k == 0 else g.length - d).distance(o) / need
                        if f <= 0 or d > g.length - 3: fade.append((float(d), 0.)); break
                        fade.append((float(d), min(f, fade[-1][1], (g.length - d) / 10)))
                    else: fade.append((min(g.length, 90), 0.))
                    shift(i, k, by, fade); done.add((i, k))
                if ka != kb: streets[b]["mid"] = fade[-1][0] + 4
                done.add((t, kt))
        if len(here) == 2 and not any(e in done for e in here):
            (a, ka), (b, kb) = here
            if a == b or streets[a]["ow"] != streets[b]["ow"] or math.cos(away(a, ka) - away(b, kb)) > -.85: continue
            la, lb = streets[a]["lay"], streets[b]["lay"]; same = 1 if ka != kb else -1; ref = lambda l: l["x0"] if streets[a]["ow"] else (l["cl"] + l["cr"]) / 2
            pa, pb = ref(la) * (1 if ka == 0 else -1), -ref(lb) * (1 if kb == 0 else -1); gap = pb - pa      # both seen looking away along a
            deck = bool(streets[a].get("deck")) != bool(streets[b].get("deck"))
            # One-way carriageways share their left edge. If the lane counts agree, match
            # each divider to the deck too, even where the left edges already coincide.
            taper = deck and streets[a]["ow"] and ka != kb and streets[a]["nf"] == streets[b]["nf"] > 1 and abs(la["lw"] - lb["lw"]) > .01
            if .1 < abs(gap) < 5 or taper and abs(gap) <= .1:
                # A deck has fixed edges. Sharing a change of shoulder width with it can push the
                # lane into a parapet, where decking.painted cuts it off. Let the approach taper.
                fixed = deck
                if fixed:
                    approach, end = (b, kb) if streets[a].get("deck") else (a, ka)
                    r = streets[approach]; by = -gap if end else gap
                    fixed = r["lay"]["x0"] + by >= -r["wl"] and r["lay"]["x1"] + by <= r["w"]
                    if taper:
                        width = (la if approach == b else lb)["lw"]
                        fixed &= r["lay"]["x0"] + by + r["nf"] * width <= r["w"]
                        if fixed: r.setdefault("taper", {})[end] = width - r["lay"]["lw"]
                        elif abs(gap) <= .1: continue
                for i, k in here:
                    if fixed and streets[i].get("deck"): continue
                    L = min(26, streets[i]["g"].length * (1. if fixed else .6))
                    shift(i, k, gap if fixed else gap / 2, [(0, 1.), (L * .3, .78), (L * .7, .22), (L, 0.)])
    for r in streets:
        q = r.pop("_s")
        if not q: continue
        L = r["g"].length; ds = sorted({0., L, *(d if k == 0 else L - d for k, _, f in q for d, _ in f)}); ss = [sum((by if k == 0 else -by) * float(np.interp(d if k == 0 else L - d, [x for x, _ in f], [y for _, y in f], right=0)) for k, by, f in q) for d in ds]
        r["shift"] = (ds, ss); r["way"] = LineString(moved(r, r["g"].coords))


def body(r, more=0.):
    """The roadway as an area. Round ends join it to the next piece."""
    g, a, b = course(r), r["wl"] + more, r["w"] + more
    if abs(a - b) < .05: return g.buffer(b, quad_segs=5)
    s = lambda d: g.buffer(d, cap_style="flat", single_sided=True)
    return shapely.union_all([shapely.make_valid(s(a)), shapely.make_valid(s(-b)), g.buffer(min(a, b), quad_segs=5)])


def stray(q, lines, tree, most=13.5):
    """True for a short bit of median that would stand in the middle of a crossing, or between the crossing and its crosswalk.

    Where divided streets cross, the room between the roadways goes on through the crossing, but there it is asphalt. The
    middle of a roundabout and an island between slanted turning lanes stay: some street beside them is neither along nor
    square to the others."""
    if q.area > 70: return False
    by = [lines[k] for k in tree.query(q.buffer(12), "intersects")]; ways = []
    for g in by:
        part = g.intersection(q.buffer(12)); ways.append([heading(g, g.project(part.interpolate(t, normalized=True))) for t in (.1, .5, .9)])
    if any(.42 < between(h, ways[0][0]) < math.pi / 2 - .42 for w in ways for h in w): return False
    meet = [shapely.shortest_line(by[a], by[b]).centroid for a in range(len(by)) for b in range(a) if by[a].distance(by[b]) < 1 and between(ways[a][1], ways[b][1]) > .42]
    return bool(meet) and max(min(m.distance(Point(v)) for m in meet) for v in q.exterior.coords) < most


def medians(streets, pairs, crossings):
    """Raised ground between roadways that run side by side: the room that neither of them needs.

    Also returns the bits of it that lie inside a crossing, see stray(): those are roadway."""
    solid = shapely.union_all([body(r) for r in streets]); out = []; open_ = shapely.union_all([c.buffer(2.2) for c in crossings])
    names = STRtree([course(r) for r in streets])
    for i, j, side, gap in pairs:
        a, b = streets[i], streets[j]
        if gap - a["need"] < .6: continue
        reach = course(a).buffer((1 if side == 0 else -1) * (gap + 1.5), cap_style="flat", single_sided=True)
        near = b["g"].project(a["g"].interpolate(.5, normalized=True)); back = math.cos(heading(b["g"], near) - heading(a["g"], a["g"].length / 2)) < 0
        other = course(b).buffer((1 if (side == 0) == back else -1) * (gap + 1.5), cap_style="flat", single_sided=True)
        q = shapely.make_valid(reach).intersection(shapely.make_valid(other)).difference(solid)
        cut = [body(streets[k], 1.5) for k in names.query(q, "intersects") if k not in (i, j) and between(heading(streets[k]["g"], streets[k]["g"].project(q.centroid)), heading(a["g"], a["g"].project(q.centroid))) > .42] if not q.is_empty else []
        if cut: q = q.difference(shapely.union_all(cut))
        out.append(q)
    q = shapely.union_all(out).difference(open_); q = q.buffer(-.28).buffer(.28)
    lines = [course(r) for r in streets]; tree = STRtree(lines); bits = [p for p in shapely.get_parts(q) if p.geom_type == "Polygon" and p.area > 3]
    odd = [stray(p, lines, tree) for p in bits]
    return shapely.union_all([p for p, o in zip(bits, odd) if not o]), shapely.union_all([p for p, o in zip(bits, odd) if o])


def level(a, b, A, B):
    """Does a street that comes off a bridge share the ground with this one here? True close to where the two are joined."""
    m = A.intersection(B); return any(math.dist(e[:2], f[:2]) < .5 and m.distance(Point(e)) < 30 for e in (a["g"].coords[0], a["g"].coords[-1]) for f in (b["g"].coords[0], b["g"].coords[-1]))


def tile_marks(marks, tile):
    """Cut a dashed bridge line before a tile boundary can restart its pattern.
    Keep the dash kind for square ends. A piece is at most one painted length."""
    for kind, coords in marks:
        g = LineString(coords)
        if kind in (16 + DASH, 16 + YDASH) and len({tile(x, y) for x, y in coords}) > 1:
            for _, dash in strokes(kind, g): yield kind, dash
        else: yield kind, g


def strokes(kind, g):
    """Only for a line being cut. Keep the worker's original dash phase as individual solid runs."""
    if kind & 15 not in (DASH, YDASH):
        yield kind, g
        return
    solid = (kind & 16) + (WHITE if kind & 15 == DASH else YELLOW)
    if kind in (16 + DASH, 16 + YDASH):
        for start in range(0, math.ceil(g.length), 9):
            yield solid, shapely.ops.substring(g, start, min(start + 3, g.length))
        return
    at = 0.
    start = None
    for a, b in zip(g.coords, list(g.coords)[1:]):
        length = math.dist(a, b)
        n = math.ceil(length / 1.5)
        for _ in range(n):
            if at % 9 < 3:
                if start is None: start = at
            elif start is not None:
                yield solid, shapely.ops.substring(g, start, at)
                start = None
            at += length / n
    if start is not None: yield solid, shapely.ops.substring(g, start, g.length)


def clip_strokes(kind, g, hidden):
    """The caller supplies the exclusion area including half the stripe and room for rounding."""
    for k, run in strokes(kind, g):
        for q in shapely.get_parts(run.difference(hidden)):
            if q.geom_type == "LineString" and q.length > .3:
                yield k, np.round(q.coords, 2).tolist()


def crosswalk(l, style):
    """Mark one straight crossing leg, within the gap reserved in paint()."""
    a, b = np.array(l.coords[0]), np.array(l.coords[-1])
    u = (b - a) / l.length
    v = np.array([-u[1], u[0]])
    if style == "zebra":
        for t in np.arange(.5, l.length - .4, 1.2):
            p = a + u * t
            yield BAR, np.round([p - v * 1.5, p + v * 1.5], 2).tolist()
    elif style in ("pair", "signal"):
        for x in (1.45, -1.45):
            yield CROSS, np.round([a + v * x + u * .3, b + v * x - u * .3], 2).tolist()


def paint(streets, crossings, signals, stops, others=()):
    """All painted lines as (kind, points). `others` are areas that lines must stay out of."""
    bodies = [body(r) for r in streets]; btree = STRtree(bodies); marks = []; cz = [c.buffer(2.4, cap_style="flat") for c in crossings]; ct = STRtree(cz); sg, sp = STRtree(signals), STRtree(stops)
    others = [p for o in others for p in shapely.get_parts(o)]; ot = STRtree(others)
    for i, r in enumerate(streets):
        g, dk = course(r), 16 if r.get("deck") else 0; lay = r["lay"]; L = g.length
        if L < 4: continue
        cross, side = [], []
        for j in btree.query(bodies[i], "intersects"):
            o = streets[j]
            if j == i or bool(o.get("deck")) != bool(r.get("deck")) and not level(r, o, bodies[i], bodies[j]): continue
            p, q = shapely.shortest_line(g, course(o)).coords[0], shapely.shortest_line(g, course(o)).coords[-1]; turn = between(heading(g, g.project(Point(p)), 4), heading(course(o), course(o).project(Point(q)), 4))
            if turn > .5:
                if not (r["name"] and o["name"] == r["name"]) or turn > 1: cross.append(j)
            else: side.append((j, p, q))
        hide = []                                       # where a roadway merges into this one, the lines of both stop
        for j, p, q in side:
            o = streets[j]; both = bodies[i].intersection(bodies[j])
            if both.area < 1: continue
            for e in (r["g"].coords[0], r["g"].coords[-1]):
                for k, f in enumerate((o["g"].coords[0], o["g"].coords[-1])):
                    if math.dist(e, f) < .5:
                        mine, his = heading(g, 0 if e == r["g"].coords[0] else L, 5) + (math.pi if e == r["g"].coords[0] else 0), heading(o["g"], 0 if k == 0 else o["g"].length, 5) + (math.pi if k == 0 else 0)
                        if math.cos(mine - his) < -.7: both = both.difference(Point(e).buffer(max(r["w"], r["wl"], o["w"], o["wl"]) + 1))      # it simply goes on
            if both.area > 1: hide.append(both.buffer(.25))
        cuts = [bodies[j].buffer(1) for j in cross]; stop = shapely.union_all(cuts + [cz[k] for k in ct.query(bodies[i], "intersects")]); free = g.difference(stop) if not stop.is_empty else g
        hide += [others[k] for k in ot.query(bodies[i], "intersects")]; hidden = shapely.union_all(hide) if hide else None
        def put(kind, line):
            for q in shapely.get_parts(line.difference(hidden) if hidden is not None else line):
                if q.geom_type == "LineString" and q.length > (1.2 if kind == STOP else 3): marks.append((kind + dk, [[round(x, 2), round(y, 2)] for x, y in q.simplify(.04).coords]))
        big = RANK[r["cls"]] > 3; drawn = not r["link"] and r["cls"] != "living_street" and (r["told"] and r["nf"] + r["nb"] > 2 or RANK[r["cls"]] > 2 or r["ow"] and r["nf"] > 1 or r["cls"] == "unclassified" and r["w"] > 4.6)
        for part in shapely.get_parts(free):
            if part.geom_type != "LineString" or part.length < 5: continue
            s, e = sorted((g.project(Point(part.coords[0])), g.project(Point(part.coords[-1])))); ends = []
            # the short way between the two roadways of one divided street is the middle of a crossing: nobody waits there, and no lane is painted
            if e - s < 16 and set.intersection(*({streets[j]["name"] for j in cross if bodies[j].distance(g.interpolate(d)) < 2} for d in (s, e))) - {None, ""}: continue
            for at, way in ((e, 1), (s, -1)):           # is this end the approach to a junction, and who waits there?
                m = g.interpolate(min(max(at + way * 8, 0), L)); near = [streets[j] for j in cross if bodies[j].distance(m) < 7]; walk = len(ct.query(m, "dwithin", 7)) > 0; stopped = False
                if (near or walk) and 0 < at + way * .5 < L + .5: stopped = len(sg.query(m, "dwithin", 26)) > 0 or any(RANK[o["cls"]] > RANK[r["cls"]] and RANK[r["cls"]] < 3 for o in near) or bool(near) and len(sp.query(g.interpolate(at), "dwithin", 11)) > 0
                ends.append(stopped)
            def along(x, d0, d1, divider=0):
                q = shapely.ops.substring(g, d0, d1); past = r.get("past", (0, 0)); past = (past[0] if d0 < .1 else 0, past[1] if d1 > L - .1 else 0)
                if dk and max(past) > 0 and d1 - d0 > 1: q = spans.onward(dict(past=past), q)      # lines on a bridge run up to the joint where its deck ends
                if divider and r.get("taper") and d1 - d0 > 1:
                    # Use the mapped normal, not the normal of the shifted line: the
                    # latter would move the end of the stripe along the road as well.
                    out = []
                    for c in q.coords:
                        d = r["g"].project(Point(c)); h = heading(r["g"], d)
                        length = r["g"].length
                        change = sum(by * np.interp((length - d if end else d) / min(26, length), [0, .3, .7, 1], [1, .78, .22, 0]) for end, by in r["taper"].items())
                        offset = x + divider * change
                        out.append((c[0] + math.sin(h) * offset, c[1] - math.cos(h) * offset))
                    return LineString(out)
                return q.offset_curve(-x) if d1 - d0 > 1 and abs(x) > .02 else q
            hold = [min(18, (e - s) / 3) if ends[0] else 0, min(18, (e - s) / 3) if ends[1] else 0]
            if drawn:
                if r["nb"]:
                    edges = [lay["cl"]] if not r["nc"] else [lay["cl"], lay["cr"]]
                    for x in edges:
                        if big or r["nc"] or r["nf"] + r["nb"] > 2: put(YELLOW, along(x - .13, s, e)); put(YELLOW, along(x + .13, s, e))
                        else: put(YDASH, along(x, s, e))
                for k in range(1, r["nb"]): x = lay["x0"] + k * lay["lw"]; put(DASH, along(x, s + hold[1], e)); hold[1] and put(WHITE, along(x, s, s + hold[1]))
                for k in range(1, r["nf"]): x = lay["cr"] + k * lay["lw"]; put(DASH, along(x, s, e - hold[0], k)); hold[0] and put(WHITE, along(x, e - hold[0], e, k))
            if r.get("mid") and s < r["mid"] - 3:         # the halves of a divided street still touch here
                for x in (-.13, .13): put(YELLOW, along(lay["x0"] + x, s, min(e, r["mid"])))
            if dk and not r["link"]:
                for x in (lay["x0"] - .15, lay["x1"] + .15): put(WHITE if x > 0 or r["nb"] else YELLOW, along(x, s, e))
            for stopped, at, way, x0, x1, turns, n in ((ends[0], e, 1, lay["cr"] + .25, lay["x1"], r["tf"], r["nf"]), (ends[1], s, -1, lay["cl"] - .25, lay["x0"], r["tb"], r["nb"])):
                if not stopped or not n or r["link"] and not r["told"]: continue
                h = heading(g, at); p = g.interpolate(at - way * .7); w = lambda x, d=0: (p.x + math.sin(h) * x - math.cos(h) * way * d, p.y - math.cos(h) * x - math.sin(h) * way * d); put(STOP, LineString([w(x0), w(x1)]))
                kinds = [sum({TURNS.get(q, 0) for q in k.split(";")}) for k in turns.split("|")] if turns else []
                if len(kinds) == n and any(kinds) and e - s > 24:
                    for k, bits in enumerate(kinds):       # tags count lanes from the left of travel
                        x = lay["cr"] + (k + .5) * lay["lw"] if way == 1 else lay["cl"] - (k + .5) * lay["lw"]
                        for d in (7, 21):
                            if bits and e - s > d + 9: a, b = w(x, d + 2.6), w(x, d); marks.append((ARROW + bits + dk, [[round(v, 2) for v in a], [round(v, 2) for v in b]]))
    return tidy(marks)


def tidy(marks, most=9.):
    """Where the ends of two lines overshoot and cross, the shorter end goes."""
    for _ in range(3):
        k = [i for i, (kind, _) in enumerate(marks) if kind & 15 in (WHITE, DASH, YELLOW, YDASH)]; l = [LineString(marks[i][1]) for i in k]; a, b = STRtree(l).query(l, "crosses"); cut = {}
        for i, j in zip(a, b):
            if i >= j or (marks[k[i]][0] ^ marks[k[j]][0]) & 16: continue
            p = shapely.get_parts(l[i].intersection(l[j]))[0].centroid; tail, q = min((min(l[q].project(p), l[q].length - l[q].project(p)), q) for q in (i, j))
            if tail < most: d = l[q].project(p); cut.setdefault(q, shapely.ops.substring(l[q], d + .15, l[q].length) if d < l[q].length / 2 else shapely.ops.substring(l[q], 0, d - .15))
        if not cut: break
        for q, line in cut.items(): marks[k[q]] = (marks[k[q]][0], [[round(x, 2), round(y, 2)] for x, y in line.coords] if line.geom_type == "LineString" else [])
        marks = [m for m in marks if len(m[1]) > 1]
    return marks


def crossed(marks):
    """Pairs of painted lines that cross each other: there should be none. Crosswalks, stop lines and arrows are left out."""
    k = [i for i, (kind, _) in enumerate(marks) if kind & 15 in (WHITE, DASH, YELLOW, YDASH)]; l = [LineString(marks[i][1]) for i in k]; t = STRtree(l); a, b = t.query(l, "crosses"); return [(l[i], l[j]) for i, j in zip(a, b) if i < j and (marks[k[i]][0] & 16) == (marks[k[j]][0] & 16)]
