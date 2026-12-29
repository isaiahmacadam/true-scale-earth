# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""A path that somebody built is level from side to side, and the slope begins beside it.

The ground is a smooth surface through heights 4 m apart, so a path along a hillside leaned with the hill. The seawall and the quays
have heights of their own (promenade.py). This gives the same to every other path and bike path in a park or by the shore that leans:
a middle line with a height every few metres, at the mean height of the ground across the path, so it is cut into the hill on one side and
banked up on the other. The rows go into terrain.bin as kind 2 and win over the grid, but not over kinds 0, 1 and 3 (src/city/profile.js).
Where repeated stairs join two paths, stairbanks.py keeps their levels apart. Paving stones, lawns, sidewalks beside a street and streets stay as they are.

18_beaches.py calls lay() first of all, it reads only what 09_pack.py wrote and the lines of the map (Overture). Step 05 uses round_off()
for the outlines of the same paths: the map's lines have a corner every 10 or 20 m, a path that somebody walks or built has bends."""
import numpy as np
import stairbanks
import shapely
from scipy import ndimage as ndi
from scipy.spatial import cKDTree
from common import CFG

EACH, STEP, FINE = 1., 4, 2                              # m between two looks, m between two heights in the file, squares to a metre in the map of surfaces
BUILT = (3, 6)                                           # path and bike in MAT, 05_ground.py
KERB = .15                                               # m above the ground in 18_beaches.ground and tile.worker.js
LEANS, REST = .03, 10                                    # a path that leans more than this gets heights of its own, and that many m of it before and after
HALF = (1.2, 1.6, 2.2, 3.)                               # m: half the width that is level, two bits in the file
JOLT = .22                                               # m: how much a path may bend up or down between three heights in the file, 4 m apart
LAND = 6                                                 # m around the end of a bridge where a path keeps its height
CUT = 1.5                                                # m: deeper than this no path is cut into the ground or banked up to take a jolt out
SOFT, NEAR = 3.4, 2.5                                     # m: how far the slope beside it takes, as in profile.js. This near to the line of a seawall or quay that one is enough
CLASSES = ("footway", "path", "pedestrian", "track", "cycleway", "bridleway")


def round_off(line, soft=2.4, most=.7):
    """The same line with bends in place of corners. Its ends stay, and no point moves further than `most` m."""
    if line.length < 6 or len(line.coords) < 3: return line
    n = max(int(line.length / .8), 6); p = shapely.get_coordinates(shapely.line_interpolate_point(line, np.linspace(0, line.length, n + 1))); s = soft / (line.length / n); k = min(int(s * 4), n)
    q = np.vstack([2 * p[0] - p[k:0:-1], p, 2 * p[-1] - p[-2:-k - 2:-1]]); q = np.column_stack([ndi.gaussian_filter1d(q[:, i], s, mode="nearest") for i in (0, 1)])[k:k + n + 1]; q[0], q[-1] = p[0], p[-1]
    if (line.coords[0] == line.coords[-1]): q = np.column_stack([ndi.gaussian_filter1d(p[:-1, i], s, mode="wrap") for i in (0, 1)]); q = np.vstack([q, q[:1]])
    d = q - p; far = np.maximum(np.hypot(*d.T), 1e-9); return shapely.LineString(p + d * np.minimum(1, most / far)[:, None]).simplify(.06)


def lines(openings=None):
    """The middle lines of all paths that lie on the ground, trails through a forest too: a trail along a slope is dug into it, or nobody could walk there."""
    from common import layer, split
    out = []
    for s in layer("segment"):
        if s["subtype"] != "road" or s["class"] not in CLASSES or s["subclass"] in ("sidewalk", "crosswalk"): continue
        if openings is not None and "passage" in s: openings.append(s["passage"])
        out += [round_off(l) for k, l in split(s) if k == "ground" and l.geom_type == "LineString" and l.length > 4]
    return out


