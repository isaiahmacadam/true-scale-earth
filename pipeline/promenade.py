# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""The seawall path to the centimetre: how high it lies, where its wall stands and what the rock beside it looks like.

The ground of the city is a grid with one height every 4 m. Along the seawall a level path lies between a cliff and a wall, and
such a grid mixes the three: the path rolled and leaned. So the path gets a profile of its own, a middle line with a height every
few metres, which the game uses in place of the grid (level() in src/city/terrain.js). The wall and the rock face stand along it.

Read from: the federal laser scan (dtm.npy, 2018, one height every 50 cm), the lines of the paths and the shore (OpenStreetMap)."""
import json, math
import numpy as np, scipy.ndimage as ndi, shapely
from scipy.spatial import cKDTree
from shapely.ops import substring
from thin import ordered
from common import CACHE, CITY, OX, OY, ROOT, X0, Y0, layer, split
import shore

STEP = 3                # m between two heights of the profile
SEA = shore.SEA
BANK, SHEER, BARE = 32768, 1.28, 100      # the mark of a bank in crag.npy, and what makes a cliff instead: so many m² steeper than 52 degrees
SEAT, STAGE = .32, 1.7           # m: a lower step behind a quay stays a slope, a higher one is a terrace (terraces.py)
SILL, WIDE = .36, 12.            # m: how much lower a slab of the granite wall lies where a pier begins, and the widest pier that does
REACH, ON = 16., 2.5      # m: how near to the path a wall of the map has to come somewhere to belong to it all along, and how near to that line the shore has to be
LAID, FADE = 8., 1.      # m: a path with the water this near holds the ground at its own height right up to the wall (`side` in profile(), WET in src/city/profile.js). Further off the ground has its own
THICK = 1.                # m: a strip of land narrower than this, with water on both sides, carries no wall
EVEN = 6                  # m: how far the unevenness of the ground is smoothed out of the top of the wall, where no path holds it
ways_ = None
crossings_ = []


def ways():
    global ways_, crossings_
    if ways_ is None:
        seg = layer("segment") if shore.SPEC.get("bike") else []
        ways_ = shore.ways(seg) if seg else (shapely.LineString(), shapely.LineString())
        crossings_ = []
        for s in seg:
            if s["subtype"] != "road" or s["class"] != "cycleway" or (s["names"] or {}).get("primary") not in shore.SPEC["bike"]: continue
            parts = split(s, False)
            for (a, before), (kind, line), (b, after) in zip(parts, parts[1:], parts[2:]):
                if a == b == "ground" and kind == "bridge" and 0 < line.length <= 3 * STEP:
                    crossings_.append((before, line, after))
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


def across(rows, crossings, dtm, sea, roads):
    """The nearest ride can switch from one end of a short crossing to the other in a single step.
    Join their heights only along the same mapped way, where the ground itself carries on underneath."""
    if not crossings or sea is None or roads is None: return []
    ends = [(c[i], c[i - sign], z[i], f[i], side[i] * sign) for kind, c, z, f, side in rows if kind == 0 for i, sign in ((0, -1), (-1, 1))]
    out = []
    for before, line, after in crossings:
        # Smoothing the line pulls the last sample a metre or so back from the mapped end.
        match = [[e for e in ends if np.linalg.norm(e[0] - p) <= 2] for p in (line.coords[0][:2], line.coords[-1][:2])]
        if any(len(m) != 1 for m in match): continue
        (a, prev, u, f, left), (b, following, v, g, right) = (m[0] for m in match)
        if (a - prev) @ (b - a) <= 0 or (following - b) @ (b - a) <= 0: continue
        if before.distance(shapely.Point(prev)) > 1 or after.distance(shapely.Point(following)) > 1: continue
        chord = shapely.LineString([a, b])
        if min(f, g) < 1 or chord.length < 1 or abs(u - v) > chord.length / 8: continue
        if chord.hausdorff_distance(line) > 2: continue
        if any(l.intersects(sea) or shapely.dwithin(l, roads, 3.5) for l in (line, chord)): continue
        c = np.linspace(a, b, math.ceil(chord.length) + 1)
        if not np.all(np.abs(shore.node(dtm, *c.T) - np.linspace(u, v, len(c))) < .4): continue
        out.append((0, np.array([a, b]), np.array([u, v]), np.ones(2), np.array([left, -right])))
    return out


def profile(dtm=None, sea=None, roads=None, sand=None):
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
    done = []; offsets = (3, 5, 7, 8.6)
    if sea is not None:
        bank = sea.boundary.intersection(shore.natural())
        # The cut for a stair also counts as water. Widening the level walk
        # across that cut can raise a bank across the way out onto the sand.
        if sand is not None:
            for line, width, *_ in shore.down():
                a, b = np.asarray(line.coords)[[0, -1]]
                if sand.dwithin(shapely.Point(b), width):
                    exit_ = shapely.LineString([b, b + (b - a) * (2 * width / line.length)])
                    bank = bank.union(exit_.buffer(width / 2))
        shapely.prepare(bank)
    for kind, c, z in out:
        n = frame(c)[1]; P = shapely.points(c); count = np.ones(len(c))
        if roads is not None: count = np.clip((shapely.distance(P, roads) - .5) / 3, 0, 1)
        ends = np.minimum(np.arange(len(c)), np.arange(len(c))[::-1]); count = np.minimum(count, np.clip(ends / 9, 0, 1) if kind else 1)
        side = np.zeros(len(c), int)
        if sea is not None:
            shapely.prepare(sea)
            for s in (1, -1): side[(side == 0) & np.any([shapely.contains_xy(sea, c[:, 0] + n[:, 0] * o * s, c[:, 1] + n[:, 1] * o * s) for o in offsets], 0)] = s
            # Only a wall holds the path level all the way to the water. At a natural bank
            # keep the ordinary path width, or the lawn hangs in the air above the rock.
            if not bank.is_empty:
                i = np.flatnonzero(side)
                sections = shapely.linestrings(np.stack([c[i], c[i] + n[i] * side[i, None] * offsets[-1]], 1))
                side[i[shapely.intersects(bank, sections)]] = 0
        k = np.unique(np.append(np.arange(0, len(c), STEP), len(c) - 1)); done.append((kind, c[k], z[k], count[k], side[k]))
    return done + across(done, crossings_, dtm, sea, roads)


def reader(dtm=None):
    """The height of the ground at places. A quay on piles is missing in the bare ground of the scan, the grid has it (quays() in 03_terrain.py).
    Without a scan: the ground that the game draws where no path holds it, the banks by the metre (cliffs()) and the plain grid elsewhere."""
    from common import drawn
    f = CACHE / "crag.npy"
    if dtm is None and not f.exists(): raise FileNotFoundError(f"{f} is missing. Run 06_nature_props.py before placing the granite.")
    grid = drawn(0, 1); crag = np.load(f, mmap_mode="r") if dtm is None else None
    def read(x, y):
        b = grid[(at := (np.clip(np.round(y + OY - Y0).astype(int), 0, grid.shape[0] - 1), np.clip(np.round(x + OX - X0).astype(int), 0, grid.shape[1] - 1)))]
        if dtm is None: v = crag[at].astype(int) & (BANK - 1); return np.where(v > 0, v / 100 - 20, b)
        a = shore.node(dtm, x, y); return np.where(b > a + .4, b, a)
    return read


def beside(edge, land):
    """A quay's edge as a point every metre, made even, and the direction to the land at each."""
    e = shapely.get_coordinates(shapely.line_interpolate_point(edge, np.arange(0, edge.length, 1.))); e = np.column_stack([ndi.gaussian_filter1d(e[:, k], 3, mode="nearest") for k in (0, 1)])
    n = np.column_stack([ndi.gaussian_filter1d(k, 4, mode="nearest") for k in (frame(e)[1] * land).T]); return e, n / np.maximum(np.hypot(*n.T), 1e-6)[:, None]


