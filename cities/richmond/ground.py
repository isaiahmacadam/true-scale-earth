# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Build Richmond ground with steps 01–03 and check five open sites against raw ground returns.

Run python cities/richmond/ground.py from the repository root, or add --check-only
to examine an existing build. Inspect Minoru Lakes separately before accepting the terrain.
"""
import argparse
import os
from pathlib import Path
import subprocess
import sys

import laspy
import numpy as np
from scipy.ndimage import maximum_filter, minimum_filter

ROOT = Path(__file__).resolve().parents[2]
PIPELINE = ROOT / "pipeline"
TOLERANCE = 0.30  # metres, docs/BUILD_A_CITY.md


def measured_ground(files, extent):
    """Keep the lowest class 2 return per metre, without interpolating gaps."""
    west, south, east, north = extent
    low = np.full((north - south, east - west), np.inf, dtype=np.float32)
    for path in files:
        with laspy.open(path) as scan:
            for points in scan.chunk_iterator(1_000_000):
                ground = np.asarray(points.classification) == 2
                x = np.floor(np.asarray(points.x)[ground] - west).astype(int)
                y = np.floor(np.asarray(points.y)[ground] - south).astype(int)
                inside = (x >= 0) & (x < low.shape[1]) & (y >= 0) & (y < low.shape[0])
                np.minimum.at(low, (y[inside], x[inside]), np.asarray(points.z)[ground][inside])
    return low


def sites(low, excluded):
    """Pick sites before looking at the finished heights, so bad scores cannot move them."""
    # Require a gently sloping 3 m square with real returns throughout.
    high = maximum_filter(low, size=3, mode="constant", cval=np.inf)
    minimum = minimum_filter(low, size=3)
    valid = np.isfinite(high) & ~excluded & (high <= minimum + 0.15)
    h, w = low.shape
    for fx, fy in [(1, 1), (3, 1), (2, 2), (1, 3), (3, 3)]:
        x, y = fx * w // 4, fy * h // 4
        radius = min(w, h) // 10
        rows, cols = np.nonzero(valid[y-radius:y+radius, x-radius:x+radius])
        if not len(rows):
            raise ValueError(f"No open site near column {x}, row {y}. Check scan coverage and exclusions.")
        i = np.argmin((rows - radius) ** 2 + (cols - radius) ** 2)
        yield y + rows[i] - radius, x + cols[i] - radius


def scan_files(city):
    files = (ROOT / "cities/richmond" / city.CFG["lidar_tiles"]).read_text().split()
    if len(files) != 6 or len(set(files)) != 6:
        raise ValueError("The Richmond Centre square needs six distinct scan filenames.")
    cache = city.CACHE
    if {p.name for p in (cache / "laz").glob("*.laz")} != set(files):
        raise ValueError("Expected the six Richmond scan files in .cache/richmond/laz. Run step 01 first.")
    return [cache / "laz" / name for name in files]


def check(city, files):
    from raster import burn

    # The land check reads the 1 m grid, while the game renders the 4 m grid.
    # A NaN on the finer grid would silently pass a below-water comparison.
    for name, step in (("ground.npy", 2), ("ground4.npy", 8)):
        grid = np.load(city.CACHE / name, mmap_mode="r")
        if grid.shape != (city.H // step, city.W // step) or not np.isfinite(grid).all():
            raise ValueError(f"Missing or invalid terrain cells in {name}")
    excluded = burn([r["geometry"].buffer(5) for layer in ("building", "water")
                     for r in city.layer(layer)], 1.0)
    low = measured_ground(files, city.CFG["extent"])
    points = list(sites(low, excluded))
    drawn = city.drawn()
    passed = True
    print("EPSG:3157 east north | scan m | drawn m | difference m")
    for y, x in points:
        delta = float(drawn[y, x]) - float(low[y, x])
        print(f"{city.X0 + x + .5:.1f} {city.Y0 + y + .5:.1f} | {low[y, x]:.3f} | {drawn[y, x]:.3f} | {delta:+.3f}")
        passed &= abs(delta) <= TOLERANCE + 1e-6
    if not passed:
        raise ValueError("Open ground differs from the scan by more than 0.30 m.")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check-only", action="store_true")
    args = parser.parse_args()
    os.environ["CITY"] = "richmond"
    sys.path.insert(0, str(PIPELINE))
    import common
    subprocess.run([sys.executable, PIPELINE / "check_place.py", "richmond"], check=True)
    if not args.check_only:
        subprocess.run([sys.executable, PIPELINE / "01_download.py"], check=True)
    # Step 02 reads every LAZ in the cache, including leftovers from other areas.
    files = scan_files(common)
    if not args.check_only:
        for step in ("02_rasters", "03_terrain"):
            subprocess.run([sys.executable, PIPELINE / f"{step}.py"], check=True)
    check(common, files)
    subprocess.run([sys.executable, PIPELINE / "check_land.py"], check=True)


if __name__ == "__main__":
    try:
        main()
    except (FileNotFoundError, ValueError) as error:
        sys.exit(str(error))
