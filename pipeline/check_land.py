# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Land may not lie below the water: every spot on the land side of the mapped shore, beaches aside, must stand above it.
usage: python pipeline/check_land.py     after 03_terrain.py"""
import sys
import numpy as np, shapely
from scipy.ndimage import binary_erosion, label
from common import *
from raster import burn

if __name__ == "__main__":
    g, sea = np.load(CACHE / "ground.npy"), np.load(CACHE / "sea.npy")
    low_by_nature = burn(shapely.buffer([r["geometry"] for r in layer("land") if r["class"] in ("beach", "sand", "shingle", "wetland")] + [r["geometry"] for r in layer("water") if r["class"] in ("lagoon", "lake", "pond", "stream", "river")], 15), 1.0)
    low = binary_erosion(~sea & ~low_by_nature & (g < CFG["sea_level"]), iterations=4); parts, n = label(low); bad = []
    for i in range(1, n + 1):
        y, x = np.nonzero(parts == i) if n < 40 else np.unravel_index(np.flatnonzero(parts.ravel() == i), parts.shape); bad.append((len(x), int(x.mean() + X0 - OX), int(y.mean() + Y0 - OY), round(float(g[y, x].min()), 1)))
    for size, x, y, z in sorted(bad, reverse=True)[:12]: print(f"WRONG land below the water at {x}, {y}: {size} m2 or more, down to {z} m")
    print("ok     no land below the water" if not bad else f"{len(bad)} places to fix"); sys.exit(bool(bad))