def at_stairs(walls, stairs):
    """A mapped flight through a bank needs the whole width of its treads, including the 10 cm shoulder
    used by stairs.js. A flight alongside, or ending short of the wall, does not make an opening."""
    if not walls or not stairs: return walls
    tree = shapely.STRtree([l for l, _ in stairs]); out = []
    for wall in walls:
        gaps = [stairs[i][0].buffer(stairs[i][1] + .1, cap_style="square") for i in tree.query(wall, predicate="crosses")]
        if not gaps: out.append(wall); continue
        # Keep short returns too. The length test for finding a bank has already run.
        out.extend(l for l in shapely.get_parts(wall.difference(shapely.union_all(gaps))) if l.length > .05)
    return out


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


def pier_entries(paths, piers, read, scan):
    """A walk crossing the end of a pier can lie below a second walk up a stair.
    Keep the lower walk where the bare scan agrees with the pier on both sides of the join."""
    lines = [r["g"] for r in paths if r["g"].geom_type == "LineString"]
    tree = shapely.STRtree(lines); out = []
    for z, outline in piers:
        pier = shapely.Polygon(outline)
        for i in tree.query(pier, "intersects"):
            g = lines[i]
            for p in shapely.get_parts(g.intersection(pier.boundary)):
                if p.geom_type != "Point": continue
                t = g.project(p)
                if min(t, g.length - t) < 3: continue
                before, after = [pier.contains(g.interpolate(t + d)) for d in (-2, 2)]
                if before == after: continue
                sign = 1 if before else -1
                at = lambda d: shapely.get_coordinates(shapely.line_interpolate_point(g, np.clip(t + sign * d, 0, g.length)))
                c = at(np.arange(-2., 4.1, .5)); h = scan(*c.T)
                if not np.all(np.abs(h - z) < .45) or np.median(read(*c[5:].T)) < z + .8: continue
                # The last three metres of approach meet the planks. Blend into the upper grid
                # well back from that landing, following the turn of the path at the foot of the steps.
                d = np.arange(-min(6, int(t if after else g.length - t)), min(21, int(g.length - t if after else t)) + 1.)
                c = at(d); f = np.clip(np.minimum((d - d[0]) / 3, (d[-1] - d) / min(15, d[-1])), 0, 1)
                height = np.clip(scan(*c.T), z, z + np.maximum(d, 0) * .06)
                out.append((1, c, ndi.gaussian_filter1d(height, 1), f, np.zeros(len(c), int)))
    return out


def quay_levels(P, walks, read, dtm):
    """Match the original shore ends before offsetting the walk and smoothing its bends."""
    rows = []; joins = {}; keep = {}
    surface = np.load(CACHE / "dsm_raw.npy", mmap_mode="r")
    for edge, w, land, _, name in P.quays:
        if not w: continue
        if edge.length < 20: continue
        e, n = beside(edge, land)
        q = e + n * min(w / 2, 2.6); side = np.sign((frame(q)[1] * n).sum(1).mean())
        level = ndi.gaussian_filter1d(level_of(q, read, np.arange(-.5, 4.1, .5) * side), 10, mode="nearest")
        rows.append((edge, w, land, name, e, n, q, level))
        for j in (0, -1):
            joins.setdefault(edge.coords[j], []).append((name, j, q, level))
    # A street or an opening takes precedence on either side of a join. Test
    # the actual approach as smoothing can move its last sample by a few metres.
    blocked = set()
    for r in walks:
        if len(r["line"]) < 2: continue
        for j, step in ((0, 1), (-1, -1)):
            approach = substring(shapely.LineString(r["line"][::step]), 0, STEP)
            if shapely.dwithin(approach, P.road, 3.5) or shapely.dwithin(approach, P.hole, 6):
                blocked.add((r["name"], j))
    for group in joins.values():
        if any((name, j) in blocked for name, j, _, _ in group): continue
        if len(group) > 1:
            heights = [z[j] for _, j, _, z in group]
            if max(heights) - min(heights) < .4:
                for name, j, _, _ in group: keep[name, j] = np.mean(heights), False
            continue
        # A bare-earth return below the walk can be water or a bank. Require surface
        # returns at walking height too. Use the approach, not a raised tip or a roof.
        name, j, q, level = group[0]
        c = q[::1 if j == 0 else -1][:15]
        if level[j] - shore.node(dtm, *c[0]) < .4: continue
        top = shore.node(surface, *c.T)
        if (top[:4] < level[j] - .4).any(): continue     # the measured surface itself goes down
        inside = level[12 if j == 0 else -13]
        good = top[9:][np.abs(top[9:] - inside) < .4]
        if len(good) >= 4 and np.ptp(good) < .16 and (np.abs(top[:9] - np.median(good)) < .6).sum() >= 2:
            approach = np.median(good)
            # A raised lookout can have its own level above the walk. Require a
            # second flat stretch in the surface scan, clear of isolated returns.
            tip = np.median(top[:8])
            raised = .25 < tip - approach < .6 and (np.abs(top[:8] - tip) < .08).sum() >= 6
            keep[name, j] = (approach, True, tip) if raised else (approach, True)
        elif (np.abs(top[:9] - level[j]) < .16).sum() >= 2:
            keep[name, j] = level[j], True
    return rows, keep


