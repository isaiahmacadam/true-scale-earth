# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Write the files the game loads. The format is described in docs/DATA_FORMAT.md."""
import gzip, json, math, multiprocessing, os, pickle, shutil, struct
import numpy as np, shapely
from shapely import STRtree
from shapely.geometry import Point, Polygon, box
from scipy import ndimage as ndi
import mapbox_earcut as earcut
from common import *
from raster import burn
from species import natural, upright
from stand import stand
from thin import thin
from importlib import import_module
from styles import STYLES
import looks, crossings
from lanes import tile_marks
import abutments, brims, canopies, container, copies, halls, houses, overhead, parapets, planks, ponds, posts, promenade, terraces
from spans import edge_of, landings, ledges
from shore import SAND, UNDER

T = 400
LX, LY = X0 - OX, Y0 - OY
SIZES = {}


def write(path, arrays, meta=None):
    f = OUT / path; f.parent.mkdir(parents=True, exist_ok=True); f.write_bytes(container.pack(meta, arrays, container.STEPS if path.startswith("tiles/") else None)); SIZES[path] = f.stat().st_size


def spread(fn, items, size=24):
    """fn over items on every core, results in order. Workers are forks, so they see all the data without a copy."""
    global _FN; _FN = fn; ctx = multiprocessing.get_context("fork")
    with ctx.Pool(os.cpu_count()) as pool: return pool.map(_call, items, chunksize=size)


