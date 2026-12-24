# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Closes the canopy of the woods. A search for treetops finds the tallest trees only; between them the laser scan still
sees leaves and needles from one end of the forest to the other. Every such gap gets a tree as high as the scan there.

Measured: that something grows there and how high. A guess: where exactly the trunk stands, and what kind of tree it is."""
import numpy as np, shapely
from scipy import ndimage as ndi
from scipy.spatial import cKDTree
import species

STEP = 4                                                # metres between the places that are tried
YOUNG = .3                                              # share of the new trees that stand lower, under the others


def disc(shown, x, y, r):
    """Mark the cells (1 m) below a crown."""
    k = int(r) + 1; j, i = max(0, int(y) - k), max(0, int(x) - k); part = shown[j:int(y) + k + 1, i:int(x) + k + 1]
    J, I = np.ogrid[j:j + part.shape[0], i:i + part.shape[1]]; part |= (I + .5 - x) ** 2 + (J + .5 - y) ** 2 < r * r


def fill(T, cr, woods, canopy, ox, oy, rng):
    """T: rows of [x, y, height, kind], cr: crown radii, woods: forest floor and canopy: height above ground, both on the 1 m grid
    whose corner lies at (ox, oy). Returns both lists with the new trees at the end."""
    shown, taken = np.zeros((2, *woods.shape), bool); inside = woods[np.clip((T[:, 1] - oy).astype(int), 0, len(woods) - 1), np.clip((T[:, 0] - ox).astype(int), 0, woods.shape[1] - 1)]
    for x, y, r in zip(T[inside, 0] - ox, T[inside, 1] - oy, cr[inside]): disc(shown, x, y, r); disc(taken, x, y, r)
    high = ndi.median_filter(np.where(woods, canopy, 0), 3); open_ = woods & (high > 4); before = (shown & open_).sum() / max(1, open_.sum())
    near = cKDTree(T[:, :2]); is_con = np.isin(T[:, 3].astype(int) & 7, (1, 5)); new, wide = [], []
    for shift in (0, STEP // 2):                          # the second round tries the places in between
        J, I = np.mgrid[int(shift):woods.shape[0] - STEP:STEP, shift:woods.shape[1] - STEP:STEP]; y, x = (a.ravel() + rng.uniform(0, STEP, a.size) for a in (J, I)); j, i = y.astype(int), x.astype(int)
        ok = open_[j, i] & ~taken[j, i]; x, y, j, i = x[ok], y[ok], j[ok], i[ok]; d, k = near.query(np.column_stack([x + ox, y + oy]), k=3); order = rng.permutation(len(x))
        for n in order:
            if taken[j[n], i[n]] or d[n, 0] < 1.8: continue
            h = float(high[j[n], i[n]]); con = (is_con[k[n]].mean() > .4 or h > 22) and rng.random() > .12; low = rng.random() < YOUNG and h > 14; h *= rng.uniform(.4, .65) if low else rng.uniform(.86, 1)
            kind = 1 if con else 3 if h < 7 else 0; r = min(np.clip(.13 * h + 1, 1.4, 5) if con else np.clip(.24 * h + 1, 1.6, 5.5), d[n, 0] + 1.5)
            new.append([x[n] + ox, y[n] + oy, h, kind + 256 * species.guess_year(kind, rng.random(), True)]); wide.append(r); disc(shown, x[n], y[n], r); disc(taken, x[n], y[n], r * 1.25 + .5)
    print("woods: crowns cover", round(float(before), 2), "of the canopy in the scan, with", len(new), "more trees", round(float((shown & open_).sum() / max(1, open_.sum())), 2), flush=True)
    return (np.concatenate([T, new]), np.concatenate([cr, wide])) if new else (T, cr)


def closed(canopy, ox, oy, cell=4, least=900):
    """Where treetops touch, over at least `least` square metres: nobody mows there, whatever the map says. canopy as in fill()."""
    h, w = (n // cell * cell for n in canopy.shape); high = (canopy[:h, :w] > 5).reshape(h // cell, cell, w // cell, cell).mean(axis=(1, 3)).astype(np.float32)
    full = ndi.binary_opening(ndi.uniform_filter(high, 5) > .8, iterations=2); lab, n = ndi.label(full); size = np.bincount(lab.ravel()) * cell ** 2; full &= size[lab] >= least; rows = []
    for j, row in enumerate(full):
        d = np.flatnonzero(np.diff(np.concatenate([[0], row, [0]]))); rows += [shapely.box(a * cell + ox, j * cell + oy, b * cell + ox, (j + 1) * cell + oy) for a, b in d.reshape(-1, 2)]
    return shapely.union_all(rows).buffer(cell).buffer(-1.5 * cell).buffer(cell / 2).simplify(1)


ONE, ROOM = 1.5, 2.5         # metres between two trees of the city's list, and between a tree that was only guessed from the scan and any other one


def singles(T, wild):
    """Which trees to keep so that no two stand in each other. The city's list has some trees twice, a young one beside the old one it
    replaces, and hundreds of trees without a known place piled up on two spots. A listed tree goes before a guessed one and a tall one
    before a small one. Woods (`wild`) may be dense, but the same listed tree stands there once as well."""
    sure = (T[:, 3].astype(int) & 16) > 0; first = np.lexsort((-T[:, 2], ~sure)); place = np.empty(len(T), int); place[first] = np.arange(len(T)); keep = np.ones(len(T), bool); near = {}
    p = cKDTree(T[:, :2]).query_pairs(ROOM, output_type="ndarray"); d = np.hypot(*(T[p[:, 0], :2] - T[p[:, 1], :2]).T); both = sure[p[:, 0]] & sure[p[:, 1]]; p = p[np.where(both, d < ONE, ~(wild[p[:, 0]] & wild[p[:, 1]]))]
    for a, b in p: near.setdefault(max(a, b, key=place.__getitem__), []).append(min(a, b, key=place.__getitem__))
    for k in sorted(near, key=place.__getitem__): keep[k] = not keep[near[k]].any()
    print("trees that stood in another one, left out", int((~keep).sum()), "listed", int((~keep & sure).sum())); return keep


def beside(T, things, free, room=1.3):
    """Trees whose trunk stands in a lamp, a pole or a bench step aside, as far as `room` metres from it. Both places are only known to
    about a metre. free: function (x, y) -> where a tree may stand. No tree steps into the next one. A tree that finds no place stays where it is."""
    if not len(things): return T
    T = T.copy(); kd = cKDTree(things); d, k = kd.query(T[:, :2]); moved = 0; trees = cKDTree(T[:, :2])
    for i in np.flatnonzero(d < room - .4):
        x, y = things[k[i]]; a = np.arctan2(T[i, 1] - y, T[i, 0] - x) + np.radians([0, 45, -45, 90, -90, 135, -135, 180]); q = np.column_stack([x + np.cos(a) * room, y + np.sin(a) * room]); ok = free(q[:, 0], q[:, 1]) & (kd.query(q)[0] > room - .1)
        for j in trees.query_ball_point(T[i, :2], 2 * room + ONE): ok &= (j == i) | (np.hypot(*(q - T[j, :2]).T) > ONE)      # nor into the next tree
        if ok.any(): T[i, :2] = q[ok.argmax()]; moved += 1
    print("trees that stood in a lamp, a pole or a bench, moved aside", moved, "of", int((d < room - .4).sum())); return T
