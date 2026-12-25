# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Moored boats, and everything that makes a floating dock a dock: piles, cleats, power posts, boxes, life rings.

Reads the docks out of the finished tiles, so what stands on them always fits the docks the game draws, and the boats out of the
laser scan. Writes marinas.bin. Needs steps 01, 02 and 09, takes about a minute,.

Afterwards the boats in city.json, which step 09 wrote, are not needed any more and are taken out.

Measured: place, direction, length and width of each boat, and whether it has a mast. Everything on the docks is placed by rule,
as marinas are usually built, and is a guess: piles at the ends of fingers and about every 18 m, a power post and a box where a
finger starts. The game adds the cleats along the edges."""
import gzip, json, math, multiprocessing, os, struct
import numpy as np, shapely
from scipy import ndimage as ndi
from shapely import STRtree
from shapely.geometry import LineString, Point, Polygon, box
from common import *
from raster import burn
import berths, container, overhead

PILE, _, POST, CHEST, RING = range(5)       # what stands on or beside a dock, the order in src/world/marina.js, which adds the cleats
MARKS = json.loads((ROOT / "cities" / CITY / "landmarks.json").read_text()).get("_models", {})
FLATS = shapely.union_all([Point(x, y).buffer(r) for x, y, r in MARKS.get("tide_flats", [])])
# Where the little ferries call: {name: [east, north, heading]}
CALLS = json.loads(p.read_text())["stops"] if (p := ROOT / "cities" / CITY / "models/ferry-stops.json").exists() else {}
COVERED = json.loads(p.read_text()) if (p := ROOT / "cities" / CITY / "boathouses.json").exists() else {}


def read(path):
    return container.unpack(path.read_bytes())


def write(path, arrays):
    """The container described in docs/DATA_FORMAT.md, as in 09_pack.py, which cannot be imported without running."""
    head, blob = {"meta": {}, "arrays": {}}, bytearray()
    for k, a in arrays.items(): blob += b"\0" * (-len(blob) % 4); head["arrays"][k] = [a.dtype.name, len(blob), int(a.size)]; blob += a.tobytes()
    h = json.dumps(head, separators=(",", ":")).encode(); h += b" " * (-(len(h) + 4) % 4); (OUT / path).write_bytes(gzip.compress(struct.pack("<I", len(h)) + h + bytes(blob), 9, mtime=0))


def packed(p, unit=50):
    """Points as steps from one to the next, first all x, then all y: small numbers, folded to positive ones, low bytes first."""
    d = np.diff(np.round(np.asarray(p) * unit).astype(np.int32).reshape(-1, 2).T, axis=1, prepend=0).ravel(); d = ((d << 1) ^ (d >> 31)).astype(np.uint32); return np.stack([d >> k & 255 for k in (0, 8, 16)]).astype(np.uint8).ravel()


def unpacked(d):
    """marinas.bin as lists again: boats, what stands on the docks, and which boats lie at anchor."""
    def points(b): n = len(b) // 6; b = b.astype(np.int64); v = b[:2 * n] | b[2 * n:4 * n] << 8 | b[4 * n:] << 16; return np.cumsum(((v >> 1) ^ -(v & 1)).reshape(2, n), 1).T / 50
    way = lambda a: a / 256 * 2 * math.pi; return np.column_stack([points(d["bxy"]), way(d["ba"]), d["bs"].reshape(-1, 2) / 10, d["bk"] & 3]).tolist(), np.column_stack([points(d["fxy"]), way(d["fa"]), d["fk"]]).tolist(), (d["bk"] >> 2).tolist()


def save(B, F, A):
    """Boats rounded down in size: what is drawn is never larger than what was measured to be free."""
    turned = lambda a: np.round(a % (2 * math.pi) / (2 * math.pi) * 256).astype(np.int32).astype(np.uint8); b, f = np.array(B, float), np.array(F, float)
    write("marinas.bin", dict(bxy=packed(b[:, :2]), ba=turned(b[:, 2]), bs=np.floor(b[:, 3:5] * 10 + 1e-6).astype(np.uint16).ravel(), bk=(b[:, 5] + 4 * np.array(A)).astype(np.uint8), fxy=packed(f[:, :2]), fa=turned(f[:, 2]), fk=f[:, 3].astype(np.uint8)))


def heights():
    """The ground of the finished map, as a function of arrays of x and y."""
    m, d = read(OUT / "terrain.bin"); q = d["ground"].reshape(2, m["h"], m["w"]).astype(np.int64); q = q[0] | q[1] << 8; z = np.cumsum(np.cumsum(q >> 1 ^ -(q & 1), 0), 1) % 65536 / 100 - 20; e = json.loads((OUT / "city.json").read_text())["extent"]
    return lambda x, y: ndi.map_coordinates(z, [(np.asarray(y) - e[1]) / m["cell"] - .5, (np.asarray(x) - e[0]) / m["cell"] - .5], order=1, mode="nearest")


def docks(least=12):
    """Outlines of the floating docks, joined from the triangles that the tiles draw, so that nothing ends up beside them."""
    parts = []
    for f in sorted((OUT / "tiles").glob("*.bin")):
        m, d = read(f)
        if len(d["pieri"]): parts.append((d["pierv"].reshape(-1, 2) / 100 + [m["x"], m["y"]])[d["pieri"].reshape(-1, 3)])
    t = shapely.polygons(np.concatenate(parts)); out = shapely.union_all(t[shapely.area(t) > 1e-4], grid_size=.01).buffer(.03, join_style="mitre").buffer(-.03, join_style="mitre")
    return [p for p in shapely.get_parts(out) if p.geom_type == "Polygon" and p.area > least and not FLATS.contains(p.centroid)]


def fit(p):
    """The box around a cloud of cells: middle, direction, length, width and how much of it is filled."""
    c = p.mean(0); w, v = np.linalg.eigh(np.cov((p - c).T)); u = (p - c) @ v[:, ::-1]; lo, hi = np.percentile(u, 1, axis=0) - .25, np.percentile(u, 99, axis=0) + .25; L, W = hi - lo
    return c + v[:, ::-1] @ ((lo + hi) / 2), math.atan2(v[1, 1], v[0, 1]), L, W, min(1.05, len(p) / 4 / (L * W))


def shaped(L, W, full):
    """How much this looks like one boat, 0 to 1."""
    if not (3.6 < L < 34 and 1.2 < W < 8.6): return 0.
    r = L / W; return full * min(1, max(0, (r - 1.1) / 1.1)) * min(1, max(0, (6.2 - r) / 1.5)) * (1 if W < 5.6 or L > 14 else .6)


def row(c, h, th):
    """Boats side by side: cuts a patch of cells into slices across `th`, the direction the boats lie in, where the scan dips
    between two hulls. Of all ways to cut it takes the one whose pieces look most like boats."""
    d, n = np.array([math.cos(th), math.sin(th)]), np.array([-math.sin(th), math.cos(th)]); u, v = np.round(c @ d * 2).astype(int), np.round(c @ n * 2).astype(int); u0, v0 = u.min(), v.min(); u -= u0; v -= v0
    g = np.zeros((v.max() + 1, u.max() + 1), np.float32); np.maximum.at(g, (v, u), np.minimum(h - .75, 1.6)); has = ndi.binary_closing(np.pad(g, 2) > 0)[2:-2, 2:-2]; high = g.sum(1); N = len(high); best = np.zeros(N + 1); how = [None] * (N + 1)
    for e in range(1, N + 1):
        best[e] = best[e - 1]
        for w in range(3, min(15, e) + 1):
            s = e - w; band = has[s:e]; on = np.flatnonzero(band.mean(0) > .34)
            if len(on) < 7: continue
            val, runs = 0., []
            for r in np.split(on, np.flatnonzero(np.diff(on) > 2) + 1):
                L, W, full = len(r) / 2, w / 2, band[:, r[0]:r[-1] + 1].mean(); q = shaped(L, W, full)
                if q > .35: val += q * float(g[s:e, r[0]:r[-1] + 1].sum()); runs.append((r[0], r[-1] + 1))
            if not runs: continue
            val -= .55 * (float(high[s]) + float(high[e - 1])); val += best[s]
            if val > best[e]: best[e] = val; how[e] = (s, runs)
    out, e = [], N
    while e > 0:
        if how[e] is None: e -= 1; continue
        s, runs = how[e]
        for r0, r1 in runs:
            m = d * ((r0 + r1 - 1) / 2 + u0) / 2 + n * ((s + e - 1) / 2 + v0) / 2; k = (v >= s) & (v < e) & (u >= r0) & (u < r1); out.append((m, th, (r1 - r0) / 2, (e - s) / 2, c[k], h[k]))
        e = s
    return out, float(best[N])


def spread(fn, items):
    """fn over items on every core, results in order. Workers are forks, so they see all the data without a copy."""
    global _FN; _FN = fn
    with multiprocessing.get_context("fork").Pool(os.cpu_count()) as pool: return pool.map(_call, items, chunksize=4)


def _call(x): return _FN(x)


def boats(dock):
    raw = np.load(CACHE / "dsm_raw.npy", mmap_mode="r"); a = np.nan_to_num(np.asarray(raw), nan=-9.)
    sea = shapely.union_all([r["geometry"] for r in layer("water") if r["class"] == "ocean" or r["subtype"] == "ocean"]).intersection(box(X0 - OX, Y0 - OY, X1 - OX, Y1 - OY))
    over = shapely.union_all([g.buffer(13) for r in layer("segment") if r["subtype"] in ("road", "rail") for k, g in split(r, False) if k == "bridge"]); keep = shapely.union_all([FLATS] + [Point(x, y).buffer(r) for x, y, r in MARKS.get("no_boats", [])])
    wet = burn([sea.buffer(-1.5)], .5) & ~burn(list(shapely.get_parts(over)) + list(shapely.get_parts(keep)), .5); solid = burn(dock, .5) & wet
    edges = [LineString(p) for d in dock for r in [d.exterior, *d.interiors] for c in [np.asarray(r.simplify(.4).coords)] for p in zip(c, c[1:])]; edges = [e for e in edges if e.length > 3]; near = STRtree(edges); turn = [math.atan2(e.coords[1][1] - e.coords[0][1], e.coords[1][0] - e.coords[0][0]) % (math.pi / 2) for e in edges]
    sheds = shapely.union_all([r["geometry"] for r in layer("building") if r["geometry"].intersects(sea)] + [Polygon(p) for p in COVERED.get("drawn", [])]); wet &= ~burn(list(shapely.get_parts(sheds.buffer(.5))), .5)      # covered moorings are buildings already
    mask = ndi.binary_opening(ndi.binary_closing((a > .95) & (a < 26) & wet) & ~solid, np.ones((2, 2))); lab, _ = ndi.label(mask)
    def patch(job):
        k, sl = job; out = []; m = lab[sl] == k; n = m.sum()
        if n < 18 or n > 60000: return out
        c = np.argwhere(m)[:, ::-1] * .5 + [sl[1].start / 2 + X0 - OX + .25, sl[0].start / 2 + Y0 - OY + .25]; h = np.maximum(a[sl][m], .8); mid, ang, L, W, full = fit(c); whole = shaped(L, W, full)
        if np.percentile(h, 60) > 7.5: return out                                # a roof or a tree
        if whole > .58: found = [(mid, ang, L, W, c, h)]
        else:                                                                    # the docks beside it say which way the boats lie
            i = near.query(shapely.MultiPoint(c[::9]).convex_hull, "dwithin", 5); w = np.zeros(18)
            for q in i: w[int(turn[q] / (math.pi / 2) * 18) % 18] += edges[q].length
            ways = {round(ang % (math.pi / 2), 2)}
            for b in np.argsort(-w)[:2]:
                l = [turn[q] for q in i if abs((turn[q] - (b + .5) * math.pi / 36 + math.pi / 4) % (math.pi / 2) - math.pi / 4) < .1]
                if w[b] and l: ways.add(round(float(np.median(l)), 2))
            found = max((row(c, h, t + e) for t in ways for e in (0, math.pi / 2)), key=lambda r: r[1])[0]
        for mid, ang, L, W, c, h in found:
            if len(c) < 14 or (np.median(h) > 4.2 and L < 16) or np.median(h) > 6 or (np.percentile(h, 95) < 1.9 and h.std() < .2) or (np.median(h) > 2.3 and (np.abs(h - np.median(h)) < .35).mean() > .75): continue       # a ledge, a raft or the flat roof of a shed
            u = (c - mid) @ [math.cos(ang), math.sin(ang)]; v = np.abs((c - mid) @ [-math.sin(ang), math.cos(ang)])
            if v[u > L * .3].mean() > v[u < -L * .3].mean(): ang += math.pi                 # the bow is the narrow end
            mast = h.max() > 6 and h.max() - np.percentile(h, 88) > 2 and L < 20; kind = 1 if mast else 2 if L > 12.4 else 0; out.append([*mid, ang, L + .2, min(W + .2, L * .42, (4.9, 6.9, 8.9)[kind]), kind])
        return out

    jobs = [(k, sl) for k, sl in enumerate(ndi.find_objects(lab), 1)]; jobs.sort(key=lambda j: -(j[1][0].stop - j[1][0].start) * (j[1][1].stop - j[1][1].start))
    return sorted((b for l in spread(patch, jobs) for b in l), key=lambda b: (round(b[0]), round(b[1])))


def furnish(dock, fleet):
    """-> [x, y, direction, kind] for all that stands on or beside the docks. Directions point away from the dock."""
    ships = [shapely.affinity.translate(shapely.affinity.rotate(box(-L / 2, -W / 2, L / 2, W / 2), a, (0, 0), use_radians=True), x, y) for x, y, a, L, W, _ in fleet]; tree = STRtree(ships); every = shapely.union_all(dock); shapely.prepare(every); out = []
    berths = shapely.union_all([shapely.affinity.translate(shapely.affinity.rotate(box(-6.5, -4.5, 6.5, .6), a, (0, 0), use_radians=True), x, y) for x, y, a in CALLS.values()]); shapely.prepare(berths)      # the dock is on the left of a boat that has come in: no pile in its way
    free = lambda x, y, r=.55: not len(tree.query(Point(x, y), "dwithin", r)) and not every.dwithin(Point(x, y), .12) and not berths.contains(Point(x, y))
    sea = shapely.union_all([r["geometry"] for r in layer("water") if r["class"] == "ocean" or r["subtype"] == "ocean"]); shapely.prepare(sea)
    def put(x, y, a, kind, gap=0.):
        if gap and any(k == kind and (x - p) ** 2 + (y - q) ** 2 < gap * gap for p, q, _, k in mine): return False
        mine.append((x, y, a, kind)); return True
    for d in dock:
        mine = []; d = shapely.orient_polygons(shapely.make_valid(d.simplify(.05)))
        if d.geom_type != "Polygon": continue
        for ring in [d.exterior, *d.interiors]:                                  # the dock lies to the left all the way round
            line, n = LineString(ring), int(ring.length)
            if n < 8: continue
            s = np.arange(0, ring.length, .5); P = np.array([line.interpolate(t).coords[0] for t in s]); N = len(P); D = np.roll(P, -1, 0) - P; ang = np.unwrap(np.arctan2(D[:, 1], D[:, 0]))
            way = lambda i, m: math.remainder(math.atan2(D[(i + m) % N][1], D[(i + m) % N][0]) - math.atan2(D[i][1], D[i][0]), 2 * math.pi)
            i, last, run = 0, -99, 0
            while i < N:
                x, y = P[i]; a = math.atan2(D[i][1], D[i][0]); ox, oy = math.sin(a), -math.cos(a); w = 10
                if ring.length > 30 and abs(way(i, w)) > 2.6 and d.buffer(-.01).contains(Point(*(P[i] + P[(i + w) % N]) / 2)):      # the end of a finger
                    q = P[(i + w // 2) % N]; b = math.atan2(*(q - (P[i] + P[(i + w) % N]) / 2)[::-1]); p = q + np.array([math.cos(b), math.sin(b)]) * .3
                    if free(*p): put(*p, b, PILE, 1.5)
                    i += w; continue
                if -2.2 < way(i, 3) < -1 and i - last > 5:                       # an inner corner: where a finger starts
                    q = P[(i + 1) % N]; b = a - .8 + math.pi / 2 + .2; p = q + np.array([math.cos(b), math.sin(b)]) * .45; last = i
                    if every.contains(Point(p).buffer(.2)):
                        if put(*p, b + math.pi, POST, 7): p2 = p + np.array([math.cos(b), math.sin(b)]) * .8; every.contains(Point(p2).buffer(.45)) and put(*p2, b + math.pi, CHEST, 7)
                straight = abs(way(i, 4)) < .15 and abs(way(i, -4)) < .15
                if straight and i % 36 == 18:
                    p = (x + ox * .3, y + oy * .3)
                    if free(*p) and sea.contains(Point(p).buffer(1)): put(*p, a - math.pi / 2, PILE, 9)
                if straight and i % 120 == 60:
                    p = (x - ox * .3, y - oy * .3)
                    if every.contains(Point(p).buffer(.2)): put(*p, a - math.pi / 2, RING, 40)
                i += 1
        out += mine
    return out


def loose(dock, fleet):
    """1 for a boat that lies on its own, away from docks, land and other boats: it hangs on an anchor or a buoy."""
    every = shapely.union_all(dock); sea = shapely.union_all([r["geometry"] for r in layer("water") if r["class"] == "ocean" or r["subtype"] == "ocean"]); near = STRtree([Point(b[0], b[1]) for b in fleet]); shapely.prepare(every); shapely.prepare(sea)
    return [int(not every.dwithin(Point(b[0], b[1]), b[3] / 2 + 5) and sea.contains(Point(b[0], b[1]).buffer(b[3] / 2 + 8)) and len(near.query(Point(b[0], b[1]), "dwithin", b[3] + 6)) == 1) for b in fleet]


def afloat(fleet, dock):
    """Without the logs on the beaches and the rocks along the shore, which have the shape of boats too: a boat needs a dock beside it or 25 m of water to the shore. Beside a dock the ground may be a little high, because its grid is coarse."""
    m, d = read(OUT / "terrain.bin"); q = d["ground"].reshape(2, m["h"], m["w"]).astype(np.int64); q = q[0] | q[1] << 8; z = np.cumsum(np.cumsum(q >> 1 ^ -(q & 1), 0), 1) % 65536 / 100 - 20; e = json.loads((OUT / "city.json").read_text())["extent"]; tree = STRtree(dock); shore = shapely.union_all([r["geometry"] for r in layer("water") if r["class"] == "ocean" or r["subtype"] == "ocean"]).boundary; shapely.prepare(shore)
    high = lambda x, y: float(ndi.map_coordinates(z, [[(y - e[1]) / m["cell"] - .5], [(x - e[0]) / m["cell"] - .5]], order=1, mode="nearest")[0])
    beside = lambda k, r: len(tree.query(Point(k[0], k[1]), "dwithin", r)) > 0
    return [k for k in fleet if ((g := high(k[0], k[1])) < .3 or g < 1.5 and beside(k, k[4] / 2 + 2)) and (beside(k, k[3] / 2 + 6) or not shore.dwithin(Point(k[0], k[1]), 25))]


def sheltered():
    """Boats under the roofs of pipeline/boathouses.py, where the scan can't see them. Guessed: nine berths of ten are taken, and each boat fills its berth."""
    out = []
    for r in COVERED.get("rows", []):
        for x, y, w, d, _, ridge in r["b"]:
            q = (math.sin(x * 12.9898 + y * 78.233) * 43758.5453) % 1; L = min(d - 1, (w - 1.9) * 3.4, (ridge - .4) / .39) * (.86 + .14 * (q * 7 % 1)); W = min(w - 1.9, L * .36)      # a motor yacht is .39 of its length high
            if w <= 14 and W > 1.7 and L > 4.5 and q < .9: out.append([x, y, r["a"] + math.pi / 2 + (math.pi if q * 31 % 1 < .3 else 0), L, W, 2 if L >= 12 else 0])        # a yacht begins at 12 m, see tools/classes.json
    return out