def landings(seg=None):
    """Where bridges come to land: the paths keep the height there that they had, or they would no longer meet the deck."""
    from common import layer, split
    if seg is None: seg = layer("segment")
    return np.array([p for s in seg if s["subtype"] == "road" for k, l in split(s) if k == "bridge" and l.geom_type == "LineString" and l.length > 0 for p in (l.coords[0][:2], l.coords[-1][:2])]).reshape(-1, 2)


def frame(c): t = np.gradient(c, axis=0); t /= np.maximum(np.hypot(*t.T), 1e-6)[:, None]; return t, np.column_stack([-t[:, 1], t[:, 0]])


def at(a, x, y, e, n, k=1): return a[np.clip(((np.asarray(y) - n) * k).astype(int), 0, a.shape[0] - 1), np.clip(((np.asarray(x) - e) * k).astype(int), 0, a.shape[1] - 1)]


def height(a, x, y, e, n):
    """Between the middles of four square metres."""
    u, v = np.asarray(x) - e - .5, np.asarray(y) - n - .5; return ndi.map_coordinates(a, [v.ravel(), u.ravel()], order=1, mode="nearest").reshape(np.shape(u))


def meet(Z, i, j, who, first, size):
    """Brings the heights of paths to one height where they meet: points i and j lie at the same place."""
    for _ in range(40):
        s, c = np.zeros(len(Z)), np.zeros(len(Z)); d = Z[j] - Z[i]; np.add.at(s, i, d / 2); np.add.at(s, j, -d / 2); np.add.at(c, i, 1); np.add.at(c, j, 1); s = s / np.maximum(c, 1)
        if np.abs(s).max(initial=0) < .005: break
        for q in np.unique(who[np.abs(s) > .003]): w = slice(first[q], first[q] + size[q]); u, v = (ndi.gaussian_filter1d(a, 3.5, mode="constant") for a in (s[w], (c[w] > 0) * 1.)); Z[w] += u / np.maximum(v, .02) * np.clip(v / .1, 0, 1)


def calm(Z, first, size):
    """Takes the jolts out of the heights along each path, one per metre: nobody builds a path that rises half a metre and drops again within a few steps.
    Such places come from the ground: a street held level beside a wall, or a bush that the laser took for land. -> how many paths changed."""
    n = 0
    for a, m in zip(first, size):
        z = Z[a:a + m]; moved = False
        for _ in range(12):
            if m < 2 * STEP + 1: break
            bend = np.zeros(m); bend[STEP:-STEP] = np.abs(z[:-2 * STEP] - 2 * z[STEP:-STEP] + z[2 * STEP:]); bad = bend > JOLT
            if not bad.any(): break
            w = np.clip(ndi.gaussian_filter1d(ndi.binary_dilation(bad, iterations=8).astype(float), 4, mode="nearest") * 1.2, 0, 1); line = np.linspace(z[0], z[-1], m); z += w * (line + ndi.gaussian_filter1d(np.pad(z - line, m - 1, "reflect", reflect_type="odd"), 5)[m - 1:2 * m - 1] - z); moved = True
        n += moved
    return n


