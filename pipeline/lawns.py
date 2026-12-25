# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Where the ground is lawn although no map says so.

The laser of the scan is infrared, and grass throws back far more of it than asphalt, concrete or stone. The scan keeps the strength
of every echo, so an open lawn stands out as clearly as in a photo from above. Land that nobody has mapped is paved by default
(step 05); this finds the lawns in it: medians, corners, courtyards, gardens around towers.

usage: CITY=<city> python pipeline/lawns.py        after step 01, writes shine.npz to the cache. Step 02 runs it too

Asphalt is the measure: how strong an echo is depends on the scanner, but a lawn returns at least 1.55 times what the city's streets
do, and its middle 1.7 times. Of the streets themselves 1 in 100 square metres passes, mostly medians; nothing but unmapped land is
ever changed by it. Below a tree the scan says little: there the ground is what the nearest open ground is."""
import sys
from multiprocessing import Pool
import numpy as np, shapely
from scipy import ndimage as ndi
from common import *
from raster import burn

EDGE, HEART = 1.55, 1.7      # strength of the echo against that of asphalt: at the edge of a lawn, and over a good part of it
SMALL = 30                   # m2
SHADE = 7                    # m: how far the open ground beside a tree speaks for the ground below it
SLIVER = 1.6                 # m: no strip of paving narrower than this along a lawn
BLOCK, RIM = 400, 40        # cells: the lawns are outlined in squares of this size, with this much around them
SEAM = .12                   # m: how far the outline of a lawn may be off
PART = 2000                  # rows of cells that are worked on at a time
CARS = .5                    # m: what stands higher above the lowest point beside it is not ground


def strength(path):
    """Sum and number of the echoes from the ground, or from a terrace that lies open to the sky, per cell."""
    import laspy
    pts = []
    with laspy.open(path) as f:
        for p in f.chunk_iterator(4_000_000):
            x, y, z, c = np.asarray(p.x), np.asarray(p.y), np.asarray(p.z, np.float32), np.asarray(p.classification)
            ok = (x >= X0) & (x < X1) & (y >= Y0) & (y < Y1) & (c != 7) & (c != 18) & (np.asarray(p.number_of_returns) == 1)      # a pulse that a crown split in several echoes comes back too weak to judge the ground by
            pts.append((((y[ok] - Y0) / RES).astype(np.int32), ((x[ok] - X0) / RES).astype(np.int32), z[ok], np.asarray(p.intensity)[ok].astype(np.float32)))
    j, i, z, v = (np.concatenate(q) for q in zip(*pts))
    if not len(j): return 0, 0, np.zeros((0, 0)), np.zeros((0, 0))
    j0, i0 = j.min() // 2 * 2, i.min() // 2 * 2; j -= j0; i -= i0; hh, ww = (j.max() // 2 + 1) * 2, (i.max() // 2 + 1) * 2
    low = np.full((hh // 2, ww // 2), np.inf, np.float32); np.minimum.at(low, (j // 2, i // 2), z); low = ndi.minimum_filter(low, 3)
    ok = z - low[j // 2, i // 2] < CARS; k = j[ok].astype(np.int64) * ww + i[ok]
    return j0, i0, np.bincount(k, v[ok], minlength=hh * ww).reshape(hh, ww).astype(np.float32), np.bincount(k, minlength=hh * ww).reshape(hh, ww).astype(np.float32)


def write(total, count):
    """The mean around each cell, in 255 steps of 256; 0 is unknown."""
    total, count = ndi.gaussian_filter(total, 1.2), ndi.gaussian_filter(count, 1.2)
    np.savez_compressed(CACHE / "shine.npz", shine=np.where(count > .12, np.clip(total / np.maximum(count, 1e-3) / 256, 1, 255), 0).astype(np.uint8))


def main():
    total, count = np.zeros((H, W), np.float32), np.zeros((H, W), np.float32)
    with Pool(3) as pool:
        for j, i, s, n in pool.imap_unordered(strength, sorted((CACHE / "laz").glob("*.laz"))): a = (slice(j, j + s.shape[0]), slice(i, i + s.shape[1])); total[a] += s; count[a] += n
    write(total, count)


def polygons(mask, j=0, i=0):
    """Smooth outlines of the cells of a mask, whose first cell is row j, column i of the city."""
    import terraces
    out = shapely.transform(shapely.get_parts(terraces.runs(mask, i, j)), lambda c: c * RES + [X0 - OX, Y0 - OY]); out = shapely.get_parts(shapely.union_all(grow(out[shapely.area(out) > 0], 1.4)))
    return shapely.union_all(grow(shapely.get_parts(grow(out, -2.8)), 1.4)).simplify(.25)


def grow(g, d): return shapely.buffer(g, d, quad_segs=4)


def whole(g, edge=None):
    """Without slips and specks. What reaches `edge`, the end of a block, may be larger than it looks."""
    return shapely.union_all([p for p in shapely.get_parts(grow(grow(g, -.7), .7)) if p.geom_type == "Polygon" and (p.area > SMALL or edge is not None and p.intersects(edge))])


def lawn(job):
    """The lawns of one block. The rim around it belongs to its neighbours and only tells how it goes on."""
    mask, j, i, free, core = job; edge = shapely.box(*free.bounds).boundary; out = whole(polygons(mask, j, i).intersection(free), edge)
    if out.is_empty: return out      # nothing to widen, and cutting with an empty area may stop
    rest = free.difference(out)
    thin = rest.difference(grow(grow(rest, -SLIVER / 2), SLIVER / 2 + .05)).intersection(grow(out, SLIVER)); return whole(grow(shapely.union_all([out, thin]), .05).intersection(free), edge).intersection(core)


def shaded(m):
    """Unknown cells take the value of the nearest known one within SHADE. In parts, with a rim of that width: for the whole city at once this took 7 GB."""
    out, rim = np.zeros_like(m), int(SHADE / RES) + 2
    for a in range(0, len(m), PART):
        lo = max(a - rim, 0); part = m[lo:a + PART + rim]; far, (j, i) = ndi.distance_transform_edt(part == 0, return_indices=True)
        out[a:a + PART] = np.where(far * RES < SHADE, part[j, i], 0)[a - lo:][:PART]
    return out


def within(g, x0, y0, x1, y1):
    """The areas of `g` in a rectangle. The quick way stops where a corner of `g` only just touches the rectangle, then the thorough one does it. Both may
    leave a line along the edge, and areas and lines mixed stop whatever cuts them next."""
    try: out = shapely.make_valid(shapely.clip_by_rect(g, x0, y0, x1, y1))
    except shapely.errors.GEOSException: out = shapely.make_valid(g).intersection(shapely.box(x0, y0, x1, y1))
    return shapely.union_all([p for p in shapely.get_parts(shapely.get_parts(out)) if p.geom_type == "Polygon"])


def blocks(mask, free):
    """The city in squares of BLOCK cells, each with a rim: one outline around all lawns of the city took more than 17 GB and half an hour."""
    for j in range(0, len(mask), BLOCK):
        a = max(j - RIM, 0); y = [Y0 - OY + v * RES for v in (a, j + BLOCK + RIM, j, j + BLOCK)]; row = within(free, -1e6, y[0], 1e6, y[1]) if mask[a:j + BLOCK + RIM].any() else None
        for i in range(0, mask.shape[1] if row is not None else 0, BLOCK):
            b = max(i - RIM, 0); q = mask[a:j + BLOCK + RIM, b:i + BLOCK + RIM]; x = [X0 - OX + v * RES for v in (b, i + BLOCK + RIM, i, i + BLOCK)]
            if q.any() and not (land := within(row, x[0], y[0], x[1], y[1])).is_empty: yield q, a, b, land, shapely.box(x[2], y[2], x[3], y[3])


def found(streets, free):
    """The lawns within `free`. `streets`: the roadways, whose asphalt is the measure."""
    if not (CACHE / "shine.npz").exists(): print("no shine.npz: unmapped lawns stay paved, see pipeline/lawns.py"); return shapely.Polygon()
    m = np.load(CACHE / "shine.npz")["shine"].astype(np.float32); road = m[burn([streets.buffer(-1)], RES) > 0]; road = float(np.median(road[road > 0])) if (road > 0).any() else np.inf
    m = shaded(m); lab, n = ndi.label(ndi.binary_opening(m > EDGE * road, np.ones((3, 3)))); size, heart = np.zeros(n + 1, np.int64), np.zeros(n + 1, np.int64)
    for k in range(0, len(m), PART): q = lab[k:k + PART].ravel(); size += np.bincount(q, minlength=n + 1); heart += np.bincount(q[(m[k:k + PART] > HEART * road).ravel()], minlength=n + 1)      # in parts: numpy counts in eight bytes a cell
    del m; good = (size * RES ** 2 > SMALL) & (heart > .35 * size); good[0] = False
    mask = good[lab]; del lab; mask &= ndi.binary_dilation(burn([free], RES) > 0, iterations=RIM // 2)      # the lawns that a map knows are most of them, and nobody asks for those
    with Pool(4) as pool: out = [g for g in pool.imap(lawn, blocks(mask, free)) if not g.is_empty]
    out = whole(shapely.union_all(out, grid_size=.001))
    out = out.simplify(SEAM).buffer(SEAM, join_style="mitre")      # twelve times fewer corners. It reaches a little way under what lies beside it, so that no slit opens; step 05 cuts that off
    print("lawns that no map knows:", round(out.area), "m2, echo of asphalt", round(road * 256), "biggest", sorted([(round(p.area), round(p.centroid.x), round(p.centroid.y)) for p in shapely.get_parts(out)], reverse=True)[:12]); return out


if __name__ == "__main__": sys.exit(main())
