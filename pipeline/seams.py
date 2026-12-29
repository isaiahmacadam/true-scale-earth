# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""No open edge between the land and its shore. Where the land ends there is either a wall, or the strip of sand and rock below it
(pipeline/shore.py) has to come up to it. In a corner between a beach and a mound neither was the case: the wall had ended because a beach
began, and the beach stayed low because the mound beside it was high. One saw a trench with water in it, and below the ground.

Reads and changes only what 09_pack.py wrote. 18_beaches.py calls close_all() first of all. Run by itself it lists the open edges:
python pipeline/seams.py vancouver"""
import json, pickle
import numpy as np, shapely
import camber, container, overhead, planks, promenade, shore
from common import CACHE, OX, OY, X0, Y0
from scipy import ndimage as ndi

SAND, UNDER, KERB = 1024, 2048, .15                             # as in shore.py and src/city/tile.worker.js
CLEARANCE = .32                                                 # metres kept below decks by overhead.caps, including the steps themselves
FINE = 2                                                        # squares to a metre, for the outline of the land
DROP, WALL = .3, .8                                             # m: a lower edge is no fault, and a wall this near closes it
SHUT = 99                                                       # m: stands for land whose edge a wall closes already
BANK = 2.                                                      # m: so high a bank of dry sand may be, however high the land lies
STEEP, HIGH, GRANITE = .5, 2.6, 2                                           # a bank of sand or rock falls half a metre for each metre; from higher up than HIGH m nothing but a wall helps. This near to the granite wall of 20_seawall.py nothing is open


def lines(d, name):
    v = d[name].reshape(-1, 2) / 50; o = 0
    for n in d[name + "n"]: yield v[o:o + n]; o += n


def land(d, T):
    """Which half metres of a tile the land covers."""
    from PIL import Image, ImageDraw
    im = Image.fromarray(np.repeat(np.repeat(d["cells"].reshape(T // 8, T // 8) != 255, 8 * FINE, 0), 8 * FINE, 1).astype(np.uint8)); draw = ImageDraw.Draw(im); v0 = i0 = 0
    for n, k in zip(d["gnv"], d["gni"]):
        v = d["gv"][v0:v0 + n * 2].reshape(-1, 2) / 100 * FINE - .5; t = d["gi"][i0:i0 + k].reshape(-1, 3); v0 += n * 2; i0 += k
        for q in v[t]: draw.polygon([tuple(p) for p in q], fill=1)
    return np.asarray(im) > 0


def walls(d, T):
    from PIL import Image, ImageDraw
    im = Image.new("L", (T * FINE, T * FINE)); draw = ImageDraw.Draw(im)
    for name in ("shore", "dedge"):
        for l in lines(d, name): draw.line([tuple(p * FINE - .5) for p in l], fill=1)
    return np.asarray(im) > 0


def drawn(h):
    """The strip as the game draws it, for the middle of each half metre. nan: there is none."""
    z = np.where(h > 0, (h & 1023) / 100 - 1, np.nan).astype(np.float32); o = np.empty(((h.shape[0] - 1) * FINE, (h.shape[1] - 1) * FINE), np.float32)
    for j in range(FINE):
        for i in range(FINE): u, v = (i + .5) / FINE, (j + .5) / FINE; o[j::FINE, i::FINE] = (z[:-1, :-1] * (1 - u) + z[:-1, 1:] * u) * (1 - v) + (z[1:, :-1] * (1 - u) + z[1:, 1:] * u) * v
    return o


def edges(L, W, h, g):
    """Every half metre along the edge of the land that no wall closes, and how far it drops there. All for one window."""
    e = L & ~ndi.binary_erosion(L, border_value=1) & (ndi.distance_transform_edt(~W) / FINE > WALL); s = drawn(h); low = ndi.minimum_filter(np.where(L, 99, np.nan_to_num(s, nan=-1)), 3)
    return e, np.where(e & (low < 90), np.repeat(np.repeat(g, FINE, 0), FINE, 1) - low, 0), ndi.maximum_filter(np.isfinite(s) & ~L, 5)


def slopes(h, g, drop):
    """Where a bank can close the edge: low land, or higher land behind a beach that lies above the water already and less than BANK m below it."""
    sand = ndi.maximum_filter((h[:-1, :-1] & SAND > 0) & (h[:-1, :-1] & UNDER == 0), 3); g, sand = (np.repeat(np.repeat(a, FINE, 0), FINE, 1) for a in (g, sand)); return (g < HIGH) | sand & (drop < BANK) & (g - drop > overhead.WATER)


def close(L, W, h, g, top=99):
    """Lets the strip h come up to the land wherever its edge is open. g: height of the land as drawn, one per metre. top: how high rock may
    reach below a walkway or a bridge; a beach may run up to a deck."""
    e, drop, strip = edges(L, W, h, g); bad = (drop > DROP - .15) & strip & slopes(h, g, drop)
    if not bad.any(): return h
    # all of the open edge around a fault, not only where it is deep: so the bank runs out evenly to both sides. A half metre that has the height of the sea bed, or that a wall closes, is no edge to come up to
    e &= (ndi.distance_transform_edt(~bad) / FINE < 4) & (np.repeat(np.repeat(g, FINE, 0), FINE, 1) > overhead.WATER - 1) & (np.repeat(np.repeat(g, FINE, 0), FINE, 1) < SHUT); far, (j, i) = ndi.distance_transform_edt(~e, return_indices=True); at = lambda a: np.pad(a, ((0, 1), (0, 1)), "edge")[::FINE, ::FINE]
    G = np.pad(g, ((0, 1), (0, 1)), "edge"); edge = at(np.repeat(np.repeat(g, FINE, 0), FINE, 1)[j, i]); d = at(far) / FINE; inside = at(L); G = np.where((G < overhead.WATER - 1) | (G >= SHUT), edge, G); z = np.where(h > 0, (h & 1023) / 100 - 1, -1.); near = d < 14
    up = np.where(inside, np.where(d < 3, G - .15, -1), edge - .04 - np.maximum(d - 1, 0) * STEEP)
    own = (h > 0) & (h & UNDER == 0); share = ndi.gaussian_filter((own & (h & SAND > 0)).astype(np.float32), 2) / np.maximum(ndi.gaussian_filter(own.astype(np.float32), 2), 1e-4); up = np.where(share > .4, up, np.minimum(up, top)); new = (up > z + .005) & near & ((h > 0) | (up > -.7) & ~inside | inside & (d < 1.5))
    # sand where most of the strip around it is sand
    code = np.clip(np.round((up + 1) * 100), 1, 1000).astype(h.dtype) + np.where(share > .4, SAND, 0).astype(h.dtype) + np.where(inside, UNDER, 0).astype(h.dtype); return np.where(new, code, h)


def beach_wall(h, L, W, high):
    """A metre square can straddle the wall. Its inland corners run up under the paving and
    foreshore() lifts some of its outer corners to meet the land. Where those choices alternate,
    two posts a metre apart can be a metre apart in height, with sharp teeth along the cap.
    Grade the dry sand against the finished wall, once the open ends have their final heights."""
    z = (h & 1023).astype(np.float32)
    sand = (h & SAND > 0) & (z > (1 + shore.SEA) * 100)
    under = h & UNDER > 0
    if not (sand & ~under).any(): return h
    def cells(mask): return mask.reshape(high.shape[0], FINE, high.shape[1], FINE).any((1, 3))
    def corners(mask): return ndi.maximum_filter(np.pad(mask, ((0, 1), (0, 1))), 2)
    level = h & shore.LEVEL > 0
    # A short plain section beyond a level join can hold the same teeth.
    # Include it for 14 m on either side, about the width of a beach access.
    fitted = corners(high)
    rim = fitted | (corners(cells(W)) & ndi.maximum_filter(level, 29))
    rise = ndi.maximum_filter(np.where(sand & ~under, z, 0), 3) - z
    # A square crossing a low wall can still show a corner classed as
    # hidden. Ease a jump between two such posts only downwards.
    lip = ~fitted & rim & sand & under & (z - ndi.minimum_filter(np.where(sand & under, z, 1024), 3) > 40)
    steep = (rim & sand & ~under & (rise > 40)) | lip
    if not steep.any(): return h
    # Keep the openings, the corners pinned to paving, and the upper edge under a low cap.
    opened = L & ~ndi.binary_erosion(L, border_value=1) & ~ndi.maximum_filter(W, 3)
    fixed = level | corners(cells(opened) & ~high) | (under & ~lip & (~fitted | ~ndi.maximum_filter(sand & ~under, 3)))
    # Let a raised end run out into the beach at one in four. Never lift hidden sand
    # through the path. The measured beach takes over again in the next few metres.
    dist = ndi.distance_transform_edt(~steep)
    w = np.where(sand & ~fixed, np.clip((5 - dist) / 2, 0, 1), 0).astype(np.float32)
    floor = np.zeros_like(z)
    if level.any():
        d, at = ndi.distance_transform_edt(~level, return_indices=True)
        floor = np.where(d <= 6, z[tuple(at)] - 25 * d, 0).astype(np.float32)
    around = np.array([[1, 2, 1], [2, 0, 2], [1, 2, 1]], np.float32)
    mass = np.maximum(1, ndi.convolve(sand.astype(np.float32), around))
    v = z
    for turn in range(10):
        smooth = ndi.convolve(np.where(sand, v, 0), around) / mass
        v = z + w * (np.maximum(floor, smooth) - z)
        v = np.where(under, np.minimum(z, v), v)
    return np.round(v).astype(h.dtype) | (h & ~np.uint16(1023))


def landings(h, origin, flights, ceiling=None):
    """Closing a seam can put sand back over the lowest tread. Keep the
    exposed sand at the foot across the whole width, including the neighbouring
    posts from which the game interpolates the height between metres."""
    for line, width, _, foot, *_ in flights:
        a, b = np.asarray(line.coords)[[0, -1]] - origin
        along = (b - a) / line.length
        r = width / 2 + 1.5
        x, y = np.maximum(0, np.floor(b - r).astype(int))
        right, end = np.minimum(h.shape[::-1], np.ceil(b + r).astype(int))
        if x >= right or y >= end: continue
        v, u = np.mgrid[y:end, x:right]
        i, j = u - b[0], v - b[1]
        run = np.abs(i * along[0] + j * along[1])
        side = np.abs(j * along[0] - i * along[1]) - width / 2
        # Leave half a metre level, then let the bank rise 30 cm per metre.
        d = np.hypot(np.maximum(0, run - .5), np.maximum(0, side - .5))
        top = np.round((foot + 1) * 100 + 30 * d).astype(h.dtype)
        z = h[y:end, x:right]
        on = ((z & (SAND | UNDER | shore.LEVEL)) == SAND) & (run <= 1) & (side <= .7) & ((z & 1023) > top)
        z[on] = SAND | top[on]
        # Clearing the steps cuts the ground up to 40 cm below them (below_steps).
        # Restore the landing only where dry sand falls short at the foot.
        # Even a buried or rocky corner of that square affects the tread.
        height = z & 1023
        dry = (height > (overhead.WATER + 1) * 100) & (z & shore.LEVEL == 0)
        floor = np.round((foot + 1) * 100 - 30 * d)
        low = dry & (height < floor) & (height >= (foot + 1) * 100 - 40)
        if not (low & (z & (SAND | UNDER) == SAND) & (run <= .5) & (side <= 0)).any(): continue
        lift = low & (run <= 1) & (side <= .7)
        # The lowest walk here includes the stairs themselves. Meet the
        # walking surface at the foot, never raise the beach above it.
        if ceiling is not None: lift &= floor <= np.round((ceiling[y:end, x:right] + CLEARANCE + 1) * 100)
        z[lift] = (z[lift] & ~np.uint16(1023)) | floor[lift].astype(h.dtype)


def even(h, sea):
    """Sand that waves run over is smooth. The scan's own noise, a few centimetres, moves the water's edge by a metre on a flat beach and
    gave it corners."""
    own = (h & SAND > 0) & (h & UNDER == 0); z = (h & 1023) / 100 - 1; w = ndi.gaussian_filter(own.astype(np.float32), 1.6); soft = ndi.gaussian_filter(np.where(own, z, 0).astype(np.float32), 1.6) / np.maximum(w, 1e-3)
    k = np.clip((1.2 - np.abs(z - sea)) / .6, 0, 1) * (np.abs(soft - z) < .3); new = np.clip(np.round((z + (soft - z) * k + 1) * 100), 1, 1000).astype(h.dtype) | (h & ~np.uint16(1023)); return np.where(own, new, h)


def pockets(h, g, top):
    """Where a strip of rock runs out under land, the scan can leave a small
    hollow at its end. Bring it only to the lowest stone around it, and never
    up to the land or a deck. No change to the exposed shore or to sand."""
    rock = (h & (UNDER | SAND)) == UNDER; z = h & 1023
    if not rock.any(): return h
    # Up to three stones across. Any visible shore on the rim rules it out.
    ring = np.ones((5, 5), bool); ring[1:-1, 1:-1] = False
    rim = ndi.minimum_filter(np.where(rock, z, np.where(h, 0, 1024)), footprint=ring)
    base = ndi.maximum_filter(np.where(rock & (rim < 1024), rim, 0), 3)
    land = ndi.minimum_filter(np.pad(g, ((1, 1), (1, 1)), "edge"), 2)[1:, 1:]
    up = np.minimum(base, np.floor((np.minimum(land - .4, top) + 1) * 100))
    fill = rock & (z > (overhead.WATER + 1) * 100) & (base > z + 60) & (up > z)
    out = h.copy(); out[fill] = up[fill].astype(h.dtype) | UNDER
    return out


def sink(h, g):
    """The strip that runs on below the land stays under it, also where a path was laid lower than the ground it had been measured against:
    rock and sand came up through paths and the edges of quays. g: the land as drawn, one height per metre, for the middle of each. The bed of
    the sea right beside the land doesn't count: the strip has to come up to the land's edge."""
    G = ndi.minimum_filter(np.pad(np.where(g < overhead.WATER - 1, 99, g), ((1, 1), (1, 1)), "edge"), 2)[1:, 1:]; under = (h & UNDER > 0) & (G < 90); z = np.where(under, np.clip(np.floor((G - .15 + 1) * 100), 1, 1000), 1000).astype(h.dtype)
    return np.where(under, np.minimum(h & 1023, z) | (h & ~np.uint16(1023)), h)


def granite():
    """Points along the granite wall that 20_seawall.py builds, half a metre apart. It doesn't stand everywhere along the path: where a beach
    or a gate interrupts it, the shore has to come up to the land. All of the path was left out here once, and at Third Beach one looked
    below the lawn."""
    f = CACHE / "ground.pkl"
    if not f.exists(): return np.zeros((0, 2))
    G = pickle.load(open(f, "rb")); runs = promenade.wall(G, promenade.profile(sea=G["sea"], roads=G["final"]["road"]), planks.gates()); out = [np.zeros((0, 2))]
    for q, *_ in runs:
        for a, b in zip(q[:-1, :2], q[1:, :2]): out.append(a + (b - a) * np.linspace(0, 1, int(np.hypot(*(b - a)) * 2) + 2)[:, None])
    return np.vstack(out)


class City:
    """All tiles by the water, side by side."""
    def __init__(self, out, man, read, low):
        self.out, self.T, self.tiles = out, man["tile"], man["tiles"]; T = self.T; self.E0, self.N0, E1, N1 = man["extent"]; H, W = N1 - self.N0, E1 - self.E0; self.low = low; self.at = {}; self.L = np.zeros((H * FINE, W * FINE), bool); self.W = np.zeros_like(self.L); self.h = np.zeros((H + 1, W + 1), np.uint16); self.data = {}; self.high = np.zeros((H, W), bool)
        if (out / "terrain.bin").exists(): self.low = camber.walked(low, read(out / "terrain.bin")[1], self.E0, self.N0)      # `low` doesn't know the heights of the seawall, up to 1 m above the ground
        for x, y in granite() - [self.E0, self.N0]: j, i, r = int(y), int(x), GRANITE; self.high[max(j - r, 0):j + r + 1, max(i - r, 0):i + r + 1] = True
        for t in man["tiles"]:
            m, d = read(out / f"tiles/{t[0]}_{t[1]}.bin"); x, y = man["grid"][0] + t[0] * T - self.E0, man["grid"][1] + t[1] * T - self.N0; w = (slice(y * FINE, (y + T) * FINE), slice(x * FINE, (x + T) * FINE)); self.L[w] = land(d, T); self.W[w] = walls(d, T)
            if d["fore"].size: q = np.cumsum(d["fore"].reshape(T + 1, T + 1).astype(np.int32), axis=1) & 65535; o = self.h[y:y + T + 1, x:x + T + 1]; o[:] = np.maximum(o, q); self.data[t[0], t[1]] = (x, y)

        t = overhead.caps(room=CLEARANCE); j, i = self.N0 - (Y0 - OY), self.E0 - (X0 - OX); self.top = t[int(j):int(j) + H + 1, int(i):int(i) + W + 1]

    def settled(self): self.low = np.where(self.high, SHUT, self.low)      # nothing to close there

    def windows(self, rim=16):
        """Where the edge of the land meets the strip, in squares of 100 m with a rim."""
        S, R = 100, rim; H, W = self.low.shape
        for y in range(0, H, S):
            for x in range(0, W, S):
                a, b, c, d = max(y - R, 0), min(y + S + R, H), max(x - R, 0), min(x + S + R, W); h = self.h[a:b + 1, c:d + 1]
                if h.any(): yield (a, b, c, d), self.top[a:b + 1, c:d + 1], (slice(y - a, y - a + S), slice(x - c, x - c + S)), self.L[a * FINE:b * FINE, c * FINE:d * FINE], self.W[a * FINE:b * FINE, c * FINE:d * FINE], h, self.low[a:b, c:d]

    def faults(self):
        """[x, y, drop] for every half metre of open edge above the strip. Higher land that no bank can reach ends at a wall or at a landing, which this doesn't know."""
        out = []
        for (a, b, c, d), _, (v, u), L, W, h, g in self.windows():
            e, drop, strip = edges(L, W, h, g); k = np.zeros_like(e); k[v.start * FINE:v.stop * FINE, u.start * FINE:u.stop * FINE] = True; j, i = np.nonzero((drop > DROP + .05) & strip & k & slopes(h, g, drop)); out += [(c + (q + .5) / FINE + self.E0, a + (p + .5) / FINE + self.N0, float(drop[p, q])) for p, q in zip(j, i)]
        return out


