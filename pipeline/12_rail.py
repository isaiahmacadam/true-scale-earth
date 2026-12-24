# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""The SkyTrain above ground: where its tracks run and how high they lie.

Lines come from the map (OpenStreetMap through Overture), heights from the federal laser scan: along each track the scan
gives a cloud of heights, and the path through it that never climbs more steeply than a train can is the track. Roofs,
trees and street viaducts above it, and the street below, are too far from that path to count.
Writes cities/<city>/models/skytrain.json. It needs steps 01 and 02 and changes no other file."""
import json
from multiprocessing import Pool
import laspy, shapely
from scipy.ndimage import gaussian_filter1d
from common import *

SRC = json.loads((ROOT / "cities" / CITY / "rail.json").read_text())
STEP = 5.                                   # m between two heights along a track
BAND = np.arange(1.5, 40, .1)               # heights that are tried, m above sea level
STEEP = .07                                 # steeper than any track of this kind


def lines():
    """One line for every track named in rail.json, joined from the pieces of the map that carry it."""
    bits = [s["geometry"] for s in layer("segment") if s["subtype"] == "rail" and s["class"] == "subway"]
    out = {}
    for name, t in SRC["tracks"].items():
        way = None
        for a, b in t["pieces"]:            # each piece is named by its two ends, in the direction of travel
            g = min(bits, key=lambda g: min(np.hypot(*np.subtract(g.coords[0], a)) + np.hypot(*np.subtract(g.coords[-1], b)), 1e9))
            miss = np.hypot(*np.subtract(g.coords[0], a)) + np.hypot(*np.subtract(g.coords[-1], b))
            if miss > 8: raise SystemExit(f"{name}: the map has no track from {a} to {b} any more (nearest is {miss:.0f} m off)")
            way = list(g.coords) if way is None else way + list(g.coords)[1:]
        out[name] = shapely.LineString(way)
    return out


def cloud(job):
    path, zone = job; x0, y0, x1, y1 = zone.bounds; out = [np.zeros((0, 3), np.float32)]
    with laspy.open(path) as f:
        h = f.header
        if h.maxs[0] - OX < x0 or h.mins[0] - OX > x1 or h.maxs[1] - OY < y0 or h.mins[1] - OY > y1: return out[0]
        for p in f.chunk_iterator(4_000_000):
            x, y, c = np.asarray(p.x) - OX, np.asarray(p.y) - OY, np.asarray(p.classification)
            k = (x > x0) & (x < x1) & (y > y0) & (y < y1) & (c != 7) & (c != 18) & (c != 2); x, y = x[k], y[k]; z = np.asarray(p.z)[k]
            m = shapely.contains_xy(zone, x, y); out.append(np.column_stack([x[m], y[m], z[m]]).astype(np.float32))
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


if __name__ == "__main__":
    L = lines(); area = shapely.box(X0 - OX + 2, Y0 - OY + 2, X1 - OX - 2, Y1 - OY - 2); seen = {}
    for n, g in L.items():
        a = g.project(shapely.Point(SRC["tracks"][n]["portal"])); part = shapely.ops.substring(g, *sorted([a, g.length if SRC["tracks"][n]["out"] else 0])); part = part.intersection(area)
        if part.geom_type != "LineString": part = min(shapely.get_parts(part), key=lambda q: q.distance(shapely.Point(SRC["tracks"][n]["portal"])))
        seen[n] = sorted([g.project(shapely.Point(part.coords[0])), g.project(shapely.Point(part.coords[-1]))])
    zone = shapely.union_all([shapely.ops.substring(L[n], *s) for n, s in seen.items()]).buffer(4).simplify(.5)
    with Pool(2) as pool: pts = np.vstack(pool.map(cloud, [(p, zone) for p in sorted((CACHE / "laz").glob("*.laz"))]))
    print("points on the tracks", len(pts)); out = dict(source=SRC["source"], tracks={})
    for n, (a, b) in seen.items():
        t = SRC["tracks"][n]; d, c, z, share = height(L[n], pts, a, b, t["heights"])
        # the hidden part is kept as a line without heights, so that trains take their real time through the tunnel
        stops = [round(L[n].project(shapely.Point(SRC["stations"][s]["at"])), 1) for s in t["stops"]]
        lead = [0., a] if t["out"] else [b, L[n].length]; end = t.get("end", 0)
        out["tracks"][n] = dict(out=t["out"], seen=[round(a, 1), round(b, 1)], hidden=[round(v, 1) for v in lead], stops=[[s, q] for s, q in zip(t["stops"], stops)],
                                step=round(float(d[1] - d[0]), 4), p=np.round(np.column_stack([c, z]), 2).reshape(-1).tolist())
        print(n, "from", round(a), "to", round(b), "m, seen by the scan %.0f%%," % (share * 100), "height %.1f to %.1f," % (z.min(), z.max()), "steepest %.1f%%" % (np.abs(np.gradient(z, d)).max() * 100), "stops", stops)
    f = ROOT / "cities" / CITY / "models" / "skytrain.json"; f.write_text(json.dumps(out, separators=(",", ":"))); print(f.name, f.stat().st_size >> 10, "KB")
