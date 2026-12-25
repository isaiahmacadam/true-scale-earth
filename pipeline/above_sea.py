# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Lawns, paths and gravel beside the sea lie above it.

The land has one height every 4 m. Where a low lawn meets the sea, that height is partly the sea floor's, so the last metres of the lawn lay
below the water, and the shore followed the 4 m squares in teeth instead of the line on the map. This lifts the heights there to a hand above the
water. Sand and rock go down into the sea by nature and stay, and so does the land around them.

It changes terrain.bin of a finished map and nothing else. Step 23 does it. Seconds: python pipeline/above_sea.py [--look]"""
import json
import sys
import numpy as np
from scipy import ndimage as ndi

DRY = .1                                    # m above the sea that the land has at least
SAND = (4, 31, 32)                          # sand, rock and sand of the shore: numbers of materials as in src/city/tile.worker.js
KEEP = 6                                    # m around sand and rock where nothing changes
WIDE = 5                                    # m: a narrower strip of land in the water is a leftover of the map, and stays below


def unpack(d, w, h):
    """The heights in centimetres above -20 m, from terrain.bin as 09_pack.py writes them."""
    n = w * h; e = d["ground"][:n].astype(np.int64) | d["ground"][n:2 * n].astype(np.int64) << 8; e = (e >> 1) ^ -(e & 1)
    return np.cumsum(np.cumsum(e.reshape(h, w), 0), 1) & 65535


def packed(q):
    """The other way round."""
    p = np.pad(q.astype(np.int32), ((1, 0), (1, 0))); e = (p[1:, 1:] - p[:-1, 1:] - p[1:, :-1] + p[:-1, :-1]).astype(np.int16).astype(np.int32); e = ((e << 1) ^ (e >> 31)).astype(np.uint16)
    return np.concatenate([(e & 255).reshape(-1), (e >> 8).reshape(-1)]).astype(np.uint8)


def level(q, x, y):
    """The land that the game draws through these heights (Land.grid in src/city/land.js). x, y: metres from the corner of the map; cm above -20 m"""
    h, w = q.shape; u, v = np.clip(np.asarray(x) / 4, 1, w - 1.001), np.clip(np.asarray(y) / 4, 1, h - 1.001); i, j = u.astype(int), v.astype(int); u, v = u - i, v - j; f = lambda t: ((1 - t) ** 2 / 2, 1 - (1 - t) ** 2 / 2 - t * t / 2, t * t / 2)
    return sum(a * b * q[np.minimum(j + n, h - 1), np.minimum(i + m, w - 1)] for m, a in zip((-1, 0, 1), f(u)) for n, b in zip((-1, 0, 1), f(v)))


def lift(q, x, y, sea, sand=None):
    """Raises the heights around every place x, y of the land that lies too low. sand: which of the 4 m squares nothing may change in. -> the new heights and how many places lay too low"""
    least = round((sea + DRY + 20) * 100); low = level(q, x, y) < least - 1; h, w = q.shape; i, j = np.clip(x[low] // 4, 1, w - 2).astype(int), np.clip(y[low] // 4, 1, h - 2).astype(int); near = np.zeros(q.shape, bool)
    for m in (-1, 0, 1):
        for n in (-1, 0, 1): near[j + n, i + m] = True
    if sand is not None: near &= ~sand
    return np.where(near, np.maximum(q, least), q), int(low.sum())


def covers(d, T):
    """What lies on each square metre of a tile, 255 where nothing does"""
    from PIL import Image, ImageDraw
    im = Image.fromarray(np.repeat(np.repeat(d["cells"].reshape(T // 8, T // 8), 8, 0), 8, 1).astype(np.uint8)); draw = ImageDraw.Draw(im); v0 = i0 = 0
    for kind, n, k in zip(d["gmat"], d["gnv"], d["gni"]):
        v = d["gv"][v0:v0 + n * 2].reshape(-1, 2) / 100 - .5; t = d["gi"][i0:i0 + k].reshape(-1, 3); v0 += int(n) * 2; i0 += int(k)
        for c in v[t]: draw.polygon([tuple(p) for p in c], fill=int(kind))
    return np.asarray(im)


def main(look=False):
    import container
    from common import OUT
    man = json.loads((OUT / "city.json").read_text()); p = OUT / "terrain.bin"; m, d = container.unpack(p.read_bytes()); w, h = m["w"], m["h"]; q = unpack(d, w, h); T, (e, n) = man["tile"], man["extent"][:2]; sea = man["seaLevel"]
    assert (packed(q) == d["ground"]).all(); X, Y, sand = [], [], np.zeros((h, w), bool); under = ndi.minimum_filter(q, 3) < (sea + DRY + 20) * 100
    for i, j, *_ in man["tiles"]:
        x0, y0 = man["grid"][0] + i * T - e, man["grid"][1] + j * T - n
        if not under[max(y0 // 4, 0):(y0 + T) // 4, max(x0 // 4, 0):(x0 + T) // 4].any(): continue
        d_ = container.unpack((OUT / f"tiles/{i}_{j}.bin").read_bytes())[1]; c = covers(d_, T); shore = np.isin(c, SAND)
        if d_["fore"].size: shore |= (np.cumsum(d_["fore"].reshape(T + 1, T + 1).astype(np.int32), 1) & 65535)[:T, :T] > 0       # its own heights by the metre: a slope down into the water
        b, a = np.nonzero(shore); a, b = (a + x0) // 4, (b + y0) // 4; ok = (a >= 0) & (b >= 0) & (a < w) & (b < h); sand[b[ok], a[ok]] = True
        firm = ndi.binary_opening(np.pad(c != 255, WIDE, mode="edge"), np.ones((WIDE, WIDE)))[WIDE:-WIDE, WIDE:-WIDE]; b, a = np.nonzero(firm & ~np.isin(c, SAND)); X.append(a + x0 + .5); Y.append(b + y0 + .5)
    x, y = np.concatenate(X), np.concatenate(Y); sand = ndi.binary_dilation(sand, np.ones((3, 3)), iterations=-(-KEEP // 4)); new, low = lift(q, x, y, sea, sand); left = lift(new, x, y, sea, sand)[1]
    if look:
        on = np.argwhere(new != q); l, k = ndi.label(ndi.binary_dilation(new != q, iterations=3))
        for c in sorted(range(1, k + 1), key=lambda c: -((l == c) & (new != q)).sum()): b, a = np.nonzero((l == c) & (new != q)); print(f"  {a.mean() * 4 + e:.0f}, {b.mean() * 4 + n:.0f}: {len(a)} heights, up to {(new - q)[b, a].max() / 100:.2f} m")
    elif (new != q).any(): p.write_bytes(container.pack(m, {**d, "ground": packed(new)}))
    print(f"land beside the sea that lay below it: {low} m2, now {left} m2 beside beaches and rock; {(new != q).sum()} heights lifted")


if __name__ == "__main__": main("--look" in sys.argv)
