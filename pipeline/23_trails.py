# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Forest trails, named walks and lakes that close over with lilies -> trails.bin.

A trail is every mapped way of gravel, dirt or earth, and every way without a known surface that runs through a wood. The map gives its line with
sharp corners; here it is rounded, because the ground draws its soft edges from it (src/world/trails.js). The walks of cities/<city>/walks.json
are laid along the mapped ways, and each one is measured. In the tiles it takes paint and trees off the trails and turns the edge of lakes into banks. Signs stand by themselves where two trails with different names meet. Reads only map data
and that file, so it may run alone, any time after steps 09 and 20_bikeways, and twice as well as once."""
import collections, heapq, math, subprocess
import shapely
from shapely import STRtree
from shapely.geometry import LineString, Point, Polygon
import above_sea, ponds, stoplines, widths
from tiles import *

FILE = ROOT / "cities" / CITY / "walks.json"
WAYS = ("footway", "path", "cycleway", "bridleway", "track")
STEP, ROUND, SNAP = 2.5, 2, .12                          # metres between points, times that corners are cut, how close two ends count as one
GRID = np.array(CFG.get("grid", CFG["extent"])[:2]) - [OX, OY]                  # the corner from which the tiles are counted
GREY, BROWN, EARTH, GREENWAY = 0, 1, 2, 3                             # gravel that wears grey; gravel under needles; bare earth; gravel with mapped edges
name_of = lambda s: (s["names"] or {}).get("primary") or ""
key = lambda p: (round(p[0] / SNAP), round(p[1] / SNAP))


def rounded(p):
    """Corners cut, ends kept, then evenly spaced."""
    for _ in range(ROUND):
        if len(p) < 3: break
        q = [p[0]]
        for a, b in zip(p[:-1], p[1:]): q += [a * .75 + b * .25, a * .25 + b * .75]
        p = np.array([*q, p[-1]])
    l = LineString(p); n = max(1, round(l.length / STEP)); return shapely.get_coordinates(shapely.line_interpolate_point(l, np.linspace(0, l.length, n + 1)))


def surface(s):
    v = [(r["value"], (r["between"] or [0, 1])) for r in s["road_surface"] or []]; w = collections.Counter()
    for k, (a, b) in v: w[k] += b - a
    return w.most_common(1)[0][0] if w else None


def trails(seg, land, conf):
    """The ways that are trails, cut where they meet, so that a crossing keeps its place when corners are rounded."""
    woods = shapely.union_all([shapely.make_valid(r["geometry"]) for r in land if r["class"] in ("wood", "forest") and r["geometry"].geom_type in ("Polygon", "MultiPolygon")]); shapely.prepare(woods); rows = []
    for s in seg:
        if s["subtype"] != "road" or s["class"] not in WAYS or s["subclass"] in ("sidewalk", "crosswalk"): continue
        g, kind = s["geometry"], surface(s)
        if kind not in conf["surfaces"] and not (kind in (None, "unknown") and s["class"] == "path" and woods.intersection(g).length > .8 * g.length): continue
        fixed = widths.greenway(name_of(s), kind)
        half = conf["half"][s["class"]]
        rows.append(dict(p=shapely.get_coordinates(g), half=max(half, 1.2) if fixed else half, name=name_of(s), kind=GREENWAY if fixed else EARTH if kind in ("dirt", "ground", "earth", None, "unknown") else BROWN if woods.intersection(g).length > .5 * g.length else GREY, boards=[*flagged(s, "is_bridge")], line=g))
    met = collections.Counter(k for s in seg if s["subtype"] == "road" for k in {key(p) for p in shapely.get_coordinates(s["geometry"])}); out = []
    for r in rows:
        at = 0; p = r["p"]
        for i in range(1, len(p)):
            if i < len(p) - 1 and met[key(p[i])] < 2: continue
            out.append(dict(r, p=rounded(p[at:i + 1]))); at = i
    return out, rows


def openings(deck, half, own, tree, widths=None):
    """Intervals without a handrail, to the left (+1) or right (-1) along the planks.
    A crossing counts only where both ways have a vertex. A line below a bridge is no entrance."""
    gaps = []
    for j in tree.query(deck, "dwithin", .025):
        g = tree.geometries[j]
        for xy in g.coords:
            p = Point(xy)
            if deck.distance(p) > .025 or min(math.dist(xy, q) for q in deck.coords) > .025: continue
            d, t = deck.project(p), g.project(p)
            # An Overture segment can include the walk on both banks. At
            # the very end of the bridge its own continuation can turn across
            # the rail. Neither a bend on the bridge nor the way back is a gate.
            if g is own and min(d, deck.length - d) > .025: continue
            a, b = (deck.interpolate(np.clip(d + k, 0, deck.length)) for k in (-.5, .5))
            u = np.subtract(b.coords[0], a.coords[0]); u /= max(np.linalg.norm(u), .001)
            for sign in (-1, 1):
                if g is own and (d <= .025 and sign > 0 or d >= deck.length - .025 and sign < 0): continue
                end = g.interpolate(np.clip(t + sign * 3, 0, g.length))
                v = np.subtract(end.coords[0], xy); length = np.linalg.norm(v)
                if length < half: continue
                v /= length; cross = u[0] * v[1] - u[1] * v[0]
                if length * abs(cross) < half or abs(cross) < .5:
                    # A shallow fork can run beside the rail for longer than the first three metres.
                    # Follow it up to four rail offsets, only if it actually reaches that rail.
                    if abs(cross) < .25: continue
                    reach = (half + .12) / abs(cross)
                    if not 0 <= t + sign * reach <= g.length: continue
                    hit = g.interpolate(t + sign * reach)
                    if hit.distance(Point(xy + v * reach)) > .025 or abs(deck.distance(hit) - half - .12) > .025: continue
                # Project the branch onto the actual rail, not the middle of the deck.
                centre = d + (half + .12) * np.dot(v, u) / abs(cross)
                # Keep the end post when the centre of the departing path
                # clears it by the rider's radius. The rest of a bend needs no opening.
                if g is own and max(-centre, centre - deck.length) * abs(cross) > .34: continue
                room = ((widths or {}).get(id(g), 1.1) + .08) / abs(cross)
                start, stop = max(0., centre - room), min(deck.length, centre + room)
                if stop > start: gaps.append([1 if cross > 0 else -1, round(float(start), 2), round(float(stop), 2)])
    return sorted(gaps)


def boarded_quays():
    """A timber quay has its own planks and rail at the water. A bridge tag
    along that walk must not put two more rails down its middle."""
    f = FILE.with_name("paving.json")
    if not f.exists(): return Polygon()
    names = {r["name"] for r in json.loads(f.read_text()).get("quays", []) if r.get("surface") == "boards"}
    walks = json.loads((OUT / "city.json").read_text()).get("quays", [])
    return shapely.union_all([LineString(q["line"]).buffer(q["width"]) for q in walks if q["name"] in names])


def deck_faces(m, a, quays=None):
    """Roads and their raised sidewalks and tracks, as the tile worker draws them.
    A terrace uses the same height lookup but has no bridge deck."""
    o = np.array([m["x"], m["y"]])
    def triangles(v, f):
        return v.reshape(-1, 2)[f.reshape(-1, 3)] / 100 + o
    faces = [triangles(a["deckv"], a["decki"])]
    v = i = 0
    for k, nv, ni in zip(a["tmat"], a["tnv"], a["tni"]):
        if k & 128: faces.append(triangles(a["tv"][v:v + nv * 2], a["ti"][i:i + ni]))
        v += int(nv) * 2; i += int(ni)
    made = list(shapely.polygons(np.concatenate(faces)))
    if quays is not None and quays.intersects(shapely.box(*o, *(o + 400))):
        # Use the actual paving triangles, including the interruptions for joints
        # narrower than two plank ends. Keep the rest of a bridge beyond the quay.
        wood = shapely.union_all(ground(a, o, (25,))).intersection(quays)
        if not wood.is_empty: made.append(wood.buffer(.3).buffer(-.3))
    return STRtree(made)


def deck_intervals(line, tiles, quays=None):
    """Distances along the packed line already covered by a road deck. An end
    may just touch the deck: keep that contact for the height of the last board."""
    eps = .015      # the line and the deck are both rounded to centimetres
    lo, hi = np.floor((np.array(line.bounds).reshape(2, 2) + [[-eps], [eps]] - GRID) / 400).astype(int)
    near = []
    for i in range(lo[0], hi[0] + 1):
        for j in range(lo[1], hi[1] + 1):
            f = f"tiles/{i}_{j}.bin"
            if not (OUT / f).exists(): continue
            if f not in tiles: tiles[f] = deck_faces(*read(f), quays)
            tree = tiles[f]; near.extend(tree.geometries[tree.query(line, "dwithin", eps)])
    if not near: return []
    deck = shapely.union_all(near); spans = []; along = 0.
    if deck.dwithin(Point(line.coords[0]), eps): spans.append((0., 0.))
    for a, b in zip(line.coords, line.coords[1:]):
        if a == b: continue
        part = LineString([a, b])
        for g in shapely.get_parts(part.intersection(deck)):
            if g.length: spans.append(tuple(sorted(along + part.project(Point(g.coords[k])) for k in (0, -1))))
        along += part.length
    if deck.dwithin(Point(line.coords[-1]), eps): spans.append((along, along))
    out = []
    for a, b in sorted(spans):
        if out and a <= out[-1][1] + eps: out[-1][1] = max(out[-1][1], b)
        else: out.append([a, b])
    return [[round(a, 3), round(b, 3)] for a, b in out]


def ends(cut, seg):
    """Where a trail meets a way that is paved: the ground keeps the paving there."""
    mine = {id(r["line"]) for r in cut}; paved = {key(p) for s in seg if s["subtype"] == "road" and id(s["geometry"]) not in mine for p in shapely.get_coordinates(s["geometry"])}
    return np.array(sorted({tuple(r["p"][i].round(1).tolist()) for r in cut for i in (0, -1) if key(r["p"][i]) in paved})).reshape(-1, 2)


def signs(rows):
    """Where trails with different names meet: a post beside the crossing, in the widest gap between them, with one plate along each trail."""
    met = collections.defaultdict(list)
    for r in rows:
        if not r["name"]: continue
        for i, p in enumerate(r["p"]):
            for j in (i - 1, i + 1):
                if 0 <= j < len(r["p"]): d = r["p"][j] - p; met[key(p)].append((np.arctan2(d[1], d[0]), r["name"], r["half"], p))
    out = []
    for ways in met.values():
        names = sorted({w[1] for w in ways})
        if len(names) < 2 or any(np.hypot(*(ways[0][3] - o["at"])) < 14 for o in out): continue
        a = np.sort([w[0] for w in ways]); gap = np.diff([*a, a[0] + 2 * np.pi]); i = int(gap.argmax()); mid = a[i] + gap[i] / 2; half = max(w[2] for w in ways); far = (half + .7) / max(.45, np.sin(min(gap[i], np.pi) / 2))
        out.append(dict(at=ways[0][3] + far * np.array([np.cos(mid), np.sin(mid)]), face=float(mid + np.pi), plates=[[n, float(next(w[0] for w in ways if w[1] == n))] for n in names[:4]]))
    return out


NEXT, SIDE = 6., .35                                     # m from a trail up to which it matters where paving lies, and how much wider than drawn a paved way is taken


def apart(new, moved, free, room=1.5):
    """Trees that stepped out of a trail, but not into the next tree: each one that did takes the nearest free place around it. free: function (place) -> may a tree stand there."""
    for k in np.flatnonzero(moved):
        rest = np.delete(new, k, 0); ok = lambda q: not len(rest) or np.hypot(*(rest - q).T).min() >= room
        if not ok(new[k]): new[k] = next((q for r in np.arange(.5, 6, .5) for u in np.arange(0, 2 * np.pi, .4) if ok(q := new[k] + r * np.array([np.cos(u), np.sin(u)])) and free(q)), new[k])
    return new


def paving(cut, seg):
    """The paved ways that a trail crosses or runs beside, as their middle line with half the width they are drawn at: the ground keeps the paving
    there. The map has only lines, and a path widens where others join it, so the width is measured in the tiles: for every PIECE of a way by
    itself, to both sides, where no trail is near. Where another paved way runs along one side, the other side says how wide it is."""
    mine = {id(r["line"]) for r in cut}; lines = [LineString(r["p"]) for r in cut]; tree = STRtree(lines); half = np.array([r["half"] for r in cut]); out, tiles = [], {}
    def drawn(p):
        k = f"{math.floor((p[0] - GRID[0]) / 400)}_{math.floor((p[1] - GRID[1]) / 400)}"
        if k not in tiles:
            f = OUT / "tiles" / f"{k}.bin"; tiles[k] = Polygon()
            if f.exists(): m, a = read(f"tiles/{k}.bin"); tiles[k] = shapely.union_all(ground(a, np.array([m["x"], m["y"]]), (3, 6)))
            shapely.prepare(tiles[k])
        return tiles[k]
    def across(g, t):                                    # metres of paving to the left and to the right of a way at t, FAR where it goes on beyond that, or None where the way is not on paving
        q = np.array(g.interpolate(t).coords[0])
        if not drawn(q).contains(Point(q)): return None
        a, b = (np.array(g.interpolate(max(0, t + e)).coords[0]) for e in (-.3, .3)); d = (b - a) / (np.hypot(*(b - a)) or 1); n = np.array([-d[1], d[0]])
        return [next((r for r in np.arange(.5, FAR, .1) if not drawn(q).contains(Point(q + n * r * e))), FAR) for e in (1, -1)]
    def sides(wide, other):                              # how far the way reaches to the left and to the right of its line
        if len(wide) < 3: return other, other
        l, r = np.median(wide, 0); return (float(min(l, r)),) * 2 if FAR in (l, r) else (float(l), float(r))
    for s in seg:
        g = s["geometry"]
        if s["subtype"] != "road" or s["class"] not in ("pedestrian", *WAYS) or id(g) in mine or s["subclass"] in ("sidewalk", "crosswalk") or not len(near := tree.query(g, predicate="dwithin", distance=NEXT)): continue
        at = np.arange(.5, g.length, 1); free = at[shapely.distance(shapely.line_interpolate_point(g, at), shapely.union_all([lines[k] for k in near])) > 4.5]; wide = {t: w for t in free if (w := across(g, t))}
        other = float(np.median([min(w) for w in wide.values()])) if len(wide) > 2 else HALF.get(s["class"], 1.5)
        for l in shapely.get_parts(shapely.line_merge(g.intersection(shapely.union_all([lines[k].buffer(half[k] + NEXT) for k in near])))):
            if l.geom_type != "LineString" or l.length <= .5: continue
            a, b = sorted(g.project(Point(l.coords[i])) for i in (0, -1)); n = max(1, round((b - a) / PIECE)); was = None
            for u, v in zip(np.linspace(a, b, n + 1)[:-1], np.linspace(a, b, n + 1)[1:]):
                w = sides([x for t, x in wide.items() if u - BESIDE < t < v + BESIDE], other)
                if was and max(abs(w[0] - was[2][0]), abs(w[1] - was[2][1])) < .25: was[1] = v; continue
                if was: out.append(middle(g, *was))
                was = [u, v, w]
            out.append(middle(g, *was))
    return out


def middle(g, a, b, w):
    """The part of a way from a to b, moved to the middle of its paving, and half its width."""
    p = shapely.get_coordinates(shapely.ops.substring(g, a, b).simplify(.1)); d = np.gradient(p, axis=0); d /= np.maximum(np.hypot(*d.T), 1e-6)[:, None]; return p + np.stack([-d[:, 1], d[:, 0]], 1) * (w[0] - w[1]) / 2, (w[0] + w[1]) / 2 + SIDE


PIECE, BESIDE, FAR = 8., 6., 4.                        # m of a way that are measured by themselves, how far around them, and up to which width to each side
HALF = dict(footway=1.5, path=1.2, cycleway=1.6, pedestrian=2.5)      # m, where a paved way is too short to measure


def heights(things, joints):
    """Use the game's own board and deck heights. No reading means no opening."""
    try:
        data = json.dumps(dict(things=things, joints=joints))
        result = subprocess.run(["node", str(ROOT / "tools/boardwalks.mjs"), str(OUT)], input=data, capture_output=True, check=True, text=True)
        rows = json.loads(result.stdout)
        if not isinstance(rows, list) or len(rows) != len(joints): raise ValueError("incomplete boardwalk heights")
        return rows
    except (OSError, subprocess.CalledProcessError, ValueError) as e:
        print("Boardwalk heights unavailable, leaving deck rails closed.", e, flush=True)
        return []