def pieces(P, low, mat, e, n, held, ends=(), banks=(), ride=None):
    """[(points, heights, how much each counts, level half width)] once per metre, and how much each point leaned."""
    street = ndi.distance_transform_edt(~np.isin(mat[::FINE, ::FINE], (0, 5))).astype(np.float32); tree = cKDTree(held) if len(held) else None; own = []
    for l in P:
        m = max(int(l.length / EACH), 4); c = shapely.get_coordinates(shapely.line_interpolate_point(l, np.linspace(0, l.length, m + 1))); c0 = c[[0, -1]]; c = np.column_stack([ndi.gaussian_filter1d(c[:, k], 1.5, mode="nearest") for k in (0, 1)]); c[[0, -1]] = c0
        side = frame(c)[1]; o = np.arange(-3.5, 3.51, .5); x, y = c[:, :1] + side[:, :1] * o, c[:, 1:] + side[:, 1:] * o; on = np.isin(at(mat, x, y, e, n, FINE), BUILT); mid = len(o) // 2; paved = on[:, mid - 1:mid + 2].any(1); paved = ndi.binary_closing(np.pad(paved, 4), np.ones(5))[4:-4]
        if paved.sum() < 6: continue
        left, right = (np.cumprod(q | (np.arange(mid + 1) < 2), 1).sum(1) * .5 for q in (on[:, mid::-1], on[:, mid:])); wide = ndi.gaussian_filter1d(ndi.median_filter((left + right) / 2, 15, mode="nearest"), 4, mode="nearest"); z = height(low, x, y, e, n); w = np.abs(o) <= np.minimum(wide, 3)[:, None]
        # A path along the water may have the seabed in its cross section. Carry the
        # last dry height to that edge, never the seabed onto the paving.
        if np.isnan(z).any():
            dry = np.isfinite(z)
            if not dry.any(): continue
            paved &= dry.any(1)
            # Prefer any dry sample on this section to one on the next.
            near = ndi.distance_transform_edt(~dry, sampling=(len(o), 1), return_distances=False, return_indices=True)
            z = z[tuple(near)]
        lean = np.abs((z * o * w).sum(1) / np.maximum((o * o * w).sum(1), .5)); mean = ndi.gaussian_filter1d((z * w).sum(1) / w.sum(1), 4, mode="nearest")
        free = paved & ((tree.query(c)[0] > NEAR) if tree is not None else True)
        if banks: stairbanks.anchor(c, mean, lean, free, banks)
        own.append([c, mean, lean, free, wide, np.clip((at(street, c[:, 0], c[:, 1], e, n) - .7) / 3, 0, 1)])
    # where two paths meet both have one height, and each gets there over some metres
    if not own: return [], 0, 0
    allc = np.vstack([q[0] for q in own]); size = np.array([len(q[0]) for q in own]); who = np.repeat(np.arange(len(own)), size); first = np.cumsum(size) - size; i, j = cKDTree(allc).query_pairs(1.1, output_type="ndarray").T; k = who[i] != who[j]; i, j = i[k], j[k]; Z = np.concatenate([q[1] for q in own])
    was = Z.copy(); meet(Z, i, j, who, first, size); met = Z.copy()
    for _ in range(4):                                   # a jolt smoothed away may part two paths that meet, and bringing them together again may make a new one
        if not calm(Z, first, size): break
        meet(Z, i, j, who, first, size)
    if len(ends): Z = met + (Z - met) * np.clip((cKDTree(ends).query(allc, distance_upper_bound=LAND + REST)[0] - LAND) / REST, 0, 1)
    wild = np.abs(Z - was) > CUT                       # the line in the map runs over a wall or a cliff here, such as a way along the beach that strays into a garden above it: nobody dug that deep
    out = []; metres = leaning = 0
    for q, a in zip(own, first):
        c, _, lean, free, wide, count = q; z = Z[a:a + len(c)]; free = free & ~ndi.binary_dilation(wild[a:a + len(c)], iterations=REST); metres += int(free.sum()); leaning += int((free & (lean > .06)).sum()); need = ndi.binary_dilation(ndi.binary_opening(free & (lean > LEANS), np.ones(3)), iterations=REST) & free; need = ndi.binary_closing(np.pad(need, 12), np.ones(21))[12:-12] & free; lab, m = ndi.label(need)
        for r in ndi.find_objects(lab):
            r = r[0]; k = r.stop - r.start
            if k < 7: continue
            # it fades out where it stops in the middle of a path, and not where that path ends at another one
            f = np.minimum(np.ones(k) if r.start == 0 else np.arange(k) / 7, np.ones(k) if r.stop == len(c) else np.arange(k)[::-1] / 7).clip(0, 1) * count[r]; half = np.searchsorted(HALF, np.quantile(wide[r], .75) - .15).clip(0, len(HALF) - 1); out.append((c[r], z[r], f, half))
    approaches(out, ends, ride)
    return out, metres, leaning


