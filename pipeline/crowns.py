# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""How wide a tree's crown really is. The city's list gives a tree's height and its trunk, and a guess of the crown from those two draws
every kind as broad as the next: young sweetgums and swamp cypresses, slim in life, came out as domes. Where a tree on the list stands free, the
laser scan shows its crown from above: from the trunk outwards in sixteen directions, how far do the boughs go until there is only the ground?
A direction in which another crown or a house begins says nothing. Trees that nobody can tell apart from above keep the guess."""
import numpy as np

RAYS, STEP, FAR = 16, .25, 11       # m
LOW = 1.6                           # m above the ground: lower than this there are no boughs, only shrubs and people
RISE = 1.                           # m: climbs the scan again by this much, another crown begins
FREE = 10                           # of the sixteen directions have to end on the ground
REACH = 1.5                         # m: so far the mapped place may lie off the top
CELL = .25                          # m: the scan keeps the highest echo of a cell of half a metre, so an edge seems half a cell further out
AGREE = 2.5                         # m: a scan that finds another height saw another tree
LEAST, MOST = .5, 2.                # of the guess: beyond that something else was measured


def measured(xy, size, wide, top, ground, shut, x0, y0, many=4000):
    """The crowns' radii. xy, size, wide: places, heights and guessed radii of the listed trees. top: the highest echo in cells of half
    a metre. ground, shut: its height and where a house or a deck is, in cells of a metre. x0, y0: their corner. -> the radii, and which of them were measured"""
    parts = [some(xy[k:k + many], size[k:k + many], wide[k:k + many], top, ground, shut, x0, y0) for k in range(0, len(xy), many)]      # all at once would need gigabytes
    return np.concatenate([p[0] for p in parts]), np.concatenate([p[1] for p in parts])


def some(xy, size, wide, top, ground, shut, x0, y0):
    out, H, W = wide.copy(), *top.shape
    def cells(x, y): return np.clip(((y - y0) * 2).astype(int), 0, H - 1), np.clip(((x - x0) * 2).astype(int), 0, W - 1)
    def high(j, i): return np.maximum(top[j, i] - ground[j // 2, i // 2], 0)
    # the top of the crown near the mapped place
    a = np.arange(-REACH, REACH + .01, .5); u, v = (q.ravel() for q in np.meshgrid(a, a)); near = np.hypot(u, v) <= REACH + .01; u, v = u[near], v[near]
    X, Y = xy[:, :1] + u, xy[:, 1:] + v; z = high(*cells(X, Y)); heavy = z ** 4 + 1e-6; middle = [(q * heavy).sum(1) / heavy.sum(1) for q in (X, Y)]; peak = z.max(1)
    # outwards from there
    t = np.arange(STEP, FAR + .01, STEP); k = np.arange(RAYS) * 2 * np.pi / RAYS
    j, i = cells(middle[0][:, None, None] + np.cos(k)[:, None] * t, middle[1][:, None, None] + np.sin(k)[:, None] * t); z = high(j, i)
    end = z < LOW; first = np.where(end.any(2), end.argmax(2), len(t)); before = np.arange(len(t)) < first[..., None]
    lowest = np.minimum.accumulate(np.where(before, z, 99), axis=2); again = (before & (z > lowest + RISE)).any(2); house = (shut[j // 2, i // 2] & (np.arange(len(t)) <= first[..., None])).any(2)
    open_ = end.any(2) & ~again & ~house; r = np.where(open_, t[np.minimum(first, len(t) - 1)] - CELL, np.nan)
    ok = (open_.sum(1) >= FREE) & (np.abs(peak - size) < AGREE) & (peak > LOW + 1)
    if ok.any(): m = np.sqrt(np.nanmean(r[ok] ** 2, axis=1)); fits = (m > wide[ok] * LEAST) & (m < wide[ok] * MOST); ok[np.flatnonzero(ok)[~fits]] = False; out[ok] = m[fits]
    return out, ok
