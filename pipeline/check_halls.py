# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Large roofs that slope in the laser scan and are drawn as flat levels, which looks like a staircase of blocks. What to do about one:
pipeline/halls.py. Reads the finished tiles and the heights of step 02.

usage: python pipeline/check_halls.py [most]      stops with an error if there are more than `most`"""
import sys
import numpy as np, shapely
from common import *
from halls import leans
from shapely.geometry import Polygon
from tiles import read, halls

AREA, SLOPING, FLAT = 420, .75, .08        # m2, and which share of a roof leans by .12 to 1.2, and by less than .06


def large(d, m):
    """The outlines of large ordinary buildings of a tile without a pitched roof."""
    sloped = {int(d["pb"][k]) for k in [*d["gable"].reshape(-1, 3)[:, 0].astype(int), *halls(d)]}
    xy = d["xy"].reshape(-1, 2) / 50 + [m["x"], m["y"]]; q = o = 0; seen = set()
    for p, rings in enumerate(d["pr"].tolist()):
        R = []
        for n in d["rn"][q:q + rings].tolist(): R.append(xy[o:o + n]); o += n
        q += rings; b = int(d["pb"][p])
        if b in seen or b in sloped or len(R[0]) < 3: continue
        g = Polygon(R[0], [r for r in R[1:] if len(r) > 2]).buffer(0)
        if g.area >= AREA: seen.add(b); yield g


def main():
    scan = np.load(CACHE / "dsm.npy", mmap_mode="r"); H, W = scan.shape; lx, ly = X0 - OX, Y0 - OY; out = []; count = 0
    for f in sorted((OUT / "tiles").glob("*.bin")):
        m, d = read(f"tiles/{f.name}")
        for g in large(d, m) if len(d["pb"]) else ():
            x0, y0, x1, y1 = g.bounds; i0, i1, j0, j1 = (int(np.clip(v, 0, most)) for v, most in (((x0 - lx) * 2, W), ((x1 - lx) * 2 + 1, W), ((y0 - ly) * 2, H), ((y1 - ly) * 2 + 1, H))); count += 1
            if i1 - i0 < 9 or j1 - j0 < 9: continue
            x, y = np.meshgrid((np.arange(i0, i1) + .5) / 2 + lx, (np.arange(j0, j1) + .5) / 2 + ly); a, b = leans(np.asarray(scan[j0:j1, i0:i1], float), shapely.contains_xy(g.buffer(-2), x, y))
            if a > SLOPING and b < FLAT: c = g.representative_point(); out.append((round(g.area), round(c.x), round(c.y), a))
    out.sort(reverse=True); print(f"{len(out)} of {count} large roofs slope in the scan and are drawn flat")
    for a, x, y, s in out[:40]: print(f"  {a} m2 at {x}, {y}: {s:.0%} of it slopes")
    return len(out)


if __name__ == "__main__":
    n = main()
    if len(sys.argv) > 1 and n > int(sys.argv[1]): sys.exit(f"at most {sys.argv[1]}")