def matches(row, end):
    if not isinstance(row, list) or len(row) != 7: return False
    if not all(isinstance(z, (int, float)) and math.isfinite(z) for z in row): return False
    land, deck, timber, *wheels = row
    # A road can pass high over a path. Only a mapped end can bridge a
    # deeper hollow, and only if the game actually carried the floor up.
    if not end and deck - land > 1: return False
    riding = [deck, timber, *wheels]
    return max(riding) - min(riding) <= .06


def landings(things, measure=heights):
    """Where timber actually meets a deck, with the direction and half width of the way."""
    things = [t for t in things if t["kind"] == "bridge" and t.get("decks")]
    candidates = []; samples = []
    for index, t in enumerate(things):
        line = LineString(t["line"]); spans = t["decks"]
        for i, (a, b) in enumerate(spans):
            before = spans[i - 1][1] if i else 0.
            after = spans[i + 1][0] if i + 1 < len(spans) else line.length
            for s, room in ((a, before - a), (b, after - b)):
                if abs(room) < .01: continue
                p = line.interpolate(s); q = line.interpolate(s + np.clip(room, -.5, .5))
                v = np.subtract(q.coords[0], p.coords[0]); end = min(s, line.length - s) <= .015
                if not np.hypot(*v): continue
                u = v / np.hypot(*v)
                candidates.append((p, u, t["half"], end))
                samples.append([index, p.x, p.y, *u])
    out = []
    if not samples: return out
    for joint, rows in zip(candidates, measure(things, samples)):
        if not isinstance(rows, list) or len(rows) != 5 or not all(matches(r, joint[3]) for r in rows):
            print("No level boardwalk landing at", joint[0], "leaving rail closed"); continue
        print("boardwalk meets deck at", joint[0], "land, deck, board and wheels", [round(z, 3) for z in rows[2]])
        out.append(joint)
    return out


