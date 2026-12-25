# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Buildings: map footprints + LiDAR roof heights -> stacked prisms at true scale.

Each footprint is measured against the LiDAR surface. Its roof heights are grouped into
levels (podium, tower, penthouse) and each level becomes a prism. Houses and garages (houses.py)
get the gabled, hipped or flat roof that the LiDAR shows. Buildings newer than the LiDAR use the height that somebody has
published (heights.json), or the storeys of the building permit or of the map. What the permits say is torn down is left out (permits.py), and what "gone" in heights.json names.
Output: buildings.json (intermediate), one entry per prism.
"""
import json, math
from multiprocessing import Pool
import numpy as np, shapely
from shapely import affinity
from shapely.geometry import Polygon, box, LineString
from scipy import ndimage as ndi
from skimage.measure import find_contours
from common import *
import houses, permits
from screens import screens
from pieces import apart, excess, leaves

dsm = np.load(CACHE / "dsm_raw.npy", mmap_mode="r")
ground = np.load(CACHE / "ground.npy", mmap_mode="r")
echo = [np.load(CACHE / "echoes.npz")[k] for k in ("every", "many")]      # per metre
HEIGHTS = ROOT / "cities" / CITY / "heights.json"
LAND = json.loads((ROOT / "cities" / CITY / "landmarks.json").read_text())
FH = 3.05
SEA, AFLOAT = CFG["sea_level"], .5                             # metres: how high a floating dock lies above the water
OFFICE = ("office", "commercial")
PLAIN = (None, "service", "toilets", "civic", "shelter", "garage", "garages", "shed", "outbuilding", "carport")      # kinds that don't tell what a building in a park is
PARKS = ("park", "playground", "pitch", "dog_park", "recreation_ground", "nature_reserve", "plaza")
LOW = {**dict.fromkeys(("house", "detached", "semidetached_house", "terrace", "bungalow"), 14.), "in a park": 12., **dict.fromkeys(("garage", "garages", "carport", "shed", "outbuilding"), 5.5)}      # highest roof, in metres, by class of building


def main_angle(p):
    c = np.asarray(p.exterior.coords)[:, :2]
    d = np.diff(c, axis=0); L = np.hypot(*d.T); a = np.arctan2(d[:, 1], d[:, 0])
    if L.sum() == 0: return 0
    return math.atan2((L ** 2 * np.sin(4 * a)).sum(), (L ** 2 * np.cos(4 * a)).sum()) / 4


def square_up(ring, tol=.9):
    """Simplify a traced outline and snap near-axis edges to the axes."""
    p = Polygon(ring).simplify(tol)
    if p.is_empty or p.geom_type != "Polygon": return None
    c = np.asarray(p.exterior.coords)[:-1]
    n = len(c)
    if n < 4: return None
    e = []
    for i in range(n):
        a, b = c[i], c[(i + 1) % n]; d = b - a; L = math.hypot(*d)
        if L < 1e-6: continue
        t = abs(math.atan2(d[1], d[0])) % math.pi
        k = "h" if min(t, math.pi - t) < .42 else "v" if abs(t - math.pi / 2) < .42 else "o"
        e.append([k, a, b, L])
    out = []
    for x in e:                                      # merge runs of the same axis
        if out and x[0] != "o" and out[-1][0] == x[0]:
            y = out[-1]; k = 0 if x[0] == "v" else 1
            pos0 = (y[1][k] + y[2][k]) / 2; pos1 = (x[1][k] + x[2][k]) / 2
            if abs(pos0 - pos1) < 1.6:
                w = (pos0 * y[3] + pos1 * x[3]) / (y[3] + x[3])
                a, b = y[1].copy(), x[2].copy(); a[k] = b[k] = w
                out[-1] = [x[0], a, b, x[3] + y[3]]; continue
            j = x[1].copy(); a = j.copy(); b = j.copy(); a[k] = pos0; b[k] = pos1
            out.append(["v" if x[0] == "h" else "h", a, b, .01])
        out.append(x)
    ln = []
    for k, a, b, L in out:
        if k == "h": y = (a[1] + b[1]) / 2; ln.append((np.array([a[0], y]), np.array([1., 0])))
        elif k == "v": x = (a[0] + b[0]) / 2; ln.append((np.array([x, a[1]]), np.array([0, 1.])))
        else: ln.append((a, (b - a) / max(L, 1e-6)))
    pts = []
    for i in range(len(ln)):
        (p0, d0), (p1, d1) = ln[i - 1], ln[i]
        cr = d0[0] * d1[1] - d0[1] * d1[0]
        if abs(cr) < .2: pts.append(out[i][1]); continue
        t = ((p1[0] - p0[0]) * d1[1] - (p1[1] - p0[1]) * d1[0]) / cr
        pts.append(p0 + t * d0)
    if len(pts) < 4: return p
    q = Polygon(pts)
    if not q.is_valid or q.area < .5 * p.area or q.area > 1.5 * p.area or q.hausdorff_distance(p) > 4:
        return p if p.is_valid else p.buffer(0)
    return q


def trace(mask, x0, y0, res):
    polys = []
    for c in find_contours(np.pad(mask.astype(float), 1), .5):
        r = np.column_stack([(c[:, 1] - .5) * res + x0, (c[:, 0] - .5) * res + y0])
        if len(r) < 5: continue
        q = square_up(r)
        if q is not None and not q.is_empty and q.area > 8:
            polys += [g for g in shapely.get_parts(q) if g.geom_type == "Polygon"]
    polys.sort(key=lambda g: -g.area)
    keep = []
    for g in polys:                                  # holes: contours inside a bigger one with empty middle
        if any(k.contains(g.representative_point()) for k in keep):
            m = g.representative_point(); i, j = int((m.y - y0) / res), int((m.x - x0) / res)
            if 0 <= i < mask.shape[0] and 0 <= j < mask.shape[1] and not mask[i, j]:
                keep = [k.difference(g) if k.contains(m) else k for k in keep]
            continue
        keep.append(g)
    return [p for k in keep for p in shapely.get_parts(k) if p.geom_type == "Polygon" and p.area > 8]


def levels(h):
    """Group roof heights into flat levels. Returns ascending (height, share)."""
    lo, hi = max(2, h.min()), h.max()
    if hi - lo < 2: return [float(np.median(h))]
    n, e = np.histogram(h, np.arange(math.floor(lo) - .5, hi + 1, .5))
    s = np.convolve(n, [1, 2, 3, 2, 1], "same") / 9
    need = max(60, .035 * len(h))                    # 60 cells = 15 m2
    pk = []
    o = np.argsort(-s)
    for i in o:
        if s[i] <= 0: break
        z = e[i] + .25
        if all(abs(z - p) > 2.6 for p in pk) and (np.abs(h - z) < 1.3).sum() > need: pk.append(z)
        if len(pk) >= 7: break
    if not pk: return [float(np.percentile(h, 60))]
    pk.sort()
    return [float(np.median(h[np.abs(h - p) < 1.3])) for p in pk]


def storeys(n, office):
    """Metres for so many storeys on the open map. Offices are higher than homes, see permits.tall()."""
    return n * (4.05 if office else FH)


def simple(p, t=.35):
    q = p.simplify(t)
    return q if q.is_valid and not q.is_empty and q.geom_type == "Polygon" else p


def scanned(p):
    """Metres from the ground to most of the roof that the scan saw, and to its highest part, 3 m or more from the edge: trees lean over the edges of low roofs."""
    x, y = (np.round(np.array(p.bounds).reshape(2, 2) + [OX - X0, OY - Y0]) / RES).astype(int).T; x, y = np.clip(x, 0, W), np.clip(y, 0, H)
    gx, gy = np.meshgrid((np.arange(*x) + .5) * RES + X0 - OX, (np.arange(*y) + .5) * RES + Y0 - OY); z = np.asarray(dsm[slice(*y), slice(*x)])
    ok = shapely.contains_xy(p, gx, gy) & np.isfinite(z)
    if ok.sum() < 20: return 0., 0.
    q = shapely.contains_xy(p.buffer(-3), gx, gy) & ok; low = float(np.median(ground[slice(y[0] // 2, y[1] // 2 + 1), slice(x[0] // 2, x[1] // 2 + 1)])); return float(np.percentile(z[ok], 80)) - low, float(np.percentile(z[q if q.sum() > 20 else ok], 90)) - low


def around(r, good, front, tallest):
    """What the map leaves out when it draws only some parts of a building: mostly the lower floors around a tower. The outline of the whole goes
    round all of them. They get the height that the scan saw there, or that of a low building if this one is newer than the scan. -> prisms"""
    up = [g for g, _, mn, _ in good if mn >= 2]; rest = r["p"].difference(r["others"]).difference(shapely.union_all([g for g, _, mn, _ in good if mn < 2])).buffer(-1.5, join_style="mitre").buffer(1.5, join_style="mitre").intersection(r["p"]); out = []
    for g in shapely.get_parts(rest):
        if g.geom_type != "Polygon" or g.area < 60: continue
        seen = g.difference(shapely.union_all(up)) if up else g; seen = max(shapely.get_parts(seen), key=lambda q: q.area, default=g); seen = seen if seen.geom_type == "Polygon" and seen.area > 60 else g      # a part that begins higher up stands on this one
        q = build({**r, "p": seen, "parts": [], "least": 0, "mapped": 0, "height": None, "now": None, "found": False, "home": None, "wood": False}) if not r["now"] else None; q = q and q.get("prisms")
        cap = min([front + tallest] + [front + mn for h, _, mn, _ in good if mn >= 2 and h.intersects(g)]); q = [[a, b, min(c, cap)] for a, b, c in q or [[g, front - .5, front + 9]] if min(c, cap) - b > .6]
        if seen is not g and q: q.append([g.difference(seen.buffer(-.05)), q[0][1], min(cap, q[0][2])])
        rim = lambda h, b, c: b > front + 2 and h.area < 150 and any(top + 3 > c - front and h.distance(t) < 1 for t, top, _, _ in good)      # balconies and roof edges of the tower itself
        out += [[h, b, c] for a, b, c in q for h in shapely.get_parts(a) if h.geom_type == "Polygon" and h.area > 8 and not rim(h, b, c)]
    return out


def taller(parts, top):
    """Is a part so much higher than the scan that it must be newer? Storeys counted at the height of a home are wrong by up to a quarter in old towers,
    so metres alone are not enough: 14 towers of 1965 to 2012 once stood 10 to 22 m too tall. Real newcomers reach at most two thirds in the scan."""
    return any(q[3] > top + 9 and top < q[3] * .72 for q in parts)


def build(r):
    p, tag = r["p"], r["tag"]
    if r["now"] == "gone": return dict(gone=True)
    x0, y0, x1, y1 = p.bounds
    ax0, ay0, ax1, ay1 = X0 - OX, Y0 - OY, X1 - OX, Y1 - OY
    if x0 < ax0 + 5 or y0 < ay0 + 5 or x1 > ax1 - 5 or y1 > ay1 - 5: return None
    ang = main_angle(p); o = p.centroid
    pr = affinity.rotate(p, -ang, origin=o, use_radians=True)
    rx0, ry0, rx1, ry1 = pr.bounds; rx0 -= 1; ry0 -= 1; rx1 += 1; ry1 += 1
    nx, ny = int((rx1 - rx0) / .5) + 1, int((ry1 - ry0) / .5) + 1
    gx, gy = np.meshgrid(rx0 + (np.arange(nx) + .5) * .5, ry0 + (np.arange(ny) + .5) * .5)
    ca, sa = math.cos(ang), math.sin(ang)
    wx = o.x + (gx - o.x) * ca - (gy - o.y) * sa; wy = o.y + (gx - o.x) * sa + (gy - o.y) * ca
    ij = np.clip(((wy + OY - Y0) / RES).astype(int), 0, H - 1), np.clip(((wx + OX - X0) / RES).astype(int), 0, W - 1)
    z = dsm[ij]
    ring = np.asarray(p.exterior.segmentize(3).coords)[:, :2]
    ri = np.clip((ring[:, 1] + OY - Y0).astype(int), 0, H // 2 - 1), np.clip((ring[:, 0] + OX - X0).astype(int), 0, W // 2 - 1)
    gr = ground[ri]; base = float(np.percentile(gr, 8)); front = float(np.median(gr))
    # a boat shed or an office on a dock: the scan's ground there is the sea bed, but it stands on the water, not 7 m below it
    base, front = max(base, SEA - 1), max(front, SEA + AFLOAT)
    inside = shapely.contains_xy(pr.buffer(-.4), gx, gy) if p.area > 30 else shapely.contains_xy(pr, gx, gy)
    ok = inside & np.isfinite(z)
    if r["wood"] or r["home"] == "park" and tag not in LOW: tag = "in a park"
    elif r["home"]: tag = r["home"]
    # no tree is 45 m high and covers 150 m2: a tower over row houses that share its outline
    if tag in LOW and ok.any() and (z[ok] - front > 45).sum() * .25 > 150: tag = None
    # over a house or a shed the scanner also sees the trees that lean over it: what is too high for such a roof is no roof
    if tag in LOW and ok.any() and np.percentile(z[ok] - front, 97) > LOW[tag]:
        roof = ok & (z - front < LOW[tag] * .85); ok = roof if roof.sum() > .35 * ok.sum() else np.zeros_like(ok); z = np.where(ok, z, np.nan)
    # below a bridge the scanner sees the road: what is higher than somebody who looked says is no roof
    if r["lid"]: ok = ok & (z - front < r["lid"]); z = np.where(ok, z, np.nan)
    h = z[ok] - front
    mh = r["mapped"]
    prisms, src = [], "lidar"
    med = float(np.percentile(h, 70)) if len(h) else 0
    top = float(np.percentile(h, 97)) if len(h) else 0
    stale = len(h) < 20 or med < 2.2 or p.area < 60 and top > 12 and 0 < (mh or 0) < top / 2       # a tree or a crane over a kiosk
    # a small outline that nobody has said anything about, where the scan shows nothing as high as a door: a mistake in the map
    if len(h) >= 20 and p.area < 60 and not r["wood"] and not r["tag"] and not r["parts"] and not r["floors"] and float(np.percentile(h, 90)) < 2: return dict(bare=True)
    if stale and r["found"]: return dict(bare=True)
    least = r["least"]                              # storeys counted at the height of a home: only what is higher than that is surely newer than the scan
    if least and least > 12 and top < least * .72 and least - top > 7: stale = True
    if taller(r["parts"], top): stale = True
    know = r["height"] or (permits.tall(*r["now"]) if r["now"] else 0)      # the height of a building that is younger than the scan
    if know: stale = True
    back = lambda g: affinity.rotate(g, ang, origin=o, use_radians=True)
    if stale:
        src = "map"
        good = [q for q in r["parts"] if q[1]]
        if good:
            # parts give their own min height
            most = max(q[1] for q in good); f = r["height"] / most if r["height"] else max(1, know / most)
            for g, ht, mn, _ in good: prisms.append([g, base if mn < 2 else front + mn * f, front + ht * f])
            prisms += around(r, good, front, most * f)
        else:
            ht = know or (mh if LOW.get(tag, 14) == 14 or (mh or 0) <= LOW[tag] else 0) or {"garage": 3, "in a park": 4, "roof": 4, "outbuilding": 3, "shed": 3, "carport": 3}.get(tag, 0) or (6.5 if p.area < 260 else 9)
            if r["home"] == "house" and p.area < 420 and 5 < ht < 14:       # newer than the scan, or hidden under trees
                q = houses.guess((rx1 - rx0 - 2, ry1 - ry0 - 2), ht, r["year"], r["shape"])
                if q: return dict(prisms=[[simple(p), base, front + q[0]]], src=src, base=base, front=front, top=q[0] + q[1], gable=[ang + (0 if q[2] == "x" else math.pi / 2), q[1]])
            if ht > 45 and p.area > 1500:             # a tower on a podium
                pod = 14.; prisms.append([p, base, front + pod])
                q = shapely.minimum_rotated_rectangle(p); f = math.sqrt(780 / q.area)
                prisms.append([affinity.scale(q, f, f), front + pod, front + ht])
            else: prisms.append([p, base, front + ht])
        return dict(prisms=prisms, src=src, base=base, front=front, top=max(q[2] for q in prisms) - front)
    # houses, garages and other small buildings with a sloped roof
    if p.area < 420 and top < 15 and p.area > (18 if r["home"] else 35):
        soft = ndi.gaussian_filter(np.where(ok, z, np.nanmedian(z[ok])), 1.0); gz, gxg = np.gradient(soft, .5)
        sl = np.hypot(gz, gxg)[ndi.binary_erosion(ok, iterations=2)]; steep = float(np.median(sl)) if len(sl) > 40 else 0; sloped = steep > .25; size = rx1 - rx0 - 2, ry1 - ry0 - 2
        if r["home"] or sloped:
            # boards are even, a tree is rough: measured on 320 roofs whose shape the open map names, 1 of 42 flat ones passes for a steep one
            even = .28 < steep < .95 and float(np.median(np.abs(ndi.laplace(soft))[ndi.binary_erosion(ok, iterations=2)])) < .14
            q = houses.roof(gx[ok] - rx0 - 1, gy[ok] - ry0 - 1, h, size, "house" if r["home"] in (None, "park") else r["home"], r["year"], r["shape"], sloped, steep if even else 0)
            if q and q[2]:
                return dict(prisms=[[simple(p), base, front + q[0]]], src=src, base=base, front=front, top=q[0] + q[1], gable=[ang + {"x": 0, "y": math.pi / 2, "hip": houses.HIP}[q[2]], q[1]])
            if q and r["home"] and p.area < 330 and (r["home"] in ("garage", "shed") or h[np.abs(h - q[0]) < 1.3].size > .6 * h.size): return dict(prisms=[[simple(p), base, front + q[0]]], src=src, base=base, front=front, top=q[0])
    zz = np.where(ok, z - front, np.nan)
    fillv = np.where(np.isfinite(zz), zz, -99)
    fillv = ndi.maximum_filter(fillv, 3) * (~np.isfinite(zz)) + np.where(np.isfinite(zz), fillv, 0)
    sm = ndi.median_filter(np.where(inside | (fillv > -50), fillv, -99), 5)
    hh = sm[inside & (sm > 1.5)]
    if len(hh) < 20: hh = h[h > 1.5]
    L = levels(hh)
    if len(L) > 1 and L[0] < 2.8: L = L[1:]
    region, zlo, prev = [simple(p)], base, L[0]
    acc = p.area
    for k, lv in enumerate(L):
        if k == 0: continue
        cut = (L[k - 1] + lv) / 2
        m = inside & (sm > cut)
        m = ndi.binary_opening(m, iterations=2); m = ndi.binary_closing(m, iterations=2) & inside
        around_, m = screens(inside & (zz > cut) & (zz < lv + 4), m, lambda q: trace(q, rx0, ry0, .5)) if p.area > 300 and lv > 12 else ([], m)
        a = m.sum() * .25 + sum(q.area for q in around_)
        if a < max(16, .02 * p.area): continue
        if a > .84 * acc:                             # nearly everything is this tall
            up, low = apart(region, m | shapely.contains_xy(back(shapely.union_all(around_)), wx, wy) if around_ else m, wx, wy)
            for q in low: prisms.append([q, zlo, front + prev])
            region, prev, acc = up, lv, sum(q.area for q in up); continue
        polys = trace(m, rx0, ry0, .5)
        polys = [back(q) for q in polys + around_]
        cl = []
        for q in polys:
            for u in shapely.get_parts(q.intersection(shapely.union_all(region).buffer(.05))):
                if u.geom_type == "Polygon" and u.area > 14: cl.append(simple(u, .3))
        if not cl: continue
        for q in region: prisms.append([q, zlo, front + prev])
        region, zlo, prev = cl, front + prev, lv
        acc = sum(q.area for q in cl)
    for q in region: prisms.append([q, zlo, front + prev])
    prisms = [q for q in prisms if q[2] - q[1] > .6]
    # trees in a roof garden are no rooms: a part that nothing stands on, rough and full of holes. Taken off from the top, for crowns lie in layers
    while True:
        bare = lambda q: q[1] > base + 1 and not any(o is not q and o[1] >= q[2] - .1 and o[0].intersection(q[0]).area > 4 for o in prisms)
        keep = [q for q in prisms if not (bare(q) and leaves(q[0], heights_in, holes_in, q[1] - front, q[2] - q[1]))]
        if len(keep) == len(prisms): break
        prisms = keep
    if tag not in LOW and prisms:
        whole = shapely.union_all([q[0] for q in prisms])
        fit = lambda q: [simple(u, .3) for u in shapely.get_parts(back(q).intersection(whole)) if u.geom_type == "Polygon" and u.area > 7]
        prisms += rooms(prisms, zz, inside, wx, wy, front, lambda m: [u for q in trace(m, rx0, ry0, .5) for u in fit(q)], lambda high, solid: (lambda w, m: ([u for q in w for u in fit(q)], m))(*screens(high, solid, lambda q: trace(q, rx0, ry0, .5))))
    return dict(prisms=prisms, src=src, base=base, front=front, top=prev)


def rooms(prisms, zz, inside, wx, wy, front, make, walls):
    """What stands on a flat roof: the room of the elevator, stairs, plant behind a screen. The steps of levels() are for storeys and lose it when it is
    small or stands on a lower part, and then a skyline of towers looks cut off. Only what is level counts: a tree that leans over a roof never is. -> prisms"""
    roof = np.full(zz.shape, -1.)
    for g, _, hi in prisms: roof = np.where(shapely.contains_xy(g, wx, wy), np.maximum(roof, hi - front), roof)
    up = ndi.median_filter(np.where(np.isfinite(zz), zz, -99), 3); high = inside & (roof > 8) & (up > roof + 1.8) & (up < roof + 9); rings, over = walls(high, ndi.binary_opening(high, iterations=2))
    out, (L, n) = [], ndi.label(over)
    rim = shapely.union_all([g for g, _, _ in prisms]).boundary.buffer(1.5)
    for g in rings:                                  # a wall round the machines, as high as most of it
        on = high & shapely.contains_xy(g, wx, wy)
        if on.sum() > 80: at = float(np.median(roof[on])); out.append([g, front + at, front + float(np.median(up[on]))])
    for k in sorted(range(1, n + 1), key=lambda k: -(L == k).sum())[:8]:
        rest = L == k
        for _ in range(3):                           # a high room often has a lower one beside it
            if rest.sum() < 36: break                # 36 cells = 9 m2
            v = np.sort(up[rest]); i = int(np.argmax(np.searchsorted(v, v + .6, "right") - np.arange(len(v)))); hi = float(np.median(v[(v >= v[i]) & (v <= v[i] + .6)])); one = rest & (np.abs(up - hi) < .9); rest = ndi.binary_opening(rest & ~one)
            flat = ndi.binary_opening(one); on = float(np.median(roof[one]))
            if flat.sum() < 36 or (np.abs(up[flat] - hi) < .45).mean() < .7 or hi < on + 1.8: continue
            for g in make(ndi.binary_closing(flat, iterations=2) & inside & (np.abs(roof - on) < 1)):
                # a strip along the edge of the building is what is left of its parapet, not a room
                if not (g.buffer(-1.6).is_empty and g.exterior.intersection(rim).length > .3 * g.exterior.length): out.append([g, front + on, front + hi])
    return out


def heights_in(p):
    """What the scan saw inside an outline."""
    x, y = (np.array(p.bounds).reshape(2, 2) + [OX - X0, OY - Y0]).T / RES; x, y = np.clip([int(x[0]), int(x[1]) + 1], 0, W), np.clip([int(y[0]), int(y[1]) + 1], 0, H)
    gx, gy = np.meshgrid((np.arange(*x) + .5) * RES + X0 - OX, (np.arange(*y) + .5) * RES + Y0 - OY); z = np.asarray(dsm[slice(*y), slice(*x)])[shapely.contains_xy(p, gx, gy)]
    return z[np.isfinite(z)]


def holes_in(p):
    """How much of what the scan saw inside an outline came from pulses with several echoes."""
    x, y = (np.array(p.bounds).reshape(2, 2) + [OX - X0, OY - Y0]).T; x, y = np.clip([int(x[0]), int(x[1]) + 1], 0, W // 2), np.clip([int(y[0]), int(y[1]) + 1], 0, H // 2)
    gx, gy = np.meshgrid(np.arange(*x) + .5 + X0 - OX, np.arange(*y) + .5 + Y0 - OY); on = shapely.contains_xy(p, gx, gy); every, many = (g[slice(*y), slice(*x)][on].sum() for g in echo)
    return float(many / max(every, 1))


def too_high(a): return excess(*a, heights_in)


def slivers(B):
    """The scan and the outlines are off by a metre here and there. Then the edge of a tower stands on the low building beside it as a
    needle: a small part, more than 25 m above the rest, beside something larger of the same height. It is taken off."""
    parts = [(i, p, Polygon(p["o"]).buffer(0)) for i, m in enumerate(B) for p in m["prisms"]]; tree, cut = shapely.STRtree([q[2] for q in parts]), 0; own = {}
    for q in parts: own.setdefault(q[0], []).append(q)
    for i, L in own.items():
        low = min(p["z"][0] for _, p, _ in L); area = sum(g.area for _, p, g in L if p["z"][0] < low + .1); top = max((p["z"][1] for _, p, g in L if g.area > .25 * area), default=None)
        if top is None: continue
        thin = [p for _, p, g in L if g.area < min(70, .2 * area) and p["z"][1] > max(p["z"][0], top) + 25 and any(parts[j][0] != i and parts[j][2].area > 2 * g.area and abs(parts[j][1]["z"][1] - p["z"][1]) < 12 for j in tree.query(g.buffer(3), "intersects"))]
        if thin: high = max(p["z"][1] for _, p, _ in L); B[i]["prisms"] = [p for p in B[i]["prisms"] if p not in thin]; B[i]["top"] -= high - max(p["z"][1] for p in B[i]["prisms"]); cut += 1
    return cut


if __name__ == "__main__":
    B = [r for r in layer("building") if not r["is_underground"]]
    parts = {}; kinds = {r["id"]: r["class"] or r["subtype"] for r in B}
    for q in layer("building_part"):
        ht = q["height"] or storeys(q["num_floors"] or 0, kinds.get(q["building_id"]) in OFFICE)
        for g in shapely.get_parts(q["geometry"]):
            if g.geom_type == "Polygon": parts.setdefault(q["building_id"], []).append((g, ht, q["min_height"] or (q["min_floor"] or 0) * FH, q["height"] or (q["num_floors"] or 0) * FH))
    jobs, meta, lots = [], [], []
    for r in B:
        for g in shapely.get_parts(r["geometry"]):
            if g.geom_type != "Polygon" or g.area < 9: continue
            jobs.append(dict(p=shapely.make_valid(g) if not g.is_valid else g, tag=r["class"] or r["subtype"], parts=parts.get(r["id"], []),
                             floors=r["num_floors"], shape=r["roof_shape"], least=r["height"] or (r["num_floors"] or 0) * FH, mapped=r["height"] or storeys(r["num_floors"] or 0, (r["class"] or r["subtype"]) in OFFICE)))
            meta.append(dict(id=r["id"], name=(r["names"] or {}).get("primary"), sub=r["subtype"], cls=r["class"], floors=r["num_floors"], shape=r["roof_shape"], mapped=r["height"], by=r["sources"][0]["dataset"], seen=r["sources"][0]["update_time"]))
    # a small building in a park, which the map does not call tall, stands under trees that are taller than it
    parks = [q["geometry"] for q in layer("land_use") if q["class"] == "park" and q["geometry"].area > 20000]; near = shapely.STRtree(parks)
    # outlines that a computer found in a satellite picture: on a beach or in a park, where the scan saw nothing, they are awnings, boats or shadows
    open_ = shapely.STRtree(parks + [q["geometry"] for q in layer("land") if q["class"] in ("beach", "sand")])
    for m in meta: m["osm"] = m["by"].startswith("OpenStreetMap")
    for j, m in zip(jobs, meta): j["found"] = m.pop("by").startswith("Microsoft") and not j["tag"] and len(open_.query(j["p"].centroid, "within")) > 0
    for j in jobs: j["wood"] = (not j["tag"] or j["floors"] in (1, 2)) and (j["mapped"] or 0) < 9 and len(near.query(j["p"].centroid, "within")) > 0
    for j, q in zip(jobs, houses.records([j["p"] for j in jobs], [j["tag"] for j in jobs])): j.update(home=q["home"], year=q["year"]); lots.append((q["lot"], q["street"]))
    # nobody lives in a park: a small building there is a field house, a kiosk or a pavilion, unless the map itself calls it a house. The year of a park's lot says nothing about it
    greens = shapely.STRtree([q["geometry"] for q in layer("land_use") if q["class"] in PARKS])
    for j in jobs:
        if j["p"].area < 600 and j["tag"] in PLAIN and len(greens.query(j["p"].centroid, "within")): j.update(home="park", year=0)
    drawn = (ROOT / "cities" / CITY / "landmarks.json").read_text()      # what somebody has built by hand stays until that model is taken out
    facts = json.loads(HEIGHTS.read_text()) if HEIGHTS.exists() else {}; known = {q["id"]: q["height"] for q in facts.get("list", [])}; torn = {q["id"] for q in facts.get("gone", []) if q["id"] not in drawn}
    lids = {q["id"]: q["lid"] for q in facts.get("below_a_bridge", [])}
    with Pool(4) as pool: seen = pool.map(scanned, [j["p"] for j in jobs], chunksize=200)
    now = permits.of([j["p"] for j in jobs], [dict(osm=m["osm"], seen=m.pop("seen"), floors=m["floors"] or (m["mapped"] or 0) / FH, top=t, peak=h, house=j["home"] == "house") for j, m, (t, h) in zip(jobs, meta, seen)], [q["geometry"] for q in layer("land_use") if q["class"] in ("construction", "brownfield")])
    for j, m, q in zip(jobs, meta, now): j["height"] = known.get(m["id"]); j["lid"] = lids.get(m["id"]); j["now"] = None if j["height"] or q == "gone" and m["id"] in drawn else "gone" if m["id"] in torn else q; m.pop("osm")
    for j in jobs:
        if isinstance(j["now"], int): j.update(year=j["now"], now=None)
    # one outline can go round several blocks, like that of a mall under the streets: where another building stands inside it, that ground is taken
    all_ = shapely.STRtree([j["p"] for j in jobs])
    for i, j in enumerate(jobs): j["others"] = shapely.union_all([jobs[k]["p"] for k in all_.query(j["p"], "intersects") if k != i and jobs[k]["p"].area < j["p"].area and jobs[k]["now"] != "gone"]) if j["parts"] else Polygon()
    with Pool(4) as pool: res = pool.map(build, jobs, chunksize=40)
    out = []
    ring = lambda c: [[round(x, 2), round(y, 2)] for x, y in np.asarray(c.coords)[:-1, :2]]
    for m, q, j, lot in zip(meta, res, jobs, lots):
        if not q or not q.get("prisms"): continue
        m.update({k: q[k] for k in ("src", "base", "front", "top")}); m["gable"] = q.get("gable"); m["area"] = j["p"].area; m["free"] = j["p"].difference(j["others"]).area; m["home"], m["year"] = None if j["home"] == "house" and (q["top"] > 20 or q["top"] < 2.2 and not j["year"]) else j["home"], j["year"]
        m["c"] = [j["p"].centroid.x, j["p"].centroid.y]
        m["prisms"] = [dict(o=ring(shapely.orient_polygons(g).exterior), i=[ring(h) for h in shapely.orient_polygons(g).interiors], z=[round(float(a), 2), round(float(b), 2)]) for g, a, b in q["prisms"] if g.geom_type == "Polygon"]
        out.append(m); m["lot"], m["street"] = lot
    # a building that covers much less than its outline has lost something: a mall once stood as its tower alone
    odd = [(round(q["top"] - t), round(q["top"]), m["id"][:8], m["name"]) for m, q, j, (t, _) in zip(meta, res, jobs, seen) if q and q.get("prisms") and q["src"] == "map" and not j["height"] and not j["now"] and t > .72 * q["top"] and q["top"] - t > 9]
    print("LOOK" if odd else "good:", len(odd), "buildings stand more than 9 m above the scan, though it shows them nearly as high (m too high, height, id, name)", sorted(odd, reverse=True, key=lambda q: q[0])[:20])
    whole = lambda m: shapely.union_all([Polygon(q["o"], q["i"]).buffer(0) for q in m["prisms"]]).area; lost = [(round(m["free"] - a), m["id"][:8], m["name"]) for m in out if (a := whole(m)) < min(.88 * m["free"], m["free"] - 60)]
    if lost: raise SystemExit(f"WRONG {len(lost)} buildings have lost a part of their outline (m2, id, name): {sorted(lost, reverse=True)[:20]}")
    own = [m for m in out if m["home"] == "house" and m["prisms"] and m["area"] < 420]; roads = [((s["names"] or {}).get("primary"), s["geometry"]) for s in layer("segment") if s["class"] in ("residential", "tertiary", "secondary", "primary", "unclassified", "living_street") and s["geometry"].geom_type == "LineString"]
    for m, d in zip(own, houses.doors([dict(ring=m["prisms"][0]["o"], lot=m["lot"], street=m["street"], year=m["year"], key=int(m["id"][:8], 16), eave=m["prisms"][0]["z"][1] - m["front"]) for m in own], roads)): m["door"] = d
    for m in out: del m["lot"], m["street"], m["free"]
    print("edges of the tower next door taken off:", slivers(out))
    # no piece may stand far above everything that the scan saw there: 69 once did, trees that had been taken for a part of the tower beside them
    bits = [(m, q) for m in out if m["src"] == "lidar" for q in m["prisms"]]
    with Pool(4) as pool: high = pool.map(too_high, [(q["o"], q["i"], q["z"][1], m["front"]) for m, q in bits], chunksize=400)
    worst = sorted(((round(d, 1), m["id"][:8], m["name"], [round(c) for c in m["c"]]) for d, (m, _) in zip(high, bits) if d > 6), key=lambda q: -q[0]); print("pieces more than 6 m above the scan (m, id, name, place):", len(worst), worst[:20])
    if worst and worst[0][0] > 10: raise SystemExit("WRONG: a part of a building stands more than 10 m above everything that the scan saw there")
    json.dump(out, open(CACHE / "buildings.json", "w"), default=float)
    import collections
    print("torn down since the scan, left out:", sum(bool(q) and "gone" in q for q in res), "newer than the scan, by permit or by a published height:", sum(bool(j["now"] or j["height"]) and j["now"] != "gone" for j in jobs))
    print("small outlines on bare ground, left out:", sum(bool(q) and "bare" in q for q in res))
    print(len(out), "buildings", sum(len(m["prisms"]) for m in out), "prisms", collections.Counter(m["src"] for m in out))
    print("front doors", sum(bool(m["door"]) for m in own), "of", len(own), collections.Counter(houses.PORCHES[m["door"]["kind"]] for m in own if m["door"]))
    print("houses and garages by age and roof", sorted(collections.Counter((m["home"], houses.age(m["year"]), "flat" if not m["gable"] else "hipped" if m["gable"][0] > 6 else "gabled") for m in out if m["home"]).items()))
    for m in sorted(out, key=lambda m: -m["top"])[:22]: print(round(m["top"], 1), m["mapped"], m["src"], m["name"], len(m["prisms"]))