def approaches(rows, ends, ride):
    """At a bridge the approaching path must still count beside a street. Otherwise a lower
    path running beside it can pull the landing down far enough to put a rail across it.
    Keep the street taper elsewhere, including where the paths meet at one level."""
    if not len(ends) or not rows: return
    tips = cKDTree(ends)
    lines = [shapely.LineString(c) for c, *_ in rows]
    near = shapely.STRtree(lines)
    # Judge each neighbour by its original weight, independent of processing order.
    original = [(c, z, f.copy(), width) for c, z, f, width in rows]
    for i, (c, z, f, width) in enumerate(rows):
        before = after = None
        for end in (0, -1):
            if not 0 < f[end] < 1 or tips.query(c[end])[0] > .1: continue
            p = shapely.Point(c[end])
            for j in near.query(p, "dwithin", distance=HALF[-1] + SOFT):
                if i == j: continue
                q, h, weight, half = original[j]
                if lines[j].distance(p) >= HALF[half] + SOFT: continue
                s = np.r_[0., np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))]
                t = lines[j].project(p)
                if np.interp(t, s, h) >= z[end] - .7 or np.interp(t, s, weight) < .7: continue
                distance = np.arange(len(c)) * EACH
                if end: distance = distance[::-1]
                np.maximum(f, np.clip((LAND + STEP - distance) / STEP, 0, 1), out=f)
                # The mapped end and the first square of concrete can be metres apart.
                # Carry just this height up to the first rideable metre, never past it.
                if ride is not None:
                    u = c[end] - c[-2 if end else 1]
                    points = c[end] + np.arange(0, LAND + .01, .25)[:, None] * u / max(np.linalg.norm(u), 1e-6)
                    hit = np.flatnonzero(ride(points))
                    if len(hit) and hit[0]:
                        extra = np.linspace(c[end], points[hit[0]], STEP + 1)[1:]
                        if end: after = extra
                        else: before = extra[::-1]
                break
        if before is not None or after is not None:
            pad = (STEP if before is not None else 0, STEP if after is not None else 0)
            rows[i] = (np.vstack([q for q in (before, c, after) if q is not None]), np.pad(z, pad, "edge"), np.pad(f, pad, "edge"), width)


def through(rows, openings):
    """The grid mixes a narrow passage with the high banks beside it. Keep the path profile at its
    annotated floor between the mouths and ease it back into the approach over two sample intervals."""
    for note in openings:
        line = shapely.LineString(note["ends"])
        inner = line.interpolate([.25, .75], normalized=True)
        for c, z, f, half in rows:
            if not shapely.dwithin(shapely.LineString(c), inner, .3).all(): continue
            d = shapely.distance(shapely.points(c), line)
            w = np.clip(1 - d / (2 * STEP), 0, 1)
            z += (note["floor"] - z) * w
            np.maximum(f, w, out=f)


