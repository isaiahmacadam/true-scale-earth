# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""The routes that traffic and pedestrians follow: road pieces between junctions, signals, sidewalks and crossings."""
import json, math, pickle
from collections import Counter, defaultdict
import numpy as np, shapely, shapely.ops
from shapely import STRtree
from shapely.geometry import LineString, Point
from common import *
import lanes

KMH = dict(motorway=80, trunk=60, primary=50, secondary=50, tertiary=50, residential=30, unclassified=40, living_street=15)
key = lambda p: (round(p[0], 1), round(p[1], 1))
box = shapely.box(X0 - OX, Y0 - OY, X1 - OX, Y1 - OY)
parts = lambda g: [q for q in getattr(g, "geoms", [g]) if q.geom_type == "LineString" and q.length > .3]


def graph(lines):
    """Cut lines wherever they share a point, and return (nodes, pieces): piece = (a, b, coordinates, source index)."""
    seen = defaultdict(int)
    for g in lines:
        c = [key(p) for p in g.coords]
        for k in set(c): seen[k] += 1
        for k in (c[0], c[-1]): seen[k] += 1            # ends are always nodes
    nodes, out = {}, []
    for i, g in enumerate(lines):
        c = [p[:2] for p in g.coords]; at = 0
        for j in range(1, len(c)):
            if j < len(c) - 1 and seen[key(c[j])] < 2: continue
            q = c[at:j + 1]; at = j
            if LineString(q).length < .3: continue
            a, b = (nodes.setdefault(key(p), len(nodes)) for p in (q[0], q[-1])); out.append((a, b, q, i))
    return list(nodes), out


def cluster(pts, r):
    """Group points that lie within r metres of each other."""
    t, own = STRtree(pts), list(range(len(pts)))
    def root(i):
        while own[i] != i: own[i] = own[own[i]]; i = own[i]
        return i
    for i, p in enumerate(pts):
        for j in t.query(p, "dwithin", r): own[root(i)] = root(j)
    g = defaultdict(list)
    for i in range(len(pts)): g[root(i)].append(i)
    return list(g.values())


