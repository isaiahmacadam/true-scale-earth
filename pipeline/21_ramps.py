# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Curb ramps: where a crossing, a track for bikes or the way to a garage meets a kerb, the kerb goes down to the road -> `ramp` in the tiles.

Where people and bikes cross comes from OpenStreetMap (through Overture), the kerb from the finished tiles. That there is a ramp at each of
these places is a rule, not a record: the city builds one at every crossing of its sidewalks, but some old corners still have none. Garage doors are those of
step 19, most of them guesses. Runs after step 20, may run
again, and takes about ten seconds. The game leaves out a ramp that has no pavement behind it, see `ramps` in src/city/tile.worker.js."""
import collections, importlib, math
import shapely
from shapely import STRtree
from shapely.geometry import LineString, Point
from tiles import *

EDGE, DEPTH = .9, 1.6                                    # metres of the sloping sides, and from the kerb to where the sidewalk is level again; as in src/city/ramps.js
WALK, TRACK, DRIVE = 75, 120, 230                        # half the width of the level part in cm: for people, for a track, for cars to a garage


def main():
    tiles = {(i, j): read(f"tiles/{i}_{j}.bin") for i, j, *_ in json.loads((OUT / "city.json").read_text())["tiles"]}; kerbs, home, things = [], [], []
    for k, (m, a) in tiles.items():
        o = 0
        for n in a["kerbn"].astype(int):
            if n > 1: kerbs.append(LineString(a["kerb"][o:o + 2 * n].reshape(-1, 2) / 50 + [m["x"], m["y"]])); home.append(k)
            o += 2 * n
        for q in ("oxy", "txy"): things.append(a[q].reshape(-1, 2) / 50 + [m["x"], m["y"]])
    tree = STRtree(kerbs); stand = STRtree(shapely.points(np.concatenate(things))); lines = [(s["geometry"], WALK) for s in layer("segment") if s["class"] == "footway" and s["subclass"] == "crosswalk"]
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
    out, count, passed = collections.defaultdict(list), collections.Counter(), {}
    for g, half in ways:
        c = np.asarray(g.coords)[:, :2]; a, b = c[0] - (c[1] - c[0]) / max(.01, math.dist(c[0], c[1])) * 1.5, c[-1] + (c[-1] - c[-2]) / max(.01, math.dist(c[-1], c[-2])) * 1.5; long = LineString([a, *c, b])
        for i in tree.query(long, "intersects"):
            line = kerbs[i]; m = tiles[home[i]][0]; hits = [h for h in shapely.get_parts(long.intersection(line)) if h.geom_type == "Point"]
            if half == DRIVE and hits: hits = [] if passed.get(id(g), 99) < 99 else [min(hits, key=long.project)]
            for hit in hits:
                at = line.project(hit); wide = half / 100 + EDGE; best = None
                for move in (0, .5, -.5, 1, -1, 1.5, -1.5) if half != TRACK else (0,):          # a little to the side where a post stands in the way
                    s = at + move
                    if not wide * .8 < s < line.length - wide * .8: continue
                    p, q, r = line.interpolate(s), line.interpolate(s - .6), line.interpolate(s + .6); t = np.array([r.x - q.x, r.y - q.y]) / max(.01, q.distance(r)); n = np.array([t[1], -t[0]])      # the sidewalk is on the right
                    x, y = p.x - m["x"], p.y - m["y"]; box_ = shapely.Polygon([(p.x + t[0] * u + n[0] * v, p.y + t[1] * u + n[1] * v) for u, v in ((-wide, -.2), (wide, -.2), (wide, DEPTH), (-wide, DEPTH))])
                    if min(x, y) < wide + .1 or max(x, y) > 399.9 - wide or len(stand.query(box_, "intersects")): continue
                    best = (x, y, math.atan2(n[1], n[0])); break
                if not best: count["no room"] += 1; continue
                if any(math.dist(best[:2], o[:2]) < wide + o[3] / 100 + EDGE for o in out[home[i]]): count["beside another"] += 1; continue
                out[home[i]].append((*best, half)); count[{WALK: "for people", TRACK: "for bikes", DRIVE: "for cars"}[half]] += 1; passed[id(g)] = 1 if half == DRIVE else 99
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