def close_all(out, man, read, low, write):
    """Closes the shore of the whole city and writes the tiles that changed. Returns how many metres were open, and still are."""
    c = City(out, man, read, low); low = c.low; c.settled(); was = len(c.faults()); first = c.h.copy(); n = 0; T = c.T; c.h = sink(even(c.h, man["seaLevel"]), low)
    for turn in range(2):                                # what closes one gap can leave a small one at its own end
        new = c.h.copy()
        for (a, b, x, d), top, (v, u), L, W, h, g in c.windows():
            if not turn: h = pockets(h, low[a:b, x:d], top)
            q = close(L, W, h, g, top); v, u = slice(v.start, min(v.stop, b - a) + 1), slice(u.start, min(u.stop, d - x) + 1); new[a + v.start:a + v.stop, x + u.start:x + u.stop] = q[v, u]
        c.h = new
    if shore.SPEC.get("sandJoins") and (out / "terrain.bin").exists():
        promenade.sand_walk(new, (c.E0, c.N0), *read(out / "terrain.bin"))
    # A common snapshot and a rim for the join search (14 m), the 5 m
    # taper, ten smoothing passes and the neighbouring post at a cut.
    c.h = new.copy()
    for (a, b, x, d), _, (v, u), L, W, h, _ in c.windows(rim=30):
        q = beach_wall(h, L, W, c.high[a:b, x:d])
        if q is h: continue
        v, u = slice(v.start, min(v.stop, b - a) + 1), slice(u.start, min(u.stop, d - x) + 1)
        new[a + v.start:a + v.stop, x + u.start:x + u.stop] = q[v, u]
    if (CACHE / "ground.pkl").exists(): landings(new, (c.E0, c.N0), shore.down(), c.top)
    c.h = new
    for (i, j), (x, y) in c.data.items():
        w = (slice(y, y + T + 1), slice(x, x + T + 1))
        if (new[w] == first[w]).all(): continue
        p = out / f"tiles/{i}_{j}.bin"; m, d = read(p); d["fore"] = np.diff(new[w].astype(np.int32), axis=1, prepend=0).astype(np.int16); write(p, m, d); n += 1
    left = len(c.faults()); print(f"open edges between land and shore: {was / FINE:.0f} m, now {left / FINE:.0f} m, {n} tiles changed", flush=True); stones(c, read, write); off_ways(c, read, write); return was / FINE, left / FINE