def open_rails(a, o, joints):
    """Open the road's own rail across the boards, keeping its lower face
    (bit 128, as at a gangway). Leave edges along the way and abutments alone."""
    if not joints or not len(a["dedgen"]): return False
    out = []; changed = False
    for c, kind in zip(np.split(a["dedge"].reshape(-1, 2), np.cumsum(a["dedgen"])[:-1]), a["dedgek"]):
        if (int(kind) & ~64) not in (0, 4, 11): out.append((c, kind)); continue
        line = LineString(c / 50 + o); cuts = []
        for p, u, half, end in joints:
            # At an interior joint require the approach mark as well as the heights.
            if not (end or kind & 64) or not line.dwithin(p, .04): continue
            s = line.project(p)
            v = np.subtract(line.interpolate(min(s + .2, line.length)).coords[0], line.interpolate(max(s - .2, 0)).coords[0])
            cross = abs(u[0] * v[1] - u[1] * v[0])
            if cross < .5 * np.hypot(*v) or not cross: continue
            room = half * np.hypot(*v) / cross
            cuts.append((s - room, s + room))
        if not cuts: out.append((c, kind)); continue
        start = 0.
        for lo, hi in [*sorted(cuts), (line.length, line.length)]:
            lo = max(start, lo); hi = min(line.length, hi)
            for x, y, k in [(start, lo, kind), (lo, hi, kind | 128)]:
                if y <= x: continue
                part = shapely.get_coordinates(shapely.ops.substring(line, x, y))
                xy = np.round((part - o) * 50).astype(np.int16)
                xy = xy[np.r_[True, np.any(np.diff(xy, axis=0), axis=1)]]
                if len(xy) > 1: out.append((xy, k))
            start = max(start, hi)
        changed = True
    if changed:
        a.update(dedgen=np.array([len(c) for c, _ in out], np.uint16), dedgek=np.array([k for _, k in out], np.uint8), dedge=np.concatenate([c for c, _ in out]).reshape(-1))
    return changed


