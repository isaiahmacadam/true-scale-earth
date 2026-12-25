# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""The seawall path to the centimetre: how high it lies, where its wall stands and what the rock beside it looks like.

The ground of the city is a grid with one height every 4 m. Along the seawall a level path lies between a cliff and a wall, and
such a grid mixes the three: the path rolled and leaned. So the path gets a profile of its own, a middle line with a height every
few metres, which the game uses in place of the grid (level() in src/city/terrain.js). The wall and the rock face stand along it.

Read from: the federal laser scan (dtm.npy, 2018, one height every 50 cm), the lines of the paths and the shore (OpenStreetMap)."""
import json, math
import numpy as np, scipy.ndimage as ndi, shapely
from scipy.spatial import cKDTree
from common import CACHE, CITY, OX, OY, ROOT, X0, Y0, layer
import shore

STEP = 3                # m between two heights of the profile
SEA = shore.SEA
BANK, SHEER, BARE = 32768, 1.28, 100      # the mark of a bank in crag.npy, and what makes a cliff instead: so many m² steeper than 52 degrees
SEAT, STAGE = .32, 1.7           # m: a lower step behind a quay stays a slope, a higher one is a terrace (terraces.py)
SILL, WIDE = .36, 12.            # m: how much lower a slab of the granite wall lies where a pier begins, and the widest pier that does
ways_ = None


def ways():
    global ways_
    if ways_ is None: ways_ = shore.ways(layer("segment")) if shore.SPEC.get("bike") else (shapely.LineString(), shapely.LineString())
    return ways_


def frame(c):
    """Directions along a line of points, and to its left."""
    t = np.gradient(c, axis=0); t /= np.maximum(np.hypot(*t.T), 1e-6)[:, None]; return t, np.column_stack([-t[:, 1], t[:, 0]])


def level_of(c, read, off=np.arange(-4, 4.01, .5)):
    """The height of the path at every metre of the line c: the height that most of the ground within 4 m on both sides has. The
    line on the map often runs a metre off the middle, against the cliff or over the wall, so its own height will not do."""
    n = frame(c)[1]; z = np.stack([read(c[:, 0] + n[:, 0] * o, c[:, 1] + n[:, 1] * o) for o in off], 1)
    band = np.arange(z.min() // .1 * .1, min(z.max(), 40) + .2, .1); votes = np.stack([(np.abs(z - b) < .16).sum(1) for b in band], 1).astype(np.float32) if len(band) else None
    votes = ndi.gaussian_filter1d(votes, 6, axis=0, mode="nearest") * .6 + votes * .4      # the neighbours have a say: a path does not jump
    # the best way along: many votes, and no steeper than 1 in 8
    cost = -votes; best = cost.copy(); back = np.zeros(votes.shape, np.int16); idx = np.arange(votes.shape[1])
    for i in range(1, len(c)):
        p = best[i - 1]; k = np.stack([np.roll(p, 1) + 1.2, p, np.roll(p, -1) + 1.2]); k[0, 0] = k[2, -1] = 1e9; q = k.argmin(0); best[i] = cost[i] + k[q, idx]; back[i] = idx + q - 1
    j = int(best[-1].argmin()); at = np.zeros(len(c), int)
    for i in range(len(c) - 1, -1, -1): at[i] = j; j = back[i, j]
    y = band[at]; near = np.abs(z - y[:, None]) < .22; y = np.where(near.any(1), (z * near).sum(1) / np.maximum(near.sum(1), 1), y)
    return ndi.gaussian_filter1d(ndi.median_filter(y, 21, mode="nearest"), 7, mode="nearest")


def profile(dtm=None, sea=None, roads=None):
    """[(kind, points, heights, how much it counts, side of the water)] with a point every STEP metres. kind 0 rides, 1 walks.
    It counts for nothing where a street crosses: there the street decides."""
    if not shore.SPEC.get("bike"): return []
    dtm = np.load(CACHE / "dtm.npy", mmap_mode="r") if dtm is None else dtm; bike, walk = ways(); out, tree, top = [], None, None
    for kind, g in enumerate((bike, walk)):
        for l in shore.parts(g):
            if l.length < 12: continue
            c = shapely.get_coordinates(shapely.line_interpolate_point(l, np.arange(0, l.length, 1.))); c = np.column_stack([ndi.gaussian_filter1d(c[:, k], 2, mode="nearest") for k in (0, 1)]); z = level_of(c, lambda x, y: shore.node(dtm, x, y))
            if kind and tree is not None:                       # the walk beside the bike path lies as high as that
                d, i = tree.query(c); w = np.clip((7 - d) / 3, 0, 1); z = ndi.gaussian_filter1d(top[i] * w + z * (1 - w), 5, mode="nearest")
            out.append([kind, c, z])
        if kind == 0 and out: tree, top = cKDTree(np.vstack([c for _, c, _ in out])), np.concatenate([z for *_, z in out])
    done = []
    for kind, c, z in out:
        n = frame(c)[1]; P = shapely.points(c); count = np.ones(len(c))
        if roads is not None: count = np.clip((shapely.distance(P, roads) - .5) / 3, 0, 1)
        ends = np.minimum(np.arange(len(c)), np.arange(len(c))[::-1]); count = np.minimum(count, np.clip(ends / 9, 0, 1) if kind else 1)
        side = np.zeros(len(c), int)
        if sea is not None:
            shapely.prepare(sea)
            for s in (1, -1): side[(side == 0) & np.any([shapely.contains_xy(sea, c[:, 0] + n[:, 0] * o * s, c[:, 1] + n[:, 1] * o * s) for o in (3, 5, 7, 8.6)], 0)] = s
        k = np.unique(np.append(np.arange(0, len(c), STEP), len(c) - 1)); done.append((kind, c[k], z[k], count[k], side[k]))
    return done


def reader(dtm):
    """The height of the ground at places. A quay on piles is missing in the bare ground of the scan, the grid has it (quays() in 03_terrain.py)."""
    from common import drawn
    grid = drawn(0, 1)
    def read(x, y): a, b = shore.node(dtm, x, y), grid[np.clip(np.round(y + OY - Y0).astype(int), 0, grid.shape[0] - 1), np.clip(np.round(x + OX - X0).astype(int), 0, grid.shape[1] - 1)]; return np.where(b > a + .4, b, a)
    return read


def beside(edge, land):
    """A quay's edge as a point every metre, made even, and the direction to the land at each."""
    e = shapely.get_coordinates(shapely.line_interpolate_point(edge, np.arange(0, edge.length, 1.))); e = np.column_stack([ndi.gaussian_filter1d(e[:, k], 3, mode="nearest") for k in (0, 1)])
    n = np.column_stack([ndi.gaussian_filter1d(k, 4, mode="nearest") for k in (frame(e)[1] * land).T]); return e, n / np.maximum(np.hypot(*n.T), 1e-6)[:, None]


