# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Step 18: sports courts, fields and playgrounds. Reads the mapped outlines (Overture land use: OpenStreetMap contributors, ODbL)
and writes parks.json: what is played there, where it lies and how it is turned. src/world/parks.js draws the lines, nets, hoops,
goals, backstops, fences and play equipment. Outlines and sports are data. Where a diamond's home plate lies is read from its shape,
and fences, gates, goals and what stands on a playground are guesses made by rules.

Runs after 05 (ground.pkl) and 04 (buildings.json), in about ten seconds."""
import collections, math, pickle
import shapely
from shapely.geometry import LineString, Point, Polygon, box
from common import *

COURT = dict(tennis=(23.77, 10.97, 3.6, 1.9), pickleball=(13.41, 6.1, 1.6, .8), basketball=None)      # length, width, and the paved margin behind and beside
KIND = dict(tennis="tennis", pickleball="pickleball", basketball="basketball", soccer="soccer", mini_soccer="soccer", rugby="rugby", rugby_union="rugby", baseball="ball", softball="ball", cricket="cricket", field_hockey="hockey", bowls="bowls", multi="basketball", four_square=None, chess=None)
r1 = lambda v: round(float(v), 2)


def turned(g):
    """The smallest rectangle around a shape: middle, direction of its length, length and width."""
    c = list(shapely.minimum_rotated_rectangle(g).exterior.coords); a, b = math.dist(c[0], c[1]), math.dist(c[1], c[2]); (p, q), L, W = ((c[0], c[1]), a, b) if a >= b else ((c[1], c[2]), b, a)
    m = g.minimum_rotated_rectangle.centroid; return m.x, m.y, math.atan2(q[1] - p[1], q[0] - p[0]) % math.pi, L, W


def home(g):
    """The corner where the batter stands: the sharpest corner of the outline that has two long straight sides."""
    s = g.simplify(2.5).exterior.coords[:-1]; n = len(s); best = None
    for i, p in enumerate(s):
        u, v = s[i - 1], s[(i + 1) % n]; a, b = math.dist(p, u), math.dist(p, v)
        if min(a, b) < 18: continue
        t = math.degrees(math.acos(max(-1, min(1, ((u[0] - p[0]) * (v[0] - p[0]) + (u[1] - p[1]) * (v[1] - p[1])) / a / b))))
        if 60 < t < 115 and (best is None or min(a, b) - abs(t - 90) > best[0]): best = (min(a, b) - abs(t - 90), p, math.atan2((u[1] - p[1]) / a + (v[1] - p[1]) / b, (u[0] - p[0]) / a + (v[0] - p[0]) / b))
    return best and (*best[1], best[2])


def main():
    G = pickle.load(open(CACHE / "ground.pkl", "rb")); F = G["final"]; ways = shapely.union_all([F[k] for k in ("road", "alley", "bike", "sidewalk", "path") if k in F]); solid = shapely.union_all([F["road"], F["alley"]]); core = box(X0 - OX + 5, Y0 - OY + 5, X1 - OX - 5, Y1 - OY - 5)
    houses = [Polygon(p["o"]) for b in json.load(open(CACHE / "buildings.json")) for p in b["prisms"] if len(p["o"]) > 3]; tree = shapely.STRtree(houses); shapely.prepare(ways)
    use = [r for r in layer("land_use") if r["geometry"].geom_type == "Polygon" and core.contains(r["geometry"])]
    fields, count, courts = [], collections.Counter(), []; out = lambda g: [r1(v) for p in g.simplify(.15).exterior.coords[:-1] for v in p]
    free = lambda g: not any(houses[k].intersection(g).area > .12 * g.area for k in tree.query(g)) and solid.intersection(g).area < .05 * g.area
    for r in use:
        g, tags = r["geometry"], dict(r["source_tags"] or []); name = (r["names"] or {}).get("primary") if r["names"] else None
        if r["class"] == "playground":                         # some outlines were drawn a little into the house, the street or the plaza beside them
            near = [houses[k].buffer(.4) for k in tree.query(g)] + [w.intersection(g.buffer(1)).buffer(.4) for w in (solid, F["plaza"])]; rest = max(shapely.get_parts(g.difference(shapely.union_all(near)).buffer(-.6).buffer(.6)), key=lambda p: p.area, default=None)
            if rest is not None and 25 < rest.area < 2500 and rest.area > .6 * g.area and not len(rest.interiors): fields.append(dict(k="play", o=out(rest), s=tags.get("surface") or "")); count["play"] += 1
            continue
        if r["class"] != "pitch" or not free(g): continue
        for sport in (tags.get("sport") or "").split(";"):
            k = KIND.get(sport)
            if not k or (k == "tennis" and not 150 < g.area < 900) or (k == "basketball" and not 60 < g.area < 900) or (k == "ball" and g.area < 900): continue
            x, y, a, L, W = turned(g); f = dict(k=k, x=r1(x), y=r1(y), a=round(a, 4), l=r1(L), w=r1(W)); real = COURT.get(k)
            if k == "ball":
                h = home(g)
                if not h: continue
                f.update(x=r1(h[0]), y=r1(h[1]), a=round(h[2], 4), l=r1(max(math.dist(h[:2], p) for p in g.exterior.coords)))
            if k in ("tennis", "pickleball"):
                if g.area > 1.9 * real[0] * real[1] or L < .55 * real[0]:                          # one outline around several courts: side by side along its length
                    a2 = a + math.pi / 2; n = max(1, round(L / (real[1] + 2 * real[3] + .4)))
                    if W < real[0] * .95: continue
                    for i in range(n): d = (i + .5) / n * L - L / 2; courts.append(dict(k=k, x=r1(x + math.cos(a) * d), y=r1(y + math.sin(a) * d), a=round(a2 % math.pi, 4), l=real[0], w=real[1]))
                    continue
                f.update(l=min(real[0], L + .4), w=min(real[1], W + .3)); courts.append(f); continue
            if k in ("soccer", "hockey", "rugby") and tags.get("surface") == "artificial_turf": f["s"] = "turf"
            if tags.get("lit") == "yes": f["lit"] = 1
            fields.append(f); count[k] += 1
    # courts that lie together share one fence
    seen = []; courts = [c for c in courts if not any(math.dist((c["x"], c["y"]), s) < 3 for s in seen) and not seen.append((c["x"], c["y"]))]; pave = []
    for c in courts: e, s = COURT[c["k"]][2:]; u = (math.cos(c["a"]), math.sin(c["a"])); h, v = c["l"] / 2 + e, c["w"] / 2 + s; pave.append(Polygon([(c["x"] + u[0] * p * h - u[1] * q * v, c["y"] + u[1] * p * h + u[0] * q * v) for p, q in ((1, 1), (1, -1), (-1, -1), (-1, 1))]))
    groups = shapely.get_parts(shapely.union_all([p.buffer(1.6, join_style="mitre") for p in pave])) if pave else []
    for g in groups:
        inside = [c for c, p in zip(courts, pave) if g.contains(Point(c["x"], c["y"]))]; ring = g.buffer(-1.6, join_style="mitre").minimum_rotated_rectangle; group = dict(k="courts", c=[[c["k"][0], c["x"], c["y"], c["a"], c["l"], c["w"]] for c in inside]); count["courts"] += len(inside); q = list(ring.exterior.coords)[:4]
        full = sum(p.area for c, p in zip(courts, pave) if g.contains(Point(c["x"], c["y"]))) > .72 * ring.area and not ring.buffer(.3).intersects(solid) and not any(houses[k].intersects(ring) for k in tree.query(ring))
        group["f"] = [r1(v) for p in q for v in p] if full else []; count["fenced"] += bool(group["f"]); fields.append(group)
    # the backstop of a diamond must not close a path: where the outline starts right beside one, home plate moves into the field
    for f in fields:
        if f["k"] != "ball": continue
        c, s = math.cos(f["a"]), math.sin(f["a"]); stop = lambda d: LineString([(f["x"] + c * (u + d) - s * v, f["y"] + s * (u + d) + c * v) for u, v in ((-1.5, -7.5), (-5.5, -3), (-5.5, 3), (-1.5, 7.5))]).buffer(.6)
        d = next((d for d in (0, 2, 4, 6, 8, 10) if not ways.intersects(stop(d)) and not len(tree.query(stop(d), "intersects"))), None); f["n"] = int(d is None)
        if d: f.update(x=r1(f["x"] + c * d), y=r1(f["y"] + s * d), l=r1(f["l"] - d))
    # what a landmark model has put on a playground itself: x, y, radius, and the surface if it is known
    for x, y, r, *s in json.loads((ROOT / "cities" / CITY / "landmarks.json").read_text()).get("_models", {}).get("play", []):
        for f in fields:
            if f["k"] == "play" and Polygon(list(zip(f["o"][::2], f["o"][1::2]))).contains(Point(x, y)): f["t"] = f.get("t", []) + [x, y, r]; f["s"] = s[0] if s else f["s"]
    fields.sort(key=lambda f: (f["k"], f.get("x", 0), str(f))); file = OUT / "parks.json"; file.write_text(json.dumps({"source": "Outlines and sports: OpenStreetMap contributors through Overture Maps, ODbL. Fences, goals and play equipment are guesses made by rules.", "fields": fields}, separators=(",", ":")))
    print(dict(count), file.stat().st_size, "bytes")


if __name__ == "__main__": main()