def tidy(cut, paved, lakes, things=()):
    """What the tiles say about the ground under the trails and beside lakes: no paint on gravel, no tree in the middle of the way, and a bank of
    earth instead of a granite edge where forest or grass runs down to a lake."""
    lines = [LineString(r["p"]) for r in cut]; tree = STRtree(lines); half = np.array([r["half"] for r in cut]); paved = shapely.union_all([LineString(p).buffer(w) for p, w in paved]); shapely.prepare(paved); rims = [Polygon(np.array(l["p"]).reshape(-1, 2)) for l in lakes]; soft = shapely.multilinestrings([LineString(c[np.arange(i, j + 1) % len(c)]) for l in lakes for c in [np.array(l["p"]).reshape(-1, 2)] for i, j in zip(l.get("bank", [])[1::3], l.get("bank", [])[2::3])]); shapely.prepare(soft); n = collections.Counter()
    joints = landings(things)
    def out_of(p, room):                                 # how far inside the edge of a trail, and the way out of it
        best = None
        for k in tree.query(Point(p).buffer(3 + room)):
            q = np.array(lines[k].interpolate(lines[k].project(Point(p))).coords[0]); d = p - q; l = float(np.hypot(*d)); deep = half[k] + room - l
            if deep > 0 and (best is None or deep > best[0]): best = (deep, d / l if l > .05 else np.array([1., 0.]))
        return best
    for f in sorted((OUT / "tiles").glob("*_*.bin")):
        i, j = map(int, f.stem.split("_")); m, a = read(f"tiles/{f.name}"); o = np.array([m["x"], m["y"]]); box = shapely.box(*o, *(o + 400)); lake = [r for r in rims if r.intersects(box)]
        nearby = [r for r in joints if box.dwithin(r[0], .04)]
        if not len(tree.query(box)) and not lake and not nearby: continue
        a = dict(a); change = open_rails(a, o, nearby)
        if len(a["markn"]):
            p = np.split(a["mark"].reshape(-1, 2) / 50 + o, np.cumsum(a["markn"])[:-1]); keep = [not (all(out_of(q, .3) for q in c) and not paved.intersects(LineString(c) if len(c) > 1 else Point(c[0]))) for c in p]
            if not all(keep): n["marks"] += len(keep) - sum(keep); q = [np.round((c - o) * 50).astype(np.int16) for c, k in zip(p, keep) if k]; a.update(markn=a["markn"][keep], markk=a["markk"][keep], mark=np.concatenate(q).reshape(-1) if q else a["mark"][:0]); change = True
        t = a["txy"].reshape(-1, 2) / 50 + o; new = t.copy()
        for k, p in enumerate(t):
            for _ in range(3):
                deep = out_of(new[k], .55)
                if deep: new[k] = new[k] + deep[1] * (deep[0] + .05)
            if out_of(new[k], .5): new[k] = next((q for r in np.arange(.5, 8, .5) for u in np.arange(0, 2 * np.pi, .4) if not out_of(q := p + r * np.array([np.cos(u), np.sin(u)]), .6)), p)      # between two trails: the nearest free place
        moved = np.hypot(*(new - t).T) > .02; new = apart(new, moved, lambda q: not out_of(q, .55))
        if moved.any(): n["trees"] += int(moved.sum()); a["txy"] = np.round((new - o) * 50).clip(-32000, 32000).astype(np.int16).reshape(-1); change = True
        if lake and len(a["shoren"]):
            ns, ks, cs = [], [], []
            for c, kind in zip(np.split(a["shore"].reshape(-1, 2), np.cumsum(a["shoren"])[:-1]), a["shorek"]):
                w = c / 50 + o; bank = []
                for p, q in zip(w[:-1], w[1:]):
                    bank.append(1 if soft.dwithin(Point((p + q) / 2), .3) else int(kind))
                at = 0
                for e in range(1, len(bank) + 1):
                    if e == len(bank) or bank[e] != bank[at]: ns.append(e - at + 1); ks.append(bank[at]); cs.append(c[at:e + 1]); at = e
            if 1 in ks: n["banks"] += sum(k == 1 for k in ks); a.update(shoren=np.array(ns, np.uint16), shorek=np.array(ks, np.uint8), shore=np.concatenate(cs).reshape(-1)); change = True
        if change: write(f"tiles/{f.name}", a, m)
    return dict(n)