def seat_walls(P, ways, lawn, dtm=None):
    """Where the ground behind a quay lies a step higher, a low wall holds it: people sit on it. The game's ground is a smooth surface
    through heights 4 m apart and made waves of such a step. -> {name of the quay: metres from its edge to the wall, once per metre,
    nan where there is none} and the walls as lines with the land on their left. ways: what leads through, each leaves a gap. lawn: where the foot of a slope is only grass, nobody built a wall."""
    dtm = np.load(CACHE / "dtm.npy", mmap_mode="r") if dtm is None else dtm; read = reader(dtm); far, out = {}, []; o = np.arange(0, 20, .5); K = np.arange(8, 32)
    for edge, w, land, taken, name in P.quays:
        if not w or edge.length < 20: continue
        around = edge.buffer(24); near = lambda g: shapely.make_valid(shapely.clip_by_rect(g, *around.bounds))
        e, n = beside(edge, land); z = read((e[:, :1] + n[:, :1] * o).ravel(), (e[:, 1:] + n[:, 1:] * o).ravel()).reshape(len(e), -1); z = ndi.median_filter(z, (7, 1), mode="nearest"); level = ndi.gaussian_filter1d(ndi.median_filter(np.median(z[:, 4:10], 1), 25, mode="nearest"), 5, mode="nearest")
        foot, top = (np.stack([np.median(z[:, a:b], 1) for a, b in zip(K + i, K + j)], 1) for i, j in ((-3, 0), (2, 6))); rise = np.where((np.abs(foot - level[:, None]) < .36) & (top - foot < STAGE) & (o[K] > w - .5), top - foot, 0)
        cost = -ndi.gaussian_filter1d(np.minimum(rise, .8), 3, axis=0, mode="nearest"); best = cost.copy(); back = np.zeros(cost.shape, int); idx = np.arange(len(K))
        for i in range(1, len(e)): p = best[i - 1]; k = np.stack([np.roll(p, 1) + .15, p, np.roll(p, -1) + .15]); k[0, 0] = k[2, -1] = 1e9; q = k.argmin(0); best[i] = cost[i] + k[q, idx]; back[i] = idx + q - 1
        j = int(best[-1].argmin()); at = np.zeros(len(e), int)
        for i in range(len(e) - 1, -1, -1): at[i] = j; j = back[i, j]
        d = ndi.gaussian_filter1d(o[K[at]], 3, mode="nearest"); good = ndi.median_filter(rise[np.arange(len(e)), at], 7) > SEAT; good = ndi.binary_opening(ndi.binary_closing(np.pad(good, 6), np.ones(7)), np.ones(14))[6:-6]; foot_ = e + n * np.maximum(d - 1.6, 0)[:, None]; soft = near(lawn); shapely.prepare(soft); good &= ndi.uniform_filter1d(shapely.contains_xy(soft, *foot_.T).astype(float), 9) < .5
        bikes = [r for r in P.bikes if r["g"].intersects(around)]
        ride = shapely.union_all([taken.buffer(.45), *[r["g"].buffer(r["w"] + .45) for r in bikes]]); shapely.prepare(ride); on = lambda d: shapely.contains_xy(ride, *(e + n * d[:, None]).T); to = d.copy()      # the map's bike path lies a metre off here and there: the wall stands behind it
        for _ in range(14): to = np.where(on(to), to + .25, to)
        far_ = on(to); to = ndi.gaussian_filter1d(ndi.maximum_filter1d(np.where(good & ~far_, to, d), 5, mode="nearest"), 1.5, mode="nearest"); good = ndi.binary_opening(good & ~ndi.binary_dilation(far_, iterations=2), np.ones(6)); d = np.where(good, to, np.nan); far[name] = d; lab, m = ndi.label(good)
        closed = shapely.union_all([near(P.b), near(P.hole), near(P.road), taken.buffer(.2), *[r["g"].buffer(r["w"] + .2) for r in bikes]]) if m else None
        for r in ndi.find_objects(lab):
            l = shapely.LineString((e[r[0]] + n[r[0]] * d[r[0], None])[::land or 1]).simplify(.12); over = [g for g in ways if g.crosses(l)]; rest = l.difference(shapely.union_all([closed, *[c.buffer(1.7) for g in over for c in shapely.get_parts(g.intersection(l))]]))
            out += [c for c in shapely.get_parts(rest) if c.geom_type == "LineString" and c.length > 4]
    print("seat walls behind the quays", len(out), "pieces,", round(sum(l.length for l in out)), "m", flush=True); return far, out


