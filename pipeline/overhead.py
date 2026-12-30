# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""What people walk and ride on above the ground: ramps, gangways, decks and steps of the landmark models (walks.json, written by
tools/built.mjs) and the road bridges. Nothing that grows, lies or stands below may come up through it."""
import json
import math
import numpy as np, shapely
from scipy import ndimage as ndi
from common import CACHE, CFG, OX, OY, W, H, X0, Y0

ROOM, SIDE = .8, 2          # metres that rock stays below what people walk on, and how far to the sides of it
NONE, SEA = 99, CFG["sea_level"]
WATER = SEA + .35      # where the game draws the water, seaLevel in 09_pack.py; SEA alone is the zero of the heights
RAILS, BOULDERS = range(16, 22), {34: .7, 35: 1.15, 36: 2., 37: 1.15}      # kinds of railings, and of boulders with their heights, see src/world/edges.js


def lowest(side=SIDE, but=()):
    """The lowest surface of a model that people walk on within `side` metres of each whole metre, NONE where there is none.
    `but`: outlines whose surfaces don't count, such as steps that end on the ground below them."""
    f = CACHE / "walks.json"; z = np.full((H // 2 + 1, W // 2 + 1), NONE, np.float32)
    if not f.exists(): return z
    T = np.array(json.loads(f.read_text()), float).reshape(-1, 3, 3)
    if len(but): T = T[~shapely.covers(shapely.union_all(but), shapely.points(T[:, :, :2])).all(1)]
    for t in T:
        x, y = t[:, 0] + OX - X0, t[:, 1] + OY - Y0; i0, i1, j0, j1 = max(0, math.floor(x.min())), min(W // 2, math.ceil(x.max())), max(0, math.floor(y.min())), min(H // 2, math.ceil(y.max()))
        w = (x[1] - x[0]) * (y[2] - y[0]) - (x[2] - x[0]) * (y[1] - y[0])
        if i1 < i0 or j1 < j0 or abs(w) < 1e-6: continue
        J, I = np.mgrid[j0:j1 + 1, i0:i1 + 1]; u = ((I - x[0]) * (y[2] - y[0]) - (x[2] - x[0]) * (J - y[0])) / w; v = ((x[1] - x[0]) * (J - y[0]) - (I - x[0]) * (y[1] - y[0])) / w
        near = 1.2 / math.sqrt(abs(w)); on = (u > -near) & (v > -near) & (u + v < 1 + near); s = z[j0:j1 + 1, i0:i1 + 1]
        s[on] = np.minimum(s[on], np.clip(t[0, 2] + (t[1, 2] - t[0, 2]) * u + (t[2, 2] - t[0, 2]) * v, t[:, 2].min(), t[:, 2].max())[on])
    return ndi.minimum_filter(z, 2 * side + 1) if side else z


def at(grid, x, y): return grid[np.clip(np.round(np.asarray(y) + OY - Y0).astype(int), 0, grid.shape[0] - 1), np.clip(np.round(np.asarray(x) + OX - X0).astype(int), 0, grid.shape[1] - 1)]


def trees(T, deck, ground, room=1.0, least=3.5, own=False, step=1.5):
    """Trees below a bridge or a walkway end `room` metres under it. Returns the heights, 0 for those that have no room at all.
    `deck` and `ground` give the height of the bridge (not a number where there is none) and of the ground at arrays of x, y.
    `own`: trees of the city's list. Where the deck is no higher than `step`, they grow through a terrace and not below a bridge."""
    x, y, h = T[:, 0], T[:, 1], T[:, 2].copy(); g = ground(x, y); over = np.fmin(deck(x, y), at(lowest(1), x, y)); over = np.where(np.isnan(over) | (over >= NONE), np.inf, over)
    gap = over - g; hit = (gap > .3) & (h > gap - room) & ~(own & (gap < step)); h[hit] = np.where(gap[hit] - room < least, 0, gap[hit] - room); print("trees below bridges and walkways: cut back", int((hit & (h > 0)).sum()), "left out", int((h == 0).sum())); return h


def caps(room=.32):
    """How high the rock of the shore may reach at each whole metre: below the walkways of the models and below the bridges."""
    z = lowest(0); f = CACHE / "deck1.npy"
    if f.exists(): d = ndi.minimum_filter(np.nan_to_num(np.load(f, mmap_mode="r"), nan=NONE), 3); z[:d.shape[0], :d.shape[1]] = np.minimum(z[:d.shape[0], :d.shape[1]], d)
    return z - room


def beside_decks(h, top, sand, under, raw, wet):
    """The fill beside a deck can carry its height right out to the submerged rim.
    Where at least three of the four half-metre returns saw dry rock a metre
    lower, follow that bank down into the water. Leave the deck itself alone."""
    # The heights are centimetres above -1 m. Look for a fall from a metre
    # above water to .75 m below it, within one more cell of the deck margin.
    high, low, r = (WATER + 2) * 100, (WATER + .25) * 100, SIDE + 1
    centre = h[r:-r, r:-r]; j, i = np.nonzero((centre >= high) & (centre & (sand | under) == 0)); j += r; i += r
    rim = h[j[:, None] + [-1, 0, 0, 1], i[:, None] + [0, -1, 1, 0]]
    face = ((rim > 0) & (rim <= low)).any(1); j, i = j[face], i[face]
    reach = np.arange(-r, r + 1)
    near = top[j[:, None, None] + reach[:, None], i[:, None, None] + reach].min((1, 2)) < NONE - 1
    if not near.any(): return

    # Read all nine posts together. One metre either side keeps the drop
    # from simply moving back a row. Index 4 is the top of the drop itself.
    def samples(j, i):
        return 2 * j[..., None] + [-1, -1, 0, 0], 2 * i[..., None] + [-1, 0, -1, 0]

    y, x = np.mgrid[-1:2, -1:2].reshape(2, -1)
    j, i = j[near, None] + y, i[near, None] + x
    q = samples(j, i)
    a = raw[q]; dry = np.isfinite(a) & ~wet[q]; count = dry.sum(2)
    highest = np.where(dry, a, -np.inf).max(2); old = h[j, i]; drop = old / 100 - 1 - highest
    cut = (count[:, 4] >= 3) & (drop[:, 4] > 1)
    if not cut.any(): return

    # Keep boards and railings out of the submerged rim. On a slope the
    # highest return can exceed the limit even when all four agree with the ground
    # (the same .35 m tolerance as shore.foreshore) and their mean is low.
    rim = highest < WATER + 1
    if (CACHE / "dtm.npy").exists():
        ground = np.load(CACHE / "dtm.npy", mmap_mode="r")
        rim |= (count == 4) & (a.mean(2) < WATER + 1) & (np.abs(a - ground[q]) < .35).all(2)
    use = cut[:, None] & (count >= 3) & (old > 0) & (old & (sand | under) == 0)
    use &= (drop > .6) | ((old <= low) & rim)
    z = np.where(dry, a, 0).sum(2)[use] / count[use]
    h[j[use], i[use]] = np.clip(np.round((z + 1) * 100), 1, 1000)

    # The submerged fringe can extend round a quay into open water. Where
    # it ends beside a deck, the last triangle from the high ground behind
    # the wall can poke through its face. Trim only a submerged corner that
    # carries one such square, clear of sand and exposed rock.
    v, u = np.mgrid[-SIDE:SIDE + 1, -SIDE:SIDE + 1].reshape(2, -1)
    j, i = j[cut, 4, None] + v, i[cut, 4, None] + u
    end = (h[j, i] > 0) & (h[j, i] <= low) & (top[j, i] < NONE - 1)
    j, i = j[end], i[end]
    adj = h[j[:, None] + y, i[:, None] + x]
    corners = np.array([0, 1, 3, 4])        # corners of the first square and starting points of all four
    squares = adj[:, corners[:, None] + corners]
    full = (squares > 0).all(2)
    back = ((squares & (sand | under)) == under) & ((squares & 1023) >= high)
    edge = (full.sum(1) == 1) & (full & back.any(2)).any(1)
    edge &= ((adj <= low) | ((adj & (sand | under)) == under)).all(1)
    q = samples(j, i); a = raw[q]
    trim = edge & ((np.isfinite(a) & (a < WATER) & ~wet[q]).sum(1) >= 3)
    h[j[trim], i[trim]] = 0


def rock(fore, sand, under):
    """The strip of the shore as shore.py wrote it, with its rock cut down to caps(). A beach may run up to a deck.
    Corners under land can still join the visible shore. Where not even the deepest rock has room, there is none."""
    h = np.array(fore); top = caps()[:h.shape[0], :h.shape[1]]
    raw, wet = CACHE / "dsm_raw.npy", CACHE / "wet.npy"
    if raw.exists() and wet.exists(): beside_decks(h, top, sand, under, np.load(raw, mmap_mode="r"), np.load(wet, mmap_mode="r"))
    hit = (h > 0) & (h & (sand | under) == 0) & ((h & 1023) / 100 - 1 > top)
    h[hit] = np.where(top[hit] < -.98, 0, np.round((top[hit] + 1) * 100)); print("rock below walkways and bridges, cut down", int(hit.sum()), "m2", flush=True); return h


def lone(h, low, most=12, sunk=0.):
    """A few metres of rock alone in the water: the rest of a slope that a wall or a step took away, or a pile the laser met. Drawn as ground they are
    a flat splinter that sticks out of the sea, so they stay below it. `low` is the drawn ground: what touches land belongs to it."""
    z = np.where(h > 0, (h & 1023) / 100 - 1, -1.); own = z > WATER; dry = own.copy(); v, u = min(h.shape[0], low.shape[0]), min(h.shape[1], low.shape[1]); dry[:v, :u] |= low[:v, :u] > WATER
    lab, n = ndi.label(dry, np.ones((3, 3))); size = np.bincount(lab.ravel()); size[0] = most + 1; hit = own & (size[lab] <= most); out = np.where(hit, (h & ~np.uint16(1023)) | np.uint16(round((sunk + 1) * 100)), h).astype(h.dtype)
    print("rock alone in the water, sunk", int(hit.sum()), "m2 in", len(np.unique(lab[hit])), "places", flush=True); return out


class Decks:
    """The walkways of the models as they are, not on a grid."""
    def __init__(self):
        f = CACHE / "walks.json"; t = np.array(json.loads(f.read_text()), float).reshape(-1, 3, 3) if f.exists() else np.zeros((0, 3, 3)); g = shapely.polygons(t[:, :, :2]) if len(t) else np.zeros(0, object); ok = shapely.area(g) > 1e-3
        self.t, self.tree = t[ok], shapely.STRtree(g[ok])

    def height(self, x, y):
        """The lowest walkway right above each place (or a hand beside it), not a number where there is none."""
        out = np.full(len(x), np.inf); p, k = self.tree.query(shapely.points(x, y), "dwithin", distance=.1) if len(x) else (np.zeros(0, int),) * 2; a, u, v = self.t[k, 0], self.t[k, 1] - self.t[k, 0], self.t[k, 2] - self.t[k, 0]; q = np.column_stack([x[p], y[p]]) - a[:, :2]
        w = u[:, 0] * v[:, 1] - v[:, 0] * u[:, 1]; np.minimum.at(out, p, a[:, 2] + ((q[:, 0] * v[:, 1] - v[:, 0] * q[:, 1]) * u[:, 2] + (u[:, 0] * q[:, 1] - q[:, 0] * u[:, 1]) * v[:, 2]) / w); return np.where(np.isfinite(out), out, np.nan)


def things(P, land, shore, sea):
    """Street furniture [kind, x, y ...] without the railings and boulders that would come up through a walkway: where a pier begins, the
    railing of the quay is open. A railing on the outer edge of a walkway, with water behind it and no way on, stays and stands on it: the
    second list has [x, y, height] of those. `land` and `shore` give the height of the ground and of the rock below the wall at arrays of
    x, y, `sea` is the outline of the water."""
    x, y, k = P[:, 1], P[:, 2], P[:, 0].astype(int); up = at(lowest(0), x, y) - land(x, y); over = at(lowest(1), x, y) - shore(x, y); rail = np.isin(k, RAILS) & (up > .1) & (up < 1.6)
    tall = np.array([BOULDERS.get(int(q), 0) * 1.34 for q in k]); hit = (tall > 0) & (over > 0) & (over < tall + .1); D = Decks(); a = np.arange(8) * math.pi / 4; b = np.flatnonzero((tall > 0) & (at(lowest(2), x, y) < NONE)); X, Y = x[b, None] + np.cos(a) * tall[b, None] * .5, y[b, None] + np.sin(a) * tall[b, None] * .5
    o = D.height(X.ravel(), Y.ravel()).reshape(X.shape) - shore(x[b], y[b])[:, None]; hit[b[((o > 0) & (o < tall[b, None] + .1)).any(1)]] = True; r = np.flatnonzero(rail); X, Y = x[r, None] + np.cos(a) * 1.2, y[r, None] + np.sin(a) * 1.2
    wet, way = shapely.contains_xy(sea, X, Y), np.isfinite(D.height(X.ravel(), Y.ravel())).reshape(X.shape); edge = ((wet & ~way).sum(1) >= 3) & ~(wet & way).any(1); on = D.height(x[r], y[r])
    # At an inside corner the deck itself hides most of the eight directions.
    # Check across the face of the panel too. Keep it only on a deck, with
    # open water straight ahead and to both sides, near and a stride farther.
    i = np.flatnonzero(~edge & np.isfinite(on) & (k[r] < 20))
    if len(i):
        q = r[i]; a = P[q, 3, None]; c, s = np.cos(a), np.sin(a)
        out, side = np.repeat([1.2, 2.], 3), np.tile([-.45, 0., .45], 2)
        X = x[q, None] + out * c - side * s; Y = y[q, None] + out * s + side * c
        edge[i] = shapely.contains_xy(sea, X, Y).all(1) & ~np.isfinite(D.height(X.ravel(), Y.ravel())).reshape(X.shape).any(1)
    hit[r[~edge & (up[r] > .3)]] = True
    lift = edge & np.isfinite(on); print("railings and boulders in a walkway, left out", int(hit.sum()), "| railings that stand on the edge of one", int(lift.sum()), flush=True); return P[~hit], np.column_stack([x[r], y[r], on])[lift]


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


def out_of(houses, tree, x, y, reach=2.3, gap=.55):
    """The nearest place in front of the wall for something that was measured outside, but stands just inside the outline of a house. Unchanged where the wall is further than `reach`."""
    p = shapely.Point(x, y)
    for k in tree.query(p, "intersects"):
        e = houses[k].boundary; q = e.interpolate(e.project(p)); d = q.distance(p)
        if .01 < d < reach: n = shapely.Point(q.x + (q.x - x) / d * gap, q.y + (q.y - y) / d * gap); return (n.x, n.y) if not len(tree.query(n, "intersects")) else (x, y)
    return x, y


def outside(T, listed, shut, houses, ways):
    """Trees of the city's list that walled_in() found step out of the house, if the wall is near and no lane lies before it. Returns the trees and which still stand inside."""
    tree = shapely.STRtree(houses); shut = shut.copy(); n = 0
    for k in np.flatnonzero(listed):
        x, y = out_of(houses, tree, *T[k, :2])
        if (x, y) != tuple(T[k, :2]) and not ways.road.contains(shapely.Point(x, y)): T[k, :2] = x, y; shut[k] = False; n += 1
    print("listed trees that stepped out of a house", n, "of", int(listed.sum())); return T, shut
