# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Floors of hand-made models, such as decks, piers and landings, that go on at the same height in the laser scan past the edge we draw: they
are too narrow or too short. The landing of Canoe Bridge was drawn 3 m wide and is 5.3 m, so the bridge seemed to end beside it.
It lists places to look at, not certain faults: a boat, a roof or a second pier at the same height shows up as well.
usage: python3 pipeline/check_widths.py vancouver     after tools/built.mjs and step 05, takes 10 seconds. 3D made with: Claude Opus 5.6"""
import json, pickle
import numpy as np, shapely
from scipy.cluster.hierarchy import fcluster, linkage
from common import CACHE, OX, OY, X0, Y0, drawn

HIGH, SAME, OUT = .6, .2, (.55, 1.0)      # m: how far a floor stands above the ground, how close the scan has to be to its height, how far past the edge to look
STEP, LONG = .5, 2                        # m between two places along an edge, and the shortest edge that is listed


def at(raster, x, y, per):
    i, j = np.floor((x + OX - X0) * per).astype(int), np.floor((y + OY - Y0) * per).astype(int); ok = (i >= 0) & (j >= 0) & (i < raster.shape[1]) & (j < raster.shape[0]); v = np.full(len(x), np.nan); v[ok] = raster[j[ok], i[ok]]; return v


def narrow(floors, scan, ground, known):
    """Places on the edges of `floors` (triangles) where the scan goes on at their height, with nothing `known` there: [x, y, height]."""
    flat = shapely.polygons(floors[:, :, :2]); own = shapely.union_all(shapely.buffer(flat, .05)); shapely.prepare(own); shapely.prepare(known); tree = shapely.STRtree(flat); found = []
    for part in shapely.get_parts(shapely.union_all(shapely.buffer(flat, .02))):
        if part.area < 6: continue
        for ring in (part.exterior, *part.interiors):
            s = np.arange(STEP / 2, ring.length, STEP); a, b = (shapely.get_coordinates(shapely.line_interpolate_point(ring, s + d)) for d in (-.05, .05)); way = b - a; way /= np.maximum(np.hypot(*way.T), 1e-6)[:, None]; mid = (a + b) / 2
            side = np.c_[way[:, 1], -way[:, 0]]; probe = mid + side * .3; side[shapely.contains_xy(part, probe[:, 0], probe[:, 1])] *= -1; z = floors[tree.nearest(shapely.points(mid))][:, :, 2].mean(1); hit = np.ones(len(mid), bool)
            for d in OUT: x, y = (mid + side * d).T; hit &= (np.abs(at(scan, x, y, 2) - z) < SAME) & (z - at(ground, x, y, 1) > HIGH) & ~shapely.contains_xy(own, x, y) & ~shapely.contains_xy(known, x, y)
            found += [(*mid[i], z[i]) for i in np.nonzero(hit)[0]]
    return np.array(found).reshape(-1, 3)


if __name__ == "__main__":
    G = pickle.load(open(CACHE / "ground.pkl", "rb")); ground = drawn(water=True); T = np.array(json.loads((CACHE / "walks.json").read_text()), float); T = T[shapely.area(shapely.polygons(T[:, :, :2])) > .02]
    c = T.mean(1); T = T[c[:, 2] - at(ground, c[:, 0], c[:, 1], 1) > HIGH + .1]; F = narrow(T, np.load(CACHE / "dsm_raw.npy", mmap_mode="r"), ground, shapely.union_all([G[k] for k in ("road_deck", "pier", "wharf", "rail_deck") if G.get(k) is not None])); n = 0
    for k, group in sorted(((np.count_nonzero(l == k), F[l == k]) for l in ([fcluster(linkage(F[:, :2], "single"), 4, "distance")] if len(F) > 1 else []) for k in set(l)), key=lambda q: -q[0]):
        if k * STEP >= LONG: n += 1; print(f"{k * STEP:5.1f} m of edge at {group[:, 0].mean():.0f},{group[:, 1].mean():.0f}, floor at {group[:, 2].mean():.1f} m")
    print(n, "floors that the scan shows wider than they are drawn")
