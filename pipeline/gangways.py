# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Where the gangways between the quays and the floating docks lie. A guess by rule: neither the map nor the scan names them all.

usage: python pipeline/gangways.py        writes "ways" in cities/<city>/models/gangways.json, which models/gangways.js draws

"areas" in that file says where to look, as [west, south, east, north] in metres.
Every group of docks near a quay gets one, a large group two. A gangway starts at the edge of the quay, through an opening in the railing if there is one,
and comes down on a dock with a walk of 10 to 22 m, never steeper than 1 in 3.2, clear of boats, posts and other docks. Needs steps 01 to 14."""
import gzip, importlib, json, math, struct
import numpy as np, shapely
from shapely import STRtree
from shapely.geometry import LineString, Point
from common import *

marinas = importlib.import_module("14_marinas"); DECK, WIDTH = .95, 1.5


def points(d, k):
    b = d[k].reshape(3, -1).astype(np.uint32); v = b[0] | b[1] << 8 | b[2] << 16; v = (v >> 1).astype(np.int32) ^ -(v & 1).astype(np.int32); return np.cumsum(v.reshape(2, -1), axis=1).T / 50


def furnished():
    """Boats as outlines, and what stands on the docks as points."""
    raw = gzip.decompress((OUT / "marinas.bin").read_bytes()); n = struct.unpack("<I", raw[:4])[0]; d = {k: np.frombuffer(raw, np.dtype(t), c, 4 + n + o) for k, (t, o, c) in json.loads(raw[4:4 + n])["arrays"].items()}
    a, s = d["ba"] / 256 * 2 * math.pi, d["bs"].reshape(-1, 2) / 10; c, n = np.cos(a), np.sin(a); xy = points(d, "bxy"); u = np.stack([c, n], 1) * s[:, :1] / 2; v = np.stack([-n, c], 1) * s[:, 1:] / 2
    return list(shapely.polygons(np.stack([xy - u - v, xy + u - v, xy + u + v, xy - u + v], 1))), list(shapely.points(points(d, "fxy")))


def main():
    G = np.load(CACHE / "ground.pkl", allow_pickle=True); land = shapely.union_all([shapely.make_valid(g) for k, g in G["final"].items()], grid_size=.01); low = G.get("flush"); high = np.load(CACHE / "ground.npy", mmap_mode="r")
    D = marinas.docks(); boats, stuff = furnished(); bar = [Point(x, y) for kind, x, y, *_ in G["paving"].props if 16 <= kind <= 21]
    solid = [r["geometry"].buffer(.6) for r in layer("building")] + [d["g"].buffer(d["w"] / 2 + .6) for d in G["decks"] if min(d["z"]) < 8]; th = STRtree(solid)      # houses, also floating ones, and low walkways
    tb, ts, tr = STRtree(boats), STRtree(stuff), STRtree(bar) if bar else None; shapely.prepare(land); out = []; groups = shapely.get_parts(shapely.union_all([p.buffer(1.2) for p in D]))
    path = ROOT / "cities" / CITY / "models/gangways.json"; areas = json.loads(path.read_text())["areas"]
    for g in groups:
        if not any(a[0] < g.centroid.x < a[2] and a[1] < g.centroid.y < a[3] for a in areas): continue
        docks = shapely.union_all([p for p in D if g.contains(p.centroid) or g.intersects(p)]).intersection(g)
        if docks.area < 180 or g.distance(land) > 12: continue
        inner = docks.buffer(-.95); near = land.intersection(g.buffer(16)); edge = near.boundary.intersection(g.buffer(14)); found = []
        if inner.is_empty: continue
        for l in shapely.get_parts(edge):
            if l.geom_type != "LineString": continue
            for t in np.arange(1.5, l.length - 1.5, 3.):
                m = l.interpolate(t); k = tr.query_nearest(m, max_distance=2.2) if tr else []
                if len(k): t = l.project(bar[k[0]]); m = l.interpolate(t)      # one piece of the railing makes room, see 09_pack.py
                p, q = l.interpolate(max(0, t - .5)), l.interpolate(t + .5); n = np.array([q.y - p.y, p.x - q.x]); n = n / (np.hypot(*n) or 1)
                if land.contains(Point(m.x + n[0] * .6, m.y + n[1] * .6)): n = -n
                if land.contains(Point(m.x + n[0] * .6, m.y + n[1] * .6)): continue
                back = np.array([m.x, m.y]) - n * .7; z = float(high[int(back[1] + OY - Y0), int(back[0] + OX - X0)]); drop = z + .15 - DECK
                if not 1. < drop < 6 or not land.contains(Point(*(back - n * 1.5))) or len(th.query(Point(*back), "dwithin", 1)): continue
                for turn in (0, .5, -.5, 1, -1, 1.35, -1.35):
                    w = np.array([n[0] * math.cos(turn) - n[1] * math.sin(turn), n[0] * math.sin(turn) + n[1] * math.cos(turn)])
                    for L in np.arange(max(10, drop * 3.2), 22.5, 1.5):
                        e = np.array([m.x, m.y]) + w * L; foot = Point(*e)
                        if not inner.contains(foot): continue
                        way = LineString([(m.x, m.y), tuple(e)]); body = way.buffer(WIDTH / 2 + .15, cap_style="flat"); start = shapely.transform(way, lambda c: np.array([c[0] + w * .9, c[1]]))
                        if land.intersects(start) or len(th.query(body, "intersects")) or len(tb.query(body, "intersects")) or len(ts.query(body.buffer(.25), "intersects")): continue
                        found.append((abs(L - 15) + abs(turn) * 6 + 4 * drop / L, [*np.round(back, 2), *np.round(e, 2)], foot))
        found.sort(key=lambda f: f[0]); took = []
        for f in found:
            if len(took) < (2 if docks.area > 1500 else 1) and all(f[2].distance(o) > 70 for o in took): took.append(f[2]); m = Point(f[1][:2]); out.append([float(v) for v in f[1]] + [1 if low is not None and low.distance(m) < .5 else 0])
        print("docks", round(docks.area), "m2 at", tuple(round(v) for v in docks.centroid.coords[0]), "ways", len(found), "gangways", len(took))
    path.write_text('{\n  "_help": "ways: written by pipeline/gangways.py: start on the quay x, y, end on the dock x, y, and 1 where the ground has no kerb. Quays and docks: OpenStreetMap and the federal laser scan. Places are a guess. areas: where to look, west, south, east, north.",\n  "areas": ' + json.dumps(areas) + ',\n  "ways": [\n    ' + ",\n    ".join(json.dumps(o) for o in out) + "\n  ]\n}\n"); print(len(out), "gangways")


if __name__ == "__main__": main()
