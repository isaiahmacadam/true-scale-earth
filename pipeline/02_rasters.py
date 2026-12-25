# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""LiDAR points -> 0.5 m rasters: dsm (top surface) and dtm (bare ground)."""
from multiprocessing import Pool
import laspy, numpy as np
from scipy.ndimage import distance_transform_edt, gaussian_filter, median_filter
from common import *
import lawns

ZMAX = CFG.get("z_max", 260)


def tile(path):
    top = np.full(W * H, -np.inf, np.float32)
    low = np.full(W * H, np.inf, np.float32)
    wet = np.zeros(W * H, bool)
    with laspy.open(path) as f:
        for p in f.chunk_iterator(4_000_000):
            x, y, z = np.asarray(p.x), np.asarray(p.y), np.asarray(p.z, np.float32) - BASE
            c = np.asarray(p.classification)
            ok = (x >= X0) & (x < X1) & (y >= Y0) & (y < Y1) & (c != 7) & (c != 18) & (z < ZMAX) & (z > -8)
            x, y, z, c = x[ok], y[ok], z[ok], c[ok]
            i = ((y - Y0) / RES).astype(np.int64) * W + ((x - X0) / RES).astype(np.int64)
            np.maximum.at(top, i, z)
            g = c == 2
            np.minimum.at(low, i[g], z[g])
            wet[i[c == 9]] = True
    k = np.flatnonzero(np.isfinite(top))
    return k, top[k], low[k], wet[k]


def fill(a):
    """Fill empty cells from the nearest known cell, then blend the filled part."""
    bad = ~np.isfinite(a)
    j = distance_transform_edt(bad, return_distances=False, return_indices=True)
    f = a[tuple(j)]
    s = gaussian_filter(f, 6)
    return np.where(bad, s, f), bad


def echoes(path):
    """Per metre: points well above the ground, and how many of them came from pulses with several echoes.
    A crown lets part of the light through; a wall, canopy or roof edge mostly does not."""
    dtm = np.load(CACHE / "dtm.npy", mmap_mode="r"); w, n = W // 2, (W // 2) * (H // 2)
    every, many = np.zeros(n, np.int32), np.zeros(n, np.int32)
    with laspy.open(path) as f:
        for p in f.chunk_iterator(4_000_000):
            x, y, z, c = np.asarray(p.x), np.asarray(p.y), np.asarray(p.z, np.float32) - BASE, np.asarray(p.classification)
            ok = (x >= X0) & (x < X1) & (y >= Y0) & (y < Y1) & (c != 7) & (c != 18) & (z < ZMAX) & (c != 2)
            x, y, z, r = x[ok], y[ok], z[ok], np.asarray(p.number_of_returns)[ok]; j, i = ((y - Y0) / RES).astype(int), ((x - X0) / RES).astype(int)
            up = z - dtm[j, i] > 2.2; k = (j[up] // 2) * w + i[up] // 2; every += np.bincount(k, minlength=n).astype(np.int32); many += np.bincount(k[r[up] > 1], minlength=n).astype(np.int32)
    k = np.flatnonzero(every); return k, every[k], many[k]


def leafy():
    every, many = np.zeros((W // 2) * (H // 2), np.int32), np.zeros((W // 2) * (H // 2), np.int32)
    with Pool(4) as pool:
        for k, a, b in pool.imap_unordered(echoes, sorted((CACHE / "laz").glob("*.laz"))): every[k] += a; many[k] += b
    np.savez_compressed(CACHE / "echoes.npz", every=np.minimum(every, 65535).astype(np.uint16).reshape(H // 2, W // 2), many=np.minimum(many, 65535).astype(np.uint16).reshape(H // 2, W // 2))


if __name__ == "__main__":
    dsm = np.full(W * H, -np.inf, np.float32)
    dtm = np.full(W * H, np.inf, np.float32)
    wet = np.zeros(W * H, bool)
    with Pool(4) as pool:
        for n, (k, t, l, w) in enumerate(pool.imap_unordered(tile, sorted((CACHE / "laz").glob("*.laz")))):
            dsm[k] = np.maximum(dsm[k], t); dtm[k] = np.minimum(dtm[k], l); wet[k] |= w
            print("tile", n + 1, flush=True)
    dsm, dtm, wet = (a.reshape(H, W) for a in (dsm, dtm, wet))
    dtm[~np.isfinite(dtm)] = np.nan
    dsm[~np.isfinite(dsm)] = np.nan
    np.save(CACHE / "dsm_raw.npy", dsm)
    dtm, hole = fill(dtm)
    dsm = np.where(np.isfinite(dsm), dsm, dtm)
    np.save(CACHE / "dsm.npy", dsm.astype(np.float32))
    np.save(CACHE / "dtm.npy", dtm.astype(np.float32))
    np.save(CACHE / "wet.npy", wet)
    print("dsm", np.percentile(dsm, [0, 1, 50, 99, 100]), "ground holes", hole.mean())
    leafy()
    lawns.main()
