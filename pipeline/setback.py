# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Where the walk along a quay really ends. The map draws the shoreline at the foot of the stones, about where the tide reaches. The walk
ends some metres behind it, at the top of a slope of boulders. This finds that upper edge in the laser scan along the quays of paving.json.

usage: python pipeline/setback.py            after steps 01 to 05, writes cities/<city>/slopes.json. Then build again from step 03.
       python pipeline/setback.py <name>     adds one of `banks` in paving.json, a piece of shore without a walk of its own

common.layer() adds the strips to the sea, so the land ends at its real edge, and step 05 lays the slope below it from the scan
(shore.py). Nothing here is guessed. Left out: decks on piles, where the scan sees planks at the height of the walk, and what a model lays."""
import json, pickle, sys
import numpy as np, shapely
from scipy import ndimage as ndi
from shapely import Point, Polygon
import common
from common import *
from paving import SPEC, along, frame

FILE = ROOT / "cities" / CITY / "slopes.json"
REACH, LEVEL, DRY = 9, .22, 1.7    # m: how far back the edge may lie, how much a walk may rise over 2 m, and how high it lies at least
LEAST = 2.0                        # m: a strip narrower than this is left to the wall


def edge(dtm, raw, off, gap=.5, reach=REACH):
    """How far behind the shoreline the walk begins, one number per row. dtm, raw: heights across the shore at the offsets `off`, the bare
    ground and whatever the laser met. The walk begins where the surface has become level: 2 m that rise less than a hand's breadth, or have
    done so on most of the metres beside it. A railing or a low wall may stand right at the edge."""
    see = np.where((raw - dtm < 1.7) & (raw > -1), raw, np.nan); z = np.stack([see[np.clip(np.arange(len(see)) + k, 0, len(see) - 1)] for k in range(-4, 5)])      # between treetops, and what the next metres show
    some = np.isfinite(z).sum(0) > 1; z = np.where(some, np.nanmedian(np.where(some, z, 0), axis=0), dtm); k = round(2 / gap); n = len(off) - k - 1
    ahead = np.stack([z[:, i + 1:i + k + 2] for i in range(n)], axis=1); level = np.median(ahead, axis=2); firm = (np.ptp(ahead, axis=2) < LEVEL) & (level > DRY) & (z[:, :n] > level - LEVEL) & (off[:n] >= 0)
    at = np.where(firm.any(1), off[firm.argmax(1)], 0.); at[at > reach] = 0
    return ndi.gaussian_filter1d(ndi.median_filter(at, 9, mode="nearest"), 2.5, mode="nearest"), z


def strips(quays, dtm, raw, reach=REACH):
    out = []; off = np.arange(-1, reach + 4.1, .5); read = lambda a, x, y: a[np.clip(((y + OY - Y0) / RES).astype(int), 0, H - 1), np.clip(((x + OX - X0) / RES).astype(int), 0, W - 1)]
    for line, _, land, _, name in quays:
        c = shapely.get_coordinates(shapely.line_interpolate_point(line, np.arange(0, line.length, 1.)))
        if len(c) < 20: continue
        t = np.gradient(ndi.gaussian_filter1d(c, 2.5, axis=0, mode="nearest"), axis=0); t /= np.hypot(*t.T)[:, None] + 1e-9; n = np.column_stack([-t[:, 1], t[:, 0]]) * land
        x, y = c[:, :1] + n[:, :1] * off, c[:, 1:] + n[:, 1:] * off; far, _ = edge(read(dtm, x, y).astype(float), np.nan_to_num(read(raw, x, y).astype(float), nan=-9), off, reach=reach); on = far > LEAST
        low, high = c - n * .6, c + n * far[:, None]; quads = [shapely.make_valid(Polygon([low[i], low[i + 1], high[i + 1], high[i]])) for i in range(len(c) - 1) if on[i] and on[i + 1]]
        if quads: out.append((name, shapely.union_all(quads, grid_size=.01).buffer(.3).buffer(-.3)))
        print(f"  {name}: {line.length:.0f} m, {on.sum()} m of it on a slope, {np.round(np.percentile(far[on], [10, 50, 90]), 1) if on.any() else ''} m wide")
    return out


def bank(q, sea):
    """The shoreline of one of the `banks`, as paving.py keeps its quays: the line, its width, the side of the land."""
    rings = [shapely.LineString(r) for p in shapely.get_parts(sea) if p.geom_type == "Polygon" for r in [p.exterior, *p.interiors]]; a, b = Point(q["from"]), Point(q["to"])
    line = along(min(rings, key=lambda r: r.distance(a) + r.distance(b)), q["from"], q["to"]); x, y, ux, uy = frame(line, line.length / 2); return line, 0, -1 if sea.contains(Point(x - uy * 1.5, y + ux * 1.5)) else 1, None, q["name"]


def main():
    G = pickle.load(open(CACHE / "ground.pkl", "rb")); dtm, raw = (np.load(CACHE / n, mmap_mode="r") for n in ("dtm.npy", "dsm_raw.npy")); own = common.built().buffer(1.5); rows = []
    trod = shapely.union_all([r["geometry"].buffer(1.7) for r in layer("segment") if r["subtype"] == "road" and r["class"] in ("footway", "path", "cycleway", "pedestrian", "steps")]);       # a path that the map puts on the slope stays on land
    ways = ROOT / "cities" / CITY / "models/gangways.json"; ways = json.loads(ways.read_text())["ways"] if ways.exists() else []; trod = trod.union(shapely.union_all([Point(w[:2]).buffer(2) for w in ways])); shapely.prepare(trod)      # so does the landing of a gangway

    names = [q for q in sys.argv[1:] if q != CITY]; rows = json.loads(FILE.read_text())["slopes"] if FILE.exists() else []; wide = [q for q in SPEC.get("banks", []) if q["name"] in names]
    if rows and not wide or any(r["name"] in names for r in rows): raise SystemExit(f"{FILE.name} is already in the ground that step 05 made. Move it away and run steps 03 to 05 again first.")
    found = [t for q in wide for t in strips([bank(q, G["sea"])], dtm, raw, q["reach"])] if wide else strips(G["paving"].quays, dtm, raw)
    for name, g in found:
        for p in shapely.get_parts(g.difference(own).difference(trod).buffer(-.3).buffer(.3).simplify(.15)):
            if p.geom_type == "Polygon" and p.area > 25: rows.append(dict(name=name, outline=[[round(v, 1) for v in q] for q in shapely.get_coordinates(p.exterior)[:-1]]))
    FILE.write_text('{"_about": "Slopes of boulders between the mapped shoreline and the edge of the walk, from the federal laser scan of 2016 by pipeline/setback.py", "slopes": [\n' + ",\n".join(json.dumps(r, separators=(",", ":")) for r in rows) + "\n]}\n")
    print(len(rows), "slopes", round(sum(Polygon(r["outline"]).area for r in rows)), "m2", round(FILE.stat().st_size / 1e3), "KB")


if __name__ == "__main__": main()
