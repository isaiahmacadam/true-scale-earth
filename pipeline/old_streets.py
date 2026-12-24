# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Measures the hand-described buildings of old streets (cities/<id>/models/*.json with a list `buildings`, see docs/OLD-STREETS.md).

    python3 pipeline/old_streets.py cities/vancouver/models/maple-tree-square.json [--say]

Write the map id `i` and the look `l` of each building by hand. This fills in what can be measured: outline `o`, heights `z`, the kind of
every wall `e`, lower parts `low` and roof storeys `up`. It needs the outlines and scans that steps 01 to 04 leave in the cache.
On a slope `on` names the street from which the floors are counted. What the hand knows better goes into `fix`: any of o, h (height above the street), z, e ({wall: kind}), low, up. It wins over the measurement.
"""
import json, math, sys
from pathlib import Path
import numpy as np, shapely
from shapely import STRtree
from shapely.geometry import LineString, Point, Polygon
from common import *

ROADS = ("primary", "secondary", "tertiary", "residential", "unclassified", "pedestrian", "living_street")
B = json.loads((CACHE / "buildings.json").read_text()); BY = {b["id"][:8]: b for b in B}
WHOLE = [shapely.union_all([Polygon(q["o"], q["i"]).buffer(.05, join_style="mitre") for q in b["prisms"]]).buffer(-.05, join_style="mitre") for b in B]; TREE = STRtree(WHOLE)
ROAD = [(r["geometry"], (r["names"] or {}).get("primary")) for r in layer("segment") if r["subtype"] == "road" and r["class"] in ROADS]; ROADT = STRtree([g for g, _ in ROAD])
SCAN = np.load(CACHE / "dsm_raw.npy", mmap_mode="r"); GROUND = np.load(CACHE / "ground.npy", mmap_mode="r")

biggest = lambda g: max(shapely.get_parts(g), key=lambda p: p.area)
ring = lambda g: [[round(x, 2), round(y, 2)] for x, y in list(shapely.geometry.polygon.orient(g).exterior.coords)[:-1]]
at = lambda x, y: float(SCAN[int((y + OY - Y0) * 2), int((x + OX - X0) * 2)])

def sidewalk(o, name, own):
    """The highest sidewalk before the walls that look at this street."""
    z = [float(GROUND[int(a[1] + (c[1] - a[1]) * t + ny + OY - Y0), int(a[0] + (c[0] - a[0]) * t + nx + OX - X0)]) for _, a, c, L, nx, ny in edges(o) if L > 2.5 and street(a, c, nx, ny, own) == name for t in (.05, .25, .5, .75, .95)]
    return max(z, default=None)

def edges(o):
    for k, a in enumerate(o):
        c = o[(k + 1) % len(o)]; L = math.dist(a, c); yield k, a, c, L, (c[1] - a[1]) / L, -(c[0] - a[0]) / L      # with the way out

def street(a, c, nx, ny, own="", reach=27):
    """The name of the street that a wall looks at, with no other building in between."""
    x, y = (a[0] + c[0]) / 2, (a[1] + c[1]) / 2; ray = LineString([(x + nx, y + ny), (x + nx * reach, y + ny * reach)]); start = Point(x, y)
    r = sorted((g.intersection(ray).distance(start), n) for g, n in (ROAD[j] for j in ROADT.query(ray, "intersects")) if n and "Alley" not in n and "Mews" not in n)
    wall = min((WHOLE[j].intersection(ray).distance(start) for j in TREE.query(ray, "intersects") if B[j]["id"][:8] != own), default=99); return next((n for d, n in r if d < wall), "")

def neighbours(x, y, own): return [j for j in TREE.query(Point(x, y), "intersects") if B[j]["id"][:8] != own]

def height(b, o):
    """How high the roof lies above the street, just behind the street fronts. Where trees hide it, the highest level that covers half of the building."""
    v = []
    for _, a, c, L, nx, ny in edges(o):
        if L < 2.5 or not street(a, c, nx, ny, b["id"][:8]): continue
        for t in np.arange(1.2, L - 1, .7): v += [at(a[0] + (c[0] - a[0]) * t / L - nx * d, a[1] + (c[1] - a[1]) * t / L - ny * d) for d in (1.8, 2.4, 3)]
    v = [q for q in v if q == q]; scan = float(np.median(v)) if v else 0; levels = [(q["z"][1], Polygon(q["o"], q["i"]).area) for q in b["prisms"]]; most = max(a for _, a in levels)
    top = scan if any(abs(z - scan) < 1.6 for z, _ in levels) else max(z for z, a in levels if a > .5 * most); return round(top - b["front"], 1)

def measure(rec, tops):
    b = BY[rec["i"][:8]]; fix = rec.get("fix", {}); pr = [(Polygon(q["o"], q["i"]).buffer(0), q["z"]) for q in b["prisms"]]; P = Polygon(biggest(WHOLE[B.index(b)]).exterior)
    if "o" in fix: P = Polygon(fix["o"])
    h = fix.get("h", height(b, ring(P.simplify(.45)))); top = b["front"] + h; low = []; way = [(LineString([a, c])) for _, a, c, L, nx, ny in edges(ring(P.simplify(.45))) if street(a, c, nx, ny, b["id"][:8])]
    if b["src"] == "lidar" and any(z[1] > top - 3 for _, z in pr) and "o" not in fix:
        hi = shapely.union_all([p for p, z in pr if z[1] > top - 3])
        for g in shapely.get_parts(P.difference(hi.buffer(1.2, join_style="mitre")).buffer(-1).buffer(1, join_style="mitre")):
            if g.area > 45 and all(g.distance(w) > 1.5 for w in way): low.append((g.simplify(.4), max([z[1] for p, z in pr if z[1] <= top - 3 and p.intersects(g)] or [top])))
        if low:
            M = biggest(P.difference(shapely.union_all([g.buffer(.02, join_style="mitre") for g, _ in low])).buffer(-.6, join_style="mitre").buffer(.6, join_style="mitre"))
            if M.area > .4 * P.area: P = Polygon(M.exterior)
            else: low = []
    P = shapely.geometry.polygon.orient(P if "o" in fix else P.simplify(.45)); o = ring(P); up = []
    for p, z in pr:
        if z[1] > top + 1.6:
            for g in shapely.get_parts(p.intersection(P.buffer(-.8))):
                if g.geom_type == "Polygon" and g.area > 14: up.append([ring(g.simplify(.6)), round(max(z[0], top), 2), round(z[1], 2)])
    e, say = [], []
    for k, a, c, L, nx, ny in edges(o):
        m, hit = max(3, int(L)), []
        for t in range(m):
            t = (t + .5) / m; x, y = a[0] + (c[0] - a[0]) * t + nx, a[1] + (c[1] - a[1]) * t + ny
            hit.append(min([tops.get(B[j]["id"][:8]) or B[j]["prisms"][0]["z"][1] for j in neighbours(x, y, rec["i"][:8])] + [z for g, z in low if g.buffer(.3).contains(Point(x, y))], default=None))
        f = sum(q is not None for q in hit) / m; s = "" if f > .3 else street(a, c, nx, ny)
        e.append(round(min(q for q in hit if q is not None) - .6, 1) if f > .8 else "q" if f > .3 else "f" if s else "r"); say.append(f"{k}:{L:.0f}{'!' + s[:9] if s else ''}={e[-1]}")
    for k, v in fix.get("e", {}).items(): e[int(k)] = v
    # which sides of the lower parts stand free, so that they get windows and doors too
    def free(g):
        q = ring(shapely.geometry.polygon.orient(g)); return [q, [k for k, a, c, L, nx, ny in edges(q) if L > 3 and not any(neighbours(a[0] + (c[0] - a[0]) * t + nx, a[1] + (c[1] - a[1]) * t + ny, "") for t in (.25, .5, .75))]]
    front = (sidewalk(o, rec["on"], b["id"][:8]) if "on" in rec else None) or b["front"]
    out = dict(i=rec["i"][:8], o=o, z=fix.get("z", [round(min(b["base"], front), 2), round(front, 2), round(top, 2)]), e=e); up, low = fix.get("up", up), fix.get("low", [[q, round(z, 2), k] if k else [q, round(z, 2)] for (q, k), z in ((free(g), z) for g, z in low)])
    if up: out["up"] = up
    if low: out["low"] = low
    return out, f"{rec['i'][:8]} h {h:.1f} ({b['src']}) {' '.join(say)} | up {[round(u[2] - top, 1) for u in up]} low {[round(l[1] - b['front'], 1) for l in low]} parts {[(round(p.area), round(z[1] - b['front'], 1)) for p, z in pr][:6]}"

def fill(path, say=False):
    d = json.loads(Path(path).read_text()); tops = {r["i"][:8]: BY[r["i"][:8]]["front"] + r.get("fix", {}).get("h", height(BY[r["i"][:8]], ring(Polygon(biggest(WHOLE[B.index(BY[r["i"][:8]])]).exterior).simplify(.45)))) for r in d["buildings"] if "i" in r}
    for r in d["buildings"]:
        if "i" not in r: continue      # drawn by hand from start to end
        m, line = measure(r, tops)
        for k in ("o", "z", "e", "up", "low"): r.pop(k, None)
        r.update(m); say and print(line)
    Path(path).write_text(json.dumps(d, separators=(",", ":"), ensure_ascii=False))

if __name__ == "__main__":
    for p in [a for a in sys.argv[1:] if a[0] != "-"]: fill(p, "--say" in sys.argv)