def end_weights(name, level, keep):
    """Only a free end fades into the grid. Ease the walk and its route to the same height."""
    weight = np.ones(len(level))
    for j, step in ((0, 1), (-1, -1)):
        if (name, j) not in keep:
            weight[::step][:9] = np.arange(9) / 9
            continue
        height, deck, *tip = keep[name, j]
        # Hold the last level stretch of a deck, then blend back over nine metres.
        span = min(18 if deck else 9, len(level) // 2)
        z = level[::step][:span]
        z[:] += (height - z) * np.minimum(1, np.arange(span, 0, -1) / 9)
        if tip:
            # Keep the landing level and ease the rise into the approach.
            z[:] += (tip[0] - height) * np.clip((13 - np.arange(span)) / 9, 0, 1)
    return weight


def track_width(final, e, n, level, wide, held, solid, road, dtm):
    """A bank behind a paved path can lift the 4 m grid over the path itself.
    Trust the half-metre scan where the lower paving continues from the quay.
    Require both the bare ground and a surface return, never just filled cells."""
    if not final: return wide
    # A cycle lane can swing inland around a bend, beyond the twelve metres
    # searched for the main quay. Only follow mapped bike paving that far.
    reach = np.arange(2., 18.1, .5)
    x, y = e[:, :1] + n[:, :1] * reach, e[:, 1:] + n[:, 1:] * reach
    on = np.zeros_like(x, bool)
    for key in ("bike", "path"):
        if key in final:
            area = shapely.clip_by_rect(final[key], x.min() - 1, y.min() - 1, x.max() + 1, y.max() + 1)
            shapely.prepare(area)
            on |= shapely.contains_xy(area, x, y) & ((reach <= 12) | (key == "bike"))
    if not on.any(): return wide
    low = shore.node(dtm, x, y)
    top = shore.node(np.load(CACHE / "dsm_raw.npy", mmap_mode="r"), x, y)
    # Same crossfall and tolerance as the quay. A single missed return is common.
    rise = ndi.median_filter(low, (5, 1)) - level[:, None]
    flat = np.abs(rise - .025 * reach) < .3
    clear = ~shapely.contains_xy(solid, x, y) & ~shapely.contains_xy(road, x, y)
    connected = np.logical_and.accumulate(clear & (flat | (reach < 5)), axis=1)
    # A real climb leaves the level quay. Its inland profile can rise at
    # most .25 m plus the .15 m paving lift. Leave the grade to the scan
    # when the run rises more than another five centimetres beyond that.
    good = on & connected & (np.abs(top - low) < .15) & (rise <= .25 + .15 + .05)
    edge = np.max(np.where(good, reach, 0), axis=1)
    edge = np.minimum(edge, ndi.median_filter(edge, 5, mode="nearest"))
    # A lane turning inland can cross the outer search band for just a
    # few metres. Only carry the quay beyond its usual reach where the
    # lane follows it for three full intervals of the packed profile.
    along_quay = ndi.binary_opening(edge > 12, np.ones(3 * STEP, bool))
    near = np.max(np.where(good & (reach <= 12), reach, 0), axis=1)
    edge = np.where((edge > 12) & ~along_quay, near, edge)
    # One cross section reaching much further than its neighbours would
    # fold the inland profile back across itself. Stay within both margins.
    edge = np.where(held, wide, np.maximum(wide, edge))
    along = np.arange(len(wide))  # no more than a metre per metre along the quay
    def margin(width):
        return along + np.minimum.accumulate(width - along)
    return np.maximum(wide, np.minimum(margin(edge), margin(edge[::-1])[::-1]))


def quay_join(a, b, road, hole, dtm):
    """Two pieces meeting at the shore can still have a gap on their inland side.
    Follow the grade between their last samples only where the scan supports it."""
    u, z, f, prev = a
    v, h, g, following = b
    link = shapely.LineString([u, v])
    if min(f, g) < 1 or not 1 <= link.length <= 2 * STEP or not .01 <= abs(z - h) <= link.length / 8: return None
    if (u - prev) @ (v - u) <= 0 or (following - v) @ (v - u) <= 0: return None
    if shapely.dwithin(link, road, 3.5) or shapely.dwithin(link, hole, 6): return None
    points = np.linspace(u, v, math.ceil(link.length * 2) + 1)
    if not np.all(np.abs(shore.node(dtm, *points.T) - np.linspace(z, h, len(points))) < .16): return None
    return (0, np.array([u, v]), np.array([z, h]), np.ones(2), np.zeros(2, int))


def quays(G, walks=(), dtm=None):
    """The same for the walks on the quays that paving.json describes: rows as profile() gives them. A quay is level: one line runs
    along the walk, a second one where the flat ground behind it ends, at a wall, a house or the foot of a bank. Between the two
    nothing rolls or leans any more, and the bank begins where it does in reality. walks: the routes along them, as paving.trace()
    found them; behind a shore of boulders and decks the walk follows that. The walks above a slope of stones come last, see shore.strips()."""
    P = G["paving"]; dtm = np.load(CACHE / "dtm.npy", mmap_mode="r") if dtm is None else dtm; read = reader(dtm); out = []; length = 0
    gap = lambda a, b: np.nan_to_num(shapely.distance(a, b), nan=99.)      # nothing there: far away
    rows, keep = quay_levels(P, walks, read, dtm)
    joins = {}
    for edge, w, land, name, e, n, q, level in rows:
        near = shapely.LineString(e).buffer(30); solid = shapely.union_all([P.b.intersection(near), P.hole.intersection(near)]); road = P.road.intersection(near); [shapely.prepare(g) for g in (solid, road)]
        reach = np.arange(2., 12.1, .5)
        x, y = e[:, :1] + n[:, :1] * reach, e[:, 1:] + n[:, 1:] * reach; z = read(x.ravel(), y.ravel()).reshape(x.shape); flat = (np.abs(ndi.median_filter(z, (5, 1)) - level[:, None] - .025 * reach) < .3) & ~shapely.contains_xy(solid, x, y)
        wide = reach[np.maximum(np.cumprod(flat | (reach < 5), 1).sum(1) - 1, 0)]; wide = ndi.gaussian_filter1d(ndi.minimum_filter1d(ndi.median_filter(wide, 9, mode="nearest"), 5, mode="nearest"), 5, mode="nearest")
        wall_ = getattr(P, "held", {}).get(name, np.full(len(e), np.nan)); held = np.isfinite(wall_); wide = np.where(held, wall_ - .1, wide)      # a seat wall: level right up to it, and where a way leads through, a ramp
        if held.any(): held &= shapely.distance(shapely.points(e + n * np.nan_to_num(wall_)[:, None]), shapely.union_all(getattr(P, "banks", P.walls))) < .6; wide = np.where(np.isfinite(wall_) & ~held, wide - 1.4, wide)
        previous = wide
        wide = track_width(G.get("final"), e, n, level, wide, held, solid, road, dtm)
        at = np.maximum(wide - 2.6, 0); far = e + n * at[:, None]; room = np.maximum(at - min(w / 2, 2.6), 0) * .035
        heights = read(*far.T)
        extended = wide > previous
        heights[extended] = shore.node(dtm, *far[extended].T)
        there = ndi.gaussian_filter1d(ndi.median_filter(np.clip(heights - level, -np.minimum(room, .05), np.minimum(room, .25)), 9, mode="nearest"), 8, mode="nearest")
        if held.any(): there = ndi.gaussian_filter1d(np.where(held, np.minimum(there, .02 * at), there), 3, mode="nearest")      # up to a seat wall it only rises as much as paving does for the rain to run off
        ends = end_weights(name, level, keep)
        k = np.unique(np.append(np.arange(0, len(e), STEP), len(e) - 1)); wet = np.full(len(e), -land)
        # Profile.at extends the water side around the tip too. A free deck ends here.
        for j in (0, -1):
            if (name, j) in keep and keep[name, j][1]: wet[j] = 0
        for kind, c, h, f in ((1, q, level, ends), (0, far, level + there, ends * np.clip((wide - w - .5) / 1.5, 0, 1))):
            pt = shapely.points(c); f = f * np.clip((gap(pt, road) - .5) / 3, 0, 1) * np.clip((gap(pt, P.hole) - 1) / 5, 0, 1) if not P.hole.is_empty else f * np.clip((gap(pt, road) - .5) / 3, 0, 1); out.append((kind, c[k], h[k], f[k], np.where(held[k], 9, np.where(at[k] < 7, wet[k], 0)) if kind == 0 else wet[k]))
        _, c, h, f, _ = out[-1]
        for j in (0, -1):
            if (name, j) in keep and not keep[name, j][1]:
                joins.setdefault(edge.coords[j], []).append((c[j], h[j], f[j], c[1 if j == 0 else -2]))
        length += edge.length; print(f"  {name}: {edge.length:.0f} m, {level.min():.2f} to {level.max():.2f} m high, flat ground {wide.min():.1f} to {wide.max():.1f} m wide", flush=True)
    # where the route along a quay leaves the water's edge, it is level too, and lies as high as the quay where the two meet
    tree, top = (cKDTree(np.vstack([r[1] for r in out])), np.concatenate([r[2] for r in out])) if out else (None, None); names = {q[4] for q in P.quays}
    for r in walks:
        if r["name"] not in names or len(r["line"]) < 2: continue
        l = shapely.LineString(r["line"]); q = shapely.get_coordinates(shapely.line_interpolate_point(l, np.arange(0, l.length, 1.)))
        if len(q) < 20: continue
        q = np.column_stack([ndi.gaussian_filter1d(q[:, k], 3, mode="nearest") for k in (0, 1)]); level = ndi.gaussian_filter1d(level_of(q, read, np.arange(-1.5, 1.6, .5)), 8, mode="nearest"); apart = np.full(len(q), 99.)
        if tree is not None: apart, i = tree.query(q); w = np.clip((14 - apart) / 9, 0, 1); level = ndi.gaussian_filter1d(top[i] * w + level * (1 - w), 5, mode="nearest")
        pt = shapely.points(q); f = end_weights(r["name"], level, keep) * np.clip((gap(pt, P.road.intersection(l.buffer(30))) - .5) / 3, 0, 1) * np.clip((gap(pt, P.hole.intersection(l.buffer(30))) - 1) / 5, 0, 1)
        lab, n = ndi.label(ndi.binary_dilation(apart > 3.5, iterations=4))
        for o in ndi.find_objects(lab):
            k = np.unique(np.append(np.arange(o[0].start, o[0].stop, STEP), o[0].stop - 1))
            if len(k) > 2: out.append((1, q[k], level[k], f[k], np.zeros(len(k), int))); length += len(k) * STEP
    for pair in joins.values():
        if len(pair) == 2:
            link = quay_join(*pair, P.road, P.hole, dtm)
            if link is not None: out.append(link)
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
    piers = ROOT / "cities" / CITY / "models/wharves.json"
    if piers.exists(): out += pier_entries(G.get("paths", []), json.loads(piers.read_text())["wharves"], read, lambda x, y: shore.node(dtm, x, y))
    print("quays with heights of their own", round(length), "m", flush=True); return out + shore.strips()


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


def footing(fore, wet, runs, origin, sea):
    """A one-metre square can straddle the granite. A walker against its inside edge must stand on the
    paving, not on the rock below it. Solid.shore looks for one corner flagged UNDER. Keep the rock's
    height. The inland corner must be on land or already marked under it."""
    shapely.prepare(sea)
    for q, *_ in runs:
        n = frame(q)[1]; edge = q - origin + n * .32       # a walker's radius, less 2 cm for rounding
        x, y = np.floor(np.linspace(edge[:-1], edge[1:], 33)).astype(int).T
        i, j = x + (n[:-1, :1] > 0), y + (n[:-1, 1:] > 0)
        valid = (x >= 0) & (x < wet.shape[1]) & (y >= 0) & (y < wet.shape[0])
        x, y, i, j = (v[valid] for v in (x, y, i, j))
        land = (fore[j, i] & shore.UNDER > 0) | ~shapely.contains_xy(sea, i + origin[0], j + origin[1])
        wet[y[land], x[land]] = False
        a, b, c, d = fore[y, x], fore[y, x + 1], fore[y + 1, x], fore[y + 1, x + 1]
        rock = (a > 0) & (b > 0) & (c > 0) & (d > 0) & ((a | b | c | d) & shore.UNDER == 0)
        fore[j[rock & land], i[rock & land]] |= shore.UNDER


def sand_at_steps(fore, runs, origin, down):
    """The five-metre apron in shore.py brings hidden sand up to the paving. Against granite beside
    a stair cut that can pull a whole triangle up the face. Extend the exposed sand to the wall
    only where the bare scan at that sand is no higher than the foot of the flight."""
    if not runs or not down: return
    wall = shapely.MultiLineString([q for q, *_ in runs]); shapely.prepare(wall)
    hidden = shore.SAND | shore.UNDER
    for _, width, _, top, foot, x, y, u, v in down:
        head = shapely.Point(x, y); flight = shapely.LineString([(x, y), (u, v)])
        i, j = round(x - origin[0]), round(y - origin[1])
        for dx, dy in np.ndindex(11, 11):
            a, b = i + dx - 5, j + dy - 5
            if not (0 < a < fore.shape[1] - 1 and 0 < b < fore.shape[0] - 1): continue
            h = int(fore[b, a])
            if h & hidden != hidden or abs((h & 1023) / 100 - 1 - top) > .15: continue
            p = shapely.Point(a + origin[0], b + origin[1])
            if not head.dwithin(p, 5) or flight.dwithin(p, width / 2 + .8) or not wall.dwithin(p, .5): continue
            # Keep the highest adjoining sand. A smaller rise can be a real bank (see wall()).
            beside = [(a - 1, b), (a + 1, b), (a, b - 1), (a, b + 1)]
            sand = [(int(fore[t, s]) & 1023, s, t) for s, t in beside if fore[t, s] & hidden == shore.SAND]
            if not sand: continue
            z, s, t = max(sand)
            if (h & 1023) - z > 90 and shore.scan(s + origin[0], t + origin[1], bare=True) <= foot:
                fore[b, a] = hidden | z


def clear_blocks(props, runs):
    """A rough quay block (kind 20) must not poke through a slab. Check its whole two metres after the pier
    adjustments in 09, including blocks already present before 06 reserved the line for the granite."""
    ix = np.flatnonzero(props[:, 0] == 20)
    if not runs or not len(ix): return props
    at, angle = props[ix, 1:3], props[ix, 3]; along = np.column_stack([np.sin(angle), -np.cos(angle)]) * 1.01      # half length in rider.js
    axes = shapely.linestrings(np.stack([at - along, at + along], axis=1))
    tree = shapely.STRtree([shapely.LineString(q) for q, *_ in runs])
    # 35 cm of slab, 30 cm of block, and room for rounding on both sides.
    hit = tree.query(axes, "dwithin", distance=.70)[0]
    return np.delete(props, ix[hit], axis=0) if len(hit) else props


def bearings(runs, levels):
    """Heights along each slab on the land side, at its inside edge, a rider's radius and half a metre inland.
    Steps 06, 09 and 18 need only the plan. Step 20 asks the finished map once, at centimetre coordinates."""
    if levels is None: return [np.column_stack([t[:-1], t[1:]]) for _, t, _ in runs]
    points = []
    for q, *_ in runs:
        q = np.round(q, 2); n = frame(q)[1]
        # Twelve intervals so we can cut a slab in halves, thirds or quarters without moving off its line.
        edge = q[:, None, :] + n[:, None, :] * np.array([.24, .34, .5])[:, None]
        points.append(np.linspace(edge[:-1], edge[1:], 13, axis=1))
    z = levels(np.vstack(points).reshape(-1, 2)).reshape(-1, 13, 3).max(2)
    if not np.isfinite(z).all(): raise ValueError("The packed ground has no height beside a granite slab")
    return np.split(z, np.cumsum([len(p) for p in points])[:-1])


def slabs(q, foot, heights):
    """Level stones on a slope. A short stone follows a rise without burying its high end or leaving a tall
    lip at the other. Shorten only on the finished ground, keeping the same line and the same foot."""
    joints, base, path, cap, limit = [q[0]], [foot[0]], [], [], []
    for i, row in enumerate(heights):
        # About a hand's width of rise per stone. Keep at least 38 cm of length on very steep land.
        n = min(4, len(row) - 1, int(np.linalg.norm(q[i + 1] - q[i]) / .38), math.ceil(np.ptp(row) / .14))
        n = max(1, n); step = (len(row) - 1) // n
        for j in range(n):
            z = row[j * step:(j + 1) * step + 1]; low, high = z.min(), z.max(); f = (j + 1) / n
            joints.append(q[i] + (q[i + 1] - q[i]) * f); base.append(foot[i] + (foot[i + 1] - foot[i]) * f)
            path.append((z[0] + high) / 2)                      # the bearing from the joint to the high side of this stone
            cap.append(max((low + high) / 2, high - .02))        # keep 3 cm to spare above the rider's 35 cm step
            limit.append(low + .12)
    # Soften a step from either side without lifting the lower stone far above its ground. Then cut the pier sills.
    cap, limit = np.array(cap), np.array(limit)
    for a, ceiling in ((cap, limit), (cap[::-1], limit[::-1])):
        for j in range(1, len(a)): a[j] = max(a[j], min(a[j - 1] - .17, ceiling[j]))
    return np.array(joints), np.append(path, heights[-1, -1]), np.array(base), np.append(cap, cap[-1])


def at_steps(q, t, u, mouths):
    """Trim only the ends of a run, interpolating the heights at the cut and keeping the other joints."""
    for end, other in ((0, 1), (-1, -2)):
        while len(q) > 1 and mouths.dwithin(shapely.Point(q[end]), .36):
            d = q[other] - q[end]; length = np.linalg.norm(d)
            n = d[::-1] * ([1, -1] if end == 0 else [-1, 1]) / length
            # Include both edges of the cap, with the variation of the stone in wallShape().
            trim = 0
            for off in (-.25, 0, .36):
                edge = shapely.LineString(q[[end, other]] + off * n)
                for point in shapely.get_coordinates(edge.intersection(mouths)):
                    trim = max(trim, np.linalg.norm(point - edge.coords[0]))
            if trim == 0: break
            if length - trim > .35:
                for v in (q, t, u): v[end] += (v[other] - v[end]) * (trim / length)
                break
            keep = slice(1, None) if end == 0 else slice(None, -1)
            q, t, u = q[keep], t[keep], u[keep]
    return q, t, u


def returns(q, line, sea):
    """At a sharp return, smoothing can round the last slabs out over water,
    leaving a triangular recess between the cap and the land. Keep that joint
    on the mapped outline. Leave the ends and the line of a long run alone."""
    if len(q) < 3: return
    p = shapely.get_coordinates(line.simplify(.08))
    leg = np.diff(p, axis=0); length = np.linalg.norm(leg, axis=1)
    unit = leg / np.maximum(.001, length[:, None])
    bend = ((unit[1:] * unit[:-1]).sum(1) < .35) & (length[1:] > .8) & (length[:-1] > .8)
    for corner in p[1:-1][bend]:
        d = np.linalg.norm(q - corner, axis=1); j = d.argmin()
        if min(j, len(q) - 1 - j) not in (1, 2) or d[j] > 1.5: continue
        if not shapely.contains_xy(sea, *q[j]) or shapely.LineString(q[j - 1:j + 2]).distance(shapely.Point(corner)) < .4: continue
        if min(d[j - 1], d[j + 1]) >= .8 and max(d[j - 1], d[j + 1]) <= 3: q[j] = corner


def wall(G, rows, gates=(), levels=None):
    """Where the granite wall stands, as runs of points that are the joints between the slabs on top: place, height of the path there,
    height of the ground at its foot, and the datum of the level slab starting there. The water is on the right.
    How near the path runs doesn't say where the wall ends: a wall that the map draws goes on, however far the shore swings away from the path. It opens for the steps down to the beach."""
    if not rows: return []                                    # a map without a seawall path
    lines, sea = [l for l in G["shore"]], G["sea"]; bike, walk = ways(); both = shapely.union_all([bike, walk]); near = both.buffer(REACH); shapely.prepare(near); shapely.prepare(sea)
    P = np.vstack([r[1] for r in rows]); Z = np.concatenate([r[2] for r in rows]); tree = cKDTree(P); f = np.load(CACHE / "fore.npy", mmap_mode="r"); runs = []; total = 0
    def low(x, y):
        c = f[np.clip(np.round(y + OY - Y0).astype(int), 0, f.shape[0] - 1), np.clip(np.round(x + OX - X0).astype(int), 0, f.shape[1] - 1)].astype(int); return np.where((c > 0) & (c & shore.UNDER == 0), (c & 1023) / 100 - 1, np.nan), (c & shore.SAND) > 0
    mapped = shapely.union_all([r["geometry"] for r in layer("infrastructure") if r["class"] == "wall" and r["geometry"].geom_type == "LineString" and r["geometry"].intersects(near)]); shapely.prepare(mapped); read = reader()
    merged = shapely.union_all([l for l in lines if l.intersects(near) or l.dwithin(mapped, ON)]); steps = shapely.union_all([q[5] for q in shore.down()]).buffer(.05)
    # At an oblique landing the line can miss the first riser by centimetres but the slab still
    # covers the steps. Trim the fitted ends back to the shoulders, keeping the other joints.
    mouths = shapely.union_all([l.buffer(w / 2 + .03, cap_style="square") for l, w, *_ in shore.down()])
    shapely.prepare(mouths)
    # The wall ends against a solid building. Cut the line before smoothing so both ends sit at the
    # building, allowing for the 35 cm of slab and the difference between the mapped and built outlines.
    if "paving" in G:
        buildings = shapely.STRtree(shapely.get_parts(G["paving"].b))
        hit = buildings.query(merged, "dwithin", distance=.45)
        if len(hit): merged = merged.difference(shapely.union_all(buildings.geometries[hit]).buffer(.45))
    merged = [l for l in shapely.get_parts(shapely.line_merge(merged.difference(steps))) if l.geom_type == "LineString"]
    f_ = ROOT / "cities" / CITY / "beaches.json"; own = [(*w["at"], w["reach"]) for w in json.loads(f_.read_text()).get("walls", [])] if f_.exists() else []      # a beach whose wall 18_beaches.py builds
    slant = shore.sloped(); shapely.prepare(slant)
    for l in merged:
        if l.length < 8: continue
        s = np.linspace(0, l.length, round(l.length) + 1); c = shapely.get_coordinates(shapely.line_interpolate_point(l, s)); n = frame(c)[1]
        side = shapely.contains_xy(sea, c[:, 0] + n[:, 0] * 1.2, c[:, 1] + n[:, 1] * 1.2).mean() > .5
        if side: c = c[::-1]; n = frame(c)[1]
        ring = l.is_ring or l.length > 50 and np.hypot(*(c[0] - c[-1])) < 1.5; mode = "wrap" if ring else "nearest"; m = np.column_stack([ndi.gaussian_filter1d(np.pad(c[:, k], 7, "reflect", reflect_type="odd"), 1.6)[7:-7] for k in (0, 1)]); n = frame(m)[1]      # both ends stay where they are
        d, i = tree.query(m); top = Z[i]; own_ = np.median([read(m[:, 0] + n[:, 0] * o, m[:, 1] + n[:, 1] * o) for o in (1., 1.5, 2.)], axis=0); w = np.clip((d - LAID) / FADE, 0, 1); w = w * w * (3 - 2 * w); top = top + (ndi.gaussian_filter1d(own_, EVEN, mode="nearest") - top) * w; feet = [low(m[:, 0] - n[:, 0] * o, m[:, 1] - n[:, 1] * o) for o in (1.5, 2.5, 3.5)]
        foot = np.nanmax(np.stack([a for a, _ in feet] + [np.full(len(m), SEA - .9)]), 0); sand = np.stack([q for _, q in feet]).any(0)
        on = np.nan_to_num(shapely.distance(shapely.points(m), mapped), nan=99.) < ON; ok = ((d < 8) | on) & (top - foot > np.where(sand, .9, .45)); gap = ndi.label(~ok & (d < 9) & ~(sand & (top - foot < .6)))[0]
        for k, o in enumerate(ndi.find_objects(gap), 1):
            a, b = o[0].start, o[0].stop      # a gap has a wall on both sides, and where the map draws both of them but nothing between, it is an opening
            if b - a <= 30 and a > 0 and b < len(ok) and ok[a - 1] and ok[b] and not (on[a - 1] and on[b] and on[o].mean() < .5): ok[o] = True
        for x, y, r in own: ok &= ~(sand & (np.hypot(m[:, 0] - x, m[:, 1] - y) < r))
        ok &= ~shapely.contains_xy(slant, *m.T)
        # At the tip of a narrow spur the smoothed shore can double back over water. Keep a single course
        # across its neck, without tracing both sides of the spur or closing a real opening.
        thin = shapely.contains_xy(sea, *(m + n * THICK).T)
        skip = np.zeros(len(m), bool)
        for (v,) in ndi.find_objects(ndi.label(thin)[0]):
            a, b = v.start - 1, v.stop
            if a >= 0 and b < len(m) and ok[a:b + 1].all() and np.linalg.norm(m[b] - m[a]) <= THICK: skip[v] = True
        keep = ~skip
        m, top, foot, ok = m[keep], top[keep], foot[keep], (ok & ~thin)[keep]
        lab, k = ndi.label(ok)
        for o in ndi.find_objects(lab):
            a, b = o[0].start, o[0].stop
            if b - a < 8: continue
            at = [a]                                             # slabs of 1.5 to 2.6 m, the length a crew and a crane could handle
            dice = np.random.default_rng(int(abs(m[a, 0]) * 7 + abs(m[a, 1])))
            while at[-1] < b - 1: at.append(min(b - 1, at[-1] + (dice.uniform(1.5, 2.6))))
            if len(at) > 2 and at[-1] - at[-2] < .8: at.pop(-2)
            at = np.array(at); q = np.column_stack([np.interp(at, np.arange(len(m)), m[:, k]) for k in (0, 1)]); t = ndi.gaussian_filter1d(top, 2, mode="nearest"); t = np.interp(at, np.arange(len(t)), t); u = np.interp(at, np.arange(len(m)), ndi.minimum_filter1d(foot, 5))
            returns(q, l, sea)
            q, t, u = at_steps(q, t, u, mouths)
            if len(q) > 1:
                runs.append((q, t, u)); total += np.linalg.norm(np.diff(q, axis=0), axis=1).sum()
    if runs: runs = [opened(slabs(q, u, z), gates) for (q, t, u), z in zip(runs, bearings(runs, levels))]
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
    # A few short pieces of the ordinary cap can survive between sections of open beach.
    joins = shapely.MultiLineString(shore.SPEC.get("sandJoins", [])).buffer(.04)
    if not joins.is_empty:
        shapely.prepare(joins)
        lines = [l for l in lines if not joins.covers(l)]
    near = shapely.union_all(new).buffer(1.1, cap_style="flat"); shapely.prepare(near); out = []
    for l in lines:
        if not near.intersects(l):
            out.append(l)
            continue
        for k in shapely.get_parts(l.difference(near)):
            if k.length <= .05: continue
            # Where the old wall meets the end slab the bank can rise by a
            # metre within a single panel. Sample the curve of the bank there.
            points = np.asarray(k.coords); row = [points[0]]
            d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(points, axis=0), axis=1))]
            start, end = (near.dwithin(shapely.Point(p), .01) for p in (points[0], points[-1]))
            for i, (a, b) in enumerate(zip(points, points[1:])):
                if (start and d[i] < 3) or (end and d[-1] - d[i + 1] < 3):
                    row.extend(np.linspace(a, b, math.ceil((d[i + 1] - d[i]) / .25) + 1)[1:])
                else: row.append(b)
            out.append(shapely.LineString(row))
    return out + new