def quays(G, walks=(), dtm=None):
    """The same for the walks on the quays that paving.json describes: rows as profile() gives them. A quay is level: one line runs
    along the walk, a second one where the flat ground behind it ends, at a wall, a house or the foot of a bank. Between the two
    nothing rolls or leans any more, and the bank begins where it does in reality. walks: the routes along them, as paving.trace()
    found them; behind a shore of boulders and decks the walk follows that."""
    P = G["paving"]; dtm = np.load(CACHE / "dtm.npy", mmap_mode="r") if dtm is None else dtm; read = reader(dtm); out = []; length = 0
    gap = lambda a, b: np.nan_to_num(shapely.distance(a, b), nan=99.)      # nothing there: far away
    for edge, w, land, _, name in P.quays:
        if not w: continue
        if edge.length < 20: continue
        e, n = beside(edge, land)
        q = e + n * min(w / 2, 2.6); side = np.sign((frame(q)[1] * n).sum(1).mean()); near = shapely.LineString(e).buffer(30); solid = shapely.union_all([P.b.intersection(near), P.hole.intersection(near)]); road = P.road.intersection(near); [shapely.prepare(g) for g in (solid, road)]
        level = ndi.gaussian_filter1d(level_of(q, read, np.arange(-.5, 4.1, .5) * side), 10, mode="nearest"); reach = np.arange(2., 12.1, .5)
        x, y = e[:, :1] + n[:, :1] * reach, e[:, 1:] + n[:, 1:] * reach; z = read(x.ravel(), y.ravel()).reshape(x.shape); flat = (np.abs(ndi.median_filter(z, (5, 1)) - level[:, None] - .025 * reach) < .3) & ~shapely.contains_xy(solid, x, y)
        wide = reach[np.maximum(np.cumprod(flat | (reach < 5), 1).sum(1) - 1, 0)]; wide = ndi.gaussian_filter1d(ndi.minimum_filter1d(ndi.median_filter(wide, 9, mode="nearest"), 5, mode="nearest"), 5, mode="nearest")
        wall_ = getattr(P, "held", {}).get(name, np.full(len(e), np.nan)); held = np.isfinite(wall_); wide = np.where(held, wall_ - .1, wide)      # a seat wall: level right up to it, and where a way leads through, a ramp
        if held.any(): held &= shapely.distance(shapely.points(e + n * np.nan_to_num(wall_)[:, None]), shapely.union_all(P.walls)) < .6; wide = np.where(np.isfinite(wall_) & ~held, wide - 1.4, wide)
        at = np.maximum(wide - 2.6, 0); far = e + n * at[:, None]; room = np.maximum(at - min(w / 2, 2.6), 0) * .035; there = ndi.gaussian_filter1d(ndi.median_filter(np.clip(read(far[:, 0], far[:, 1]) - level, -np.minimum(room, .05), np.minimum(room, .25)), 9, mode="nearest"), 8, mode="nearest")
        if held.any(): there = ndi.gaussian_filter1d(np.where(held, np.minimum(there, .02 * at), there), 3, mode="nearest")      # up to a seat wall it only rises as much as paving does for the rain to run off
        ends = np.clip(np.minimum(np.arange(len(e)), np.arange(len(e))[::-1]) / 9, 0, 1); k = np.unique(np.append(np.arange(0, len(e), STEP), len(e) - 1)); wet = np.full(len(e), -land)
        for kind, c, h, f in ((1, q, level, ends), (0, far, level + there, ends * np.clip((wide - w - .5) / 1.5, 0, 1))):
            pt = shapely.points(c); f = f * np.clip((gap(pt, road) - .5) / 3, 0, 1) * np.clip((gap(pt, P.hole) - 1) / 5, 0, 1) if not P.hole.is_empty else f * np.clip((gap(pt, road) - .5) / 3, 0, 1); out.append((kind, c[k], h[k], f[k], np.where(held[k], 9, np.where(at[k] < 7, wet[k], 0)) if kind == 0 else wet[k]))
        length += edge.length; print(f"  {name}: {edge.length:.0f} m, {level.min():.2f} to {level.max():.2f} m high, flat ground {wide.min():.1f} to {wide.max():.1f} m wide", flush=True)
    # where the route along a quay leaves the water's edge, it is level too, and lies as high as the quay where the two meet
    tree, top = (cKDTree(np.vstack([r[1] for r in out])), np.concatenate([r[2] for r in out])) if out else (None, None); names = {q[4] for q in P.quays}
    for route in (r["line"] for r in walks if r["name"] in names and len(r["line"]) > 1):
        l = shapely.LineString(route); q = shapely.get_coordinates(shapely.line_interpolate_point(l, np.arange(0, l.length, 1.)))
        if len(q) < 20: continue
        q = np.column_stack([ndi.gaussian_filter1d(q[:, k], 3, mode="nearest") for k in (0, 1)]); level = ndi.gaussian_filter1d(level_of(q, read, np.arange(-1.5, 1.6, .5)), 8, mode="nearest"); apart = np.full(len(q), 99.)
        if tree is not None: apart, i = tree.query(q); w = np.clip((14 - apart) / 9, 0, 1); level = ndi.gaussian_filter1d(top[i] * w + level * (1 - w), 5, mode="nearest")
        pt = shapely.points(q); f = np.clip(np.minimum(np.arange(len(q)), np.arange(len(q))[::-1]) / 9, 0, 1) * np.clip((gap(pt, P.road.intersection(l.buffer(30))) - .5) / 3, 0, 1) * np.clip((gap(pt, P.hole.intersection(l.buffer(30))) - 1) / 5, 0, 1)
        lab, n = ndi.label(ndi.binary_dilation(apart > 3.5, iterations=4))
        for o in ndi.find_objects(lab):
            k = np.unique(np.append(np.arange(o[0].start, o[0].stop, STEP), o[0].stop - 1))
            if len(k) > 2: out.append((1, q[k], level[k], f[k], np.zeros(len(k), int))); length += len(k) * STEP
    # where a footbridge or a ramp lands, the land meets its deck: the walk goes over into the height of that within some metres. A high bridge above does not matter
    high = np.load(CACHE / "deck1.npy", mmap_mode="r"); low = []; near_ = shapely.multipoints(np.vstack([r[1] for r in out])) if out else shapely.Point()
    for p in shapely.get_parts(shapely.union_all([G["road_deck"].difference(G["step"].buffer(.01)) if "step" in G else G["road_deck"], G["rail_deck"]])):
        if gap(p, near_) > 9: continue
        c = shapely.get_coordinates(shapely.segmentize(p.buffer(-.6), 2.)) if not p.buffer(-.6).is_empty else np.zeros((0, 2)); i, j = np.clip(np.floor(c[:, 0] + OX - X0).astype(int), 0, high.shape[1] - 1), np.clip(np.floor(c[:, 1] + OY - Y0).astype(int), 0, high.shape[0] - 1)
        low += [(*q, z) for q, z in zip(c, high[j, i]) if z > 0 and abs(z - read(q[:1], q[1:])[0]) < 1.6] if len(c) else []
    if low:
        low = np.array(low); d_ = cKDTree(low[:, :2])
        def meet(c, z): d, i = d_.query(c); w = np.clip((16 - d) / 13, 0, 1); w = w * w * (3 - 2 * w); return z + (low[i, 2] - z) * w
        out = [(k, c, meet(c, z), f, s) for k, c, z, f, s in out]
    print("quays with heights of their own", round(length), "m", flush=True); return out