STONES = {34: .575, 35: 1., 36: 1.55, 37: .925}                  # half the width of the boulders by kind, see propModels() in src/world/edges.js
OUTLINE = {                                                     # the same boulders seen from above, turned by nothing and of size 1, to 3 cm, with the finer shapes for looking at up close
    34: [(0.25, -0.49), (-0.24, -0.47), (-0.35, -0.43), (-0.53, -0.15), (-0.63, 0.08), (-0.61, 0.21), (-0.27, 0.32), (0.26, 0.32), (0.36, 0.3), (0.57, 0.12), (0.66, -0.1), (0.62, -0.22), (0.5, -0.38)],
    35: [(0.0, -0.84), (-0.66, -0.8), (-0.8, -0.67), (-0.96, -0.12), (-1.03, 0.29), (-0.85, 0.64), (-0.66, 0.81), (-0.32, 0.86), (0.0, 0.84), (0.24, 0.66), (0.73, 0.21), (0.79, 0.1), (0.88, -0.18), (0.85, -0.46), (0.77, -0.58), (0.62, -0.75)],
    36: [(-0.67, -1.32), (-1.07, -1.3), (-1.23, -1.03), (-1.26, -0.59), (-1.27, 0.29), (-1.23, 0.57), (0.0, 0.94), (0.98, 1.18), (1.39, 1.16), (1.59, 1.02), (1.75, 0.81), (1.73, 0.0), (1.03, -1.25)],
    37: [(0.0, -0.79), (-0.91, 0.0), (-0.96, 0.2), (-0.77, 0.58), (-0.54, 0.66), (-0.26, 0.7), (0.88, 0.31), (0.98, 0.23), (1.02, 0.13), (0.97, 0.0), (0.52, -0.63), (0.38, -0.75), (0.29, -0.78)]}