if __name__ == "__main__":
    G = pickle.load(open(CACHE / "ground.pkl", "rb"))
    src = [r for r in G["streets"]] + [dict(r, deck=True, w=r["wr"]) for r in G["decks"] if r["cls"] in KMH]
    src = [dict(r, g=q, whole=r) for r in src for q in parts(r["g"].intersection(box))]
    nodes, pieces = graph([r["g"] for r in src])
    deg = defaultdict(int)
    for a, b, *_ in pieces: deg[a] += 1; deg[b] += 1

    # signals: every group of mapped lights within 32 m works as one junction
    lights = [r["geometry"] for r in layer("infrastructure") if r["class"] == "traffic_signals" and r["geometry"].geom_type == "Point" and r["geometry"].within(box)]
    groups = cluster(lights, 32); ntree = STRtree([Point(p) for p in nodes]); ctrl_of = np.full(len(nodes), -1); C = []
    dirs = defaultdict(list)
    for a, b, q, i in pieces:
        for n, (p0, p1) in ((a, (q[0], q[1])), (b, (q[-1], q[-2]))): dirs[n].append((math.atan2(p1[1] - p0[1], p1[0] - p0[0]), src[i]["w"], src[i]["name"]))
    for g in groups:
        near = {int(n) for i in g for n in ntree.query(lights[i], "dwithin", 13) if deg[n] > 1}
        if not near: continue
        ds = [d for n in near for d in dirs[n]]; big = max(ds, key=lambda d: d[1])
        c = np.mean([nodes[n] for n in near], 0); names = {d[2] for d in ds if d[2]}
        for n in near: ctrl_of[n] = len(C)
        C.append([c[0], c[1], big[0] % math.pi, 1 if len(names) < 2 and all(deg[n] < 3 for n in near) else 0])
    C = np.array(C).reshape(-1, 4)      # no lights at all: still four columns

    # walking: sidewalks, paths and crossings
    wide = [r for r in G["decks"] if min(r.get("hw", [0])) > 9]; spans = STRtree([r["g"] for r in wide]); inner = G["road_deck"].buffer(-1.5); shapely.prepare(inner)
    def beside(g, s):
        """The map draws the sidewalks of a wide bridge a metre or two off, right along its trusses and towers, or outside the railing: put
        them inside it. Stretches that the map marks as part of a bridge may lie further off,
        and the last metres before it already lead onto it, where the deck is level with the street."""
        whole = s["geometry"]; ramp = 24 / whole.length; high = [(a - ramp, b + ramp) for a, b in flagged(s, "is_bridge")]; out, long = [], shapely.segmentize(g, 4) if high else g
        for p in long.coords:
            p = Point(p[:2]); up = key((p.x, p.y)) in raised or any(a <= whole.project(p, normalized=True) <= b for a, b in high)
            for i in spans.query(p, "dwithin", 20 if up else 14):
                l, hw = wide[i]["g"], wide[i]["hw"]; d = l.project(p); q = l.interpolate(d); far = q.distance(p)
                if not (up or min(hw) > 11) or not (0 < d < l.length and far > 8): continue
                a, b = l.interpolate(max(d - 1, 0)), l.interpolate(min(d + 1, l.length)); left = (b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x) > 0; k = (hw[0 if left else 1] - 1.1) / far
                if far < hw[0 if left else 1] + 7: p = Point(q.x + (p.x - q.x) * k, q.y + (p.y - q.y) * k); break
            else: out.append((p.x, p.y)); continue
            if not inner.contains(p) and inner.distance(p) < 3: p = shapely.ops.nearest_points(inner, p)[0]      # where two decks meet at an angle the edge has a notch
            out.append((p.x, p.y))
        return LineString(out)
    land = drawn(); over = shapely.union_all([G["road_deck"], built()]); shapely.prepare(over)
    def climbs(q):
        """A path straight up or down a cliff: the map marks lookouts and old stairs there, but nobody can walk or ride on it."""
        t = shapely.get_coordinates(shapely.line_interpolate_point(q, np.arange(0, q.length, 1.))); j, i = np.clip((t[:, 1] + OY - Y0).astype(int), 0, land.shape[0] - 1), np.clip((t[:, 0] + OX - X0).astype(int), 0, land.shape[1] - 1); z = land[j, i]
        return len(z) > 3 and np.abs(z[3:] - z[:-3]).max() > 3.9 and not over.intersects(q)
    rim = LineString() if G["sea"].is_empty else G["sea"].boundary; shapely.prepare(rim); jumps = []      # a town in the mountains has no sea, and nothing has no boundary
    def ashore(q):
        """A path that the map leads off a high quay, onto a dock or into the water, without a ramp: it ends at the quay."""
        if not rim.intersects(q): return [q]
        off = []
        for p in shapely.get_parts(rim.intersection(q)):
            c = p.centroid; j, i = int(c.y + OY - Y0), int(c.x + OX - X0)
            if not over.contains(c) and land[max(0, j - 2):j + 3, max(0, i - 2):i + 3].max(initial=-9) > CFG["sea_level"] + 1.7: off.append(c.buffer(.8))
        jumps.extend(off); return parts(q.difference(shapely.union_all(off))) if off else [q]
    # A path on the map may lead over the water, along a dock that is gone or a ferry's gangway, and through the lobby of a building.
    # Nobody can walk or ride there, so it ends where the ground ends and at the wall.
    own = {k for k, v in json.loads((ROOT / "cities" / CITY / "landmarks.json").read_text()).items() if isinstance(v, dict) and v.get("model")}
    inside = shapely.union_all([shapely.Polygon(p["o"], p["i"]).buffer(-.4) for b in json.loads((CACHE / "buildings.json").read_text()) if not {b["id"], b["name"]} & own for p in b["prisms"] if p["z"][0] < b["base"] + 1.5]); shapely.prepare(inside)
    open_sea = G["sea"].buffer(-1).difference(shapely.union_all([over, G["pier"].buffer(.6)])); shapely.prepare(open_sea); lost = dict(water=0., wall=0.)
    def free(q):
        for what, area, away in ("water", open_sea, .05), ("wall", inside, 1.5):         # `away`: a path ends a step before the wall, not in it
            if not area.intersects(q): continue
            cut = [p for p in parts(q.intersection(area)) if p.length > 2]
            if cut: lost[what] += sum(p.length for p in cut); q = q.difference(shapely.union_all([p.buffer(away) for p in cut]))
        return parts(q)
    walk, kind, cliffs = [], [], 0; raised = {key(p) for s in layer("segment") if s["subtype"] == "road" and s["class"] in ("footway", "path", "pedestrian") for a, b in flagged(s, "is_bridge") for p in shapely.ops.substring(s["geometry"], a, b, normalized=True).coords}
    for s in layer("segment"):
        if s["subtype"] != "road" or s["class"] not in ("footway", "path", "pedestrian", "steps") or s["class"] == "steps": continue
        if any((f.get("values") and set(f["values"]) & {"is_tunnel", "is_covered", "is_indoor"}) for f in s["road_flags"] or []): continue
        for q in [a for b in parts(s["geometry"].intersection(box)) for a in ashore(b)]:
            if climbs(q): cliffs += 1; continue
            if len(wide) and s["subclass"] != "crosswalk": q = beside(q, s)
            for f in free(q): walk.append(f); kind.append({"sidewalk": 0, "crosswalk": 1}.get(s["subclass"], 2))
    # ... and one that ends at a front door stops a step before it: right at the wall nobody can turn around
    house = inside.buffer(.4); shapely.prepare(house); met = Counter(k for q in walk for k in {key(c) for c in q.coords})
    def door(q):
        for k in (0, -1):
            e = Point(q.coords[k])
            if met[key(q.coords[k])] > 1 or house.distance(e) > .8: continue
            for r in (1.2, 2, 3):
                rest = [p for p in parts(q.difference(e.buffer(r))) if p.length > 2]
                if len(rest) == 1 and house.distance(Point(rest[0].coords[k])) > .8: return rest[0]
        return q
    ends = [door(q) if n != 1 else q for q, n in zip(walk, kind)]; print("paths that end a step before a door:", sum(a is not b for a, b in zip(walk, ends))); walk = ends
    print("paths left out because they climb a cliff:", cliffs, "| ended at a quay that has no way down:", len(jumps), "| m that led", {k: round(v) for k, v in lost.items()}); wn, wp = graph(walk); ct = STRtree([Point(c[:2]) for c in C]); W = []
    for a, b, q, i in wp:
        c = ph = -1
        if kind[i] == 1:
            m = LineString(q).interpolate(.5, normalized=True); k = ct.query_nearest(m, max_distance=34)
            if len(k): c = int(k[0]); d = (math.atan2(q[-1][1] - q[0][1], q[-1][0] - q[0][0]) - C[c][2]) % math.pi; ph = 0 if min(d, math.pi - d) < math.pi / 4 else 1
        W.append((a, b, q, kind[i], c, ph))
    pickle.dump(dict(nodes=nodes, pieces=[(a, b, lanes.moved(src[i]["whole"], q), dict(w=src[i]["w"], wl=src[i]["wl"], lay=src[i]["lay"], nf=src[i]["nf"], nb=src[i]["nb"], ow=bool(src[i]["ow"]), cls=src[i]["cls"], kmh=KMH[src[i]["cls"]], deck=bool(src[i].get("deck")), link=bool(src[i].get("link")))) for a, b, q, i in pieces], ctrl=ctrl_of, signals=C, wnodes=wn, walks=W), open(CACHE / "network.pkl", "wb"))
    d = np.array([deg[i] for i in range(len(nodes))]); print("road nodes", len(nodes), "pieces", len(pieces), "ends", int((d == 1).sum()), "junctions", int((d > 2).sum()), "signals", len(C), "of", len(lights), "lights; crossing-only", int(C[:, 3].sum()))
    print("walk nodes", len(wn), "pieces", len(W), "crossings", sum(w[3] == 1 for w in W), "with a signal", sum(w[4] >= 0 for w in W))