def sand_spits(sea, mapped, sand):
    """A cut by shore.outside can leave a tongue of the old beach connected at one end.
    Its inside edge is the limit of the cut, exactly OUTSIDE metres from the mapped wall.
    Where sand continues on the far side, keep the measured beach below it instead."""
    edge = []; known = []; r = shore.OUTSIDE
    shapely.prepare(mapped); shapely.prepare(sand)
    for ring in shapely.get_parts(sea.boundary):
        if not sand.intersects(ring): continue
        p = np.asarray(ring.coords); q = (p[:-1] + p[1:]) / 2; mid = shapely.points(q); beach = shapely.dwithin(sand, mid, .02)
        hit = beach & shapely.dwithin(mapped, mid, r + .02) & ~shapely.dwithin(mapped, mid, r - .02)
        if not hit.any(): continue
        known.extend(mid[hit])
        # At a bend a second wall can be nearer. Look across the cut to the wall that made it.
        i = np.flatnonzero(beach & ~hit); v = p[i + 1] - p[i]
        n = v[:, ::-1] * [-r, r] / np.maximum(.001, np.linalg.norm(v, axis=1)[:, None])
        for side in (n, -n): hit[i] |= shapely.dwithin(mapped, shapely.points(q[i] + side), .02)
        edge.extend(shapely.linestrings(np.stack([p[:-1][hit], p[1:][hit]], axis=1)))
    for l in shapely.get_parts(shapely.line_merge(shapely.MultiLineString(edge))):
        if not any(l.dwithin(m, .001) for m in known): continue
        strip = l.buffer(1.5 * r, cap_style="flat")
        for a in shapely.get_parts(strip.difference(sea)):
            if not a.intersects(l) or not l.buffer(1.5 * r - .02).covers(a): continue
            # Only follow a known cut close to a second wall if the whole sliver fits
            # within half a cell of the cut on the metre grid of the beach.
            if a.distance(mapped) < r - ON and not l.buffer(.5).covers(a): continue
            if a.intersection(sand).area > a.area / 2: yield a


