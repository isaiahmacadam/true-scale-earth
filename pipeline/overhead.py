# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""What people walk and ride on above the ground: ramps, gangways, decks and steps of the landmark models (walks.json, written by
tools/built.mjs) and the road bridges. Nothing that grows, lies or stands below may come up through it."""
import json
import math
import numpy as np, shapely
from scipy import ndimage as ndi
from common import CACHE, OX, OY, W, H, X0, Y0

ROOM, SIDE = .8, 2          # metres that rock stays below what people walk on, and how far to the sides of it
NONE = 99


def lowest(side=SIDE):
    """The lowest surface of a model that people walk on within `side` metres of each whole metre, NONE where there is none."""
    f = CACHE / "walks.json"; z = np.full((H // 2 + 1, W // 2 + 1), NONE, np.float32)
    if not f.exists(): return z
    for t in np.array(json.loads(f.read_text()), float).reshape(-1, 3, 3):
        x, y = t[:, 0] + OX - X0, t[:, 1] + OY - Y0; i0, i1, j0, j1 = max(0, math.floor(x.min())), min(W // 2, math.ceil(x.max())), max(0, math.floor(y.min())), min(H // 2, math.ceil(y.max()))
        w = (x[1] - x[0]) * (y[2] - y[0]) - (x[2] - x[0]) * (y[1] - y[0])
        if i1 < i0 or j1 < j0 or abs(w) < 1e-6: continue
        J, I = np.mgrid[j0:j1 + 1, i0:i1 + 1]; u = ((I - x[0]) * (y[2] - y[0]) - (x[2] - x[0]) * (J - y[0])) / w; v = ((x[1] - x[0]) * (J - y[0]) - (I - x[0]) * (y[1] - y[0])) / w
        near = 1.2 / math.sqrt(abs(w)); on = (u > -near) & (v > -near) & (u + v < 1 + near); s = z[j0:j1 + 1, i0:i1 + 1]
        s[on] = np.minimum(s[on], np.clip(t[0, 2] + (t[1, 2] - t[0, 2]) * u + (t[2, 2] - t[0, 2]) * v, t[:, 2].min(), t[:, 2].max())[on])
    return ndi.minimum_filter(z, 2 * side + 1) if side else z


def at(grid, x, y): return grid[np.clip(np.round(np.asarray(y) + OY - Y0).astype(int), 0, grid.shape[0] - 1), np.clip(np.round(np.asarray(x) + OX - X0).astype(int), 0, grid.shape[1] - 1)]


def trees(T, deck, ground, room=1.0, least=3.5):
    """Trees below a bridge or a walkway end `room` metres under it. Returns the heights, 0 for those that have no room at all.
    `deck` and `ground` give the height of the bridge (not a number where there is none) and of the ground at arrays of x, y."""
    x, y, h = T[:, 0], T[:, 1], T[:, 2].copy(); g = ground(x, y); over = np.fmin(deck(x, y), at(lowest(1), x, y)); over = np.where(np.isnan(over) | (over >= NONE), np.inf, over)
    gap = over - g; hit = (gap > .3) & (h > gap - room); h[hit] = np.where(gap[hit] - room < least, 0, gap[hit] - room); print("trees below bridges and walkways: cut back", int((hit & (h > 0)).sum()), "left out", int((h == 0).sum())); return h


def boats(B, sea):
    """Boats [x, y, bow, length, beam ...] without those that would lie in a gangway: a cabin needs two metres."""
    low = lowest(0); hit = lambda x, y, a, l, w: any(sea < at(low, x + math.cos(a) * u * l - math.sin(a) * v * w, y + math.sin(a) * u * l + math.cos(a) * v * w) < sea + 2.4 for u in np.linspace(-.5, .5, 13) for v in (-.5, -.25, 0, .25, .5))
    out = [b for b in B if not hit(*b[:5])]; print("boats in a gangway, left out", len(B) - len(out)); return out


def walled_in(T, buildings, ground):
    """Which trees stand inside a building: their trunk is behind a wall and they do not reach over its roof, so they would only put
    their boughs through the wall. The city's list has the tree, the house came later or its outline is wider than the trunk's place
    allows. What is taller than the roof grows on it. ground: function (x, y) -> height."""
    parts = [(shapely.Polygon(q["o"], [h for h in q.get("i") or [] if len(h) > 3]).buffer(0), q["z"]) for b in buildings for q in b["prisms"] if len(q["o"]) > 3]; tree = shapely.STRtree([p for p, _ in parts]); t, k = tree.query(shapely.points(T[:, 0], T[:, 1]), "within"); z = np.array([p[1] for p in parts]); g = ground(T[:, 0], T[:, 1]); out = np.zeros(len(T), bool)
    hit = (z[k, 0] < g[t] + 2.5) & (z[k, 1] > g[t] + T[t, 2] - 1.5); out[t[hit]] = True; print("trees inside a building, left out", int(out.sum())); return out