TUFT = 44, .4                                                   # tall grass, and how far its foot reaches
CLEAR = .85                                                     # so much of that a boulder keeps from the middle of a wall: it may lean on it, it doesn't stand in it


def size(x, y, r): return r * (.72 + .62 * np.abs(np.sin(x * 12.9 + y * 7.7)))      # no two are of one size, the same sum as in src/world/scatter.js


def stones(c, read, write):
    """Boulders that stand in a wall by the water move to its foot, or a step back where they lie on the land behind it. One that
    finds no room there goes. Returns how many stood in a wall before and still do."""
    from scipy.spatial import cKDTree
    W, N = [], []; tiles = {}
    for t in c.tiles:
        m, d = read(c.out / f"tiles/{t[0]}_{t[1]}.bin")
        for name in ("shore", "dedge"):
            for l in lines(d, name):
                for a, b in zip(l[:-1], l[1:]):
                    v = b - a; n = float(np.hypot(*v))
                    if n > .01: k = int(n / .25) + 1; W.append(a + v * np.arange(k + 1)[:, None] / k + [m["x"], m["y"]]); N.append(np.repeat([[v[1] / n, -v[0] / n]], k + 1, 0))
        q = np.isin(d["ok"] & 63, list(STONES))
        if q.any(): tiles[t[0], t[1]] = (m, d, np.flatnonzero(q), d["oxy"].reshape(-1, 2) / 50 + [m["x"], m["y"]])
    if not W or not tiles: return 0, 0
    W, N = np.vstack(W), np.vstack(N); tree = cKDTree(W); wet = lambda p: ~c.L[np.clip(((p[..., 1] - c.N0) * FINE).astype(int), 0, c.L.shape[0] - 1), np.clip(((p[..., 0] - c.E0) * FINE).astype(int), 0, c.L.shape[1] - 1)]
    was = left = 0; all_ = np.vstack([p[k] for _, _, k, p in tiles.values()]); others = cKDTree(all_)
    for (i, j), (m, d, own, p) in tiles.items():
        p = p.copy(); gone = []; moved = False
        for k in own:
            r = STONES[int(d["ok"][k] & 63)]; q = p[k]; far, a = tree.query(q)
            if far >= CLEAR * size(*q, r): continue
            was += 1; n = N[a] if wet(W[a] + N[a] * .9) else -N[a]; side = (q - W[a]) @ n; best = None
            for way in ((n, -n) if side > -.35 * r else (-n, n)):          # most of them belong to the foot of the wall
                for o in np.arange(.75, 2.6, .1) * r:
                    z = np.round((W[a] + way * o - [m["x"], m["y"]]) * 50) / 50 + [m["x"], m["y"]]
                    if not (0 <= z[0] - m["x"] <= c.T and 0 <= z[1] - m["y"] <= c.T) or bool(wet(z)) != (way is n) or way is n and not c.h[int(z[1] - c.N0), int(z[0] - c.E0)]: continue      # with no shore below the wall it would sink out of sight
                    if tree.query(z)[0] >= CLEAR * size(*z, r) + .02 and len(others.query_ball_point(z, .55 * r)) == 0: best = z; break
                if best is not None: break
            if best is None: gone.append(k)
            else: p[k] = best
            moved = True
        if not moved: continue
        left += sum(tree.query(p[k])[0] < CLEAR * size(*p[k], STONES[int(d["ok"][k] & 63)]) for k in own if k not in gone); keep = np.ones(len(p), bool); keep[gone] = False
        d = dict(d); d["oxy"] = np.round((p[keep] - [m["x"], m["y"]]) * 50).astype(d["oxy"].dtype).ravel(); d["ok"], d["oa"] = d["ok"][keep], d["oa"][keep]; write(c.out / f"tiles/{i}_{j}.bin", m, d); c.gone = getattr(c, "gone", 0) + len(gone)
    print(f"boulders in a wall by the water: {was} of {len(all_)}, now {left}, {getattr(c, 'gone', 0)} had no room", flush=True); return was, left