def sand_end(a, sea, sand, mapped, holds, fore, origin, grid, ways):
    """The cut can run across a continuous beach. Bring its metre grid to the same height as
    the bank on both sides of the cut. The clearance under a path would leave a step here."""
    # The end must cross the interior of the beach. Ignore a thin tip and sand on just one side.
    rim = sea.intersection(a.envelope.buffer(shore.OUTSIDE + 1))
    end = a.boundary.difference(rim.buffer(.01))
    if end.length < 1 or not end.intersects(sand.intersection(a.envelope.buffer(1)).buffer(-.25)): return
    # The same cut can continue straight across the old shore to the wall that made it.
    back = shapely.shortest_line(end, mapped)
    if abs(back.length - shore.OUTSIDE) < .03 and rim.boundary.buffer(.03).covers(back):
        end = end.union(back)
    meet(end, fore, origin, grid, ways, sand, holds)


def sand_walk(fore, origin, meta, ways):
    """Wait for the final shore grid. It fills in sand under a walk where only rock was known."""
    from above_sea import unpack
    grid = unpack(ways, meta["w"], meta["h"])
    for line in shore.SPEC.get("sandJoins", []):
        meet(shapely.LineString(line), fore, origin, grid, ways)


def meet(end, fore, origin, grid, ways, sand=None, holds=()):
    """Join the shore grid to dry sand, or to the paving where the beach runs up to a walk."""
    from above_sea import level
    from camber import walked
    x, y, u, v = end.bounds
    X, Y = np.meshgrid(np.arange(math.floor(x) - 3, math.ceil(u) + 4), np.arange(math.floor(y) - 3, math.ceil(v) + 4))
    j, i = (Y - origin[1]).astype(int), (X - origin[0]).astype(int)
    if i.min() < 0 or j.min() < 0 or i.max() >= fore.shape[1] or j.max() >= fore.shape[0]: return
    # Sample the land and its path profile at metre posts. Keep a rim for the nearby paths
    # and shift their origins half a metre since walked samples the middle of each cell.
    pad = 14
    I, J = np.meshgrid(np.arange(i.min() - pad, i.max() + pad + 1), np.arange(j.min() - pad, j.max() + pad + 1))
    z = level(grid, I, J) / 100 - 20 + .15
    if "way0" in ways:
        off = np.array([I.min(), J.min()]) - .5
        local = dict(ways, way0=(ways["way0"].reshape(-1, 2) - np.round(20 * off).astype(int)).ravel())
        z = walked(z, local, *(off + origin))
    z = z[pad:-pad, pad:-pad]
    points = shapely.points(X, Y); d = shapely.distance(end, points)
    h = fore[j, i]; bank = (z + 1) * 100; old = (h & 1023).astype(float)
    if sand is None:
        # At a walk the ordinary clearance under the path would leave a 15 cm step.
        # Hold the nearest posts 1 cm below the paving. A full diagonal of the metre
        # grid reaches too far under a bend and sand can stand through the path.
        use = (d <= 1.3) & (h & shore.SAND > 0) & (np.abs(bank - old) < 60)
        fore[j[use], i[use]] = np.clip(np.round(bank[use]) - 1, 1, 1023).astype(np.uint16) | shore.SAND | shore.LEVEL
        return
    # Only the corners of squares on the join may come out from under the bank.
    # Keep rock, pronounced drops and the clearance under a path or deck.
    join = d <= 1.5
    beach = (h & shore.SAND > 0) & (np.abs(bank - old) < 40)
    use = beach & (join | ((d < 3) & (h & shore.UNDER == 0)))
    use |= join & (h == 0) & shapely.contains_xy(sand, X, Y)
    use &= shapely.dwithin(sand, points, 1.1)
    for g in holds: use &= ~shapely.dwithin(g, points, 1.5)
    # Ease back to the scan on the exposed beach over the next metre and a half.
    w = np.clip((3 - d) / 1.5, 0, 1)
    height = np.where(h == 0, bank, old + (bank - old) * w)
    fore[j[use], i[use]] = np.clip(np.round(height[use]), 1, 1023).astype(np.uint16) | shore.SAND