if __name__ == "__main__":
    D, sheds, ground = berths.finished(OUT); ways, guests = berths.around(ROOT, CITY); S = berths.roofed(sheltered(), D + berths.bridges(ROOT, CITY)); taken = [h.buffer(.3) for h in berths.hulls(S)] if S else []; found = afloat(boats(D), D); B = overhead.boats(berths.berths(found, D, sheds + taken + berths.bridges(ROOT, CITY), ground, (), guests), CFG.get("sea_level", .35)); F = berths.tidy(berths.apart(furnish(D, B), B + S), D, B, ways, guests, berths.ferries(ROOT, CITY)); A = loose(D, B); B, A = B + S, A + [0] * len(S); save(B, F, A)
    print("docks", len(D), round(sum(p.area for p in D)), "m2 | boats", len(B), "motor, sail, yacht", [sum(k[5] == q for k in B) for q in range(3)], "| piles, posts, boxes, rings", [sum(f[3] == k for f in F) for k in (PILE, POST, CHEST, RING)], "| at anchor", sum(A), "| under a roof", len(S), "|", (OUT / "marinas.bin").stat().st_size // 1024, "KB")
    print("touching: boats, docks, piles, buildings", berths.crowded(B, D, [f[:2] for f in F if f[3] == PILE], sheds), "| docks blocked", len(berths.blocked(D, F)))
    man = json.loads((OUT / "city.json").read_text()); man["boats"] = []; (OUT / "city.json").write_text(json.dumps(man, separators=(",", ":"), ensure_ascii=False))
