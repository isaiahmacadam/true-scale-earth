# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Curb ramps: where a crossing, a track for bikes or the way to a garage meets a kerb, the kerb goes down to the road -> `ramp` in the tiles.

Crossings come from OpenStreetMap (through Overture) or are estimated from paths meeting streets. Kerbs come from the finished tiles. That there is a ramp at each of
these places is a rule, not a record: the city builds one at every crossing of its sidewalks, but some old corners still have none. Garage doors are those of
step 19, most of them guesses. Runs after step 20, may run
again, and takes about ten seconds. The renderer and the rider use the same slope in src/city/ramps.js."""
import collections, importlib, math
import shapely
from shapely import STRtree
from shapely.geometry import LineString, Point
from tiles import *
from crossings import sections

EDGE, DEPTH = .9, 1.6                                    # metres of the sloping sides, and from the kerb to where the sidewalk is level again; as in src/city/ramps.js
WALK, TRACK, DRIVE = 75, 120, 230                        # half the width of the level part in cm: for people, for a track, for cars to a garage


def walk_ramps(segments):
    """A ground crossing needs a landing even where the walk has no paint."""
    return [(p.line, WALK) for s in segments if s["class"] == "footway"
            for p in sections(s) if p.level == "ground" and p.role == "crosswalk"]


def path_crossings(segments, tree):
    """Estimate a pair of ramps where a through path shares a ground node with a street.
    A street can end at that node. Follow the path across its rounded end, never extend it to find a kerb."""
    nodes = set()
    for s in segments:
        if s["class"] in HEADED:
            for kind, a, b in levels(s):
                if kind != "ground": continue
                for c in s.get("connectors") or []:
                    # A shared street can end flush with a path. Its generated kerb alone is no evidence.
                    if s["class"] == "living_street" and c["at"] in (0, 1): continue
                    if a <= c["at"] <= b: nodes.add(c["connector_id"])
    for s in segments:
        if s["class"] not in ("path", "footway", "pedestrian"): continue
        joins = [c["at"] for c in s.get("connectors") or [] if 0 < c["at"] < 1 and c["connector_id"] in nodes]
        if not joins: continue
        for p in sections(s):
            if p.level != "ground" or p.role is not None: continue
            inside = [t for t in joins if p.start < t < p.end]
            if not inside: continue
            g = p.line; length = s["geometry"].length
            hits = sorted((g.project(h), int(i), h) for i in tree.query(g, "intersects")
                          for h in shapely.get_parts(g.intersection(tree.geometries[i])) if h.geom_type == "Point")
            for left, right in zip(hits, hits[1:]):
                a, b = left[0], right[0]
                if not any(a < (t - p.start) * length < b for t in inside): continue
                # As in step 20, a turn around a corner is not a crossing.
                if a < DEPTH or g.length - b < DEPTH or b - a > 45 or left[2].distance(right[2]) < .85 * (b - a): continue
                def overlaps(rule):
                    lo, hi = rule["between"] or (0, 1)
                    return lo < p.start + (b + DEPTH) / length and hi > p.start + (a - DEPTH) / length
                # Conflicting labels also have no resolved role. Only infer on an unlabelled stretch.
                if any(overlaps(r) for r in s.get("subclass_rules") or []): continue
                if any(overlaps(f) and "is_under_construction" in (f["values"] or []) for f in s["road_flags"] or []): continue
                denied = [(r["when"] or {}).get("mode") for r in s.get("access_restrictions") or [] if r["access_type"] == "denied" and overlaps(r)]
                if any(not modes or "foot" in modes for modes in denied): continue
                half = TRACK if s["class"] == "path" and not any("bicycle" in modes for modes in denied) else WALK
                if left[2].distance(right[2]) >= 2 * (half / 100 + EDGE): yield half, (left, right)


def entrances(segments, tree):
    """A designated bike route can meet the street on a service or pedestrian
    way. Also keep mapped, full-width paved alleys open for vehicles. Estimate
    a landing at the first curb from a shared ground node, never across it."""
    nodes = set()
    for s in segments:
        if s["class"] not in HEADED or s["class"] == "living_street": continue
        for kind, a, b in levels(s):
            if kind == "ground":
                nodes.update(c["connector_id"] for c in s.get("connectors") or [] if a <= c["at"] <= b)
    for s in segments:
        if s["class"] not in ("service", "pedestrian"): continue
        rules = s.get("access_restrictions") or []
        def modes(r): return (r.get("when") or {}).get("mode") or []
        def whole(r): return tuple(r.get("between") or (0, 1)) == (0, 1)
        designated = any(whole(r) and r["access_type"] == "designated" and "bicycle" in modes(r) for r in rules)
        alley = (s["class"] == "service" and s.get("subclass") == "alley"
                 and any(whole(r) and (r["value"] or 0) >= 2 * DRIVE / 100 for r in s.get("width_rules") or [])
                 and any(whole(r) and r["value"] in ("paved", "asphalt", "concrete", "paving_stones") for r in s.get("road_surface") or []))
        if not designated and not alley: continue
        users = {"bicycle", "vehicle"} if designated else {"motor_vehicle", "motorcar", "vehicle"}
        if any(r["access_type"] == "denied" and (not modes(r) or users.intersection(modes(r))) for r in rules): continue
        if any("is_under_construction" in (flag["values"] or []) for flag in s["road_flags"] or []): continue
        for c in s.get("connectors") or []:
            if c["at"] not in (0, 1) or c["connector_id"] not in nodes: continue
            for p in sections(s):
                if p.level != "ground" or c["at"] not in (p.start, p.end): continue
                g = p.line.reverse() if c["at"] else p.line
                hits = [(g.project(h), int(i), h) for i in tree.query(g, "intersects")
                        for h in shapely.get_parts(g.intersection(tree.geometries[i])) if h.geom_type == "Point"]
                if not hits: continue
                at, i, h = min(hits, key=lambda hit: hit[0])
                # The junction can be no further away than a street half-width.
                if .5 < at <= 8.5 and at + DEPTH <= g.length:
                    yield i, h, g.interpolate(at + DEPTH), TRACK if designated else DRIVE


def entrance_site(line, hit, after, half, m, stand, placed):
    best = landing(line, hit, half, m, stand, (0,))
    if not best or crowded(best, half, placed): return None
    if (after.x - hit.x) * math.cos(best[2]) + (after.y - hit.y) * math.sin(best[2]) < .55 * DEPTH: return None
    return (*best, half)


def joined(lines):
    """A cut in the file is not an end of the curb. Join only unique,
    touching continuations within a tile, keeping the sidewalk on the right."""
    if len(lines) < 2: return lines
    return list(shapely.get_parts(shapely.line_merge(shapely.MultiLineString(lines), directed=True)))


def landing(line, hit, half, m, stand, moves):
    at = line.project(hit); wide = half / 100 + EDGE
    for move in moves:          # a little to the side where a post stands in the way
        s = at + move
        if not wide * .8 < s < line.length - wide * .8: continue
        p, q, r = line.interpolate(s), line.interpolate(s - .6), line.interpolate(s + .6); t = np.array([r.x - q.x, r.y - q.y]) / max(.01, q.distance(r)); n = np.array([t[1], -t[0]])      # the sidewalk is on the right
        x, y = p.x - m["x"], p.y - m["y"]; box_ = shapely.Polygon([(p.x + t[0] * u + n[0] * v, p.y + t[1] * u + n[1] * v) for u, v in ((-wide, -.2), (wide, -.2), (wide, DEPTH), (-wide, DEPTH))])
        if min(x, y) < wide + .1 or max(x, y) > 399.9 - wide or len(stand.query(box_, "intersects")): continue
        return x, y, math.atan2(n[1], n[0])


def crowded(best, half, placed):
    wide = half / 100 + EDGE
    return any(math.dist(best[:2], o[:2]) < wide + o[3] / 100 + EDGE for o in placed)


def beside_crossing(line, hit, best, m, placed):
    """Adjacent cycle and walking crossings can share their sloping sides.
    The level parts must be separate on the same curb, facing the same way.
    The renderer and the wheels use the lower of the two slopes (ramps.js)."""
    at = line.project(hit)
    for x, y, angle, half in placed:
        distance = math.dist(best[:2], (x, y))
        width = (TRACK + half) / 100
        if distance >= width + 2 * EDGE: continue
        if half not in (WALK, TRACK) or distance < width or math.cos(best[2] - angle) < .85: return False
        other = Point(x + m["x"], y + m["y"])
        if line.distance(other) > .02 or abs(line.project(other) - at) > distance + .15: return False
    return True


def path_sites(half, pair, kerbs, home, tiles, stand, out):
    """Both ramps must face away from the street and land on the path. Existing ramps take priority."""
    sites = []
    for (_, i, hit), (_, _, other) in (pair, pair[::-1]):
        key = home[i]
        best = landing(kerbs[i], hit, half, tiles[key][0], stand, (0,))
        if not best or crowded(best, half, out[key]): return []
        h = best[2]
        # Use the same minimum crossing angle as crossings.painted, here against each kerb.
        if (hit.x - other.x) * math.cos(h) + (hit.y - other.y) * math.sin(h) < .55 * hit.distance(other): return []
        sites.append((key, (*best, half)))
    return sites


def retry_tracks(missing, kerbs, home, tiles, stand, out):
    """Keep the regular crossings, driveways and pairs in their original
    order. A longer curb or a shared flare may only fill an empty spot."""
    pieces = collections.defaultdict(list)
    for k, line in zip(home, kerbs): pieces[k].append(line)
    trees = {}
    for i, hit in missing:
        k = home[i]; m = tiles[k][0]
        if k not in trees: trees[k] = STRtree(joined(pieces[k]))
        tree = trees[k]
        for j in tree.query(hit, "dwithin", 1e-6):
            line = tree.geometries[j]
            if not line.covers(kerbs[i]): continue
            best = landing(line, hit, TRACK, m, stand, (0,))
            if best and beside_crossing(line, hit, best, m, out[k]):
                out[k].append((*best, TRACK))
            break


def main():
    tiles = {(i, j): read(f"tiles/{i}_{j}.bin") for i, j, *_ in json.loads((OUT / "city.json").read_text())["tiles"]}; kerbs, home, things = [], [], []
    for k, (m, a) in tiles.items():
        o = 0
        for n in a["kerbn"].astype(int):
            if n > 1: kerbs.append(LineString(a["kerb"][o:o + 2 * n].reshape(-1, 2) / 50 + [m["x"], m["y"]])); home.append(k)
            o += 2 * n
        for q in ("oxy", "txy"): things.append(a[q].reshape(-1, 2) / 50 + [m["x"], m["y"]])
    tree = STRtree(kerbs); stand = STRtree(shapely.points(np.concatenate(things)))
    segments = layer("segment"); lines = walk_ramps(segments); pairs = list(path_crossings(segments, tree)); entries = list(entrances(segments, tree)); del segments
    lines += [(g, TRACK) for g, _, deck, _ in importlib.import_module("20_bikeways").tracks() if not deck]
    # where a track crosses a road the green paint of step 20 says exactly where
    for m, a in tiles.values():
        o = 0; green = []
        for n, k in zip(a["markn"].astype(int), a["markk"]):
            if k & 63 == 35: green.append((LineString(a["mark"][o:o + 2 * n].reshape(-1, 2) / 50 + [m["x"], m["y"]]), TRACK))
            o += 2 * n
        lines = green + lines
    # cars cross the sidewalk to every garage door that step 19 put on a street
    kinds = read("shops.bin")[0]["types"]
    for f in sorted((OUT / "shops").glob("*.bin")):
        m, a = read(f"shops/{f.name}")
        for t, w in zip(a["rec"].reshape(-1, 8)[:, 0], a["wall"].reshape(-1, 4) * m["step"]):
            if t < len(kinds) and kinds[t] == "garage": d = (w[2:] - w[:2]) / math.dist(w[2:], w[:2]); c = (w[:2] + w[2:]) / 2; o = np.array([d[1], -d[0]]); lines.append((LineString([c + o * 1.6, c + o * 14]), DRIVE))
    ways = [(q, w) for g, w in lines for q in shapely.get_parts(g) if q.geom_type == "LineString" and q.length > 1]
    out, count, passed, missing = collections.defaultdict(list), collections.Counter(), {}, []
    for g, half in ways:
        c = np.asarray(g.coords)[:, :2]; a, b = c[0] - (c[1] - c[0]) / max(.01, math.dist(c[0], c[1])) * 1.5, c[-1] + (c[-1] - c[-2]) / max(.01, math.dist(c[-1], c[-2])) * 1.5; long = LineString([a, *c, b])
        for i in tree.query(long, "intersects"):
            line = kerbs[i]; m = tiles[home[i]][0]; hits = [h for h in shapely.get_parts(long.intersection(line)) if h.geom_type == "Point"]
            if half == DRIVE and hits: hits = [] if passed.get(id(g), 99) < 99 else [min(hits, key=long.project)]
            for hit in hits:
                moves = (0, .5, -.5, 1, -1, 1.5, -1.5) if half != TRACK else (0,)
                best = landing(line, hit, half, m, stand, moves)
                if not best or crowded(best, half, out[home[i]]):
                    if half == TRACK: missing.append((i, hit))
                    count["beside another" if best else "no room"] += 1; continue
                out[home[i]].append((*best, half)); count[{WALK: "for people", TRACK: "for bikes", DRIVE: "for cars"}[half]] += 1; passed[id(g)] = 1 if half == DRIVE else 99
    for half, pair in pairs:
        sites = path_sites(half, pair, kerbs, home, tiles, stand, out)
        if sites:
            for key, site in sites: out[key].append(site)
            count["path crossings"] += 1
    before = sum(map(len, out.values()))
    retry_tracks(missing, kerbs, home, tiles, stand, out)
    count["extra cycle ramps"] = sum(map(len, out.values())) - before
    for i, hit, after, half in entries:
        key = home[i]
        site = entrance_site(kerbs[i], hit, after, half, tiles[key][0], stand, out[key])
        if site:
            out[key].append(site)
            count["street entrances"] += 1
    gave = 0
    for k, (m, a) in tiles.items():
        l = out[k]; a = {q: v for q, v in a.items() if q != "ramp"}
        # nobody parks before a garage door
        cars = a["cxy"].reshape(-1, 2) / 50; stay = np.ones(len(cars), bool)
        for x, y, h, w in l:
            if w == DRIVE: d = cars - [x, y]; stay &= ~((np.abs(d @ [-math.sin(h), math.cos(h)]) < w / 100 + 2.4) & (np.abs(d @ [math.cos(h), math.sin(h)]) < 3.4))
        gave += int((~stay).sum()); a["cxy"], a["ca"], a["cs"] = a["cxy"][np.repeat(stay, 2)], a["ca"][stay], a["cs"][stay]
        if l: a["ramp"] = np.array([[round(x * 50), round(y * 50), round(h / math.pi * 18000), w] for x, y, h, w in l], np.int16).reshape(-1)
        write(f"tiles/{k[0]}_{k[1]}.bin", a, m)
    print("curb ramps:", dict(count), "| parked cars that gave way to a garage:", gave)


if __name__ == "__main__": main()