def pack(d, rows, e, n):
    """The arrays way* of terrain.bin with these rows added, as promenade.packed() writes them. Rows of kind 2 from before go."""
    N = d["wayn"].astype(int); keep = d["wayk"] != 2; on = np.repeat(keep, N); T = len(on); wd = d["wayd"]; old = dict(wayn=d["wayn"][keep], wayk=d["wayk"][keep], way0=d["way0"].reshape(-1, 2)[keep], wayd=[wd[:T][on], wd[T:][on]], wayz=d["wayz"][on], wayf=d["wayf"][on]); new = dict(wayn=[], wayk=[], way0=[], x=[], y=[], wayz=[], wayf=[])
    for c, z, f, half in rows:
        k = np.unique(np.append(np.arange(0, len(c), STEP), len(c) - 1)); q = np.round((c[k] - [e, n]) * 20).astype(np.int64); s = np.diff(q, axis=0, prepend=q[:1])
        new["wayn"].append(len(k)); new["wayk"].append(2); new["way0"].append(q[0]); new["x"].append(s[:, 0]); new["y"].append(s[:, 1]); new["wayz"].append(np.round((z[k] - KERB + 20) * 100)); new["wayf"].append(np.round(f[k] * 63) + 64 * half)
    J = lambda a, b, t: np.concatenate([a, *b]).astype(t); return dict(wayn=J(old["wayn"], [new["wayn"]], np.uint16), wayk=J(old["wayk"], [new["wayk"]], np.uint8), way0=np.vstack([old["way0"], *[q[None] for q in new["way0"]]]).astype(np.int32).ravel(), wayd=np.concatenate([J(old["wayd"][0], new["x"], np.int16), J(old["wayd"][1], new["y"], np.int16)]), wayz=J(old["wayz"], new["wayz"], np.uint16), wayf=J(old["wayf"], new["wayf"], np.uint8))


def drawn(low, rows, e, n, bed=-99):
    """The land once more with these rows, the same sum as side() in src/city/profile.js. The `bed` of the sea stays where it is, as in the
    game (Land.ground in src/city/land.js): lifted a little beside a path it passed for land, and the rock at the shore was sunk below it."""
    A = np.zeros(low.shape, np.float32); S, H = A.copy(), A.copy(); R = int(HALF[-1] + SOFT + 2)
    for c, z, f, half in rows:
        x0, y0, x1, y1 = (int(v) for v in (c[:, 0].min() - e - R, c[:, 1].min() - n - R, c[:, 0].max() - e + R + 1, c[:, 1].max() - n + R + 1)); x0, y0 = max(x0, 0), max(y0, 0); X, Y = np.meshgrid(np.arange(x0, min(x1, low.shape[1])) + .5, np.arange(y0, min(y1, low.shape[0])) + .5); flat = HALF[half]
        d, i = cKDTree(c).query(np.column_stack([X.ravel() + e, Y.ravel() + n]), distance_upper_bound=flat + SOFT); on = np.isfinite(d); j = Y.ravel()[on].astype(int), X.ravel()[on].astype(int); d, i = d[on], i[on]
        p = (f[i] * (flat + SOFT - d) / (d + .4 + (1 - f[i]) * (flat + SOFT - d))) ** 2; A[j] += p; S[j] += p * z[i]; q = np.clip((d - flat) / SOFT, 0, 1); H[j] = np.maximum(H[j], f[i] * (1 - q * q * (3 - 2 * q)))
    return np.where((A > 1e-6) & (low > bed), low + (S / np.maximum(A, 1e-6) - low) * H, low).astype(np.float32)


def banks(ground, steps, bed):
    """At a cell centre Crags.at needs all four corners. The high bit means bank, not height.
    Use the same ground when measuring a path, or the path puts a smoothed-away rise back."""
    z = np.cumsum(steps.reshape(len(ground) + 1, -1), axis=1, dtype=np.int32) & 32767
    a, b, c, d = z[:-1, :-1], z[1:, :-1], z[:-1, 1:], z[1:, 1:]
    use = (a > 0) & (b > 0) & (c > 0) & (d > 0) & (ground > bed)
    ground[use] = (a + b + c + d)[use] / 400 - 20 + KERB


