# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Level ground beside a house may not sink towards its wall. The laser scan saw it, so the ground of the game is compared with the scan
within 8 m of every wall, wherever nine square metres of the scan lie in one plane. A roof that the map doesn't know looks the same and
is listed too: up to 3 m in height it may be a porch, above that it is left out. So compare the sum before and after a change, and look at the places.
usage: python pipeline/check_sunk.py [as JSON into this file]     after 05_ground.py; after 03_terrain.py alone it takes the ground of that step"""
import json, sys
import numpy as np, shapely
from scipy.ndimage import binary_dilation, distance_transform_edt, find_objects, label, maximum_filter, minimum_filter
import common
from common import *
from raster import burn

NEAR = 8            # metres from a wall
PLANE = .25         # metres between the highest and the lowest point of nine square metres that count as level
SUNK = .3           # metres below the scan
ROOF = 3.           # metres: what the scan sees higher than this above the ground is a roof
LEAST = 10          # m2 of a place that is listed


def sunk(ground, low, high, house, off):
    """`ground`: what the game draws, `low`, `high`: lowest and highest point of the scan in each square metre, `house`: where buildings stand,
    `off`: what the scan doesn't show as it is now. -> by how much the ground lies too low, 0 wherever it is right or nobody can tell."""
    level = maximum_filter(np.nan_to_num(high, nan=999), 3) - minimum_filter(np.nan_to_num(low, nan=-999), 3) < PLANE; miss = (low + high) / 2 - ground
    return np.where(level & ~house & ~off & (distance_transform_edt(~house) < NEAR) & (miss > SUNK) & (miss < ROOF), miss, 0).astype(np.float32)


def places(miss, x0, y0):
    """The places that belong together: (m2, east, north, deepest)."""
    part, n = label(binary_dilation(miss > 0, iterations=2)); out = []
    for k, at in enumerate(find_objects(part), 1):
        m = np.where(part[at] == k, miss[at], 0); size = int((m > 0).sum())
        if size >= LEAST: y, x = np.nonzero(m); out.append((size, int(x.mean() + at[1].start + x0), int(y.mean() + at[0].start + y0), round(float(m.max()), 1)))
    return sorted(out, reverse=True)


if __name__ == "__main__":
    raw = np.load(CACHE / "dsm_raw.npy", mmap_mode="r"); h, w = raw.shape; low, high = np.full((h // 2, w // 2), np.nan, np.float32), np.full((h // 2, w // 2), np.nan, np.float32)
    for a in range(0, h // 2, 1000):
        q = np.asarray(raw[a * 2:(a + 1000) * 2], np.float32); q = q.reshape(q.shape[0] // 2, 2, w // 2, 2)
        with np.errstate(all="ignore"): low[a:a + 1000], high[a:a + 1000] = np.fmin.reduce(q, axis=(1, 3)), np.fmax.reduce(q, axis=(1, 3))
    done = (CACHE / "ground4_low.npy").exists() and (CACHE / "ground4_low.npy").stat().st_mtime > (CACHE / "ground.npy").stat().st_mtime
    ground = common.drawn(name="ground4_low.npy") if done else np.load(CACHE / "ground.npy")
    if done and (CACHE / "deck1.npy").exists(): deck = np.load(CACHE / "deck1.npy"); ground = np.where(np.isfinite(deck), deck, ground)
    house = burn(shapely.buffer([r["geometry"] for r in layer("building") if not r.get("is_underground")], 1.0), 1.0) > 0; off = np.load(CACHE / "sea.npy") | (burn([common.built()], 1.0) > 0)
    miss = sunk(ground, low, high, house, off); found = places(miss, X0 - OX, Y0 - OY)
    if len(sys.argv) > 1: open(sys.argv[1], "w").write(json.dumps(found))
    print("ground beside houses,", "as the game draws it" if done else "after step 03", "|", int((miss > 0).sum()), "m2 lie more than", SUNK, "m too low,", int((miss > 1).sum()), "of them more than 1 m,", len(found), "places of", LEAST, "m2 or more")
    for size, x, y, deep in found[:20]: print(f"  {x}, {y}: {size} m2, down to {deep} m below the scan")