def _call(x): return _FN(x)
def hexrgb(c): return [int(c[i:i + 2], 16) for i in (1, 3, 5)]
GX, GY = (CFG.get("grid") or CFG["extent"])[:2]; GX, GY = GX - OX, GY - OY        # tiles are numbered from here, so a city can grow in any direction and keep its numbers
def tkey(x, y): return int((x - GX) // T), int((y - GY) // T)
def gz4(x, y): return ndi.map_coordinates(ground4, [(np.asarray(y) - LY) / 4 - .5, (np.asarray(x) - LX) / 4 - .5], order=1, mode="nearest")


def surface_mesh(poly, base, front, min_rise, cell=2.0):
    """Roof that follows the LiDAR surface, with walls up to its edge."""
    x0, y0, x1, y1 = poly.bounds; i0, j0 = int((x0 + OX - X0) * 2) - 8, int((y0 + OY - Y0) * 2) - 8
    z = np.array(dsm[j0:int((y1 + OY - Y0) * 2) + 8, i0:int((x1 + OX - X0) * 2) + 8], np.float32)
    z = ndi.gaussian_filter(ndi.median_filter(z, 5), 1.0)
    at = lambda x, y: ndi.map_coordinates(z, [(y + OY - Y0) * 2 - j0 - .5, (x + OX - X0) * 2 - i0 - .5], order=1, mode="nearest")
    inner = poly.buffer(-1.0)
    V, I, n = [], [], 0; shapely.prepare(poly)
    xs, ys = np.arange(math.floor(x0 / cell) * cell, x1, cell), np.arange(math.floor(y0 / cell) * cell, y1, cell)
    bx = np.array([box(x, y, x + cell, y + cell) for x in xs for y in ys]); bx = bx[shapely.intersects(poly, bx)]
    for q in shapely.get_parts(shapely.intersection(bx, poly)):
        for p in shapely.get_parts(q):
            if p.geom_type != "Polygon" or p.area < .01: continue
            v = np.asarray(p.exterior.coords)[:-1, :2]; t = earcut.triangulate_float64(v, np.array([len(v)], np.uint32)).reshape(-1, 3)
            a, b, c = v[t[:, 0]], v[t[:, 1]], v[t[:, 2]]; cr = (b[:, 0] - a[:, 0]) * (c[:, 1] - a[:, 1]) - (b[:, 1] - a[:, 1]) * (c[:, 0] - a[:, 0])
            t = np.where((cr < 0)[:, None], t[:, ::-1], t); V.append(v); I.append(t + n); n += len(v)
    v = np.vstack(V); i = np.vstack(I); k, inv = np.unique(np.round(v, 2), axis=0, return_inverse=True); i = inv.reshape(-1)[i]
    near = np.array([shapely.ops.nearest_points(inner, Point(*p))[0].coords[0] if not inner.is_empty else p for p in k])
    zz = np.maximum(at(near[:, 0], near[:, 1]), front + 3)
    ring = np.asarray(shapely.orient_polygons(poly).exterior.segmentize(3).coords)[:-1, :2]
    rn = np.array([shapely.ops.nearest_points(inner, Point(*p))[0].coords[0] for p in ring]); rz = np.maximum(at(rn[:, 0], rn[:, 1]), front + 3)
    return dict(v=np.column_stack([k, zz]), i=i, ring=np.column_stack([ring, rz]))


def network_arrays(N):
    """Quantize the roads and walks for network.bin, keeping both ends at their shared walking nodes."""
    rec, pts, wrec, wpts = [], [], [], []
    q5 = lambda c: np.round(np.asarray(c, float)[:, :2] * 5).astype(np.int16).reshape(-1)
    for a, b, c, m in N["pieces"]:                     # the same lanes that lanes.py paints
        l = m["lay"]; f, b_ = l["cr"] + l["lw"] / 2, l["lw"] / 2 - l["cl"]      # the lane next to the middle, metres to the right for each direction
        c = np.asarray(shapely.LineString(c).simplify(.12).coords); pts.append(q5(c)); rec += [a, b, round(m["w"] * 100), round(m["wl"] * 100), m["nf"], round(f * 100), m["nb"], round(b_ * 100), round(l["lw"] * 100), m["kmh"], int(m["ow"]) | 2 * m["deck"] | 4 * m["link"], len(c)]
    for a, b, c, kind, ct, ph in N["walks"]:
        path = crossings.walk_path(c, N["wnodes"][a], N["wnodes"][b])
        wpts.append(q5(path)); wrec += [a, b, kind, ct, ph, len(path)]
    return dict(nodes=q5(N["nodes"]), ctrl=N["ctrl"].astype(np.int16), rec=np.array(rec, np.int16), pts=np.concatenate(pts), signals=N["signals"][:, :3].astype(np.float32).reshape(-1), wnodes=q5(N["wnodes"]), wrec=np.array(wrec, np.int16), wpts=np.concatenate(wpts))


if __name__ == "__main__":
    G = pickle.load(open(CACHE / "ground.pkl", "rb")); P = pickle.load(open(CACHE / "props.pkl", "rb"))
    lowered = brims.at_grade(G)
    B = json.load(open(CACHE / "buildings.json")); PL = json.loads((ROOT / "cities" / CITY / "places.json").read_text())
    LM = json.loads((ROOT / "cities" / CITY / "landmarks.json").read_text())
    PASSAGES = json.loads((CACHE / "passages.json").read_text())["floor"]
    SEEN = {}                                                 # what helpers noted from photos, see packs/<city>/steps/
    if (ROOT / "packs" / CITY / "steps").exists():
        from pyproj import Transformer
        degrees = Transformer.from_crs(4326, CFG["crs"], always_xy=True)
        found = looks.notes(ROOT / "packs" / CITY / "steps", lambda lon, lat: np.subtract(degrees.transform(lon, lat), (OX, OY)))
        row = looks.noted(found, [shapely.total_bounds([Polygon(p["o"]) for p in b["prisms"]]) for b in B]); SEEN = {B[i]["id"]: r for i, r in row.items()}
        print(f"{len(SEEN)} of {len(found)} notes from photos found their building")
    B, copies_, cut_ = copies.sort_out(B, LM)                # before anything is filed into tiles: a copy may lie across the border
    ground4 = np.load(CACHE / "ground4.npy"); ground = np.load(CACHE / "ground.npy", mmap_mode="r"); dsm = np.load(CACHE / "dsm.npy", mmap_mode="r"); fore = overhead.lone(overhead.rock(np.load(CACHE / "fore.npy", mmap_mode="r"), SAND, UNDER), drawn(water=True))
    ride = promenade.profile(sea=G["sea"], roads=G["final"]["road"], sand=G["final"]["sand"]); proms = promenade.packed(ride + promenade.quays(G, P["walks"])); crag = np.load(CACHE / "crag.npy", mmap_mode="r")      # the seawall path with heights of its own, and the rock beside it
    stood = copies.stand(B, lambda x, y: float(ground[int(np.clip(y + OY - Y0, 0, H // 2 - 1)), int(np.clip(x + OX - X0, 0, W // 2 - 1))])); print("parts of buildings brought down to the ground:", stood)
    print("buildings on piers set on their deck:", planks.on_piers(B, json.loads((ROOT / "cities" / CITY / "models/wharves.json").read_text())["wharves"]) if (ROOT / "cities" / CITY / "models/wharves.json").exists() else 0)
    import shapely.ops
    DONE, OUT = OUT, OUT.with_name(OUT.name + ".new")       # the finished folder replaces the old one in a single step
    shutil.rmtree(OUT, ignore_errors=True); OUT.mkdir(parents=True)
    tiles = {(i, j): dict(b=[], s=[]) for i in range(*(int((x - X0 + LX - GX) // T) for x in (X0, X1))) for j in range(*(int((y - Y0 + LY - GY) // T) for y in (Y0, Y1)))}

    # --- height grid (uint16, centimetres above -20 m) and bridge decks
    q = np.clip(np.round((np.load(CACHE / "ground4_low.npy") + 20) * 100), 0, 65535).astype(np.uint16)
    # what is left after guessing each height from its three neighbours, small numbers first, low bytes before high ones: a third smaller
    q_ = np.pad(q.astype(np.int32), ((1, 0), (1, 0))); dq = (q_[1:, 1:] - q_[:-1, 1:] - q_[1:, :-1] + q_[:-1, :-1]).astype(np.int16).astype(np.int32); dq = ((dq << 1) ^ (dq >> 31)).astype(np.uint16); dq = np.stack([dq & 255, dq >> 8]).astype(np.uint8)
    deck = brims.whole(np.load(CACHE / "deck1.npy")); dm = burn([G["road_deck"].buffer(1.0)], 1.0) & np.isfinite(deck); on_deck = burn([G["road_deck"].buffer(.3)], 1.0) & np.isfinite(deck)
    rm = burn([G["rail_deck"].buffer(1.0)], 1.0) & np.isfinite(deck) & ~dm
    d2 = np.where(dm | rm, np.clip(np.round((np.nan_to_num(deck) + 20) * 100), 1, 65535), 0).astype(np.uint16)[::2, ::2]
    d2_ = brims.onward(d2, drawn(name="ground4_low.npy")[::2, ::2], burn([G["final"]["road"]], 1.0)[::2, ::2] > 0, burn([G["step"].buffer(1)], 1.0)[::2, ::2] > 0, G["decks"], G["road_deck"]); d2_ = brims.alone(d2_)
    brims.stair_cells(d2_, G["decks"], G["rifts"])
    rideable = on_deck.astype(np.uint8)              # 1 m, so that a street beside a deck is not mistaken for it
    # Open water, one yes or no per metre along the shore. Where a beach runs up to the land, the land carries on until its sand begins: no slit between them.
    wet = burn([G["sea"].buffer(-.7).difference(G["sea"].buffer(-40))], 1.0) > 0; under = (np.asarray(fore) & (SAND | UNDER)) == (SAND | UNDER); wet &= ~(under[:-1, :-1] | under[1:, :-1] | under[:-1, 1:] | under[1:, 1:])[:wet.shape[0], :wet.shape[1]]
    stairs = ROOT / "cities" / CITY / "models" / "outdoor-stairs.json"
    down = [r for r in json.loads(stairs.read_text()).get("up", []) if r[2] == 3] if stairs.exists() else []
    brims.dry_paths(wet, G["final"]["path"], (LX, LY), down)
    granite = promenade.wall(G, ride); rocks, front, outer_wall = promenade.offshore(G, granite, wet, fore, (LX, LY), q, proms)
    promenade.footing(fore, wet, granite, (LX, LY), G["sea"])
    promenade.sand_at_steps(fore, granite, (LX, LY), down)
    # decks: the difference to the cell before, else to the one in the row before, plus one, because 0 says that there is no deck. A third smaller
    e_ = d2_.astype(np.int32).ravel(); b_ = np.concatenate([[0], e_[:-1]]); u_ = np.concatenate([np.zeros(d2.shape[1], np.int32), e_[:-d2.shape[1]]]); e_ = np.where(e_ > 0, e_ - np.where(b_ > 0, b_, u_), 0); assert np.abs(e_).max() < 32767; e_ = np.where(d2_.ravel() > 0, ((e_ << 1) ^ (e_ >> 31)) + 1, 0).astype(np.uint16).reshape(d2.shape)
    slits = [l.simplify(.05) for l in [*G["rifts"], *ledges(G["road_deck"].difference(G["step"].buffer(.01)), G["step"], np.where(d2_ > 0, d2_ / 100. - 20, np.nan))]]        # between two decks at different heights, or a terrace and a bridge: each side has its own height up to the edge (spans.apart)
    if slits: proms.update(riftn=np.array([len(l.coords) for l in slits], np.uint16), riftp=np.round((np.vstack([shapely.get_coordinates(l) for l in slits]) + [OX - X0, OY - Y0]) * 100).astype(np.int32).ravel())
    write("terrain.bin", dict(ground=dq, deck=e_, rideable=np.packbits(rideable), water=np.packbits(wet.astype(np.uint8)), **proms), dict(sea=CFG["sea_level"], w=q.shape[1], h=q.shape[0], cell=4, dw=d2.shape[1], dh=d2.shape[0], dcell=2, rcell=1, rw=rideable.shape[1], rh=rideable.shape[0], near=1))

    # --- buildings
    own = {k for k, v in LM.items() if isinstance(v, dict) and {"model", "surface", "tents", "cap"} & set(v)}
    big = halls.fit(B, own, lambda x, y: dsm[np.clip(((y - LY) * 2).astype(int), 0, H - 1), np.clip(((x - LX) * 2).astype(int), 0, W - 1)], spread); print("large halls with a pitched or round roof", len(big), "| in steps before", sum(q[3] > 1 for q in big), big)
    shops = STRtree([Point(s["x"], s["y"]) for s in P["signs"]]); heights = []
    major = STRtree([r["g"] for r in G["streets"] if r["cls"] in ("primary", "secondary", "tertiary", "trunk")])
    sea = G["sea"]; shapely.prepare(sea); seab = sea.buffer(3); shapely.prepare(seab); dome = []; tents = []; seen = [0] * 5
    lanes = [r["g"] for r in G["streets"]]; ltree = STRtree(lanes); through = [0]; btree = STRtree([Polygon(b["prisms"][0]["o"]) for b in B])

    spans = G["road_deck"].difference(G["step"].buffer(.01))        # bridges and walkways, without the terraces, which stand on the ground
    both = shapely.union_all([spans, G["rail_deck"]]); shapely.prepare(both); wide = both.buffer(.6)
    def below_decks(prisms):
        """The scanner measured the bridge above, not the roof beneath it: whatever stands under a deck stays under it."""
        out = []
        for p in prisms:
            P_ = Polygon(p["o"], p["i"]).buffer(0)
            if not both.intersects(P_): out.append(p); continue
            under = P_.intersection(wide); z0, z1 = p["z"]; share = under.area / max(P_.area, 1e-6); c = under.representative_point(); dz = float(np.nan_to_num(deck[int(c.y + OY - Y0), int(c.x + OX - X0)], nan=1e3))
            if z1 < dz - 1.6 or under.area < .5: out.append(p); continue
            for part, top in ((under, dz - 1.8), (P_.difference(wide), min(z1, dz - 1.8) if share > .35 and z1 < dz + 3 else z1)):
                for g in shapely.get_parts(part):
                    if g.geom_type == "Polygon" and g.area > 3 and top - z0 > 1.8: g = shapely.geometry.polygon.orient(g.simplify(.05)); out.append(dict(p, o=[list(q[:2]) for q in g.exterior.coords[:-1]], i=[[list(q[:2]) for q in h.coords[:-1]] for h in g.interiors], z=[z0, top]))
        return out

    def open_street(prisms):
        """Nothing stands in a street: a building that crosses one becomes a bridge above it, 4.8 m clear."""
        out = []
        for p in prisms:
            P_ = Polygon(p["o"], p["i"]); near = [lanes[i] for i in ltree.query(P_, "intersects")] if P_.is_valid else []; near = [g for g in near if g.intersection(P_).length > 1.5]
            if not near: out.append(p); continue
            way = shapely.union_all([g.buffer(3.2, cap_style="flat") for g in near]); c = P_.intersection(way).centroid; road = float(ground[int(c.y + OY - Y0), int(c.x + OX - X0)]); z0, z1 = p["z"]
            if z0 > road + 4.4: out.append(p); continue
            through[0] += 1; small = P_.area < 260 and z1 > road + 6.5                                   # a skywalk hangs free as a whole
            for part, a in ([(P_, max(road + 4.8, z1 - 4.2) if z1 < road + 14 else road + 4.8)] if small else [(P_.difference(way), z0), (P_.intersection(way), road + 4.8)]):
                if z1 - a < 1.2: continue
                for g in shapely.get_parts(part):
                    if g.geom_type == "Polygon" and g.area > 4: g = shapely.geometry.polygon.orient(g.simplify(.05)); out.append(dict(p, o=[list(q[:2]) for q in g.exterior.coords[:-1]], i=[[list(q[:2]) for q in h.coords[:-1]] for h in g.interiors], z=[a, z1]))
        return out
    pumps = STRtree([r["geometry"].centroid for r in layer("place") if "gas_station" in str(r["taxonomy"]) + str(r["basic_category"])]); level = lambda x, y: float(ground[int(np.clip(y + OY - Y0, 0, H // 2 - 1)), int(np.clip(x + OX - X0, 0, W // 2 - 1))])
    told = shapely.union_all([Point(e["at"]) for f in sorted((ROOT / "cities" / CITY / "street").glob("*.json")) for e in json.loads(f.read_text())["buildings"]])      # described by hand for step 19: a house with walls, whatever the map calls it
    def opened(b, prisms, x, y):
        """Only a roof on posts, see canopies.py."""
        g = Polygon(prisms[0]["o"]).buffer(0); other = [q.buffer(0) for i in btree.query(g, "intersects") if B[i]["id"] != b["id"] and (q := Polygon(B[i]["prisms"][0]["o"])).buffer(0).intersection(g).area < .5 * g.area]
        avoid = shapely.union_all([*other, *(lanes[i].buffer(3.2, cap_style="flat") for i in ltree.query(g, "intersects"))]); fuel = g.area > 45 and len(pumps.query(g, "dwithin", 30)) > 0; return canopies.raised(b, prisms, level, avoid, fuel), fuel
    cars = [b for b in B if b.get("home") == "garage"]; GATE = {b["id"]: 97 + g for b, g in zip(cars, houses.gates([b["prisms"][0]["o"] for b in cars], [r["g"] for r in G["alleys"]], [r["g"] for r in G["streets"]])) if g is not None}
    def building(b):
        x, y = b["c"]; k = tkey(x, y); dome, tents, was = [], [], through[0]
        if k not in tiles: return None
        o = LM.get(b["id"]) or LM.get(b["name"] or "", {}); s, c, roof, known = looks.look(b, x, y, o, SEEN.get(b["id"]))
        foot = Polygon(b["prisms"][0]["o"])
        if not foot.is_valid: foot = foot.buffer(0)
        shop = len(shops.query(foot, "dwithin", 1.0)); floorh = {"house": 2.9, "condo": 2.95, "slab": 2.8, "brick": 3.7, "stucco": 3.0, "shed": 6.0, "stone": 3.8}.get(s, 3.75)
        flags = (1 if shop else 0) | (2 if len(major.query(foot, "dwithin", 16)) else 0) | (4 if b["sub"] == "residential" or b.get("home") not in (None, "park") or looks.silent_home(b, x, y) else 0) | known | (houses.age(b.get("year")) << 6 if s == "house" else 0)
        rec = dict(style=STYLES[s], rgb=hexrgb(c), roof=[max(v, 1) for v in hexrgb(roof)] if roof else [0, 0, 0], flags=flags, floorh=floorh, front=b["front"], base=b["base"], seed=int(b["id"][:4], 16), prisms=[], edges=[], wings=[], gable=None, id=b["id"], trim=GATE.get(b["id"], 96) if b.get("home") == "garage" and s == "house" else looks.trim(b, x, y, c) if s == "house" else 0)      # 96: a garage, and from 97 on the way its door looks
        over = seab.intersects(foot) and not b.get("pier")
        if o.get("dome"):
            j, i = int((y + OY - Y0) * 2), int((x + OX - X0) * 2); w = np.array(dsm[j - 90:j + 90, i - 90:i + 90]); m = np.argwhere(w > w.max() - 6); cy, cx = m.mean(0)
            dome.append([(i - 90 + cx) / 2 + LX, (j - 90 + cy) / 2 + LY, float(w.max()), float(b["front"])])
        if o.get("surface"):
            full = shapely.union_all([Polygon(p["o"]) for p in b["prisms"]]); full = max(shapely.get_parts(full), key=lambda g: g.area)
            rec["mesh"] = surface_mesh(full.simplify(.3), b["base"], b["front"], o.get("min_rise", 0)); rec["low"] = -2.5 if over else b["base"] - .5
        else:
            tent = o.get("tents"); prisms = b["prisms"]
            if tent:                                                    # the fabric replaces the flat levels under it
                tents.append({k: v for k, v in tent.items() if k != "_help"}); hull = shapely.MultiPoint([q for r in tent["ridges"] for q in (r[:2], r[2:])]).convex_hull.buffer(13, join_style="mitre"); cut = []
                for p in prisms:
                    if p["z"][1] <= tent["base"] + .3: cut.append(p); continue
                    for g in shapely.get_parts(Polygon(p["o"], p["i"]).buffer(0).difference(hull)):
                        if g.geom_type == "Polygon" and g.area > 40: g = g.simplify(.3); cut.append(dict(p, o=[list(q[:2]) for q in shapely.geometry.polygon.orient(g).exterior.coords[:-1]], i=[]))
                prisms = cut
            if "cap" in o: prisms = [dict(p, z=[p["z"][0], min(p["z"][1], o["cap"])]) for p in prisms if p["z"][0] < o["cap"]]
            prisms = [p for p in open_street(below_decks(prisms)) if p["z"][1] - p["z"][0] > .8 or p.get("wing")]
            if canopies.is_open(b, o) and len(prisms) <= 2 and not told.intersects(Polygon(b["prisms"][0]["o"])): free, fuel = opened(b, prisms, x, y)
            else: free = None
            prisms = free or stand(prisms, b["base"], lambda g: any(B[i]["id"] != b["id"] for i in btree.query(g, "dwithin", .6)))      # after the street has cut pieces off
            if free: rec.update(style=STYLES["shed"], trim=0, flags=known | 64 | 128 * fuel, **({} if o.get("color") else {"rgb": [104, 84, 62] if b.get("home") == "park" else [196, 198, 196], "roof": [96, 92, 84] if b.get("home") == "park" else [172, 174, 172]}))
            for n, p in enumerate(prisms):
                if len(p["o"]) < 3: continue
                z0, z1 = p["z"]
                if z0 <= b["base"] + .01: z0 = -2.5 if over else z0 - .6
                if (w := p.get("wing")) and w[1] > .3 and abs(z1 - w[3]) < .02 and abs(Polygon(p["o"], p["i"]).area - w[4]) < 1: rec["wings"].append((len(rec["prisms"]), w))      # not where a street or a bridge has cut it
                rec["prisms"].append((p["o"], p["i"], z0, z1)); rec["edges"].append((p.get("edge_at"), p.get("edge", parapets.UNKNOWN)))
            rec["gable"] = b.get("gable"); rec["hall"] = b.get("hall") if len(rec["prisms"]) == len(b["prisms"]) else None
        return k, None if o.get("model") else rec, [(Polygon(p["o"]), p["z"][1]) for p in b["prisms"]], dome, tents, known, through[0] - was      # a hand-made model in cities/<id>/models/ stands here instead
    for res in spread(building, B):
        if res is None: continue
        k, rec, hs, dm_, tn, known, th = res; heights += hs; dome += dm_; tents += tn; through[0] += th; seen[known >> 3 & 3] += 1; seen[4] += bool(known & 32)
        if rec: tiles[k]["b"].append(rec)
    print("copies of buildings left out", copies_, "cut round a building inside them", cut_)
    heights.sort(key=lambda t: t[1])

    # --- sky visibility (how much sky the ground sees), 2 m, 8-bit
    hb = np.maximum(burn([h[0] for h in heights], 2.0, [h[1] + 100 for h in heights]) - 100, -50)
    g2 = ndi.zoom(ground4, 2, order=1, grid_mode=True, mode="nearest"); hm = np.maximum(g2, hb); occ = np.zeros(g2.shape, np.float32); DIR = 16
    for a in np.arange(DIR) * 2 * math.pi / DIR + .1:
        best = np.zeros(g2.shape, np.float32)
        for d in (3, 6, 10, 15, 22, 32, 46, 66, 95, 140):
            s_ = ndi.shift(hm, (-math.sin(a) * d / 2, -math.cos(a) * d / 2), order=0, mode="nearest"); np.maximum(best, (s_ - g2 - 1) / d, out=best)
        occ += 1 / (1 + best ** 2)
    sky = ndi.gaussian_filter(np.where(hb > -40, np.nan_to_num(occ / DIR), occ / DIR), .7); 
    tr_ = P["trees"]; big = tr_[(tr_[:, 2] > 3) & (tr_[:, 3].astype(int) & 64 == 0)]; can = burn(shapely.buffer(shapely.points(big[:, 0], big[:, 1]), big[:, 4]), 2.0, big[:, 2])
    bt_ = np.where(hb > -40, np.clip(hb - g2, 0, 255), 0).astype(np.uint8); sky = np.round(np.clip(sky, 0, 1) * 42).astype(np.uint8)      # 43 steps are smooth enough
    # the change against the neighbours to the left and below; sky and treetops come at 4 m for the start, at 2 m in a file of its own that the game fetches once the ride can begin
    change = lambda a: np.diff(np.diff(a, axis=0, prepend=np.zeros((1, a.shape[1]), np.uint8)), axis=1, prepend=np.zeros((a.shape[0], 1), np.uint8))
    coarse = np.round(sky[: sky.shape[0] // 2 * 2, : sky.shape[1] // 2 * 2].reshape(sky.shape[0] // 2, 2, -1, 2).mean((1, 3))).astype(np.uint8)
    leaves = np.clip(can * 4, 0, 255).astype(np.uint8) // 8 * 8; rough = leaves[: sky.shape[0] // 2 * 2, : sky.shape[1] // 2 * 2].reshape(sky.shape[0] // 2, 2, -1, 2).max((1, 3))
    write("maps.bin", dict(sky=change(coarse), roof=bt_, tree=rough), dict(w=sky.shape[1], h=sky.shape[0], cell=2, treecell=4, open=dict(w=coarse.shape[1], cell=4, full=42)))
    write("sky.bin", dict(sky=change(sky), tree=leaves), dict(w=sky.shape[1], cell=2, full=42))

    # --- lines cut per tile
    boxes = {k: box(GX + k[0] * T, GY + k[1] * T, GX + k[0] * T + T, GY + k[1] * T + T) for k in tiles}
    def by_tile(geoms, tags=None):
        out = {k: [] for k in tiles}; tr = STRtree(geoms)
        for k, bx in boxes.items():
            for i in tr.query(bx, "intersects"):
                for l in shapely.get_parts(geoms[i].intersection(bx)):
                    if l.geom_type == "LineString" and l.length > .05: out[k].append((l, tags[i] if tags is not None else 0))
        return out
    wet = shapely.union_all([sea, G["lake"]]).buffer(.3); shapely.prepare(wet)
    kerb = [shapely.LineString(r.coords) for p in shapely.orient_polygons(shapely.get_parts(G["final"]["road"].union(G["flush"], grid_size=.01))) if p.geom_type == "Polygon" and not p.is_empty for r in [p.exterior, *p.interiors]]  # road is always on the left
    room = deck - drawn(water=True, name="ground4_low.npy"); same = terraces.runs((burn([spans.buffer(.5)], 1.0) > 0) & np.isfinite(room) & (np.abs(room) < .7), X0 - OX, Y0 - OY).buffer(.6).intersection(spans.buffer(.25))      # where a deck comes down to the land the road below it ends unseen: its curb would lie across the lanes and tracks that go on
    kerb = by_tile([q for l in kerb for q in (shapely.get_parts(l.difference(same)) if l.intersects(same) else [l]) if q.geom_type == "LineString" and q.length > .05])
    kerb = {k: [(l, t) for l, t in v if not wet.contains(l.interpolate(.5, normalized=True))] for k, v in kerb.items()}
    shore = promenade.behind(G["shore"], granite); slants = getattr(G["paving"], "slants", []); shore = by_tile(shore + slants, [0] * len(shore) + [2] * len(slants))
    for k in shore: shore[k] = list(promenade.sides(shore[k], G["sea"], rocks, front, outer_wall, G["final"]["sand"]))
    paint = list(tile_marks(G["marks"], tkey))
    marks = by_tile([g for _, g in paint], [k for k, _ in paint])
    del paint
    driven = shapely.union_all([p for p in shapely.get_parts(spans.difference(shapely.union_all([g for _, g in G["on_deck"]]))) if p.geom_type == "Polygon" and p.area > .01])      # tracks and sidewalks on a bridge have surfaces of their own
    rails = by_tile(G["rails"])
    def edges(poly): return [l for p in shapely.get_parts(poly) if p.geom_type == "Polygon" and not p.is_empty for l in [shapely.LineString(p.exterior.coords)] + [shapely.LineString(h.coords) for h in p.interiors]]
    green = shapely.union_all([shapely.make_valid(r["geometry"]) for r in layer("land_use") if r["class"] == "park" and r["geometry"].geom_type.endswith("Polygon")]); shapely.prepare(green)
    # a wall in a park is of stone, and where only lawn or shrubs lie on top of it, it ends there: a parapet belongs beside a walk,
    # not as a loose piece of a few metres in the lawn where a wall only touches one
    trod = shapely.union_all([G["final"][k].intersection(green) for k in ("path", "bike", "plaza", "paved", "sidewalk", "road")]).buffer(2.2); step_edge, step_kind = [], []
    for l in shapely.get_parts(shapely.line_merge(G["step_rim"])):
        if l.geom_type != "LineString" or l.length <= 1: continue
        rows = [(l, 2)] if not green.contains(l.interpolate(.5, normalized=True)) else [(q, k) for g, k in ((l.intersection(trod), 6), (l.difference(trod), 7)) for q in shapely.get_parts(shapely.line_merge(g) if g.geom_type == "MultiLineString" else g) if q.geom_type == "LineString" and q.length > .3]
        step_edge += [q for q, _ in rows]; step_kind += [7 if k == 6 and q.length < 8 < l.length else k for q, k in rows]
    tracks = shapely.union_all([r["g"].buffer(2) for r in G["decks"] if r["cls"] in ("subway", "light_rail", "standard_gauge")])      # no low wall across the track where a guideway passes under a street or into a building
    over, between, rail_edge = edge_of(spans, G["spans"]), brims.between_decks(np.where(burn([G["step"].buffer(1)], 1.0)[::2, ::2], 0, d2), G), [l for e in edges(G["rail_deck"]) for l in brims.parts(e.difference(tracks))]
    f_ = CACHE / "flights.json"; tops = [Point(*(f[3:5] if f[1] > f[2] else f[-2:])).buffer(1.5) for f in json.loads(f_.read_text()) if f[0]] if f_.exists() else []       # no parapet stands across the head of a stair that comes up from below the deck
    if tops or G["shared"] or not G["seam"].is_empty: tops = shapely.union_all([*tops, G["seam"].buffer(.25), *(l.buffer(.45) for l in G["shared"])]); over = [(q, foot) for l, foot in over for q in shapely.get_parts(l.difference(tops)) if q.length > .3]
    abut = abutments.lines(spans, deck, drawn(water=True, name="ground4_low.npy"), [r["g"] for k in ("streets", "alleys", "paths", "bikes") for r in G[k]], PASSAGES)
    trod_ = shapely.union_all([g for _, g in G["on_deck"]]).buffer(1.2); over = [(q, k) for l, foot in over for g, k in (((l, 4),) if foot else ((l.intersection(trod_), 11), (l.difference(trod_), 0))) for q in shapely.get_parts(shapely.line_merge(g) if g.geom_type == "MultiLineString" else g) if q.geom_type == "LineString" and q.length > .05]      # beside a sidewalk or a track the scan's laser goes through an open railing 1.1 m high, beside the lanes it meets a low wall
    # where a way comes on to the deck its edge is a piece of its own, marked with 64: there no curb goes on from the end of a railing (src/city/tile.worker.js), it would lie across the way
    onto = shapely.union_all([shapely.make_valid(G["final"][k]) for k in ("road", "bike", "sidewalk", "path", "alley") if k in G["final"]]).buffer(.3); shapely.prepare(onto)
    over = landings(over, onto)
    ways = ROOT / "cities" / CITY / "models/gangways.json"          # the railing of a quay is open where a gangway goes down to the docks, and where a pier begins
    if ways.exists():
        walks = overhead.Decks()
        over = planks.at_gangways(over, json.loads(ways.read_text())["ways"],
                                  lambda x, y: deck[int(y - LY), int(x - LX)],
                                  lambda x, y: walks.height(np.array([x]), np.array([y]))[0])
        print("deck edges opened for gangways", sum(bool(k & 128) for _, k in over))
        del walks
    if G["rifts"]: near_ = shapely.union_all([l.buffer(1.8) for l in G["rifts"]]); between, abut = ([q for l in ls for q in brims.parts(l.difference(near_))] for ls in (between, abut))      # along a slit each deck has its wall already
    dedge = by_tile([l for l, _ in over] + G["shared"] + between + rail_edge + step_edge + abut + getattr(G["paving"], "walls", []) + [l for _, l in G["dividers"]], [k for _, k in over] + [10] * len(G["shared"]) + [0] * len(between) + [1] * len(rail_edge) + step_kind + [3] * len(abut) + [5] * len(getattr(G["paving"], "walls", [])) + [k for k, _ in G["dividers"]])      # 2: a terrace, whose wall goes down to the ground, 3: the wall below the end of a bridge, 4: a footbridge with a railing of its own, 5: a seat wall behind a quay, 6: a terrace in a park, whose wall is of stone, 7: the same without a parapet, 8 and 9: what stands on a bridge (decking.py), 10: the wall that two decks at different heights share, 11: the open railing beside a sidewalk or a track on a bridge
    # by the ground as the game draws it, with the bed of the sea: `level` is the bare scan, where the water below a dock reads as high as the quay beside it, and 14 real docks once went that way
    bed = drawn(water=True, name="ground4_low.npy"); all_ = shapely.get_parts(G["pier"]); stay = planks.afloat(G["pier"], lambda x, y: float(bed[int(np.clip(y + OY - Y0, 0, bed.shape[0] - 1)), int(np.clip(x + OX - X0, 0, bed.shape[1] - 1))]))
    print("docks", len(stay), "left out, because they would lie in the ground", [tuple(round(c) for c in q.representative_point().coords[0]) for q in all_ if not any(q is s for s in stay) and not any(q.equals(s) for s in stay)], flush=True)
    if len(stay) < len(all_) * .97: raise SystemExit("too many docks would go: look at the heights before you go on")
    G["pier"] = shapely.union_all(stay); pedge = by_tile(edges(shapely.MultiPolygon(planks.wound(G["pier"]))))      # the water is always on the right
    def flat(poly, k, cell):
        """Cut a polygon on a grid and triangulate. Returns tile-local cm vertices and indices."""
        bx = boxes[k]; q = poly.intersection(bx); V, I, n = [], [], 0
        if q.is_empty: return np.zeros((0, 2), np.uint16), np.zeros((0, 3), np.uint32)
        x0, y0, *_ = bx.bounds; c = np.array([box(x0 + i * cell, y0 + j * cell, x0 + i * cell + cell, y0 + j * cell + cell) for i in range(int(T // cell)) for j in range(int(T // cell))])
        shapely.prepare(q)
        for r in shapely.get_parts(shapely.intersection(c[shapely.intersects(q, c)], q)):
            for p in shapely.get_parts(r):
                if p.geom_type != "Polygon" or p.area < .01: continue
                r_ = [np.asarray(p.exterior.coords)[:-1, :2]] + [np.asarray(h.coords)[:-1, :2] for h in p.interiors]; v = np.vstack(r_); t = earcut.triangulate_float64(v, np.cumsum([len(a) for a in r_]).astype(np.uint32)).reshape(-1, 3)
                a, b_, c_ = v[t[:, 0]], v[t[:, 1]], v[t[:, 2]]; cr = (b_[:, 0] - a[:, 0]) * (c_[:, 1] - a[:, 1]) - (b_[:, 1] - a[:, 1]) * (c_[:, 0] - a[:, 0])
                V.append(v); I.append(np.where((cr < 0)[:, None], t[:, ::-1], t) + n); n += len(v)
        if not V: return np.zeros((0, 2), np.uint16), np.zeros((0, 3), np.uint32)
        u, inv = np.unique(np.round((np.vstack(V) - [x0, y0]) * 100).astype(np.int32), axis=0, return_inverse=True)
        return u.astype(np.uint16), inv.reshape(-1)[np.vstack(I)].astype(np.uint32)

    # direction of the nearest street per 8 m cell, so paving lines up with kerbs
    ground_ = [r["g"] for r in G["streets"]]; st_ = STRtree(ground_); cx, cy = np.meshgrid(LX + 4 + 8 * np.arange(int((X1 - X0) // 8)), LY + 4 + 8 * np.arange(int((Y1 - Y0) // 8)))
    pt = shapely.points(cx.ravel(), cy.ravel()); ni = st_.nearest(pt); sg = np.array([r["g"] for r in G["streets"]], object)[ni]; above = [r["g"] for r in G["decks"] if "hw" in r]
    if above: up_, far_ = STRtree(above).query_nearest(pt, return_distance=True, all_matches=False); on_ = far_ < 14; on_[on_] = shapely.dwithin(pt[up_[0][on_]], spans, 1); sg[up_[0][on_]] = np.array(above, object)[up_[1][on_]]      # on a bridge they follow the bridge
    ds_ = shapely.line_locate_point(sg, pt)
    a_, b2 = shapely.get_coordinates(shapely.line_interpolate_point(sg, np.maximum(ds_ - 3, 0))), shapely.get_coordinates(shapely.line_interpolate_point(sg, ds_ + 3))
    dirs = np.round((np.arctan2(b2[:, 1] - a_[:, 1], b2[:, 0] - a_[:, 0]) % (math.pi / 2)) / (math.pi / 2) * 255).astype(np.uint8).reshape(cx.shape)
    # snap to the city's main street directions, so paving stays straight across a whole district
    hist = ndi.uniform_filter1d(np.bincount(dirs.ravel(), minlength=256).astype(float), 5, mode="wrap"); main = [i for i in range(256) if hist[i] == hist[np.arange(i - 8, i + 9) % 256].max() and hist[i] > dirs.size * .004]
    gap = np.abs((dirs[..., None].astype(int) - np.array(main) + 128) % 256 - 128); best = np.argmin(gap, -1); dirs = np.where(gap.min(-1) < 14, np.array(main)[best], np.round(dirs / 16.) * 16 % 256).astype(np.uint8); print("main street directions", [round(m / 255 * 90) for m in main])
    laid_ = G["paving"].angles(cx, cy); dirs = np.where(np.isnan(laid_), dirs // 2, np.round(np.nan_to_num(laid_) % math.pi / math.pi * 255)).astype(np.uint8)      # stored as 0..255 = 0..180 degrees; along a quay the paving follows the water

    rows = lambda a, k: a[(a[:, 0] >= GX + k[0] * T) & (a[:, 0] < GX + k[0] * T + T) & (a[:, 1] >= GY + k[1] * T) & (a[:, 1] < GY + k[1] * T + T)]
    wharves = ways.with_name("wharves.json")
    piers = json.loads(wharves.read_text()) if wharves.exists() else {}
    if ways.exists():
        q = np.flatnonzero((P["props"][:, 0] >= 16) & (P["props"][:, 0] <= 21)); dry = lambda x, y: np.nan if sea.contains(Point(x, y)) else level(x, y)
        go = planks.in_the_way(P["props"][q][:, 1:4], json.loads(ways.read_text())["ways"], piers.get("wharves", []), dry); print("railings across a pier or a gangway, moved aside", int((np.abs(go) > 0).sum()), "left out", int(np.isnan(go).sum()))
        P["props"][q, 1] -= np.sin(P["props"][q, 3]) * np.nan_to_num(go); P["props"][q, 2] += np.cos(P["props"][q, 3]) * np.nan_to_num(go); P["props"] = np.delete(P["props"], q[np.isnan(go)], 0)
    for x, y, r in LM.get("_models", {}).get("clear", []): P["props"] = P["props"][np.hypot(P["props"][:, 1] - x, P["props"][:, 2] - y) > r]
    P["props"] = promenade.clear_blocks(P["props"], granite)
    hide = [shapely.Polygon(q) for q in LM.get("_models", {}).get("no_trees", [])]
    stay = shapely.union_all([shapely.Polygon(q) for q in LM.get("_models", {}).get("keep_trees", [])])
    laid = CACHE / "built.json"                          # ground that a model lays itself comes with its own trees and furniture
    if laid.exists(): own = shapely.union_all([shapely.Polygon(q) for q in json.loads(laid.read_text())], grid_size=.01).buffer(.3); hide.append(own); shapely.prepare(own); x, y = P["props"][:, 1:3].T; P["props"] = P["props"][~shapely.contains_xy(own, x, y) | ((P["props"][:, 0] == 8) & shapely.contains_xy(stay, x, y))]      # a mapped lamp that stands among the kept trees stays with them
    land = lambda x, y: ground[np.clip((y - LY).astype(int), 0, H // 2 - 1), np.clip((x - LX).astype(int), 0, W // 2 - 1)]; strip = lambda x, y: overhead.at(fore, x, y).astype(int)
    P["props"] = brims.open_descents(P["props"], down)
    P["props"], tops = overhead.things(P["props"], land, lambda x, y: np.where((strip(x, y) > 0) & (strip(x, y) & UNDER == 0), (strip(x, y) & 1023) / 100 - 1, land(x, y)), G["sea"])
    if hide: P["trees"] = P["trees"][[stay.contains(Point(t[0], t[1])) or not any(h.contains(Point(t[0], t[1])) for h in hide) for t in P["trees"]]]
    if laid.exists() and len(P["trees"]): t = P["trees"]; bare = shapely.contains_xy(own, t[:, 0], t[:, 1]) & ((t[:, 3].astype(int) & 64) > 0); t[bare, 3] -= 64; print("trees in an opening of a model's ground that were left out as crowded, and are shown:", int(bare.sum()))
    shapely.prepare(G["step"]); on = lambda a: shapely.contains_xy(G["step"], a[:, 0], a[:, 1])      # the ground lies lower under a terrace:
    P["cars"] = P["cars"][~on(P["cars"])]; P["trees"][on(P["trees"]), 3] += 32                      # no car stands there, and a tree has its foot on the terrace (32)
    # A timber quay follows the paving. Its guard stands on that same paving
    # in the game, not at the height of the previous map used for walks.json.
    for i in piers.get("follows", []):
        quay = shapely.Polygon(piers["wharves"][i][1]).buffer(.1)      # as close as Decks.height
        tops = tops[~shapely.contains_xy(quay, tops[:, 0], tops[:, 1])]
    tops = tops.tolist()      # cutting a raised rail can leave two pieces at the same height
    ptile = planks.rail_spans(P["props"], json.loads(ways.read_text())["ways"] if ways.exists() else [], tops)
    tops = np.asarray(tops).reshape(-1, 3)
    full = {tkey(t[0] + 1, t[1] + 1): t for t in G["tiles"]}; index = []
    walls = getattr(G["paving"], "walls", [])
    ground_mesh = import_module("05_ground")
    walks = ground_mesh.parking_walks(G["paving"], P["props"])
    unused = ground_mesh.empty_pads(G["benches"], P["props"], G["final"], G.get("pads", Polygon()))
    if walls: wall_scan = ground_mesh.quay_scan(walls, P["trees"])
    def tile(k):
        t = tiles[k]; x0, y0 = GX + k[0] * T, GY + k[1] * T; A, meta = {}, dict(x=x0, y=y0)
        loc = lambda p: np.round((np.asarray(p, float) - [x0, y0]) * 50).astype(np.int16)          # 2 cm units
        _, _, cells, tris = full[k]
        if not lowered.is_empty: cells, tris = brims.restore(x0, y0, cells, tris, lowered, G["final"], ground_mesh)
        cells, tris = ground_mesh.repave(x0, y0, cells, tris, walks); tris = thin(tris); A["cells"] = cells
        if unused: tris = ground_mesh.restore_pads(x0, y0, tris, unused)
        if walls: tris = ground_mesh.quay_banks(x0, y0, tris, walls, wall_scan)
        tris = promenade.off_rocks(x0, y0, cells, tris, rocks)
        ck = dirs[int(y0 - LY) // 8:int(y0 - LY) // 8 + T // 8, int(x0 - LX) // 8:int(x0 - LX) // 8 + T // 8]; A["cang"] = ck
        A["gmat"] = np.array([m for m in tris], np.uint8); A["gnv"] = np.array([len(v) for v, _ in tris.values()], np.uint32); A["gni"] = np.array([i.size for _, i in tris.values()], np.uint32)
        A["gv"] = np.concatenate([v.reshape(-1) for v, _ in tris.values()]) if tris else np.zeros(0, np.uint16)
        A["gi"] = np.concatenate([i.reshape(-1).astype(np.uint32) for _, i in tris.values()]) if tris else np.zeros(0, np.uint32)
        if len(A["gi"]) and A["gi"].max() < 65536: A["gi"] = A["gi"].astype(np.uint16)
        for nm, src in (("kerb", kerb), ("shore", shore), ("mark", marks), ("rail", rails), ("dedge", dedge), ("pedge", pedge)):
            ls = src[k]; A[nm + "n"] = np.array([len(l.coords) for l, _ in ls], np.uint16); A[nm] = np.concatenate([loc(np.asarray(l.coords)[:, :2]).reshape(-1) for l, _ in ls]) if ls else np.zeros(0, np.int16)
            A[nm + "k"] = np.array([g for _, g in ls], np.uint8)
        for nm, poly, cell in (("deck", driven, 4), ("rdeck", G["rail_deck"], 4), ("pier", G["pier"], 20)):
            v, i = flat(poly, k, cell); A[nm + "v"] = v.reshape(-1); A[nm + "i"] = i.reshape(-1)
        ps = [(m, *flat(g, k, 4)) for m, g in G["paved"].get((x0, y0), [])] + [(128 | m, *q) for m, g in G["on_deck"] if len((q := flat(g, k, 4))[1])]; A["tmat"] = np.array([m for m, *_ in ps], np.uint8); A["tnv"] = np.array([len(v) for _, v, _ in ps], np.uint32); A["tni"] = np.array([i.size for *_, i in ps], np.uint32)      # what lies on the terraces, and with 128 on bridges
        A["tv"] = np.concatenate([v.reshape(-1) for _, v, _ in ps] or [np.zeros(0, np.uint16)]); A["ti"] = np.concatenate([i.reshape(-1) for *_, i in ps] or [np.zeros(0, np.uint32)])
        # buildings: b* per building, p* per prism, rings as tile-local 2 cm units
        bs = t["b"]; zc = lambda z: int(np.clip(round((z + 20) * 100), 0, 65535))
        A["bstyle"] = np.array([b["style"] for b in bs], np.uint8); A["brgb"] = np.array([b["rgb"] + b["roof"] for b in bs], np.uint8).reshape(-1); A["bflag"] = np.array([b["flags"] for b in bs], np.uint8)
        if any(b["trim"] for b in bs): A["btrim"] = np.array([b["trim"] for b in bs], np.uint8)
        A["bz"] = np.array([[zc(b["front"]), zc(b["base"]), round(b["floorh"] * 100), b["seed"]] for b in bs], np.uint16).reshape(-1)
        pb, pz, pr, rn, xy, gb, hl = [], [], [], [], [], [], []
        for n, b in enumerate(bs):
            if not (b["gable"] or b.get("wings") or b.get("hall") or b.get("mesh")): b["prisms"] = upright(b["front"], b["prisms"])
            for o, inn, z0, z1 in b["prisms"]:
                pb.append(n); pz += [zc(z0), zc(z1)]; pr.append(1 + len(inn))
                for r in [o] + inn: rn.append(len(r)); xy.append(loc(r).reshape(-1))
            if b["gable"] and b["prisms"]: gb += [len(pb) - 1, b["gable"][0], b["gable"][1]]
            for part, w in b.get("wings", ()): hl += [len(pb) - len(b["prisms"]) + part, *w[:2], len(w[2]), *(v for q in w[2] for v in q)]
            if b.get("hall"): hl += [len(pb) - 1, *b["hall"][:2], len(b["hall"][2]), *(v for q in b["hall"][2] for v in q)]
        A.update(pb=np.array(pb, np.uint16), pz=np.array(pz, np.uint16), pr=np.array(pr, np.uint8), pe=parapets.packed(bs, pb), rn=np.array(rn, np.uint16), xy=np.concatenate(xy) if xy else np.zeros(0, np.int16), gable=np.array(gb, np.float32), hall=np.array(hl, np.float32))
        ms = [(n, b) for n, b in enumerate(bs) if b.get("mesh")]
        A["mb"] = np.array([[n, len(b["mesh"]["v"]), b["mesh"]["i"].size, len(b["mesh"]["ring"]), round((b["low"] + 20) * 100)] for n, b in ms], np.uint32).reshape(-1)
        A["mv"] = np.concatenate([(b["mesh"]["v"] - [x0, y0, 0]).astype(np.float32).reshape(-1) for _, b in ms]) if ms else np.zeros(0, np.float32)
        A["mi"] = np.concatenate([b["mesh"]["i"].astype(np.uint32).reshape(-1) for _, b in ms]) if ms else np.zeros(0, np.uint32)
        A["mr"] = np.concatenate([(b["mesh"]["ring"] - [x0, y0, 0]).astype(np.float32).reshape(-1) for _, b in ms]) if ms else np.zeros(0, np.float32)
        tr = natural(rows(P["trees"], k)); A["txy"] = loc(tr[:, :2]).reshape(-1); A["th"] = np.round(tr[:, 2] * 10).astype(np.uint16); A["tr"] = np.round(tr[:, 4] * 20).astype(np.uint8); kinds = tr[:, 3].astype(int); A["tk"] = (kinds & 255).astype(np.uint8); A["ts"] = (kinds >> 8).astype(np.uint8)
        pp = rows(ptile, k); A["oxy"] = loc(pp[:, :2]).reshape(-1); A["ok"] = pp[:, 2].astype(np.uint8); A["oa"] = np.round((pp[:, 3] % (2 * math.pi)) / (2 * math.pi) * 65535).astype(np.uint16)
        planks.rail_sizes(pp, meta)
        up = tops[(tops[:, 0] >= x0) & (tops[:, 0] < x0 + T) & (tops[:, 1] >= y0) & (tops[:, 1] < y0 + T)]
        if len(up): meta["tops"] = [[int(a), int(b), round(float(z), 2)] for (a, b), z in zip(loc(up[:, :2]), up[:, 2])]      # railings that stand on a walkway: place as in oxy, height
        cc = rows(P["cars"], k); A["cxy"] = loc(cc[:, :2]).reshape(-1); A["ca"] = np.round((cc[:, 2] % (2 * math.pi)) / (2 * math.pi) * 65535).astype(np.uint16); A["cs"] = (cc[:, 3].astype(np.int64) % 65536).astype(np.uint16)
        f_ = np.asarray(fore[int(y0 - LY):int(y0 - LY) + T + 1, int(x0 - LX):int(x0 - LX) + T + 1]); A["fore"] = np.diff(f_.astype(np.int32), axis=1, prepend=0).astype(np.int16) if f_.any() else np.zeros(0, np.int16)
        f_ = np.asarray(crag[int(y0 - LY):int(y0 - LY) + T + 1, int(x0 - LX):int(x0 - LX) + T + 1]); A["crag"] = np.diff(f_.astype(np.int32), axis=1, prepend=0).astype(np.int32).astype(np.uint16).astype(np.int16) if f_.any() else np.zeros(0, np.int16)
        meta["fans"] = [[round(x - x0, 2), round(y - y0, 2)] for x, y in G["paving"].fans if x0 - 4 < x < x0 + T + 4 and y0 - 4 < y < y0 + T + 4]
        meta["signs"] = [[round(s["x"] - x0, 2), round(s["y"] - y0, 2), s["a"], s["f"]] for s in P["signs"] if tkey(s["x"], s["y"]) == k]
        below = [[round(x - x0, 1), round(y - y0, 1), z] for x, y, z in PASSAGES if x0 - 14 < x < x0 + T + 14 and y0 - 14 < y < y0 + T + 14]
        if below: meta["below"] = below                 # where people pass below a bridge, and the height of the floor there
        name = f"tiles/{k[0]}_{k[1]}.bin"; write(name, A, meta); return [k[0], k[1], len(bs), len(tr)], name, SIZES[name]
    for row, name, size in spread(tile, list(tiles), 2): index.append(row); SIZES[name] = size

    # --- streets: names for the display and lanes and directions for traffic
    names, cls, recs, pts = {}, {}, [], []
    for r in G["streets"] + [d for d in G["decks"] if d["cls"] in ("trunk", "primary", "secondary", "tertiary", "residential", "unclassified")]:
        c = np.asarray(r["g"].simplify(.15).coords)[:, :2]; lanes = r["nf"] + r["nb"] + r["nc"]
        recs += [names.setdefault(r["name"] or "", len(names)), cls.setdefault(r["cls"], len(cls)), round((r["w"] + r["wl"]) * 50), int(bool(r["ow"])) | (2 if "z" in r else 0) | (4 if r.get("link") else 0), lanes, len(c)]; pts.append(np.round(c * 5).astype(np.int16).reshape(-1))
    n_st = len(recs) // 6
    ways = [np.round(np.asarray(r["g"].simplify(.4).coords)[:, :2] * 5).astype(np.int16) for r in G["bikes"] + G["paths"] if r["g"].length > 12]
    write("streets.bin", dict(rec=np.array(recs, np.uint16), pts=np.concatenate(pts), wn=np.array([len(w) for w in ways], np.uint16), wpts=np.concatenate([w.reshape(-1) for w in ways])), dict(names=list(names), classes=list(cls), unit=.2))

    # --- the road and sidewalk network that traffic and pedestrians follow
    N = pickle.load(open(CACHE / "network.pkl", "rb"))
    write("network.bin", network_arrays(N), dict(unit=.2))

    # --- water, for the map and for lakes
    scan = CACHE / "dsm_raw.npy"; lakes = ponds.lakes(ponds.outlines(G["lakes"], sea, box(LX, LY, X1 - OX, Y1 - OY), built()), ponds.grid(drawn(0, 1, name="ground4_low.npy"), LX, LY), np.load(scan, mmap_mode="r") if scan.exists() else None, (LX, LY), CFG["sea_level"], ponds.green(G["final"])); print(ponds.report(lakes))
    # --- far scenery
    F = np.load(CACHE / "far.npz"); fb = np.load(CACHE / "far_b.npy"); d = np.hypot(np.maximum(np.abs(fb[:, 0] - (LX + X1 - OX) / 2) - (X1 - X0) / 2, 0), np.maximum(np.abs(fb[:, 1] - (LY + Y1 - OY) / 2) - (Y1 - Y0) / 2, 0)); ar = fb[:, 2] * fb[:, 3]
    fb = fb[((d < 2200) & (ar > 70)) | (fb[:, 5] > 18) | (ar > 1200)]; print("far buildings kept", len(fb))
    fz = np.clip(np.round((F["z"] + 300) * 10), 0, 65535).astype(np.int32)
    write("far.bin", dict(z=np.diff(fz, axis=1, prepend=0).astype(np.int16), xy=np.round(fb[:, :2]).astype(np.int16).reshape(-1), size=np.round(np.clip(fb[:, 2:4], 0, 300)).astype(np.uint16).reshape(-1), a=np.round((fb[:, 4] % math.pi) / math.pi * 255).astype(np.uint8), h=np.round(np.clip(fb[:, 5], 3, 250)).astype(np.uint8), g=np.round(np.clip(fb[:, 6], 0, 6000)).astype(np.uint16)), dict(n=F["z"].shape[0], step=int(F["step"]), half=int(F["half"])))
    sm = sea.simplify(3)
    man = dict(format=1, id=CFG["id"], name=CFG["name"], where=CFG["where"], seasons=CFG.get("seasons", {}), **({"warmLamps": CFG["warm_lamps"]} if "warm_lamps" in CFG else {}), **({"ceiling": CFG["ceiling"]} if "ceiling" in CFG else {}), crs=CFG["crs"], origin=CFG["origin"], units="metres, x east, y north, z up", extent=[LX, LY, X1 - OX, Y1 - OY], grid=[GX, GY], tile=T, tiles=index, rock=[r[:2] for r in index if crag[int(GY + r[1] * T - LY):int(GY + r[1] * T - LY) + T + 1, int(GX + r[0] * T - LX):int(GX + r[0] * T - LX) + T + 1].any()], seaLevel=.35, quays=P["walks"], ownDecks=[np.round(shapely.Polygon(q).convex_hull.buffer(1).exterior.coords, 1).tolist() for q in [*LM.get("_models", {}).get("own_decks", []), *LM.get("_models", {}).get("own_edges", [])]], models=LM.get("_models", {}).get("files", []), boats=[round(float(v), 2) for b in P["boats"] for v in b], domes=[[round(v, 2) for v in q] for q in dome], tents=tents, known=dict(guessed=seen[0], material=seen[1], colour=seen[2], hand=seen[3], roof=seen[4]), lakes=lakes,
               water=[np.round(np.asarray(p.exterior.coords)[:, :2]).astype(int).reshape(-1).tolist() for p in shapely.get_parts(sm) if p.area > 3000], land=[np.round(np.asarray(h.coords)[:, :2]).astype(int).reshape(-1).tolist() for p in shapely.get_parts(sm) for h in p.interiors if Polygon(h).area > 200],
               parks=[np.round(np.asarray(p.exterior.coords)[:, :2]).astype(int).reshape(-1).tolist() for p in shapely.get_parts(shapely.union_all([G["final"]["forest"], G["final"]["grass"], G["final"]["turf"]]).buffer(2).buffer(-2).simplify(8)) if p.area > 8000],
               sources=json.loads((ROOT / "cities" / CITY / "sources.json").read_text()), **PL)
    (OUT / "city.json").write_text(json.dumps(man, separators=(",", ":"), ensure_ascii=False)); SIZES["city.json"] = (OUT / "city.json").stat().st_size
    for f in ("across.bin", "mountains.bin", "sites.json"):               # by steps of their own: land outside the map, building sites
        if (DONE / f).exists(): shutil.copy2(DONE / f, OUT / f)
    posts.main(OUT, CITY)                                   # the columns below bridges
    shutil.rmtree(DONE, ignore_errors=True); OUT.rename(DONE)
    print({k: round(v / 1e3) for k, v in SIZES.items() if "tiles" not in k}, "tiles MB", round(sum(v for k, v in SIZES.items() if "tiles" in k) / 1e6, 2), "largest", max(v for k, v in SIZES.items() if "tiles" in k)); print("domes", dome, "streets", n_st, "lakes", [(l["z"], len(l["p"])) for l in lakes][:8])
