# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""The SkyTrain above ground: where its tracks run and how high they lie.

Lines come from the map (OpenStreetMap through Overture), heights from the federal laser scan: along each track the scan
gives a cloud of heights, and the path through it that never climbs more steeply than a train can is the track. Roofs,
trees and street viaducts above it, and the street below, are too far from that path to count. Which stretches lie above
ground stands in cities/<city>/rail.json; tools/check-rails.mjs compares them with the tunnels and bridges of the map.
Writes cities/<city>/models/skytrain.json, skytrain-new.json for guideways newer than the scan, and, for that check, cities/<city>/rail-map.json: where the map has a tunnel, a bridge or
track on the land. It needs steps 01 and 02 and changes no other file."""
import json
from multiprocessing import Pool
import laspy, shapely
from scipy.ndimage import gaussian_filter1d
from common import *

SRC = json.loads((ROOT / "cities" / CITY / "rail.json").read_text())
STEP = 5.                                   # m between two heights along a track
BAND = np.arange(1.5, 40, .1)               # heights that are tried, m above sea level
STEEP = .07                                 # steeper than any track of this kind


def lines(tracks):
    """One line for every track, joined from the pieces of the map that carry it: each is named by its two ends, in the direction of travel."""
    bits = [g for s in layer("segment") if s["subtype"] == "rail" and s["class"] == "subway" for g in (s["geometry"], s["geometry"].reverse())]; out = {}
    for name, t in tracks.items():
        way = []
        for a, b in t["pieces"]:
            far = lambda g: np.hypot(*np.subtract(g.coords[0][:2], a)) + np.hypot(*np.subtract(g.coords[-1][:2], b)); g = min(bits, key=far)
            if far(g) > 8: raise SystemExit(f"{name}: the map has no track from {a} to {b} any more (nearest is {far(g):.0f} m off)")
            way += list(g.coords)[1 if way else 0:]
        out[name] = shapely.LineString([p[:2] for p in way])
    return out


def cloud(job):
    path, zone = job; x0, y0, x1, y1 = zone.bounds; out = [np.zeros((0, 4), np.float32)]
    with laspy.open(path) as f:
        h = f.header
        if h.maxs[0] - OX < x0 or h.mins[0] - OX > x1 or h.maxs[1] - OY < y0 or h.mins[1] - OY > y1: return out[0]
        for p in f.chunk_iterator(4_000_000):
            x, y, c = np.asarray(p.x) - OX, np.asarray(p.y) - OY, np.asarray(p.classification)
            k = (x > x0) & (x < x1) & (y > y0) & (y < y1) & (c != 7) & (c != 18); x, y, c = x[k], y[k], c[k]; z = np.asarray(p.z)[k] - BASE
            m = shapely.contains_xy(zone, x, y); out.append(np.column_stack([x[m], y[m], z[m], c[m] == 2]).astype(np.float32))
    return np.vstack(out)


def height(line, pts, a, b, ends):
    """The smoothest path through the scanned heights between distances a and b (dynamic programming over BAND)."""
    from scipy.spatial import cKDTree
    d = np.linspace(a, b, max(3, int(round((b - a) / STEP)) + 1)); c = np.array([line.interpolate(v).coords[0][:2] for v in d]); near = cKDTree(pts[:, :2]).query_ball_point(c, 2.6)
    see = np.zeros((len(d), len(BAND)))
    for i, k in enumerate(near):
        if k: h = np.histogram(pts[k, 2], np.append(BAND, BAND[-1] + .1))[0].astype(float); see[i] = np.minimum(gaussian_filter1d(h, 1.2), 3) / 3
    top = int(np.ceil(STEEP * (d[1] - d[0]) / .1)); cost = np.full(see.shape, 1e9); back = np.zeros(see.shape, int); cost[0] = np.abs(BAND - ends[0]) * 3 - see[0]
    for i in range(1, len(d)):
        tries = []
        for s in range(-top, top + 1): q = np.full(len(BAND), 1e9); lo, hi = max(0, s), len(BAND) + min(0, s); q[lo:hi] = cost[i - 1][lo - s:hi - s]; tries.append(q + .02 * s * s)
        tries = np.array(tries); back[i] = tries.argmin(0) - top; cost[i] = tries.min(0) - see[i]
    cost[-1] += np.abs(BAND - ends[1]) * 3; k = int(cost[-1].argmin()); z = np.zeros(len(d))
    for i in range(len(d) - 1, -1, -1): z[i] = BAND[k]; k -= back[i][k] if i else 0
    seen = np.array([see[i][np.abs(BAND - z[i]) < .25].max() > .5 for i in range(len(d))]); return d, c, gaussian_filter1d(z, 2.2, mode="nearest") + .05, seen.mean()


def smooth(profile, d):
    """Heights where the scan is older than the track: straight between the given points, with their corners rounded."""
    z = np.interp(d, *np.array(profile, float).T); return gaussian_filter1d(z, 2, mode="nearest")


if __name__ == "__main__":
    idle = SRC.get("idle", {}); L = lines({**SRC["tracks"], **idle}); area = shapely.box(X0 - OX + 2, Y0 - OY + 2, X1 - OX - 2, Y1 - OY - 2); jobs = []; at = lambda g, p: g.project(shapely.Point(p))
    for n, t in [*SRC["tracks"].items(), *idle.items()]:
        for o in t.get("open", [t]):
            g = L[n]; a, b = at(g, o["from"]) if "from" in o else 0., at(g, o["to"]) if "to" in o else g.length; near = shapely.Point(o.get("from") or o.get("to") or g.coords[0])
            part = min((q for q in shapely.get_parts(shapely.ops.substring(g, a, b).intersection(area)) if q.geom_type == "LineString"), key=lambda q: q.distance(near)); jobs.append((n, o, *sorted(at(g, part.coords[k]) for k in (0, -1))))
    zone = shapely.union_all([shapely.ops.substring(L[n], a, b) for n, o, a, b in jobs if "profile" not in o]).buffer(4).simplify(.5)
    with Pool(2) as pool: pts = np.vstack(pool.map(cloud, [(p, zone) for p in sorted((CACHE / "laz").glob("*.laz"))]))
    print("points on the tracks", len(pts)); out = dict(source=SRC["source"], tracks={}, idle={})
    for n, o, a, b in jobs:
        if "profile" in o: d = np.linspace(a, b, max(3, int(round((b - a) / STEP)) + 1)); c = np.array([L[n].interpolate(v).coords[0][:2] for v in d]); z, share = smooth(o["profile"], d - a), 0
        else: d, c, z, share = height(L[n], pts if o.get("ground") else pts[pts[:, 3] == 0], a, b, o["heights"])
        part = {"from": round(a, 1), "step": round(float(d[1] - d[0]), 4), "p": np.round(np.column_stack([c, z]), 2).reshape(-1).tolist()}
        kind = "ground" if o.get("ground") else "new" if "profile" in o else None       # on the land, on a guideway that a model brings, or on the guideway of the map
        if kind: part["kind"] = kind
        print(n, "from", round(a), "to", round(b), "m, seen by the scan %.0f%%," % (share * 100), "height %.1f to %.1f," % (z.min(), z.max()), "steepest %.1f%%" % (np.abs(np.gradient(z, d)).max() * 100))
        if n in idle: out["idle"][n] = part; continue
        t = SRC["tracks"][n]; k = out["tracks"].setdefault(n, dict(out=t["out"], stops=[[s, round(at(L[n], SRC["stations"][s]["at"]), 1)] for s in t["stops"]], length=0, parts=[]))
        if "then" in t: k["then"] = t["then"]
        k["parts"].append(part); k["length"] = round(b, 1); print("   stops", k["stops"])
    new = {n: q for n, q in out["idle"].items() if q.get("kind") == "new"}; out["idle"] = {n: q for n, q in out["idle"].items() if n not in new}; f = ROOT / "cities" / CITY / "models" / "skytrain.json"
    if new: (f.parent / "skytrain-new.json").write_text(json.dumps(dict(source=SRC["source"], idle=new), separators=(",", ":"), ensure_ascii=False))
    f.write_text(json.dumps(out, separators=(",", ":"), ensure_ascii=False)); print(f.name, f.stat().st_size >> 10, "KB")
    ways = [dict(kind=kind, p=np.round(np.array(q.simplify(.3).coords)[:, :2], 1).tolist()) for r in layer("segment") if r["subtype"] == "rail" and r["class"] == "subway" and r["geometry"].intersects(area)
            for kind, g in split(r, measured=False) for q in shapely.get_parts(shapely.force_2d(g).intersection(area)) if q.geom_type == "LineString" and q.length > 1]
    f = f.parents[1] / "rail-map.json"; f.write_text(json.dumps(dict(source=SRC["source"].split(". ")[0], ways=ways), separators=(",", ":"), ensure_ascii=False)); print(f.name, len(ways), "pieces", f.stat().st_size >> 10, "KB")
