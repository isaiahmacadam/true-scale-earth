# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Overgrown bluffs above a beach: steep banks of sand and clay under brambles, shrubs and small trees.

The land in the game is a smooth surface through heights 4 m apart. It can draw such a bank only as a pale slope or, where it is steepest, as a wall of concrete.
This reads the real one from the laser scan: a skin of one height for every metre, the ground with the thicket on it, and the places of the taller shrubs.
src/world/bluffs.js lays it over the land there and leaves out where a wall still stands. Steps 03, 05 and 06 read that file too: no quay lies on its treetops, no terrace gets a wall on it, and the land below the leaves has a height
for every metre, so that the bank is as steep as in truth and the lawn above it stays level up to the brink. Where to look is written by hand: `areas` in cities/<city>/bluffs.json. No building, road or path
is covered, and no bank without plants: what stands there bare is a wall that somebody built. Needs steps 01, 02 and 05, takes half a minute, writes the rest of that file."""
import json
import numpy as np, scipy.ndimage as ndi, shapely
from common import *
from raster import burn
from promenade import BANK

NEAR = 60          # metres from the sea
STEEP, HIGH = .45, 2.5       # slope, and metres of height within 9 m, from which on it is a bluff
LEAFY = .5         # share of the places nearby where the scan met leaves above the ground
LEAST = 60         # m2 of bluff that are worth it
THICK, OF = 2.2, .6          # metres of thicket that belong to the skin at most, and how much of its height the skin has: between the shrubs one looks deeper
APART = 2.6        # metres between two of the taller shrubs
BRINK, SOFT = 9, 5           # metres around a bluff that are measured by the metre too, and how many of them go over into the land around


def pack(rows, plants):
    """Rows and shrubs as they stand in bluffs.json: every number says only how far it lies from what the numbers before it let one expect, which is a third of the size. `unpack` in src/world/bluffs.js is the same way back."""
    skin, below, was = [], {}, (0, 0)
    for y, x, *z in rows:
        here = {(x + i, y): v for i, v in enumerate(z)}; below = {k: v for k, v in below.items() if k[1] >= y - 1}; skin.append([y - was[0], x - was[1], *(v - guess(here, below, x + i, y) for i, v in enumerate(z))]); below |= here; was = y, x
    plants = sorted(plants); return skin, [[x - a, y - b, h] for (x, y, h), (a, b, _) in zip(plants, [[0, 0, 0]] + plants)]


def guess(here, below, x, y):
    """The height to expect at a place: beside its neighbour, as the row below goes on there."""
    left, low, corner = here.get((x - 1, y)), below.get((x, y - 1)), below.get((x - 1, y - 1)); return left + low - corner if None not in (left, low, corner) else left if left is not None else low or 0


def unpack(packed):
    """The rows again, [y, x of the first, decimetres above the sea...]."""
    rows, below, y, x = [], {}, 0, 0
    for dy, dx, *d in packed:
        y += dy; x += dx; here = {}; below = {k: v for k, v in below.items() if k[1] >= y - 1}
        for i, v in enumerate(d): here[x + i, y] = v + guess(here, below, x + i, y)
        rows.append([y, x, *here.values()]); below |= here
    return rows


def cells():
    """The square metres of this map that are bluff, as bluffs.json has them from the last time that this file ran."""
    m = np.zeros((H // 2, W // 2), bool); f = ROOT / "cities" / CITY / "bluffs.json"; x0, y0 = int(X0 - OX), int(Y0 - OY)
    for y, x, *z in unpack(json.loads(f.read_text())["skin"]) if f.exists() else []:
        if 0 <= y - y0 < H // 2: m[y - y0, np.clip(x - x0, 0, W // 2):np.clip(x - x0 + len(z), 0, W // 2)] = True
    return m


def by_the_metre():
    """Adds the bluffs to crag.npy (see promenade.cliffs): the ground of the scan, which goes over into the plain grid some metres away."""
    m = cells()
    if not m.any(): return
    grow = lambda m: np.pad(m, ((0, 1), (0, 1)), "edge"); crag = np.load(CACHE / "crag.npy"); sea = grow(np.load(CACHE / "sea.npy")); grid = drawn(0, 1, name="ground4_low.npy"); cut = np.abs(grid - drawn(0, 1)) > 1; m = grow(m)
    hold = ndi.binary_dilation(m, iterations=BRINK) & ~sea & ~cut & (crag == 0); t = np.clip(ndi.distance_transform_edt(hold) / SOFT, 0, 1); n = 0
    for w in ndi.find_objects(ndi.label(ndi.binary_dilation(hold, iterations=3))[0]):
        j, i = (slice(max(s.start, 1), min(s.stop, k - 1)) for s, k in zip(w, crag.shape)); d = np.asarray(np.load(CACHE / "dtm.npy", mmap_mode="r")[j.start * 2 - 1:j.stop * 2 - 1, i.start * 2 - 1:i.stop * 2 - 1], np.float32)      # the four heights around a whole metre
        z = ndi.gaussian_filter(ndi.median_filter(d.reshape(d.shape[0] // 2, 2, d.shape[1] // 2, 2).mean((1, 3)), 3), .8); g, h, s = grid[j, i], hold[j, i], t[j, i]; q = g + (z - g) * s * s * (3 - 2 * s)
        crag[j, i][h] = np.clip(np.round((q[h] + 20) * 100), 1, BANK - 1).astype(np.uint16) + BANK; n += int(h.sum())
    np.save(CACHE / "crag.npy", crag); print("bluffs, land by the metre:", n, "m2", flush=True)


def grids(x0, y0, x1, y1):
    """Ground and surface of the scan in one window, a value for every metre."""
    j, i = int((y0 + OY - Y0) * 2), int((x0 + OX - X0) * 2); s = np.s_[j:j + (y1 - y0) * 2, i:i + (x1 - x0) * 2]; one = lambda a: a.reshape(y1 - y0, 2, x1 - x0, 2).mean((1, 3))
    g = np.nan_to_num(np.asarray(np.load(CACHE / "dtm.npy", mmap_mode="r")[s], np.float32)); d = np.asarray(np.load(CACHE / "dsm_raw.npy", mmap_mode="r")[s], np.float32); return one(g), one(np.where(np.isnan(d), g, d))


def find(g, top, dry, taken):
    """-> which cells are bluff. dry: metres from the sea, 0 in it. taken: cells of houses and ways."""
    z = ndi.gaussian_filter(g, 1); gy, gx = np.gradient(z); high = ndi.maximum_filter(z, 9) - ndi.minimum_filter(z, 9); leafy = ndi.uniform_filter((top - g > .35).astype(np.float32), 5)
    m = (dry > 0) & (dry < NEAR) & (np.hypot(gx, gy) > STEEP) & (high > HIGH) & (leafy > LEAFY) & ~taken; m = ndi.binary_closing(m, iterations=2) & ~taken & (dry > 0)
    lab, n = ndi.label(m, np.ones((3, 3))); size = ndi.sum_labels(m, lab, np.arange(n + 1)); m &= size[lab] >= LEAST; return ndi.binary_dilation(m) & ~taken & (dry > 0)


def shrubs(m, tall):
    """The highest places first, none closer than APART to another."""
    j, i = np.nonzero(m & (tall > .7)); out = []; free = np.ones(m.shape, bool); r = int(np.ceil(APART)); w = np.hypot(*np.mgrid[-r:r + 1, -r:r + 1]) < APART
    for k in np.argsort(-tall[j, i], kind="stable"):
        a, b = j[k], i[k]
        if free[a, b] and r <= a < m.shape[0] - r and r <= b < m.shape[1] - r: free[a - r:a + r + 1, b - r:b + r + 1] &= ~w; out.append((a, b, float(tall[a, b])))
    return out


def main():
    f = ROOT / "cities" / CITY / "bluffs.json"; spec = json.loads(f.read_text()); G = np.load(CACHE / "ground.pkl", allow_pickle=True)["final"]; sea = np.load(CACHE / "sea.npy", mmap_mode="r"); B = json.loads((CACHE / "buildings.json").read_text()); rows, plants = [], []
    for x0, y0, x1, y1 in (a["box"] for a in spec["areas"]):
        g, top = grids(x0, y0, x1, y1); box = shapely.box(x0, y0, x1, y1); j, i = int(y0 + OY - Y0), int(x0 + OX - X0); dry = ndi.distance_transform_edt(~np.asarray(sea[j:j + y1 - y0, i:i + x1 - x0]))
        house = shapely.union_all([shapely.make_valid(shapely.Polygon(p["o"][0] if np.ndim(p["o"][0][0]) else p["o"])) for b in B if x0 - 40 < b["c"][0] < x1 + 40 and y0 - 40 < b["c"][1] < y1 + 40 for p in b["prisms"]]).buffer(1)
        ways = shapely.union_all([shapely.make_valid(G[k]).intersection(box) for k in ("road", "alley", "sidewalk", "path", "bike", "plaza") if k in G]).buffer(.6)
        cells = shapely.points(*np.meshgrid(np.arange(x0, x1) + .5, np.arange(y0, y1) + .5)); taken = np.zeros(g.shape, bool)
        for s in (house, ways): shapely.prepare(s); taken |= shapely.contains(s, cells)
        m = find(g, top, dry, taken); over = np.clip(top - g, 0, THICK); skin = ndi.gaussian_filter(g, .7) + ndi.gaussian_filter(over, 1) * OF
        for a in np.flatnonzero(m.any(1)):
            d = np.diff(np.pad(m[a].astype(int), 1)); rows += [[int(y0 + a), int(x0 + b), *(int(v) for v in np.round(skin[a, b:c] * 10))] for b, c in zip(np.flatnonzero(d == 1), np.flatnonzero(d == -1))]
        plants += [[int(x0 + b), int(y0 + a), round(min(t, 6.), 1)] for a, b, t in shrubs(m, np.clip(top - g, 0, 9))]; print(m.sum(), "m2 of overgrown bluff", flush=True)
    rows, plants = pack(rows, plants)
    line = lambda k, l: f' "{k}": [\n  ' + ",\n  ".join(", ".join(json.dumps(r, separators=(",", ":")) for r in l[n:n + 12]) for n in range(0, len(l), 12)) + "\n ]"
    f.write_text("{\n" + ",\n".join([*(f" {json.dumps(k)}: {json.dumps(spec[k])}" for k in ("_help", "name", "source", "guess", "areas")), line("skin", rows), line("shrubs", plants)]) + "\n}\n"); print(len(rows), "rows,", len(plants), "shrubs,", f.stat().st_size // 1024, "KB")


if __name__ == "__main__": main()