def ground(a, o, kinds):
    """The ground of one tile as triangles, for these surfaces."""
    out, v, i = [], 0, 0
    for k, nv, ni in zip(a["gmat"], a["gnv"], a["gni"]):
        if k in kinds: p = a["gv"].reshape(-1, 2)[v:v + nv] / 100 + o; out.append(shapely.union_all(shapely.polygons(p[a["gi"][i:i + ni].reshape(-1, 3)])))
        v += int(nv); i += int(ni)
    return out


class Net:
    """All ways that somebody can walk, as a graph."""
    def __init__(self, seg):
        self.at, self.to = {}, collections.defaultdict(list)
        for s in seg:
            if s["subtype"] != "road" or s["class"] in ("motorway", "trunk", "steps"): continue
            dear = 1 if s["class"] in WAYS else 1.6; p = shapely.get_coordinates(s["geometry"])
            for a, b in zip(p[:-1], p[1:]):
                i, j = key(a), key(b); self.at[i], self.at[j] = a, b; d = float(np.hypot(*(b - a))) * dear; self.to[i].append((j, d)); self.to[j].append((i, d))
        self.keys = list(self.at); self.tree = STRtree([Point(self.at[k]) for k in self.keys])

    def route(self, a, b):
        a, b = (self.keys[self.tree.nearest(Point(p))] for p in (a, b)); best, came, heap = {a: 0}, {}, [(0, a)]
        while heap:
            d, i = heapq.heappop(heap)
            if i == b: break
            if d > best[i]: continue
            for j, w in self.to[i]:
                if d + w < best.get(j, 1e18): best[j] = d + w; came[j] = i; heapq.heappush(heap, (d + w, j))
        if b != a and b not in came: raise SystemExit(f"no way on foot from {self.at[a]} to {self.at[b]}")
        out = [b]
        while out[-1] != a: out.append(came[out[-1]])
        return [self.at[k] for k in out[::-1]]