def offshore(G, runs, wet, fore, origin, grid, ways):
    """Where shore.outside cut back to the mapped wall, the old ocean outline can leave thin islands.
    A rock there still has its scan heights, but no flat lawn or paving with a quay around it.
    Keep any island with a second mapped wall, building, deck or walk."""
    if not runs: return (shapely.Polygon(),) * 3
    wall = shapely.MultiLineString([q for q, *_ in runs])
    front = shapely.union_all([l.buffer(-1.5 * shore.OUTSIDE, single_sided=True) for l in wall.geoms])
    near = wall.buffer(1.1); front = front.difference(near)
    outer = wall.buffer(2 * REACH)
    mapped = shapely.union_all([r["geometry"] for r in layer("infrastructure") if r["class"] == "wall" and r["geometry"].intersects(outer)])
    other = mapped.difference(near).buffer(.45)
    holds = [G["paving"].b, G["pier"], G["road_deck"], *[G["final"][k] for k in ("road", "sidewalk", "path", "bike", "plaza")]]
    shapely.prepare(front); out = []
    islands = [shapely.Polygon(r) for s in shapely.get_parts(G["sea"]) for r in s.interiors if front.intersects(r)]
    spits = [a for a in sand_spits(G["sea"], mapped, G["final"]["sand"]) if outer.intersects(a)]
    for a in [a for a in islands if outer.covers(a)] + spits:
        if not a.buffer(-shore.OUTSIDE).is_empty or other.intersects(a) or any(g.intersection(a).area > .01 for g in holds): continue
        out.append(a)
        # Expose the metre grid of the shore under the island. Fill missing samples from the bare scan.
        x, y, u, v = a.bounds
        X, Y = np.meshgrid(np.arange(np.floor(x), np.ceil(u) + 1), np.arange(np.floor(y), np.ceil(v) + 1))
        take = shapely.contains_xy(a, X, Y); X, Y = X[take], Y[take]
        j, i = (Y - origin[1]).astype(int), (X - origin[0]).astype(int)
        inside = (j >= 0) & (j < wet.shape[0]) & (i >= 0) & (i < wet.shape[1])
        j, i = j[inside], i[inside]
        z = shore.scan(X[inside], Y[inside], bare=True)
        bare = np.clip(np.round((z + 1) * 100), 0, 1023).astype(np.uint16)
        beach = a in spits
        if beach: bare[(bare > 0) & shapely.contains_xy(G["final"]["sand"], X[inside], Y[inside])] |= shore.SAND
        fore[j, i] = np.where(fore[j, i], fore[j, i] & (shore.UNDER - 1), bare)
        wet[j, i] = True
        if beach: sand_end(a, G["sea"], G["final"]["sand"], mapped, holds, fore, origin, grid, ways)
    rocks = shapely.union_all(out).buffer(.02)       # the land vertices are rounded to centimetres
    for g in (rocks, other, G["sea"]): shapely.prepare(g)
    return rocks, front, other