def packed(rows):
    """The profile as it goes into terrain.bin: lengths, places in steps of 5 cm, heights in centimetres above -20 m, and a byte
    that says how much it counts (0 to 63), and whether the water is left (64) or right (128) of it."""
    rows = [r for r in rows if len(r[1]) > 1]
    if not rows: return {}
    c = np.vstack([r[1] for r in rows]); x0, y0 = X0 - OX, Y0 - OY
    q = np.round((c - [x0, y0]) * 20).astype(np.int32); first = np.cumsum([0] + [len(r[1]) for r in rows[:-1]]); dq = np.diff(q, axis=0, prepend=q[:1]); dq[first] = 0
    return dict(wayn=np.array([len(r[1]) for r in rows], np.uint16), wayk=np.array([r[0] for r in rows], np.uint8), way0=q[first].astype(np.int32).ravel(), wayd=dq.astype(np.int16).T.ravel(),
                wayz=np.round((np.concatenate([r[2] for r in rows]) + 20) * 100).astype(np.uint16), wayf=np.concatenate([np.round(r[3] * 63).astype(int) + np.where(r[4] == 9, 192, np.where(r[4] > 0, 64, np.where(r[4] < 0, 128, 0))) for r in rows]).astype(np.uint8))


def cliffs(sea):
    """The rock and the banks above the path, once per metre instead of once per 4 m: uint16 in centimetres above -20 m, 0 where the
    plain grid is enough. Towards its rim it goes over into that grid, the one that the game loads, so that nothing breaks off."""
    from common import H, W, drawn
    out = np.zeros((H // 2 + 1, W // 2 + 1), np.uint16)
    both = shapely.union_all(ways()) if shore.SPEC.get("bike") else shapely.Point()
    if both.is_empty: np.save(CACHE / "crag.npy", out); return
    x0, y0 = X0 - OX, Y0 - OY; b = both.bounds; i0, j0, i1, j1 = max(int(b[0] - x0 - 60), 0), max(int(b[1] - y0 - 60), 0), min(int(b[2] - x0 + 60), W // 2), min(int(b[3] - y0 + 60), H // 2); win = (slice(j0, j1 + 1), slice(i0, i1 + 1))
    dtm = np.load(CACHE / "dtm.npy", mmap_mode="r"); g = drawn(0, 1, name="ground4_low.npy")[win]; cut = np.abs(g - drawn(0, 1)[win]) > 1; wet = np.pad(sea, ((0, 1), (0, 1)), "edge")[win]
    z = np.asarray(dtm[max(2 * j0 - 1, 0):2 * j1 + 1, max(2 * i0 - 1, 0):2 * i1 + 1]).astype(np.float32); z = np.pad(z, ((2 * j1 + 2 - 2 * j0 - z.shape[0], 0), (2 * i1 + 2 - 2 * i0 - z.shape[1], 0)), "edge"); z = z.reshape(z.shape[0] // 2, 2, z.shape[1] // 2, 2).mean(axis=(1, 3))      # the four heights around a whole metre
    z = ndi.median_filter(z, 3); z = z * .7 + ndi.gaussian_filter(z, .8) * .3
    line = np.zeros(g.shape, bool); c = np.vstack([shapely.get_coordinates(shapely.segmentize(l, .7)) for l in shore.parts(both)]); line[np.clip(np.round(c[:, 1] - y0 - j0).astype(int), 0, line.shape[0] - 1), np.clip(np.round(c[:, 0] - x0 - i0).astype(int), 0, line.shape[1] - 1)] = True
    far = ndi.distance_transform_edt(~line); gy, gx = np.gradient(ndi.gaussian_filter(z, 1)); steep = ndi.binary_opening(np.hypot(gx, gy) > .55, iterations=1) & (far < 45) & ~wet
    lab, n = ndi.label(ndi.binary_dilation(steep, iterations=3)); size = np.bincount(lab.ravel()); near = np.unique(lab[(far < 12) & steep]); keep = np.isin(lab, near[near > 0]) & (size[lab] > 80)
    odd = np.abs(z - ndi.median_filter(z, 9)) > 9; keep &= ~odd; hold = ndi.binary_dilation(keep, iterations=5) & ~wet & ~cut      # where a terrace took the place of a slope, step 05 levelled the ground, and the slope must not come back
    w = np.clip(ndi.distance_transform_edt(hold) / 5, 0, 1); w = w * w * (3 - 2 * w); q = g + (z - g) * w; out[win] = np.where(hold, np.clip(np.round((q + 20) * 100), 1, 65535), 0)
    # a cliff is bare rock. Everything lower and less steep is a bank with grass and trees on it, however steep single metres are: + BANK
    lab, n = ndi.label(hold); bare = np.bincount(lab[hold & (np.hypot(*np.gradient(q)) > SHEER)], minlength=n + 1) > BARE; out[win][hold & ~bare[lab]] += BANK
    print("banks that are no cliffs", int((hold & ~bare[lab]).sum()), "m2 in", int((~bare[1:]).sum()), "places")
    np.save(CACHE / "crag.npy", out); print("rock and banks beside the seawall, by the metre:", int(hold.sum()), "m2, highest", round(float(q[hold].max()), 1) if hold.any() else 0, "steeper than 55 degrees", int((steep & (np.hypot(gx, gy) > 1.4)).sum()), flush=True)


def opened(run, gates):
    """The slabs of one run lie flush with the paving where a pier or a gangway begins, with a joint at both sides of it. gates: outlines."""
    q, t, u, cap = run; l = shapely.LineString(q); s = np.r_[0, np.cumsum(np.hypot(*np.diff(q, axis=0).T))]; cuts = []
    for g in gates:
        x = l.intersection(g)
        if .3 < x.length < WIDE: v = [l.project(shapely.Point(c)) for c in shapely.get_coordinates(x)]; cuts.append((min(v), max(v)))
    if not cuts: return run
    new = [v for a, b in cuts for v in (a, b) if .5 < v < s[-1] - .5]; at = np.unique(np.round([v for v in s if v in (s[0], s[-1]) or all(abs(v - n) > .5 for n in new)] + new, 2)); mid = np.append((at[1:] + at[:-1]) / 2, at[-1]); old = np.clip(np.searchsorted(s, mid, "right") - 1, 0, len(cap) - 1)
    q, t, u = np.column_stack([np.interp(at, s, q[:, k]) for k in (0, 1)]), np.interp(at, s, t), np.interp(at, s, u); cap = cap[old].copy()
    for a, b in cuts: k = np.flatnonzero((mid > a) & (mid < b)); cap[k] = (t[k] + t[np.minimum(k + 1, len(t) - 1)]) / 2 - SILL
    return q, t, u, cap


def wall(G, rows, gates=()):
    """Where the granite wall stands, as runs of points that are the joints between the slabs on top: place, height of the path there,
    height of the ground at its foot, and the number of the level length that the slab belongs to. The water is on the right."""
    if not rows: return []                                    # a map without a seawall path
    lines, sea = [l for l in G["shore"]], G["sea"]; bike, walk = ways(); both = shapely.union_all([bike, walk]); near = both.buffer(8); shapely.prepare(near); shapely.prepare(sea)
    P = np.vstack([r[1] for r in rows]); Z = np.concatenate([r[2] for r in rows]); tree = cKDTree(P); f = np.load(CACHE / "fore.npy", mmap_mode="r"); runs = []; total = 0
    def low(x, y):
        c = f[np.clip(np.round(y + OY - Y0).astype(int), 0, f.shape[0] - 1), np.clip(np.round(x + OX - X0).astype(int), 0, f.shape[1] - 1)].astype(int); return np.where((c > 0) & (c & shore.UNDER == 0), (c & 1023) / 100 - 1, np.nan), (c & shore.SAND) > 0
    merged = shapely.get_parts(shapely.line_merge(shapely.union_all([l for l in lines if l.intersects(near)])))
    f_ = ROOT / "cities" / CITY / "beaches.json"; own = [(*w["at"], w["reach"]) for w in json.loads(f_.read_text()).get("walls", [])] if f_.exists() else []      # a beach whose wall 18_beaches.py builds
    for l in merged:
        if l.length < 8: continue
        s = np.arange(0, l.length, 1.); c = shapely.get_coordinates(shapely.line_interpolate_point(l, s)); n = frame(c)[1]
        side = shapely.contains_xy(sea, c[:, 0] + n[:, 0] * 1.2, c[:, 1] + n[:, 1] * 1.2).mean() > .5
        if side: c = c[::-1]; n = frame(c)[1]
        ring = l.is_ring or l.length > 50 and np.hypot(*(c[0] - c[-1])) < 1.5; mode = "wrap" if ring else "nearest"; m = np.column_stack([ndi.gaussian_filter1d(c[:, k], 1.6, mode="nearest") for k in (0, 1)]); n = frame(m)[1]
        d, i = tree.query(m); top = Z[i]; feet = [low(m[:, 0] - n[:, 0] * o, m[:, 1] - n[:, 1] * o) for o in (1.5, 2.5, 3.5)]
        foot = np.nanmax(np.stack([a for a, _ in feet] + [np.full(len(m), SEA - .9)]), 0); sand = np.stack([q for _, q in feet]).any(0)
        ok = (d < 8) & (top - foot > np.where(sand, .9, .45)); gap = ndi.label(~ok & (d < 9) & ~(sand & (top - foot < .6)))[0]
        for k, o in enumerate(ndi.find_objects(gap), 1):
            if o[0].stop - o[0].start <= 30 and o[0].start > 0 and o[0].stop < len(ok): ok[o] = True
        for x, y, r in own: ok &= ~(sand & (np.hypot(m[:, 0] - x, m[:, 1] - y) < r))
        lab, k = ndi.label(ok)
        for o in ndi.find_objects(lab):
            a, b = o[0].start, o[0].stop
            if b - a < 8: continue
            at = [a]                                             # slabs of 1.5 to 2.6 m, the length a crew and a crane could handle
            dice = np.random.default_rng(int(abs(m[a, 0]) * 7 + abs(m[a, 1])))
            while at[-1] < b - 1: at.append(min(b - 1, at[-1] + (dice.uniform(1.5, 2.6))))
            if len(at) > 2 and at[-1] - at[-2] < .8: at.pop(-2)
            at = np.array(at); q = np.column_stack([np.interp(at, np.arange(len(m)), m[:, k]) for k in (0, 1)]); t = ndi.gaussian_filter1d(top, 2, mode="nearest"); t = np.interp(at, np.arange(len(t)), t); u = np.interp(at, np.arange(len(m)), ndi.minimum_filter1d(foot, 5))
            # one level length after the other: where the path climbs, the slabs follow in steps of a hand's width
            mid = (t[1:] + t[:-1]) / 2; cap = mid.copy(); hold = mid[0]
            for j, v in enumerate(mid):
                if abs(v - hold) > .10: hold = v + math.copysign(.05, v - hold)
                cap[j] = hold
            runs.append(opened((q, t, u, np.append(cap, cap[-1])), gates)); total += at[-1] - at[0]
    print("granite wall", len(runs), "runs", round(total), "m, slabs", sum(len(r[0]) - 1 for r in runs), flush=True); return runs


def divider(rows):
    """The line between riders and walkers, or the low kerb: runs of points along the edge of the ride, on the side of the walk."""
    rides, walks = [r for r in rows if r[0] == 0], [r for r in rows if r[0] == 1]
    if not walks: return []
    tree = cKDTree(np.vstack([np.vstack([a + (b - a) * t for t in (0, .5)]) for r in walks for a, b in [(r[1][:-1], r[1][1:])]])); runs = []; spec = shore.SPEC.get("divider", [])
    for _, c, z, count, _ in rides:
        n = frame(c)[1]; d, i = tree.query(c); v = tree.data[i] - c; side = np.sign((v * n).sum(1)); ok = (d > 1.2) & (d < 4.4) & (count > .5); off = np.minimum(1.5, d * .56)
        for s in (1, -1):
            lab, _k = ndi.label(ndi.binary_closing(ok & (side == s), iterations=3))
            for o in ndi.find_objects(lab):
                a, b = o[0].start, o[0].stop
                if b - a < 6: continue
                w = ndi.gaussian_filter1d(np.where(ok[o], off[o], 1.5), 3, mode="nearest"); q = c[o] + n[o] * (w * s)[:, None]; kind = np.array([any(math.hypot(x - e["at"][0], y - e["at"][1]) < e["reach"] for e in spec if e["kind"] == "kerb") for x, y in q]).astype(int); cut = np.flatnonzero(np.diff(kind)) + 1
                for p in np.split(np.arange(len(q)), cut):
                    e = min(p[-1] + 2, len(q)); runs.append((q[p[0]:e], z[o][p[0]:e], int(kind[p[0]])))
    print("line between riders and walkers", len(runs), "runs", round(sum(np.hypot(*np.diff(r[0], axis=0).T).sum() for r in runs)), "m", flush=True); return runs


def off_cliffs(T, places, sheer=1.05, reach=11):
    """A tree does not grow out of a rock face. What the scan saw above one is the crown of a tree on the edge: its trunk goes uphill
    to the first ground that can hold it, and its top stays as high as it was measured. T: rows of x, y, height, kind. places: where
    each of them stands, or None. Trees that find no ground are left out."""
    from common import H, W
    q = np.load(CACHE / "crag.npy", mmap_mode="r"); x0, y0 = X0 - OX, Y0 - OY; out, moved, lost = list(places), 0, 0
    def z(x, y): i, j = int(round(x - x0)), int(round(y - y0)); return (int(q[j, i]) & BANK - 1) / 100 - 20 if 0 <= j < q.shape[0] and 0 <= i < q.shape[1] and q[j, i] else None
    def tilt(x, y):
        a = [z(x + 1.5, y), z(x - 1.5, y), z(x, y + 1.5), z(x, y - 1.5)]
        return None if any(v is None for v in a) else ((a[0] - a[1]) / 3, (a[2] - a[3]) / 3)
    for k, p in enumerate(places):
        if p is None: continue
        x, y = p; g = tilt(x, y)
        if g is None or math.hypot(*g) < sheer: continue
        base = z(x, y); spot = None
        for _ in range(reach):
            n = math.hypot(*g) or 1; x, y = x + g[0] / n, y + g[1] / n; g = tilt(x, y)
            if g is None: break
            if math.hypot(*g) < sheer * .8: spot = (x, y); break
        rise = (z(*spot) or base) - base if spot and base is not None else 0
        if spot is None or T[k][2] - rise < 5: out[k] = None; lost += 1; continue
        T[k][2] -= rise; out[k] = spot; moved += 1
    print("trees moved from a rock face to its top", moved, "left out", lost, flush=True); return T, out


def behind(lines, runs, back=.2):
    """The plain edge of the land where the granite wall stands in front of it: moved in under the slabs, where nobody sees it from close
    by. It stays as the wall for whoever looks from further away than the slabs are drawn."""
    new = []
    for q, *_ in runs: n = frame(q)[1]; new.append(shapely.LineString(q + n * back))
    if not new: return list(lines)
    near = shapely.union_all(new).buffer(1.1, cap_style="flat"); shapely.prepare(near); out = []
    for l in lines: out += [k for k in shapely.get_parts(l.difference(near)) if k.length > .05] if near.intersects(l) else [l]
    return out + new
