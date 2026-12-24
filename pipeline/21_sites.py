# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Step 21: building sites. Where the City's permits say that something new is going up and nothing stands there, this writes
sites.json: the fence, how many storeys it will have, how far it is, and whether a crane stands there. src/world/sites.js builds it.

Known: the lot, the day of the permit, the storeys (open_data "permits", see permits.py). A guess, made by rules: how far the work is
(from the time since the permit, permits.months()), the outline of the new building inside its lot, the gate and the crane.
An empty lot without a permit stays what the ground step made of it: grass, gravel or asphalt. A city without a list of permits gets
no file, and the game leaves this out.

Runs after 04 (buildings.json) and 05 (ground.pkl), in about ten seconds."""
import collections, math, pickle
import pyarrow.parquet as pq, shapely
from shapely import affinity
from shapely.geometry import LineString, Point, Polygon
import permits
from common import *
from open_data import DATA, DIR, city_layer

r1 = lambda v: round(float(v), 2)
ALONE = 1.6                                         # so many times the usual building time after the permit, no site is left, whatever the list says
CRANE = 6                                           # storeys from which a tower crane is worth it


def largest(g): return max((p for p in shapely.get_parts(g) if p.geom_type == "Polygon"), key=lambda p: p.area, default=None)


def turned(g):
    """The smallest rectangle around a shape: direction of its longer side, length and width."""
    c = list(shapely.minimum_rotated_rectangle(g).exterior.coords); a, b = math.dist(c[0], c[1]), math.dist(c[1], c[2]); (p, q), L, W = ((c[0], c[1]), a, b) if a >= b else ((c[1], c[2]), b, a)
    return math.atan2(q[1] - p[1], q[0] - p[0]), L, W


def fit(room, a, l, w):
    """A rectangle in that direction, at most l by w, as large as there is room for: x, y, direction, length, width, or None."""
    if room is None or room.is_empty: return None
    spots = [room.centroid, shapely.maximum_inscribed_circle(room).interpolate(0)]; best = None
    for p in spots:
        for k in range(24):
            f = .94 ** k; L, W = max(5, l * f), max(5, w * f); r = affinity.translate(affinity.rotate(shapely.box(-L / 2, -W / 2, L / 2, W / 2), a, origin=(0, 0), use_radians=True), p.x, p.y)
            if room.contains(r):
                if best is None or L * W > best[3] * best[4]: best = [r1(p.x), r1(p.y), round(a, 4), r1(L), r1(W)]
                break
    return best


def main():
    file = OUT / "sites.json"
    if not {"permits", "parcels"} <= set(DATA.get("sets", {})): file.unlink(missing_ok=True); return
    built = collections.defaultdict(int)
    for r in pq.read_table(DIR / "taxes.parquet", columns=["land_coordinate", "year_built"]).to_pylist(): built[r["land_coordinate"]] = max(built[r["land_coordinate"]], int(r["year_built"] or 0))
    rows = city_layer("permits"); lots = [q for q in city_layer("parcels") if q["g"].geom_type in ("Polygon", "MultiPolygon")]; shapes = [q["g"].buffer(0) for q in lots]; tree = shapely.STRtree(shapes); today = max(permits.day(r["issuedate"]) for r in rows)
    spots = {permits.place(q["civic_number"], q["std_street"]): q["g"] for q in city_layer("addresses") if q["civic_number"] and q["std_street"]}
    said = permits.read(rows, shapes, spots); B = json.load(open(CACHE / "buildings.json")); houses = [Polygon(p["o"]).buffer(0) for b in B for p in b["prisms"] if len(p["o"]) > 3]; stand = shapely.STRtree(houses)
    F = pickle.load(open(CACHE / "ground.pkl", "rb"))["final"]; ways = shapely.union_all([F[k] for k in ("road", "alley", "bike", "sidewalk", "path") if k in F]); shapely.prepare(ways); core = shapely.box(X0 - OX + 5, Y0 - OY + 5, X1 - OX - 5, Y1 - OY - 5)
    roads = [s["geometry"] for s in layer("segment") if s["class"] in ("residential", "tertiary", "secondary", "primary", "unclassified", "living_street", "trunk") and s["geometry"].geom_type == "LineString"]; street = shapely.STRtree(roads)
    marked = shapely.STRtree([q["geometry"] for q in layer("land_use") if q["class"] == "construction"])      # the open map calls it a building site
    empty = lambda s: sum(houses[i].intersection(s).area for i in stand.query(s, "intersects")) < .15 * s.area
    down = {k for k, q in said.items() if any((today - d[0]).days > permits.WAIT for d in q["down"])}; near = lambda g: [int(i) for i in tree.query(g.buffer(1.5), "intersects")]
    known = json.loads((ROOT / "cities" / CITY / "heights.json").read_text()) if (ROOT / "cities" / CITY / "heights.json").exists() else {}; topped = {}
    for q in known.get("topped", []):
        for i in tree.query(spots[permits.place(*q["address"])], "intersects") if permits.place(*q["address"]) in spots else []: topped[int(i)] = permits.day(q["date"])
    out, count = [], collections.Counter()
    for k, q in said.items():
        up = max((u for u in q["up"] if u[1]), key=lambda u: u[1], default=None); home = max(q["homes"], default=None)
        if up is None and home is None or built[lots[k]["tax_coord"]] >= permits.SCAN or not core.contains(shapes[k]) or not empty(shapes[k]): continue
        day, n, office = up if up and (up[1] > 3 or home is None) else (home, up[1] if up else 2, False)
        site = len(marked.query(shapes[k].centroid, "within")) > 0
        if k not in down and not site: count["nothing says that the work has begun"] += 1; continue
        begun = max([day] + [d[0] for d in q["down"]]); part = (today - begun).days / 30.4 / permits.months(n)
        if k in topped: part = max(.82, .82 + .18 * (today - topped[k]).days / 30.4 / (.25 * permits.months(n)))         # somebody has published the day when the highest floor was reached
        if part > ALONE and not site: count["finished long ago, no outline"] += 1; continue
        # a large building takes in the empty lots beside it that were cleared for it and have no permit of their own
        land = shapes[k]
        if n >= 5: land = shapely.union_all([land] + [shapes[i].buffer(.6) for i in near(land) if i != k and i in down and not said[i]["up"] and not said[i]["homes"] and empty(shapes[i])])
        blocked = [houses[i].buffer(.7) for i in stand.query(land, "intersects")]; free = largest(land.difference(shapely.union_all(blocked + [ways.intersection(land.buffer(2)).buffer(.15)])).buffer(-.8).buffer(.5, join_style="mitre"))
        if free is None or free.area < 110: count["no room"] += 1; continue
        ring = shapely.orient_polygons(Polygon(free.simplify(.4).exterior)); a, L, W = turned(ring); room = ring.buffer(-1.6 if n > 3 else -1.2)
        # a tower stands on a base of some storeys. Up to twelve the building fills most of its lot
        tower = n > 12; plate = (30, 26) if tower and not office else (42, 32) if tower else (L - 3, W - 3) if n > 3 else (min(L - 3, 14), min(W * .7, 9.5))
        main_ = fit(room, a, min(plate[0], L - 3), min(plate[1], W - 3))
        if main_ is None: count["no room"] += 1; continue
        base = fit(room, a, L - 3, W - 3) if tower else None
        # the gate: on the side that faces the nearest street
        c = list(ring.exterior.coords); best = None
        for p, r in zip(c, c[1:]):
            d = math.dist(p, r)
            if d < 7: continue
            m = Point((p[0] + r[0]) / 2, (p[1] + r[1]) / 2); i = street.query_nearest(m); far = roads[int(i[0])].distance(m) - min(d, 30) * .1
            if best is None or far < best[0]: best = (far, m, math.atan2(r[1] - p[1], r[0] - p[0]))
        gate = [r1(best[1].x), r1(best[1].y), round(best[2], 4)] if best else None
        o = dict(o=[r1(v) for p in ring.exterior.coords[:-1] for v in p], n=n, t=round(min(part, 1.15), 3), b=main_)
        if base and base[3] * base[4] > main_[3] * main_[4] * 1.25: o["p"] = base
        if office: o["w"] = 1
        if gate: o["g"] = gate
        if n >= CRANE and .1 < part < 1.02: o["c"] = 1
        out.append(o); count["crane" if "c" in o else "large" if n > 3 else "small"] += 1
    out.sort(key=lambda o: (o["b"][0], o["b"][1]))
    file.write_text(json.dumps({"source": f"{DATA['licence']}: the city's building permits and lots. How far the work is, the shape of the new building, the gate and the crane are guesses made by rules (pipeline/21_sites.py).", "sites": out}, separators=(",", ":")))
    print(dict(count), len(out), "sites", file.stat().st_size, "bytes")


if __name__ == "__main__": main()
