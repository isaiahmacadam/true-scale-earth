# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""The game draws the land as a smooth surface through heights 4 m apart. Where a street runs along the top or the foot of a wall, that surface mixes
the two levels: the edge of the roadway sank by up to 1.7 m, and a bridge that began there started with a bump. Here the few heights around such a
place are chosen anew, so that the roadway lies as it was measured and the land beside it, which nobody rides on, takes the slope."""
import numpy as np, scipy.ndimage as ndi
from scipy.sparse import coo_matrix, vstack, diags
from scipy.sparse.linalg import lsqr

SAG = .15           # metres: from here on it can be felt
STEEP = .45         # metres of drop in a metre: steeper than any street
REACH = 3           # heights on each side of the place that may change: 12 m
WALK = .4           # how much a sidewalk or a path counts, against 1 for the roadway
LAND = .12          # how much the other land counts, against 1 for the roadway
BESIDE = .04        # and within a grid's width of the roadway, where the slope has to go
UNDER = .3          # metres that the ground stays below a bridge
OVER = .3           # of the height of the wall: how far a height may go beyond the land around it, to draw the edge sharper. More makes pits and mounds in the next path
CALM = .15          # how much each height counts that stays where it was
MEET = .03          # the same where a street goes on to a bridge, within 8 m: there the ground has to meet the deck
FAR = 4             # metres from the edge of a bridge where that begins: at its end both have to meet


def parts(n0, n1, size):
    """Which three heights the metres n0 to n1 are mixed from, and how much of each, as common.drawn does it. `size`: how many heights there are."""
    f = np.clip((np.arange(n0, n1) + .5) / 4, 1, size - 1.001); i = f.astype(int); u = f - i
    return np.stack([i - 1, i, np.minimum(i + 1, size - 1)], 1), np.stack([(1 - u) ** 2 / 2, 1 - (1 - u) ** 2 / 2 - u * u / 2, u * u / 2], 1)


def span(ground, a0, a1, b0, b1):
    """The lowest and the highest that the heights a0 to a1, b0 to b1 may be: what the land has within 8 m of each, and `OVER` of the difference more. Whole metres of the sea bed count too."""
    near = np.pad(ground[a0 * 4:a1 * 4, b0 * 4:b1 * 4], 8, mode="edge"); blocks = near.reshape(a1 - a0 + 4, 4, b1 - b0 + 4, 4)
    low, high = ndi.minimum_filter(blocks.min(axis=(1, 3)), 3)[2:-2, 2:-2], ndi.maximum_filter(blocks.max(axis=(1, 3)), 3)[2:-2, 2:-2]; more = (high - low) * OVER + SAG
    return low - more, high + more


def level(ground):
    """Where somebody can ride or walk: at least on one side, along each axis, the ground goes on without a drop. What the map calls a path on the side of a wall is none."""
    out = np.ones(ground.shape, bool)
    for axis in (0, 1):
        d = np.abs(np.diff(ground, axis=axis)); far = np.full_like(np.take(d, [0], axis), np.inf); out &= np.minimum(np.concatenate([far, d], axis), np.concatenate([d, far], axis)) < STEEP
    return out


def within(A, b, least, most, calm):
    """The changes that bring A times them nearest to b, none beyond its limits, each held back by `calm`: what wants to go farther stays at its limit, and the rest is solved again around it."""
    d, free = np.zeros(A.shape[1]), np.ones(A.shape[1], bool); A = A.tocsc()
    for _ in range(6):
        d[free] = lsqr(vstack([A[:, free], diags(calm[free])]).tocsr(), np.concatenate([b - A[:, ~free] @ d[~free], np.zeros(free.sum())]), iter_lim=200)[0]; out = free & ((d < least - .02) | (d > most + .02)); d = np.clip(d, least, most)
        if not out.any() or not (free & ~out).any(): break
        free &= ~out
    return d


def streets(q, ground, seen, road, deck, sea, walk=None, below=None):
    """`q`: the heights 4 m apart. `ground`: the land as measured, once per metre, `seen`: as the game draws it from `q`, `road`: the roadways, `walk`: other ways, which count less,
    `deck`: the heights of the bridges, else nan, `sea`, `below`: the floor of the passages below bridges, which counts like a roadway: between two banks it once came out 1.2 m too high, and nobody could pass. -> the heights with every roadway in its place, and what was done: (m2, east, north in cells, worst before, worst after)."""
    q, seen = q.astype(np.float32).copy(), seen.copy(); bridge = np.isfinite(deck)
    if below is not None: road, bridge = road | below, bridge & ~below
    way = (road if walk is None else road | walk) & ~bridge & ~sea & level(ground); off = np.where(way, ground - seen, 0); inner = ndi.binary_erosion(bridge, iterations=FAR); beside = ndi.binary_dilation(way, iterations=4)
    off[:4] = off[-4:] = 0; off[:, :4] = off[:, -4:] = 0      # at the edge of the map the surface has no heights to lean on
    spot, n = ndi.label(ndi.binary_dilation(np.abs(off) > SAG, iterations=6)); done = []
    for k, (sj, si) in enumerate(ndi.find_objects(spot), 1):
        bad = (spot[sj, si] == k) & (np.abs(off[sj, si]) > SAG)
        if bad.sum() < 4: continue
        a0, a1, b0, b1 = max(0, sj.start // 4 - REACH), min(q.shape[0], sj.stop // 4 + 1 + REACH), max(0, si.start // 4 - REACH), min(q.shape[1], si.stop // 4 + 1 + REACH)
        y0, y1, x0, x1 = max(0, a0 * 4 - 6), min(way.shape[0], a1 * 4 + 6), max(0, b0 * 4 - 6), min(way.shape[1], b1 * 4 + 6); box = np.s_[y0:y1, x0:x1]
        (jy, wy), (jx, wx) = parts(y0, y1, q.shape[0]), parts(x0, x1, q.shape[1]); h, w = y1 - y0, x1 - x0
        row = np.broadcast_to(np.arange(h * w).reshape(h, w, 1, 1), (h, w, 3, 3)); node_j, node_i = np.broadcast_to(jy[:, None, :, None], row.shape), np.broadcast_to(jx[None, :, None, :], row.shape)
        share = wy[:, None, :, None] * wx[None, :, None, :]; mine = (node_j >= a0) & (node_j < a1) & (node_i >= b0) & (node_i < b1)
        A = coo_matrix((share[mine], (row[mine], ((node_j - a0) * (b1 - b0) + node_i - b0)[mine])), (h * w, (a1 - a0) * (b1 - b0))).tocsr()
        now = seen[box]; roof = np.where(bridge[box], np.maximum(deck[box] - np.where(inner[box], UNDER, .05), now), np.inf); want, much = np.where(way[box], ground[box] - now, 0), np.where(way[box], np.where(road[box], 1., WALK), np.where(bridge[box] | sea[box], .02, np.where(beside[box], BESIDE, LAND)))
        least, most = (v.ravel() - q[a0:a1, b0:b1].ravel() for v in span(ground, a0, a1, b0, b1)); least, most = np.minimum(least, 0), np.maximum(most, 0)
        ends = (road[a0 * 4:a1 * 4, b0 * 4:b1 * 4] & ndi.binary_dilation(bridge[a0 * 4:a1 * 4, b0 * 4:b1 * 4], iterations=2)).reshape(a1 - a0, 4, b1 - b0, 4).any(axis=(1, 3)); calm = np.where(ndi.binary_dilation(ends, np.ones((3, 3)), 2), MEET, CALM).ravel()
        for _ in range(4):          # under a bridge the ground may lie anywhere, as long as it does not come through. Where it carries the roadway already, at the bridge's end, it stays: pushed down there, it left a step across the road
            d = within(diags(much.ravel()) @ A, (much * want).ravel(), least, most, calm); after = now + (A @ d).reshape(h, w); high = after > roof
            if not (after > roof + .05).any(): break
            want = np.where(high, roof - now, want); much = np.where(high, 1., much)
        rest, was = (np.where(way[box], np.abs(ground[box] - z), 0) for z in (after, now)); main = road[box]
        if (rest ** 2).sum() > .7 * (was ** 2).sum() or (rest[main] ** 2).sum() > (was[main] ** 2).sum() + .5: continue      # it would not help, or a sidewalk only at the cost of the street
        q[a0:a1, b0:b1] += d.reshape(a1 - a0, b1 - b0); seen[box] = after; done.append((int(bad.sum()), si.start + int(bad.any(0).nonzero()[0].mean()), sj.start + int(bad.any(1).nonzero()[0].mean()), round(float(was.max()), 2), round(float(rest.max()), 2)))
    return np.round(q * 50) / 50, done