def course(net, w):
    via = [*w["via"], *(w["via"][:1] if w.get("loop") else [])]; p = []
    for a, b in zip(via[:-1], via[1:]): q = net.route(a, b); p += q[1:] if p else q
    out, spur = [], 0                                    # a point of via beside the way makes a short trip there and back: left out
    for q in p:
        if len(out) > 1 and key(out[-2]) == key(q): spur += np.hypot(*(out.pop() - q)); continue
        if not out or key(out[-1]) != key(q): out.append(q)
    assert spur < 60, f"{w['id']}: {spur:.0f} m there and back again, move the points of via closer to the way"
    p = out
    return rounded(np.array(p))


def main():
    above_sea.main(); ponds.finish(); stoplines.main(); conf = json.loads(FILE.read_text()) if FILE.exists() else {}
    if not conf: print("no walks.json: this city has no trails"); return
    seg, land = layer("segment"), layer("land"); cut, rows = trails(seg, land, conf["trails"]); box = shapely.box(X0 - OX, Y0 - OY, X1 - OX, Y1 - OY); cut = [r for r in cut if box.contains(LineString(r["p"]))]; net = Net(seg); walks, lines = [], {}
    for w in conf["walks"]:
        p = course(net, w); l = LineString(p); lines[w["id"]] = l; km = l.length / 1000
        for s in w["stops"]: assert s["along"] < l.length, f"{w['id']}: {s['name']} lies beyond the end"; s["at"] = np.round(l.interpolate(s["along"]).coords[0], 1).tolist()
        walks.append(dict({k: w[k] for k in ("id", "name", "effort", "note", "stops")}, loop=bool(w.get("loop")), metres=round(l.length), minutes=max(5, round(km / conf["pace"] * 60 / 5) * 5), n=len(p))); print(w["name"], round(km, 2), "km", walks[-1]["minutes"], "min")
    things = []
    for t in conf["things"]:
        t = {k: v for k, v in t.items() if k != "source"}
        if "walk" in t:
            l = lines[t.pop("walk")]; s = t.pop("along"); a, b = (np.array(l.interpolate(min(max(s + d, 0), l.length)).coords[0]) for d in (-1.5, 1.5)); d = (b - a) / np.hypot(*(b - a)); n = np.array([-d[1], d[0]]) * (1 if t.pop("side") == "left" else -1); t["at"] = (np.array(l.interpolate(s).coords[0]) + n * t.pop("off")).round(2).tolist(); t["a"] = round(float(np.arctan2(n[1], n[0])), 3)
        things.append(t)
    routes = STRtree([r["geometry"] for r in seg if r["subtype"] == "road" and r["class"] in (*WAYS, "steps", "pedestrian") and r["geometry"].geom_type == "LineString"])
    room = {id(r["line"]): r["half"] for r in rows}; decks = {}; quays = boarded_quays()
    for r in rows:
        for a, b in r["boards"]:
            g = shapely.ops.substring(r["line"], a, b, normalized=True)
            if g.length > 2 and box.contains(g):
                gaps = openings(g, r["half"], r["line"], routes, room)
                line = np.round(shapely.get_coordinates(g), 2).tolist()
                things.append(dict(kind="bridge", line=line, half=r["half"], decks=deck_intervals(LineString(line), decks, quays), **({"gaps": gaps} if gaps else {})))
    for s in signs(rows):
        if box.contains(Point(s["at"])): things.append(dict(kind="sign", at=s["at"].round(2).tolist(), a=round(s["face"], 3), plates=[[n, round(a, 3)] for n, a in s["plates"]]))
    water = {name_of(r): r["geometry"] for r in layer("water") if name_of(r) and r["geometry"].geom_type == "Polygon"}; marsh = []
    for m in conf["marsh"]: marsh.append(dict({k: v for k, v in m.items() if k != "source"}, p=np.round(shapely.get_coordinates(water[m["lake"]].simplify(.4))[:-1], 1).reshape(-1).tolist()))
    met = ends(cut, seg); paved = paving(cut, seg); print("in the tiles:", len(paved), "pieces of paved ways beside trails,", tidy(cut, paved, json.loads((OUT / "city.json").read_text())["lakes"], things))
    names = sorted({r["name"] for r in cut if r["name"]}); pts = np.concatenate([r["p"] for r in cut]); size = write("trails.bin", dict(n=np.array([len(r["p"]) for r in cut], np.uint16), half=np.array([round(r["half"] * 100) for r in cut], np.uint8), kind=np.array([r["kind"] for r in cut], np.uint8), name=np.array([names.index(r["name"]) + 1 if r["name"] else 0 for r in cut], np.uint8), pts=np.round(pts * 10).astype(np.int32).reshape(-1), ends=np.round(met * 10).astype(np.int32).reshape(-1), pavedn=np.array([len(p) for p, _ in paved], np.uint16), pavedh=np.array([round(w * 50) for _, w in paved], np.uint8), paved=np.round(np.concatenate([p for p, _ in paved] or [np.zeros((0, 2))]) * 10).astype(np.int32).reshape(-1), walks=np.round(np.concatenate([shapely.get_coordinates(lines[w["id"]]) for w in walks]) * 10).astype(np.int32).reshape(-1)), dict(unit=.1, names=names, walks=walks, things=things, marsh=marsh))
    print(len(cut), "pieces of trail,", round(sum(LineString(r["p"]).length for r in cut) / 1000, 1), "km;", collections.Counter(t["kind"] for t in things), round(size / 1000), "KB")


if __name__ == "__main__": main()