def seen(k, x, y, a):
    """The outline of a boulder or a tuft of tall grass on the ground, as src/world/scatter.js draws it."""
    if k == TUFT[0]: return shapely.Point(x, y).buffer(TUFT[1])
    c, s = np.cos(a), np.sin(a); p = np.array(OUTLINE[k]) * size(x, y, 1); return shapely.Polygon(np.column_stack([x + p[:, 0] * c - p[:, 1] * s, y + p[:, 0] * s + p[:, 1] * c]))


def off_ways(c, read, write, tiles=None):
    """No boulder and no tall grass stands on what people walk or ride on. The blocks of a breakwater are set by chance over its outline, up to 1.4 m further, and a path
    often begins right beside it. So this looks at every one as it is drawn, after the last step that moves any. tiles: the ground, as step 05 keeps it. Returns how many are left out."""
    from shore import trodden
    if tiles is None: tiles = pickle.load(open(CACHE / "ground.pkl", "rb"))["tiles"]
    rows = []; data = {}
    for t in c.tiles:
        m, d = read(c.out / f"tiles/{t[0]}_{t[1]}.bin"); k = np.flatnonzero(np.isin(d["ok"] & 63, [*OUTLINE, TUFT[0]]))
        if len(k): data[t[0], t[1]] = m, d; p = d["oxy"].reshape(-1, 2)[k] / 50 + [m["x"], m["y"]]; rows += [((t[0], t[1]), n, seen(int(d["ok"][n] & 63), *q, d["oa"][n] / 65535 * 2 * np.pi)) for n, q in zip(k, p)]
    gone = {}
    for n in trodden([r[2] for r in rows], tiles) if rows else (): gone.setdefault(rows[n][0], []).append(rows[n][1])
    for t, k in gone.items():
        m, d = data[t]; d = dict(d); keep = np.ones(len(d["ok"]), bool); keep[k] = False; d["oxy"] = d["oxy"].reshape(-1, 2)[keep].ravel(); d["ok"], d["oa"] = d["ok"][keep], d["oa"][keep]; write(c.out / f"tiles/{t[0]}_{t[1]}.bin", m, d)
    n = sum(map(len, gone.values())); print(f"boulders and tufts of grass on a way: {n} of {len(rows)}, left out", flush=True); return n


def pack(path, meta, arrays):
    """The other way round from read() in 18_beaches.py, as 09_pack.py writes it."""
    path.write_bytes(container.pack(meta, arrays, container.STEPS if path.parent.name == "tiles" else None))


if __name__ == "__main__":
    from importlib import import_module
    from common import OUT
    B = import_module("18_beaches"); c = City(OUT, B.MAN, B.read, B.ground()); c.settled(); f = c.faults(); seen = {}
    for x, y, d in f: k = seen.setdefault((round(x / 12), round(y / 12)), [x, y, 0, 0]); k[2] += 1 / FINE; k[3] = max(k[3], d)
    print(f"{len(f) / FINE:.0f} m of open edge between land and shore"); [print(f"  {x:.0f}, {y:.0f}: {n:.0f} m, up to {d:.1f} m deep") for x, y, n, d in sorted(seen.values(), key=lambda q: -q[2])]
