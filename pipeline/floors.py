# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Paving beside the water lies as flat as the scan shows it. The ground of the game has one height every 4 m, and beside a raised
flower bed or a planter it mixes both: the paving bulged by half a metre where it meets the bed. So wherever the scan sees level
paving and the grid is off, the ground gets a height per metre, in the same file as the rock beside the seawall (crag.npy).
Used by step 06. Only near the water, where a walk is wide and everything else is level."""
import numpy as np, scipy.ndimage as ndi, shapely
from common import *
from promenade import BANK
from raster import burn

NEAR = 90                # metres from the water
OFF, WILD = .2, 1.6      # metres between grid and scan: from here on it is worth a repair, and from here on the scan sees something else, a roof or a deck
HARD = {"paved", "plaza", "path", "bike", "seawalk", "brickwalk", "fan", "boards", "setts", "slab", "brick", "pebble", "band", "stripe", "crossbrick"}      # kinds of ground with a level surface
LEAST = 12               # square metres that have to be off in one place
EVEN = .16               # metres between the highest and the lowest scanned point on 2 x 2 m of paving
SLOPE = .3              # nobody lays paving this steep
EASE = 4                 # metres over which the ground goes back to the grid


def seen(scan, j, i):
    """What the scan has within 1 m of whole metres (row, column): the middle height where it is even, else nothing."""
    s = np.stack([scan[np.clip(2 * j + a, 0, scan.shape[0] - 1), np.clip(2 * i + b, 0, scan.shape[1] - 1)] for a in range(-2, 2) for b in range(-2, 2)], 1).astype(np.float32)
    n = np.isfinite(s); low, high = np.where(n, s, 1e9).min(1), np.where(n, s, -1e9).max(1)
    return np.where((n.sum(1) > 9) & (high - low < EVEN), np.where(n, s, 0).sum(1) / np.maximum(n.sum(1), 1), np.nan)


def mend(z, grid, walk, free):
    """The new heights where they hold, else nan. z: what the scan sees on paving, else nan. walk: paving, free: 1 where the ground may
    change, falling to 0 beside roads, houses and decks. A place where the paving would get steeper than it was stays as it is."""
    off = np.abs(z - grid); known = off < WILD; bad = known & (off > OFF); lab, n = ndi.label(ndi.binary_dilation(bad, iterations=2))
    core = bad & (np.bincount(lab[bad], minlength=n + 1)[lab] >= LEAST); hold = ndi.binary_dilation(core, iterations=EASE + 3) & (free > 0); new, lab = np.full(z.shape, np.nan, np.float32), ndi.label(hold)[0]
    slope = lambda q: np.hypot(*np.gradient(q))
    for k, (r, c) in enumerate(ndi.find_objects(lab)):
        win = slice(max(r.start - 8, 0), r.stop + 8), slice(max(c.start - 8, 0), c.stop + 8); here, g, on, sure = lab[win] == k + 1, grid[win], walk[win], known[win]; q = np.where(sure, z[win], 0)
        out, seen_ = np.zeros(g.shape, np.float32), np.zeros(g.shape, np.float32)
        for wide in (1.2, 2.5, 5):                       # a gap under a tree is bridged from further away
            w = ndi.gaussian_filter(sure.astype(np.float32), wide); v = ndi.gaussian_filter(q, wide) / np.maximum(w, 1e-4); t = np.clip(w * 8 - .4, 0, 1) * (1 - seen_); out += v * t; seen_ += t
        far, (j, i) = ndi.distance_transform_edt(~on, return_indices=True); d = np.where(seen_ > .02, out / np.maximum(seen_, .02) - g, 0) * seen_; d = d[j, i] * np.clip(1 - far / EASE, 0, 1)      # beside the paving it runs out into the bed
        d = ndi.gaussian_filter(d, .7) * np.clip(ndi.distance_transform_edt(here) / EASE, 0, 1) * free[win]; h = g + d; m = here & on & ndi.binary_dilation(sure, iterations=1)      # paving that the scan really sees
        fine = lambda m: (slope(h)[m] > SLOPE).sum() <= 1.15 * (slope(g)[m] > SLOPE).sum() + 4
        if fine(m) and fine(here & on): new[win] = np.where(here & (np.abs(d) > .01), h, new[win])
    return new


def lay(G):
    """Adds the paving near the water to crag.npy."""
    f = G["final"]; sea = np.load(CACHE / "sea.npy"); grow = lambda m: np.pad(m, ((0, 1), (0, 1)), "edge")
    near = grow(ndi.distance_transform_edt(~sea) < NEAR) & ~grow(ndi.binary_dilation(sea, iterations=2)); walk = near & grow(burn([shapely.union_all([f[k] for k in HARD if k in f] + [q[1] for q in G["paving"].lay if q[0] in HARD]).buffer(-.5)], 1.0) > 0)
    solid = grow(burn([f["road"], f["alley"], G["road_deck"], G["rail_deck"], G["step"], built(), *shapely.get_parts(shapely.union_all([r["geometry"] for r in layer("building")]))], 1.0) > 0)
    free = np.clip(ndi.distance_transform_edt(~solid) / 3, 0, 1).astype(np.float32); crag = np.load(CACHE / "crag.npy"); free[ndi.binary_dilation(crag > 0, iterations=3)] = 0
    grid = drawn(0, 1, name="ground4_low.npy"); j, i = np.nonzero(walk & (free > 0)); z = np.full(grid.shape, np.nan, np.float32); z[j, i] = seen(np.load(CACHE / "dsm_raw.npy", mmap_mode="r"), j, i)
    new = mend(z, grid, walk, free); hold = np.isfinite(new) & (crag == 0); crag[hold] = np.clip(np.round((new[hold] + 20) * 100), 1, BANK - 1).astype(np.uint16) + BANK; np.save(CACHE / "crag.npy", crag)
    lab, n = ndi.label(hold); big = np.argsort(-np.bincount(lab[hold], minlength=n + 1))[:12]; print("paving beside the water as level as in the scan:", int(hold.sum()), "m2 in", n, "places, the largest at", [(int(x + X0 - OX), int(y + Y0 - OY)) for y, x in ndi.center_of_mass(hold, lab, [k for k in big if k])], flush=True)