def surfaces(out, man, read, low):
    """The surface on every half metre, 255 for none, and the ground to measure paths against."""
    from PIL import Image, ImageDraw
    T = man["tile"]; e, n, e1, n1 = man["extent"]; M = np.full(((n1 - n) * FINE, (e1 - e) * FINE), 255, np.uint8)
    ground = low
    for t in man["tiles"]:
        d = read(out / f"tiles/{t[0]}_{t[1]}.bin")[1]; im = Image.fromarray(np.repeat(np.repeat(d["cells"].reshape(T // 8, T // 8), 8 * FINE, 0), 8 * FINE, 1).astype(np.uint8)); draw = ImageDraw.Draw(im); v0 = i0 = 0
        for k, a, b in zip(d["gmat"], d["gnv"], d["gni"]):
            v = d["gv"][v0:v0 + a * 2].reshape(-1, 2) / 100 * FINE - .5; q = d["gi"][i0:i0 + b].reshape(-1, 3); v0 += a * 2; i0 += b
            for p in v[q]: draw.polygon([tuple(c) for c in p], fill=int(k))
        x, y = man["grid"][0] + t[0] * T - e, man["grid"][1] + t[1] * T - n; M[y * FINE:(y + T) * FINE, x * FINE:(x + T) * FINE] = np.asarray(im)
        if len(d.get("crag", ())):
            if ground is low: ground = low.copy()      # leave the input to shore and beach work alone
            banks(ground[y:y + T, x:x + T], d["crag"], man["seaLevel"] - 1.15)
    return M, ground


def unfolded(d, bare, top, cell):
    """A widening quay can fold its inland guide back over the start of
    its own taper. Only move that guide, never the waterside line or a
    wall. Keep both ends and all levels. Both scans must support the span."""
    steps = d["wayd"].reshape(2, -1).T
    out = steps.copy()
    first = np.cumsum(d["wayn"], dtype=int) - d["wayn"]
    for i, count in enumerate(d["wayn"]):
        if not i or count < 12 or d["wayn"][i - 1] != count or tuple(d["wayk"][i - 1:i + 1]) != (1, 0): continue
        start = first[i]
        for indices in (np.arange(6), count - 1 - np.arange(6)):
            k = start + indices
            # The three intervals of the taper and two at full width.
            if tuple(d["wayf"][k]) != (0, 21, 42, 63, 63, 63): continue
            q = d["way0"][2 * i:2 * i + 2] + steps[start:start + count].cumsum(0)
            a = q[indices]
            if (a[1] - a[0]) @ (a[3] - a[2]) >= 0: continue
            # A return across the taper is not a real bend when the matching
            # water edge still runs forwards and the new line lies between.
            coast = d["way0"][2 * i - 2:2 * i] + steps[first[i - 1]:start].cumsum(0)[indices]
            chord = np.rint(np.linspace(a[0], a[-1], len(a))).astype(int)
            if np.any(np.diff(coast, axis=0) @ (a[-1] - a[0]) <= 0): continue
            if np.any(((chord - coast) * (a - coast)).sum(1) <= 0): continue
            if np.any(np.linalg.norm(chord - coast, axis=1) > np.linalg.norm(a - coast, axis=1)): continue
            length = np.linalg.norm(a[-1] - a[0]) / 20
            t = np.linspace(0, len(a) - 1, 1 + int(np.ceil(length / cell)))
            x, y = (np.linspace(a[0], a[-1], len(t)).T / (20 * cell)).astype(int)
            if x.min() < 0 or x.max() >= bare.shape[1] or y.min() < 0 or y.max() >= bare.shape[0]: continue
            z = np.interp(t, np.arange(len(a)), d["wayz"][k] / 100 - 20)
            if not all(np.all(np.abs(scan[y, x] - z) < .1) for scan in (bare, top)): continue
            q[indices] = chord
            out[start + 1:start + count] = np.diff(q, axis=0)
    return dict(d, wayd=out.T.ravel())


def known(d, e, n):
    """The points of the seawall and the quays, which have heights of their own already."""
    if "wayn" not in d: return np.zeros((0, 2))
    N = d["wayn"].astype(int); T = N.sum(); a = np.concatenate([[0], np.cumsum(N)[:-1]]); s = np.column_stack([d["wayd"][:T], d["wayd"][T:]]).astype(np.int64); s[a] = d["way0"].reshape(-1, 2); q = np.cumsum(s, 0); q -= np.repeat(q[a] - d["way0"].reshape(-1, 2), N, 0)
    return (q / 20 + [e, n])[(np.repeat(d["wayk"], N) < 2) & (d["wayf"] & 63 > 0)]


def walked(low, d, e, n):
    """The land once more with the seawall and the quays, which have heights of their own: the same sum as Profile.at() in
    src/city/profile.js, for the middle of each square metre. The bed of the sea stays. `low` is drawn .15 above the heights, so is the bed: with
    a limit of -1 it came up a little beside the paths, passed for land, and the rock below the land's edge was sunk under it: holes 3 m deep."""
    if "wayn" not in d or not (d["wayk"] != 2).any(): return low
    flat, wet, hard, held = 2.6, 8.8, .35, 192; far = wet + SOFT; N = d["wayn"].astype(int); T = N.sum(); a = np.concatenate([[0], np.cumsum(N)[:-1]]); s = np.column_stack([d["wayd"][:T], d["wayd"][T:]]).astype(np.int64); s[a] = d["way0"].reshape(-1, 2); q = np.cumsum(s, 0); q -= np.repeat(q[a] - d["way0"].reshape(-1, 2), N, 0); q = q / 20; z = d["wayz"][:T] / 100. - 20; bits = d["wayf"][:T].astype(int); up, all_, hold = (np.zeros(low.shape, np.float32) for _ in range(3))
    mix = lambda u, v, t: u + (v - u) * t
    def look(i, kind):
        """The piece from point i to the next, every 20 cm: x, y, direction, height, weight, how far it is widened to the left and right, and how soft its rim is."""
        v = q[i + 1] - q[i]; L = np.hypot(*v)
        if not L: return np.zeros((0, 9))
        t = np.linspace(0, 1, int(L * 5) + 2)[:, None]; f = bits[i:i + 2]; tied = (f & held) == held; left, right = (((f & w) > 0) & ~tied for w in (64, 128)); one = np.ones_like(t)
        return np.hstack([q[i] + v * t, one * v / L, mix(z[i], z[i + 1], t), mix(f[0] & 63, f[1] & 63, t) / 63, *(mix(float(o[0]), float(o[1]), t) for o in (left, right)), one * (hard if kind == 0 and tied.all() else SOFT)])
    for kind in (0, 1):
        P = [look(i, kind) for k in np.flatnonzero(d["wayk"] == kind) for i in range(a[k], a[k] + N[k] - 1)]
        if not P: continue
        P = np.vstack(P); tree = cKDTree(P[:, :2]); near = np.zeros(low.shape, bool); c = P[:, :2].astype(int); ok = (c >= 0).all(1) & (c[:, 0] < low.shape[1]) & (c[:, 1] < low.shape[0]); near[c[ok, 1], c[ok, 0]] = True; r = int(far) + 2; j, i = np.nonzero(ndi.uniform_filter(near.astype(np.float32), 2 * r + 1) > 1e-7)
        g = np.column_stack([i, j]) + .5; dist, m = tree.query(g, distance_upper_bound=far); on = np.isfinite(dist); j, i, g, dist, p = j[on], i[on], g[on], dist[on], P[m[on]]; o = g - p[:, :2]; side = np.where(p[:, 2] * o[:, 1] - p[:, 3] * o[:, 0] > 0, p[:, 6], p[:, 7]); k = np.clip((dist - flat - (wet - flat) * side) / p[:, 8], 0, 1); w = ((far - dist) / (dist + .4)) ** 2 * p[:, 5]; all_[j, i] += w; up[j, i] += w * p[:, 4]; hold[j, i] = np.maximum(hold[j, i], p[:, 5] * (1 - k * k * (3 - 2 * k)))
    dry = low > CFG["sea_level"] - .8; new = np.where((all_ > 1e-6) & dry, low + (up / np.maximum(all_, 1e-6) + .15 - low) * hold, low).astype(np.float32); P = [look(i, 3) for k in np.flatnonzero(d["wayk"] == 3) for i in range(a[k], a[k] + N[k] - 1)]
    if not P: return new
    # a strip of measured height has the last word, as in strip() there
    P = np.vstack(P); wide = HALF[0]; x0, y0 = np.maximum(P[:, :2].min(0) - wide - SOFT - 1, 0).astype(int); x1, y1 = (P[:, :2].max(0) + wide + SOFT + 2).astype(int); X, Y = np.meshgrid(np.arange(x0, min(x1, low.shape[1])) + .5, np.arange(y0, min(y1, low.shape[0])) + .5); w = (slice(y0, y0 + X.shape[0]), slice(x0, x0 + X.shape[1]))
    if not X.size: return new
    dist, m = cKDTree(P[:, :2]).query(np.dstack([X, Y])); z, f = P[m, 4], P[m, 5]; k = np.clip((dist - wide) / (hard + (SOFT - hard) * (1 - f)), 0, 1); new[w] += np.where(dry[w], (z + .15 - new[w]) * f * (1 - k * k * (3 - 2 * k)), 0); return new


def lay(out, man, read, low, write):
    """Levels the paths of the whole city, writes them into terrain.bin and returns the land as it is then. low: a height per square metre."""
    p = out / "terrain.bin"; m, d = read(p); e, n = man["extent"][:2]
    from common import CACHE, RES
    if len(d.get("wayn", ())) and (CACHE / "dtm.npy").is_file() and (CACHE / "dsm_raw.npy").is_file():
        d = unfolded(d, np.load(CACHE / "dtm.npy", mmap_mode="r"), np.load(CACHE / "dsm_raw.npy", mmap_mode="r"), RES)
    held = known(d, e, n)
    if "wayn" not in d: d = dict(d, wayn=np.zeros(0, np.uint16), wayk=np.zeros(0, np.uint8), way0=np.zeros(0, np.int32), wayd=np.zeros(0, np.int16), wayz=np.zeros(0, np.uint16), wayf=np.zeros(0, np.uint8))
    area = shapely.box(*(np.array(man["extent"]) + [8, 8, -8, -8])); mat, ground = surfaces(out, man, read, low)
    if "water" in d:
        if ground is low: ground = low.copy()
        ground[np.unpackbits(d["water"].reshape(m["rh"], -1), axis=1)[:, :m["rw"]] > 0] = np.nan
    from common import layer
    seg = layer("segment"); ends, flights = landings(seg), stairbanks.find(seg)
    del seg
    def ride(points):
        x, y = np.floor(points - [e, n]).astype(int).T
        return d["rideable"][y * (m["rw"] // 8) + x // 8] & (128 >> (x % 8))

    openings = []
    rows, metres, leaning = pieces([q for l in lines(openings) for q in shapely.get_parts(l.intersection(area)) if q.geom_type == "LineString" and q.length > 4], ground, mat, e, n, held, ends, flights, ride if "rideable" in d else None)
    del ground, mat
    # Passage floors are bare ground. Both pieces and drawn use finished heights until pack removes the kerb.
    through(rows, [dict(note, floor=note["floor"] + KERB) for note in openings])
    d = {**d, **pack(d, rows, e, n)}
    if len(d["wayz"]) > 65535: raise SystemExit("more points of paths than src/city/profile.js can count")
    write(p, m, d); print(f"paths: {metres / 1000:.0f} km, {leaning / 1000:.1f} km leaned by more than 6 in 100. {len(rows)} pieces, {sum(len(r[0]) for r in rows) / 1000:.0f} km, are level across now, {len(d['wayz'])} points", flush=True); return drawn(low, rows, e, n, man["seaLevel"] - 1.15)