def off_rocks(x, y, cells, tris, rocks):
    """05 cut the land triangles at the outlines of the islands. Drop only their tops."""
    size = cells.shape[0] * 8
    if not rocks.intersects(shapely.box(x, y, x + size, y + size)): return tris
    mid = np.arange(4, size, 8)
    cells[shapely.contains_xy(rocks, x + mid, y + mid[:, None])] = 255
    out = {}
    for k, (v, t) in tris.items():
        p = v[t].mean(1) / 100 + (x, y); keep = ~shapely.contains_xy(rocks, *p.T)
        if keep.all(): out[k] = v, t
        elif keep.any(): out[k] = ordered(v[t[keep].reshape(-1)])
    return out


def sides(lines, sea, rocks, front, other, sand=None):
    """Only an edge with land behind it needs a side. Where the outline doubles back over the water
    there is none. A bank facing the wall slopes down to the rock (2). A separate mapped wall on
    solid ground keeps the same masonry as a plain quay, marked 3 so we can tell the two apart."""
    for l, kind in lines:
        beach = sand is not None and sand.dwithin(l, shore.OUTSIDE) and other.dwithin(l, shore.OUTSIDE)
        if kind or not (front.dwithin(l, .36) or rocks.intersects(l) or beach):
            yield l, kind
            continue
        p = np.asarray(l.coords); mid = (p[1:] + p[:-1]) / 2; t = np.diff(p, axis=0)
        n = t[:, ::-1] * [-1, 1] / np.maximum(np.hypot(*t.T), .001)[:, None]
        left, right = [shapely.contains_xy(sea, *(mid + n * d).T) for d in (.05, -.05)]
        on = shapely.contains_xy(front, *mid.T)
        # Check one cap width past the end too, where an oblique flight interrupts the wall.
        drop = shapely.contains_xy(rocks, *mid.T) | (shapely.dwithin(front, shapely.points(mid), .36) & left & right)
        # A mapped wall can run behind a beach where there are no fitted slabs. At the
        # far edge of the cut a return stroke with water on both sides cannot support a cap.
        if beach:
            points = shapely.points(mid); r = shore.OUTSIDE
            bare = shapely.dwithin(sand, points, r) & shapely.dwithin(other, points, r) & ~shapely.dwithin(other, points, r - ON)
            drop |= bare & shapely.contains_xy(sea, *(mid + n * .15).T) & shapely.contains_xy(sea, *(mid - n * .15).T)
        bank = on & (left ^ right)
        tag = np.where(bank, np.where(shapely.contains_xy(other, *mid.T), 3, np.where(left, 2, -2)), 0)
        tag[drop] = -1
        cuts = np.r_[0, np.flatnonzero(np.diff(tag)) + 1, len(tag)]
        for a, b in zip(cuts, cuts[1:]):
            k = tag[a]
            if k == -1: continue
            q = p[a:b + 1]
            yield shapely.LineString(q[::-1] if k == -2 else q), abs(k)     # shoulder() wants water on the left
