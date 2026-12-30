# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Trees (mapped and detected in the LiDAR canopy), street furniture, parked cars, signs."""
import json, math, pickle
import numpy as np, shapely
from shapely import STRtree
from shapely.geometry import Point, LineString, Polygon
from scipy import ndimage as ndi
from common import *
from raster import burn
from scipy.spatial import cKDTree
from open_data import city_layer
import bluffs, brims, crowns, floors, footing, overhead, planks, promenade, shore, species, woods
import spans as footbridges
from ways import Ways

rng = np.random.default_rng(7)
G = pickle.load(open(CACHE / "ground.pkl", "rb"))
promenade.cliffs(np.load(CACHE / "sea.npy")); bluffs.by_the_metre(); floors.lay(G)
spans = G["road_deck"].difference(G["step"].buffer(.01))        # bridges and walkways, without the terraces, which stand on the ground
dsm = np.load(CACHE / "dsm.npy"); ground = np.load(CACHE / "ground.npy")
B = [r["geometry"] for r in layer("building")]
at = lambda a, x, y: a[np.clip((np.asarray(y) + OY - Y0).astype(int), 0, a.shape[0] - 1), np.clip((np.asarray(x) + OX - X0).astype(int), 0, a.shape[1] - 1)]

# --- trees ---------------------------------------------------------------------
top = dsm.reshape(H // 2, 2, W // 2, 2).max(axis=(1, 3))
chm = np.clip(top - ground, 0, 70)
nob = burn(shapely.buffer(B, 1.2), 1.0) | burn([spans.buffer(4), G["rail_deck"].buffer(3), G["step"]], 1.0)
sea = burn([G["sea"].buffer(-1), G["lake"].buffer(-1)], 1.0); roads = burn([G["final"]["road"].buffer(-1.5)], 1.0)
forest = burn([G["final"]["forest"]], 1.0)
tree_only = np.where(nob | sea, 0, chm)
smooth = ndi.gaussian_filter(tree_only, 1.0)
cover = ndi.uniform_filter((tree_only > 2.5).astype(np.float32), 5)
mapped = [r for r in layer("land") if r["class"] == "tree" and r["geometry"].geom_type == "Point"]
mx = np.array([r["geometry"].x for r in mapped]); my = np.array([r["geometry"].y for r in mapped])
leaf = [dict(r["source_tags"] or []).get("leaf_type", "") for r in mapped]
inn = (mx > X0 - OX + 2) & (mx < X1 - OX - 2) & (my > Y0 - OY + 2) & (my < Y1 - OY - 2)
mh = ndi.maximum_filter(tree_only, 5)
T = []
taken = np.zeros(chm.shape, bool)
for x, y, l in zip(mx[inn], my[inn], [l for l, k in zip(leaf, inn) if k]):
    h = float(at(mh, x, y)); known = h > 2.5
    h = h if known else rng.uniform(5, 8)
    h = min(h, 32); T.append([x, y, h, 0 if l != "needleleaved" else 1])
    j, i = int(y + OY - Y0), int(x + OX - X0); taken[max(0, j - 3):j + 4, max(0, i - 3):i + 4] = True
n_map = len(T)
win = np.where(smooth > 18, 0, 0)
pk5 = (smooth == ndi.maximum_filter(smooth, 5)); pk9 = (smooth == ndi.maximum_filter(smooth, 9))
peak = np.where(smooth > 14, pk9, pk5) & (smooth > 3.2) & (cover > .55) & ~taken & ~roads
# On the open grass of a park a small tree is a peak as well: nothing else stands there that is so low, so round and full of leaves.
echo = np.load(CACHE / "echoes.npz"); loose = ndi.uniform_filter(echo["many"].astype(np.float32), 5) / np.maximum(ndi.uniform_filter(echo["every"].astype(np.float32), 5), .04); del echo
lawn = burn([shapely.make_valid(r["geometry"]) for r in layer("land_use") if r["class"] in ("park", "garden", "recreation_ground") and "Polygon" in r["geometry"].geom_type], 1.0) > 0; young = lawn & pk5 & ~peak & ~taken & ~roads & ~(forest > 0) & (smooth > 1.6) & (ndi.maximum_filter(tree_only, 3) > 2.4) & (loose > .3); print("small trees in parks", int(young.sum())); peak |= young
sharp = smooth - ndi.uniform_filter(smooth, 9)
for j, i in np.argwhere(peak):
    h = float(tree_only[max(0, j - 1):j + 2, max(0, i - 1):i + 2].max())
    con = forest[j, i] and (h > 24 or sharp[j, i] > 4.0) or h > 34 or (sharp[j, i] > 5.5 and h > 14)
    T.append([i + .5 + X0 - OX, j + .5 + Y0 - OY, h, int(con)])
T = np.array(T)
# A crown lets part of the light through, so many pulses there return several echoes. Walls, canopies, cranes and
# roof edges next to a building look like tall thin "trees" in the height map, but come back as single echoes.
e = np.load(CACHE / "echoes.npz"); every, many = (ndi.uniform_filter(e[k].astype(np.float32), 5) for k in ("every", "many")); leafy = many / np.maximum(every, .04)
bt_ = STRtree(B); near_b = np.array([len(bt_.query(Point(x, y), "dwithin", 5.0)) > 0 for x, y in T[:, :2]]); L = at(leafy, T[:, 0], T[:, 1]); wood = at(forest, T[:, 0], T[:, 1])
want = np.where(near_b, .34, .20) + np.clip((T[:, 2] - 18) / 60, 0, .25) * near_b; auto = np.arange(len(T)) >= n_map
# On the land of works and terminals the tall thin things are mostly masts, conveyors and cranes, whose lattice gives several echoes as well: a tree has to show more leaves there.
works = at(burn([r["geometry"] for r in layer("land_use") if r["class"] in ("industrial", "port", "depot") and "Polygon" in r["geometry"].geom_type], 1.0), T[:, 0], T[:, 1]) & ~wood; want = np.where(works, np.maximum(want, .5), want); print("on the land of works", int((works & auto).sum()), "of these no trees", int((works & auto & (L < want)).sum()))
bh = at(ndi.maximum_filter(np.where(burn(B, 1.0) > 0, chm, 0), 13), T[:, 0], T[:, 1]); edge = near_b & (T[:, 2] > 22) & (bh > T[:, 2] - 3)      # glass gives several echoes too
bad = auto & ((L < want) & ~(wood & ~near_b) | edge); T[near_b & ~wood & auto, 3] = 0; print("not trees:", int(bad.sum()), "of", int(auto.sum()), "| over 25 m near buildings left", int((~bad & near_b & (T[:, 2] > 25)).sum()))
n_map = int((~bad[:n_map]).sum()); T = T[~bad]; T[(T[:, 3] == 1) & ~at(forest, T[:, 0], T[:, 1]) & (T[:, 2] > 36), 2] = 36
# mapped positions are a metre or two off: a tree that lands on the roadway moves to the nearest kerb
R5 = burn([G["final"]["road"]], .5) > 0
tj, ti = np.clip(((T[:, 1] + OY - Y0) * 2).astype(int), 0, R5.shape[0] - 1), np.clip(((T[:, 0] + OX - X0) * 2).astype(int), 0, R5.shape[1] - 1)
on = R5[tj, ti]; reach = np.zeros(len(T)); dj, di = np.zeros((2, len(T)), int)
for j in range(0, len(R5), 1600):                     # in strips with 40 m of overlap: the whole map at once needs 6 GB
    a = max(0, j - 80); w = np.nonzero(on & (tj >= j) & (tj < j + 1600))[0]; q = (tj[w] - a, ti[w])
    if len(w): d, (nj, ni) = ndi.distance_transform_edt(R5[a:j + 1680], return_indices=True); reach[w] = d[q] / 2; dj[w] = nj[q] - q[0]; di[w] = ni[q] - q[1]
ln = np.maximum(np.hypot(dj, di), 1); grow = 1 + 1.6 / ln
T[on, 0] += (di * grow / 2)[on]; T[on, 1] += (dj * grow / 2)[on]; M = np.arange(len(T)) < n_map; M = M[~(on & (reach > 5))]; T = T[~(on & (reach > 5))]; print("moved off the road", int((on & (reach <= 5)).sum()), "dropped", int((on & (reach > 5)).sum()))
cr = np.clip(np.where(T[:, 3] == 1, .13 * T[:, 2] + 1, .24 * T[:, 2] + 1.0), 1.4, 7.5)
# a crown stops short of the wall beside it, and low branches never reach into the street
# also in strips; further than 40 m makes no difference
kerb_ = np.full(R5.shape, 40, np.float32)
for j in range(0, len(R5), 1600):
    a = max(0, j - 80); strip = R5[a:j + 1680]
    if strip.any(): kerb_[j:j + 1600] = np.minimum(ndi.distance_transform_edt(~strip)[j - a:j - a + 1600] / 2, 40)
R5_far = lambda T: kerb_[np.clip(((T[:, 1] + OY - Y0) * 2).astype(int), 0, R5.shape[0] - 1), np.clip(((T[:, 0] + OX - X0) * 2).astype(int), 0, R5.shape[1] - 1)]
edge_r = R5_far(T)
wall = np.array([min((B[k].distance(Point(x, y)) for k in bt_.query(Point(x, y), "dwithin", 8.0)), default=9.) for x, y in T[:, :2]])
# Other trees by the street are maples, cherries, planes and other broadleaf kinds: a conifer needs evidence, such as a
# forest, a park, or a mapper who said so. Their species is a guess.
wild = at(forest, T[:, 0], T[:, 1]); park = at(burn([G["final"]["grass"].buffer(-2)], 1.0) > 0, T[:, 0], T[:, 1]); said = M & (T[:, 3] == 1)
con = T[:, 3] == 1; swap = con & ~wild & ~said & ((edge_r < 5) | ~park | (wall < 6)); T[swap, 3] = 0; con &= ~swap; cr[swap] = np.minimum(.24 * T[swap, 2] + 1, 5)
# shape by size: small ones spread like a cherry, tall slim ones are open; the seed is the place, so it never changes
dice = np.abs(np.sin(T[:, 0] * 12.99 + T[:, 1] * 78.23) * 43758.5) % 1; T[~con & (T[:, 2] < 7) & (dice < .5), 3] = 3; T[~con & (T[:, 2] > 13) & (dice < .35), 3] = 4
T[:, 3] += 256 * np.array([species.guess_year(int(k) & 7, d, w) for k, d, w in zip(T[:, 3], (dice * 7.31) % 1, wild)])      # how it goes through the year sits above the shape
# The city's own street tree list wins wherever it reaches: true place, species and height class.
own = [r for r in city_layer("trees") if r["genus_name"] not in ("STUMP", "PLANTING", None) and (r["height_m"] or 0) >= 1.5]
if own:
    C = np.array([(r["g"].x, r["g"].y) for r in own]); k = np.array([species.look(r["genus_name"], r["species_name"], r["cultivar_name"]) + 256 * species.year(r["genus_name"], r["species_name"], r["cultivar_name"]) for r in own]); shape_ = k & 7; j = np.abs(np.sin(C[:, 0] * 39.3 + C[:, 1] * 11.1) * 24634.6) % 1
    size = np.array([r["height_m"] for r in own]); scan = at(ndi.maximum_filter(tree_only, 5), C[:, 0], C[:, 1]); size = np.maximum(np.where((np.abs(scan - size) < 2.5) & (scan > 1.8), scan, size + (j - .5) * 2), 1.8)      # heights come in 3 m classes; the scan refines them when both agree
    trunk = np.array([r["diameter_cm"] or 10 for r in own]); wide = np.clip(size * np.array([species.WIDTH[i] for i in shape_]) * (.75 + np.clip(trunk / 90, .1, .55)), .7, 8)
    # and where it stands free, the scan shows how wide it really is
    wide, seen_ = crowns.measured(C, size, wide, dsm, ground, nob, X0 - OX, Y0 - OY); print("crowns measured in the scan", int(seen_.sum()), "of", len(own))
    near, _ = cKDTree(C).query(T[:, :2]); right_of_way = (edge_r < 3.6) & ~wild & ~park & ~at(lawn, T[:, 0], T[:, 1]); gone = (near < np.maximum(3.2, cr * .8)) | right_of_way; print("city street trees", len(own), "replace", int((near < 3.2).sum()), "others", int(gone.sum()))
    T = np.concatenate([T[~gone], np.column_stack([C, size, k])]); cr = np.concatenate([cr[~gone], wide])
    edge_r = R5_far(T); wall = np.array([min((B[i].distance(Point(x, y)) for i in bt_.query(Point(x, y), "dwithin", 8.0)), default=9.) for x, y in T[:, :2]]); wild = at(forest, T[:, 0], T[:, 1])
T, cr, edge_r, wall, wild = (a[keep_] for keep_ in [~(~np.isin(T[:, 3].astype(int) & 7, (1, 5)) & (T[:, 2] > 42))] for a in (T, cr, edge_r, wall, wild))      # no broadleaf here is that tall: a piece of a building
wet = at(np.load(CACHE / "sea.npy"), T[:, 0], T[:, 1]) & at(ndi.binary_erosion(np.load(CACHE / "sea.npy"), iterations=2), T[:, 0], T[:, 1]); T, cr, edge_r, wall, wild = (a[~wet] for a in (T, cr, edge_r, wall, wild))
one = woods.singles(T, wild); T, cr, edge_r, wall, wild = (a[one] for a in (T, cr, edge_r, wall, wild))
kind = T[:, 3].astype(int) & 7; con = np.isin(kind, (1, 5))
# Crowns over a street keep clear of traffic: they may reach over the parking lane, further only when the tree is tall.
street = (edge_r < 7) & ~wild; cr = np.where(street & ~con, np.minimum(cr, edge_r + np.where(T[:, 2] > 15, 4.2, np.where(T[:, 2] > 10, 3, 1.6))), cr); cr = np.minimum(cr, wall + .7); cr[con] = np.minimum(cr[con], np.maximum(edge_r[con] - .3, .9)); cr = np.minimum(np.maximum(cr, .7), T[:, 2] * np.array([species.STOUT[i] for i in kind]))      # a young tree is slim, or its whole crown would be squeezed into a bush on a stick
# Where trees crowd a street, some are marked (+64) for the game to leave out unless the player asks for every tree. The
# data keeps them all. Doubles and guessed trees go first, then at most every fourth tree of the city's own list. Woods stay whole.
sure = (T[:, 3].astype(int) & 16) > 0; kd_ = cKDTree(T[:, :2]); size_ = np.pi * cr ** 2; hide = np.zeros(len(T), bool); around = kd_.query_ball_point(T[:, :2], 25); cover = np.array([size_[a].sum() for a in around]) / (np.pi * 625); dense = (cover > .13) & ~wild
def leave_out(k):
    hide[k] = True; cover[around[k]] -= size_[k] / (np.pi * 625)
turn = np.argsort(np.abs(np.sin(T[:, 0] * 17.17 + T[:, 1] * 5.31) * 9631.7) % 1)
for k in turn[~sure[turn] & ~wild[turn]]:
    if any(q != k and not hide[q] and (sure[q] or cr[q] >= cr[k]) and np.hypot(*(T[q, :2] - T[k, :2])) < .75 * (cr[q] + cr[k]) for q in kd_.query_ball_point(T[k, :2], 11)): leave_out(k)
for k in turn[~sure[turn] & dense[turn]]:
    if not hide[k] and cover[k] > .11 and (~hide[[q for q in around[k] if not sure[q]]]).mean() > .5: leave_out(k)
for k in turn[sure[turn] & dense[turn]]:
    if cover[k] > .13 and (~hide[[q for q in around[k] if sure[q]]]).mean() > .72: leave_out(k)
print("left out where dense:", int(hide.sum()), "guessed", int((hide & ~sure).sum()), "of", int((~sure).sum()), "| listed", int((hide & sure).sum()), "of", int(sure.sum()), "| in dense places", round(float(hide[dense].mean()), 2), "of", int(dense.sum()))
T[hide, 3] += 64
# (the street, wall and park rules above are for trees that stand by themselves; what fills the woods comes after them)
T, cr = woods.fill(T, cr, burn([G["final"]["forest"].buffer(-1)], 1.0) & ~roads & ~nob, tree_only, X0 - OX, Y0 - OY, rng); wild = at(forest, T[:, 0], T[:, 1])
T, cr = shore.forest(T, cr, G, wild); con = np.isin(T[:, 3].astype(int) & 7, (1, 5, shore.TALL))
away = [(x, y) if int(k) & 16 else G["paving"].aside(x, y, .5, tree=True) for x, y, k in T[:, [0, 1, 3]]]; T[:, :2] = [a or (0, 0) for a in away]; stay = np.array([a is not None for a in away]); T, cr, con = T[stay], cr[stay], con[stay]      # nobody plants a tree in the middle of the seawall; the listed ones step aside below, once
W_ = Ways(G, layer("segment"), B, [LineString(q["line"]) for q in G["paving"].lines])
clear = [W_.aside(x, y, bool(c), listed=int(k) & 16 > 0) for (x, y), c, k in zip(T[:, :2], con, T[:, 3])]; print("trees moved off roads and paths", sum(c is not None and c != (x, y) for c, (x, y) in zip(clear, T[:, :2])), "no room, left out", sum(c is None for c in clear))
T, clear = promenade.off_cliffs(T, clear)
T[:, :2] = [c or (0, 0) for c in clear]; stay = np.array([c is not None for c in clear]); T, cr, con = T[stay], cr[stay], con[stay]
cr = W_.prune(T, cr, con, [(q[0], q[1]) for q in G["paving"].quays if q[1]])      # boughs that reach over a walk
D1 = np.load(CACHE / "deck1.npy"); bridge = burn([spans.buffer(1), G["rail_deck"].buffer(1)], 1.0) > 0; SEEN = drawn(name="ground4_low.npy"); T[:, 2] = overhead.trees(T, lambda x, y: np.where(at(bridge, x, y), at(D1, x, y), np.nan), lambda x, y: at(SEEN, x, y), own=(T[:, 3].astype(int) & 16) > 0); shut = overhead.walled_in(T, json.load(open(CACHE / "buildings.json")), lambda x, y: at(SEEN, x, y)); T, shut = overhead.outside(T, shut & ((T[:, 3].astype(int) & 16) > 0), shut, B, W_); T[shut, 2] = 0; T, cr, con = (a[T[:, 2] > 0] for a in (T, cr, con))
one = woods.singles(T, at(forest, T[:, 0], T[:, 1])); T, cr, con = T[one], cr[one], con[one]      # once more, because some were moved off roads and paths
print("trees", len(T), "mapped", n_map, "conifers", int(con.sum()), "species on record", int(((T[:, 3].astype(int) & 16) > 0).sum()), "tallest", T[:, 2].max())

# --- street furniture (real positions from OpenStreetMap) -----------------------
KIND = dict(bench=0, fire_hydrant=1, waste_basket=2, bus_stop=3, bicycle_parking=4, bicycle_rental=5, post_box=6, bollard=7,
            street_lamp=8, utility_pole=9, power_pole=9, traffic_signals=10, planter=12, drinking_water=13, artwork=14, stop=15)
FLAT = {"mural", "mosaic", "graffiti", "street_art", "sign"}     # artworks on a wall or on the ground: nothing stands there
P = []
st = STRtree([r["g"] for r in G["streets"]]); lines = st.geometries
road = G["final"]["road"]; shapely.prepare(road)
def face(x, y):
    k = st.nearest(Point(x, y)); l = lines[k]; d = l.project(Point(x, y)); a, b = l.interpolate(max(0, d - 1)), l.interpolate(min(l.length, d + 1))
    q = l.interpolate(d); return k, q, math.atan2(b.y - a.y, b.x - a.x)
def half(i, x, y):                                     # from the mapped line to the kerb, on the side of this point
    r, l = G["streets"][i], lines[i]; d = l.project(Point(x, y)); a, b = l.interpolate(max(0, d - 1)), l.interpolate(min(l.length, d + 1))
    return r["wl"] if (b.x - a.x) * (y - a.y) - (b.y - a.y) * (x - a.x) > 0 else r["w"]
def mapped_position(k, g):
    """One estimated position for a mapped row. Its line gives no count or spacing of individual posts."""
    if g.is_empty: return None
    if g.geom_type != "Point" and (k not in (5, 7) or g.geom_type not in ("LineString", "Polygon") or not g.is_valid): return None
    x0, y0, x1, y1 = g.bounds
    if not (X0 - OX + 3 < x0 and x1 < X1 - OX - 3 and Y0 - OY + 3 < y0 and y1 < Y1 - OY - 3): return None
    if g.geom_type == "Point": return g
    if g.geom_type == "LineString": return g.interpolate(.5, normalized=True)
    centre = g.centroid
    return centre if g.contains(centre) else g.representative_point()
bt = STRtree(B)
for r in layer("infrastructure"):
    k = KIND.get(r["class"])
    if k is None or k == 0: continue                   # benches: see benches.py
    g = mapped_position(k, r["geometry"])
    if g is None: continue
    if k == 14:
        art = dict(r["source_tags"] or []).get("artwork_type")
        if art in FLAT or G["road_deck"].contains(g): continue          # on a bridge the point means a work at its end, and would stand in the lane
        if art == "totem_pole": k = 39
    i, q, a = face(g.x, g.y); x, y = g.x, g.y
    to = math.atan2(q.y - y, q.x - x)
    if k in (10, 15):                                  # signal nodes sit on the road: move the pole to the right-hand kerb
        r_ = G["streets"][i]; d = lines[i].project(g); fwd = d > lines[i].length / 2
        for sgn in ((1,) if r_["ow"] or k == 15 else (1, -1)):
            aa = a if (fwd or r_["ow"]) == (sgn == 1) else a + math.pi
            w = r_["w" if abs(aa - a) < 1 else "wl"] + .9; px, py = x + math.sin(aa) * w, y - math.cos(aa) * w
            if not road.contains(Point(px, py)): P.append([k, px, py, aa]); break
        continue
    if k != 7 and road.contains(Point(x, y)):          # nudge things that map onto the roadway back to the kerb
        d = q.distance(g); w = half(i, x, y) + .8
        if d < .3: continue
        x, y = q.x + (x - q.x) / d * w, q.y + (y - q.y) / d * w
    P.append([k, x, y, to])
# lamp posts, hydrants, map stands and fountains from the city's own lists, where it has them
def small(rows, close=6, apart=8):
    """The city's list counts every light it looks after. Where three stand within a few steps of each other they are no street lamps, but
    the waist-high posts of a plaza or a boardwalk, or lights under a ceiling. Away from the streets their row may be wider spaced, or run out
    in a last pair; beside a street two double lamps are as close as that (Granville Street has them every 8 m)."""
    if len(rows) < 3: return set()
    c = np.array([r["g"].centroid.coords[0] for r in rows]); tree = cKDTree(c); third = tree.query(c, 3)[0][:, 2]; off = shapely.distance(shapely.points(c), road) > apart
    core = (third < close) | (off & (third < apart)); return {i for i, q in enumerate(tree.query_ball_point(c, 6.5)) if core[i] or (off[i] and core[q].any())}


def listed(name, kind, apart):
    global P
    rows = city_layer(name); low = small(rows) if name == "lamps" else set(); n = 0
    if rows:                                               # the city has measured its own: what volunteers mapped of the same kind stays only where the list has none
        kd = cKDTree([r["g"].centroid.coords[0] for r in rows]); P = [p for p in P if p[0] != kind or kd.query((p[1], p[2]))[0] >= apart]
    for j, r in enumerate(rows):
        x, y = r["g"].centroid.coords[0]; i, q, a = face(x, y); d = q.distance(Point(x, y)); w = half(i, x, y)
        if j in low:                                       # in a road they hang under a bridge or a roof
            if not (road.contains(Point(x, y)) or at(bridge, np.array([x]), np.array([y]))[0] or len(bt.query(Point(x, y), "intersects")) or G["sea"].contains(Point(x, y)) and G["pier"].distance(Point(x, y)) > 1): P.append([46, x, y, math.atan2(q.y - y, q.x - x)]); n += 1
            continue
        if road.contains(Point(x, y)):
            if d < .5 or w - d > 2.5: continue
            x, y = q.x + (x - q.x) / d * (w + .7), q.y + (y - q.y) / d * (w + .7)
        x, y = overhead.out_of(B, bt, x, y)               # a post in front of a wall that is drawn a little too wide
        if len(bt.query(Point(x, y), "intersects")) or road.contains(Point(x, y)): continue
        P.append([kind, x, y, math.atan2(q.y - y, q.x - x)]); n += 1
    print("city list", name, len(rows), "added", n); return len(rows)
real_lamps = listed("lamps", 8, 5); listed("hydrants", 1, 6); listed("fountains", 13, 5)
# lamps: where only part of them is mapped, fill the gaps at normal spacing (synthetic, kind 11)
real = STRtree([Point(p[1], p[2]) for p in P if p[0] in (8, 10)])
for r in G["streets"]:
    if real_lamps or r["link"] or r["cls"] == "living_street": continue
    l, side = r["g"], 1
    for d in np.arange(14, l.length - 8, 34):
        p, q = l.interpolate(d), l.interpolate(d + .5); a = math.atan2(q.y - p.y, q.x - p.x); side = -side; w = r["w" if side == 1 else "wl"] + .7
        x, y = p.x + math.sin(a) * w * side, p.y - math.cos(a) * w * side
        if road.contains(Point(x, y)) or len(real.query(Point(x, y), "dwithin", 13)) or len(bt.query(Point(x, y), "intersects")): continue
        P.append([11, x, y, math.atan2(p.y - y, p.x - x)])
P += [[0, x, y, a] for x, y, a in G["benches"]]
wharves = ROOT / "cities" / CITY / "models/wharves.json"
piers = json.loads(wharves.read_text())["wharves"] if wharves.exists() else []
G["paving"].fenced([l for r in layer("infrastructure") if r["class"] == "fence" and dict(r["source_tags"] or []).get("fence_type") == "railing" for l in shapely.get_parts(r["geometry"]) if l.geom_type == "LineString"], piers, lambda x, y: at(ground, x, y))
P = G["paving"].furnish(P)                            # railings, lamps and benches of the places in paving.json
P = footing.stand_all(P, G, D1, np.load(CACHE / "ground_low.npy"), lambda a, x, y: at(a, np.array([x]), np.array([y]))[0])
if (CACHE / "ramps.json").exists():      # a folded ramp is a structure of its own: benches and bins that were mapped there would stick up through it
    over = shapely.union_all([shapely.make_valid(Polygon([c[:2] for c in p])) for r in json.loads((CACHE / "ramps.json").read_text()) for p in r["plates"]]); few = [q for q in P if int(q[0]) & 63 > 7 or not over.contains(Point(q[1], q[2]))]; print("furniture left out below folded ramps:", len(P) - len(few)); P = few
P = brims.open_heads(P, G)
seat = lambda p: int(p[0]) & 63 in (0, 29, 43); P = W_.furniture([p for p in P if not seat(p)]) + [p for p in P if seat(p)]      # a bench has its place beside the path already
P = footing.aside(P, G, bt)
P = footing.free(P, G, D1, lambda a, x, y: at(a, np.array([x]), np.array([y]))[0])
P = footing.apart(P, G, bt)
BED = firm(); P = footbridges.railings(P, G, lambda x, y: at(D1, np.array([x]), np.array([y]))[0], lambda x, y: at(BED, np.array([x]), np.array([y]))[0]); del BED
stone_ = shapely.union_all([LineString(q) for q, *_ in promenade.wall(G, promenade.profile(sea=G["sea"], roads=G["final"]["road"]), planks.gates())]).buffer(11).buffer(-8)      # the granite wall of the seawall, which step 20 builds: no second edge beside it, nor in its openings for steps
P += brims.quay_edges(G, np.load(CACHE / "ground.npy"), P, shapely.union_all([built().buffer(2), stone_])); P = brims.open_ways(P, G, [*W_.lines, *[r["geometry"] for r in layer("segment") if r["class"] == "cycleway"]]); G["paving"].trace(P, T[:, :2])
shore.below(G["pier"]); P += shore.logs(G["final"]["sand"], shapely.union_all([G["final"][k] for k in ("path", "bike", "sidewalk", "road", "grass", "turf")]), shapely.union_all([*[G["final"][k] for k in ("path", "bike", "sidewalk", "road", "alley", "plaza", "paved")], G["paving"].paved, *G["shore"]])) + shore.rocks(shapely.union_all([G["pier"], G["road_deck"]]))
print("props", len(P))

# --- parked cars (synthetic) ------------------------------------------------------
junction = shapely.union_all([c.buffer(7) for c in G["cross"]]); shapely.prepare(junction)
bufs = [r["g"].buffer(max(r["w"], r["wl"]) + 4) for r in G["streets"]]; bst = STRtree(bufs); alley = G["final"]["alley"].buffer(1.5); shapely.prepare(alley)
C, driven = [], footing.Driven(G["streets"])
for r in G["streets"]:
    if r["link"] or r["cls"] == "trunk": continue
    l, lay = r.get("way", r["g"]), r["lay"]
    for side in (1, -1):                               # where there is room beside the lanes and the cycle lane
        if (r["w"] - lay["x1"] if side == 1 else r["wl"] + lay["x0"]) - r["cyc"][side == 1] < 1.95: continue
        o = (r["w"] if side == 1 else r["wl"]) - 1.1
        d = 6 + rng.uniform(0, 3)
        while d < l.length - 6:
            p, q = l.interpolate(d - .5), l.interpolate(d + .5); a = math.atan2(q.y - p.y, q.x - p.x); L = 5.9 + rng.uniform(0, .5); d += L
            if rng.random() > (.55 if r["cls"] in ("residential", "unclassified") else .42): continue
            x, y = (p.x + q.x) / 2 + math.sin(a) * o * side, (p.y + q.y) / 2 - math.cos(a) * o * side; pt = Point(x, y)
            if junction.contains(pt) or alley.contains(pt): continue
            if any(G["streets"][k]["name"] != r["name"] for k in bst.query(pt, "intersects")): continue
            if not road.contains(pt.buffer(.8)): continue
            car = [x, y, a if side == 1 or r["ow"] else a + math.pi, rng.integers(0, 1 << 30)]
            if at(bridge, x, y) and .3 < at(D1, x, y) - at(SEEN, x, y) < 2.2: continue          # no room below the bridge
            if driven.park(x, y, a): C.append(car)         # a link or the next piece of the street may run through the spot
print("parked cars", len(C))

# --- shop signs (real business names from Overture Places) -------------------------
SHOP = {"restaurant", "casual_eatery", "coffee_shop", "cafe", "bar", "fast_food_restaurant", "bakery", "fashion_and_apparel_store", "food_and_beverage_store", "books_music_and_video_store",
        "flowers_and_gifts_store", "electronics_store", "sporting_goods_store", "pharmacy_and_drug_store", "specialty_store", "bank_or_credit_union", "personal_or_beauty_service", "arts_crafts_and_hobby_store",
        "hardware_home_and_garden_store", "art_gallery", "gym", "shopping", "hotel", "convenience_store", "grocery_store", "dessert_shop", "pub", "brewery", "department_store", "movie_theater", "theatre_venue"}
FOOD = {"restaurant", "casual_eatery", "coffee_shop", "cafe", "bar", "fast_food_restaurant", "bakery", "dessert_shop", "pub", "brewery"}
near_road = shapely.union_all([r["g"].buffer(max(r["w"], r["wl"]) + 9) for r in G["streets"]]); shapely.prepare(near_road)
S, used, shops = [], {}, {}
pl = sorted([r for r in layer("place") if (r["basic_category"] in SHOP) and (r["confidence"] or 0) > .75 and r["operating_status"] in (None, "open")], key=lambda r: -r["confidence"])
# The city walks its shopping streets every year and writes down who is in each storefront: those names come first.
year = max((r["year_recorded"] for r in city_layer("shops")), default=None); seen_shop = cKDTree([(0, 0)])
front = [dict(geometry=r["g"].centroid, names=dict(primary=r["business_name"]), basic_category="cafe" if r["general_business_category"] == "Food & Beverage" else "shop", city=True) for r in city_layer("shops") if r["year_recorded"] == year and not (r["general_business_category"] or "").startswith("Vacant") and r["business_name"]]
if front: known_at = cKDTree([(r["geometry"].x, r["geometry"].y) for r in front]); pl = front + [r for r in pl if known_at.query((r["geometry"].x, r["geometry"].y))[0] > 14]
for r in pl:
    g = r["geometry"]; nm = (r["names"] or {}).get("primary") or ""
    if not (2 < len(nm) < 27) or not g.within(shapely.box(X0 - OX, Y0 - OY, X1 - OX, Y1 - OY)): continue
    k = bt.query(g, "dwithin", 9)
    if not len(k): continue
    k = min(k, key=lambda i: B[i].distance(g)); shops[int(k)] = shops.get(int(k), 0) + 1
    best = None
    for poly in shapely.get_parts(B[k]):
        if poly.geom_type != "Polygon": continue
        c = np.asarray(shapely.orient_polygons(poly).exterior.coords)[:, :2]
        for a, b in zip(c, c[1:]):
            L = math.hypot(*(b - a))
            if L < 5: continue
            n = np.array([(b - a)[1], -(b - a)[0]]) / L; m = (a + b) / 2 + n * 5
            if not near_road.contains(Point(m)): continue
            t = float(np.clip(np.dot(np.array([g.x, g.y]) - a, (b - a) / L), 2.5, L - 2.5)); p = a + (b - a) / L * t; dd = math.hypot(p[0] - g.x, p[1] - g.y)
            if best is None or dd < best[0]: best = (dd, p, math.atan2(n[1], n[0]))
    if best is None or best[0] > 28: continue
    q = (round(best[1][0] / 5), round(best[1][1] / 5))
    if q in used: continue
    used[q] = 1; S.append(dict(n=nm, x=round(float(best[1][0]), 2), y=round(float(best[1][1]), 2), a=round(best[2], 3), f=int(r["basic_category"] in FOOD)))
print("signs", len(S), "of them on the city list", sum(r.get("city", False) for r in pl[:0]) or len(front), "buildings with shops", len(shops))
# --- moored boats, one for each boat-shaped blob the scanner saw on the water -------
raw = np.load(CACHE / "dsm_raw.npy", mmap_mode="r"); a = np.nan_to_num(np.asarray(raw), nan=-9); sw = burn([G["sea"].buffer(-1.5)], .5) > 0; dk = burn([G["road_deck"].buffer(6), G["rail_deck"].buffer(6)], .5) > 0
lab, n = ndi.label(ndi.binary_closing((a > 1.15) & (a < 30) & sw & ~dk)); keepout = shapely.union_all([box_ for x, y, r in json.load(open(ROOT / "cities" / CITY / "landmarks.json")).get("_models", {}).get("no_boats", []) for box_ in [Point(x, y).buffer(r)]]); BT = []; rocky = np.load(CACHE / "fore.npy", mmap_mode="r")[:-1, :-1] > 0
for k, sl in enumerate(ndi.find_objects(lab), 1):
    m = lab[sl] == k
    if m.sum() < 24: continue
    j, i = np.nonzero(m); p = np.column_stack([i, j]) * .5; c = p.mean(0); w, v = np.linalg.eigh(np.cov((p - c).T)); u = (p - c) @ v[:, ::-1]; L_, B_ = np.ptp(u, axis=0) + .4; z = a[sl][m]
    if not (4 < L_ < 32 and 1.2 < B_ < 9 and B_ / L_ < .75 and m.sum() / 4 / (L_ * B_) > .42): continue
    mid = (u.max(0) + u.min(0)) / 2; x, y = np.array([sl[1].start / 2 + X0 - OX, sl[0].start / 2 + Y0 - OY]) + c + v[:, ::-1] @ mid + .25; ang = math.atan2(v[1, 1], v[0, 1])
    if keepout.contains(Point(x, y)) or at(rocky, x, y): continue                      # what stands on the shore is rock
    if (u[:, 0] - mid[0]).mean() > 0: ang += math.pi                                   # the bow is the narrow end
    mast = z.max() > 6.5 and z.max() - np.percentile(z, 90) > 2.5 and L_ < 20; BT.append([x, y, ang, L_, min(B_, L_ * .36), 1 if mast else 2 if L_ > 12.5 else 0])
print("moored boats", len(BT), "with masts", sum(b[5] == 1 for b in BT))

low = drawn(water=True); dry_ = at(ndi.minimum_filter(low, 5), T[:, 0], T[:, 1]) > CFG["sea_level"] + .3; print("trees that would stand in the water", int((~dry_).sum())); T, cr = T[dry_], cr[dry_]
built = burn([G["final"]["road"]] + list(B), 1.0); T = woods.beside(T, np.array([q[1:3] for q in P if q[0] in (0, 1, 2, 4, 8, 9, 10, 11, 15)], float), lambda x, y: ~at(built, x, y))

body = solids(); free = ~shapely.contains_xy(body, T[:, 0], T[:, 1]) if not body.is_empty else np.ones(len(T), bool); print("trees that would grow through hand-made buildings", int((~free).sum())); T, cr = T[free], cr[free]
T[:, 0], T[:, 1], n = beside_stairs(T[:, 0], T[:, 1]); post = [k for k, q in enumerate(P) if q[0] in (8, 9, 11, 22, 23, 24, 25, 26, 38, 40)]; px, py, m = beside_stairs([P[k][1] for k in post], [P[k][2] for k in post]); print("moved to the edge of outdoor stairs: trees", n, "lamps", m)
for k, u, v in zip(post, px, py): P[k] = [P[k][0], float(u), float(v), *P[k][3:]]
pickle.dump(dict(boats=np.array(BT, float), trees=np.column_stack([T, cr]), props=np.array(P, float), cars=np.array(C, float), signs=S,
                 walks=G["paving"].lines, shops={}), open(CACHE / "props.pkl", "wb"))
