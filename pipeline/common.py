# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Shared helpers for the data pipeline. Units are metres everywhere."""
import json, os, sys
from pathlib import Path
import numpy as np
from shapely.ops import substring

ROOT = Path(__file__).resolve().parent.parent
CITY = os.environ.get("CITY", "vancouver")
CFG = json.loads((ROOT / "cities" / CITY / "city.json").read_text())
CACHE = ROOT / ".cache" / CITY
OUT = ROOT / "public" / "data" / CITY
CACHE.mkdir(parents=True, exist_ok=True)
OUT.mkdir(parents=True, exist_ok=True)

X0, Y0, X1, Y1 = CFG["extent"]
OX, OY = CFG["origin"]
_off = [(v - CFG.get("grid", CFG["extent"])[i % 2]) % 400 for i, v in enumerate(CFG["extent"])]
if any(_off): raise SystemExit(f"cities/{CITY}/city.json: every side of `extent` has to lie on the tile lines, 400 m apart, counted from `grid`. They are off by {_off} m, and the ground would be missing in places.")
RES = 0.5                                   # raster cell size
W, H = int((X1 - X0) / RES), int((Y1 - Y0) / RES)


def layer(name):
    """Overture layer as a list of dicts, geometry projected to local metres
    (x east, y north, relative to the city origin)."""
    import pyarrow.parquet as pq, shapely
    from pyproj import Transformer
    tr = Transformer.from_crs("EPSG:4326", CFG["crs"], always_xy=True)
    rows = pq.read_table(CACHE / "ov" / f"{name}.parquet").to_pylist()
    geoms = shapely.from_wkb([r["geometry"] for r in rows])

    def proj(c):
        x, y = tr.transform(c[:, 0], c[:, 1])
        return np.column_stack([np.asarray(x) - OX, np.asarray(y) - OY])
    geoms = shapely.transform(geoms, proj)
    for r, g in zip(rows, geoms):
        r["geometry"] = g
    if name == "water":                                   # quays that the map shows as water, outlined from the laser scan
        from shapely import Polygon
        file = ROOT / "cities" / CITY / "paving.json"
        extra = shapely.union_all([Polygon(q["outline"]) for q in json.loads(file.read_text()).get("land", [])]) if file.exists() else Polygon()
        from shore import land, offshore, stone            # the mapped shoreline cuts across the seawall path in places: the path is on land
        seg = layer("segment"); extra = extra.union(land(seg))
        file = ROOT / "cities" / CITY / "slopes.json"      # and where the walk ends at the top of a slope of stones, the slope belongs to the shore (setback.py)
        slope = shapely.union_all([shapely.make_valid(Polygon(q["outline"])) for q in json.loads(file.read_text())["slopes"]]) if file.exists() else Polygon()
        for r in rows:
            if r["class"] != "ocean": continue
            sea = shapely.make_valid(r["geometry"])
            tips = offshore(sea, stone(), [s["geometry"] for s in seg])
            if not (extra.is_empty and slope.is_empty and tips.is_empty):
                r["geometry"] = sea.union(slope.union(tips)).difference(extra)
    if name == "segment":
        file = ROOT / "cities" / CITY / "walks.json"
        if file.exists(): align_paths(rows, json.loads(file.read_text()).get("alignments", []))
        underpasses(rows)
    if name == "water":                                   # the shore beside the seawall, corrected by the scan: groynes, the beach in front of the wall, steps down to it
        from shore import lower, sheet
        ocean = [r for r in rows if r["class"] == "ocean"]; more = lower(shapely.union_all([shapely.make_valid(r["geometry"]) for r in ocean]), layer("segment")) if ocean else shapely.Polygon()
        for r in ocean:
            if r["geometry"].dwithin(more, .01): r["geometry"] = shapely.make_valid(r["geometry"]).union(more.intersection(shapely.box(*r["geometry"].bounds).buffer(40)))
            r["geometry"] = sheet(r["geometry"])
    return rows


def align_paths(rows, notes):
    """Replace only an unchanged chain of vertices, before looking for bridge openings. A segment can include
    several ways. Keep its junctions, bridge limits and surface changes at the same distances outside the bend."""
    import shapely
    fixes = {q["segment"]: q for q in notes}
    if not fixes: return
    for r in rows:
        q = fixes.get(r["id"])
        if q is None: continue
        line = r["geometry"]; p = list(line.coords); n = len(q["from"])
        for i in range(len(p) - n + 1):
            if not np.allclose(p[i:i + n], q["from"], rtol=0, atol=.01): continue
            j = i + n - 1
            new = shapely.LineString([*p[:i + 1], *q["via"], *p[j:]])
            a, b = (line.project(shapely.Point(p[k])) for k in (i, j))
            delta = new.length - line.length
            def fraction(t):
                d = t * line.length
                return (d + delta * min(1, max(0, (d - a) / (b - a)))) / new.length
            for c in r.get("connectors") or []: c["at"] = fraction(c["at"])
            for items in r.values():
                if not isinstance(items, list): continue
                for item in items:
                    if isinstance(item, dict) and item.get("between"): item["between"] = [fraction(t) for t in item["between"]]
            r["geometry"] = new
            if "passage" in q: r["passage"] = q["passage"]
            break


def sample(r, x, y, order=1):
    """Bilinear sample of a RES raster (row 0 = south) at local coordinates."""
    from scipy.ndimage import map_coordinates
    c = (np.asarray(x, float) + OX - X0) / RES - .5
    w = (np.asarray(y, float) + OY - Y0) / RES - .5
    return map_coordinates(r, [w, c], order=order, mode="nearest")


def grid_weights(f, n):
    """Land.grid in src/city/land.js. At f in cell units, mix samples i-1, i, i+1.
    Keep the slope of the last two samples to each edge, even when both axes run out at a corner."""
    def weight(t): return np.where(t > 1, np.minimum(t - .5, 1.5), np.maximum(t, 0) ** 2 / 2)
    i = np.clip(f.astype(int), 1, n - 2); u = f - i
    left, right = weight(1 - u), weight(u)
    return i, (left, 1 - left - right, right)


def drawn(at=.5, more=0, water=False, name="ground4.npy", heights=None, cell=4):
    """The ground as the game draws it (Terrain.ground in src/city/terrain.js) from the 4 m heights, once per metre: at
    cell centres (.5), or at whole metres with one row and column more (0, 1). What has to meet the land without a step
    is measured against this, not against the finer model it was made from. The land's own height carries on past the shore
    (Terrain.level); with `water` the sea has its bed there, as for whoever stands in it (Terrain.ground)."""
    from scipy.sparse import csr_matrix
    q = np.load(CACHE / name) if heights is None else heights
    def weights(n):
        k = np.arange(n * cell + more); i, share = grid_weights((k + at) / cell, n)
        return csr_matrix((np.concatenate(share), (np.tile(k, 3), np.concatenate([i - 1, i, i + 1]))), (len(k), n), dtype=np.float32)
    z = (weights(q.shape[1]) @ (weights(q.shape[0]) @ q).T).T.astype(np.float32)
    return np.where(np.load(CACHE / "sea.npy"), np.minimum(z, CFG["sea_level"] - 1), z) if water else z


def firm(reach=0):
    """ground.npy with the seabed from `reach` metres past the shore on. In the file the land carries on past the shore at its own
    level, for the drawing. Whoever asks what a bridge stands over has to see the water, or its first metres count as a path on land."""
    from scipy.ndimage import distance_transform_edt
    z = np.load(CACHE / "ground.npy"); sea = np.load(CACHE / "sea.npy")
    if reach: sea = distance_transform_edt(sea) > reach
    z[sea] = np.minimum(z[sea], CFG["sea_level"] - 1); return z


def flagged(s, flag, key="road_flags"):
    iv = []
    for f in s[key] or []:
        if flag in (f["values"] or []): iv.append(f["between"] or [0, 1])
    return iv


def models_noted():
    """Stops a build whose outlines of the landmark models are older than the models: once a new garden got the mapped soil drawn through it.
    tools/built.mjs leaves the sum of the models it has read."""
    import hashlib; folder, f = ROOT / "cities" / CITY / "models", CACHE / "built.sum"; h = hashlib.sha256()
    for p in sorted(folder.rglob("*.js"), key=lambda p: p.relative_to(folder).as_posix()): h.update(p.relative_to(folder).as_posix().encode()); h.update(p.read_bytes())
    if (CACHE / "built.json").exists() and (not f.exists() or f.read_text() != h.hexdigest()): raise SystemExit(f"The landmark models have changed since their outlines were listed. Run: node tools/built.mjs {CITY}")


def built():
    """Ground that landmark models lay themselves. tools/built.mjs writes the outlines."""
    from shapely import Polygon
    import shapely; f = CACHE / "built.json"
    if not f.exists(): return Polygon()
    models_noted(); p = shapely.set_precision(shapely.make_valid([Polygon(p) for p in json.loads(f.read_text())]), .01)      # an outline that crosses itself or has no width must not stop the build
    return shapely.union_all(p, grid_size=.01).buffer(.02).buffer(-.03)


def solids():
    """What landmark models fill from the ground up, a little widened: no tree of the map or the scan stands there. tools/built.mjs writes the outlines."""
    from shapely import Polygon
    import shapely; f = CACHE / "solids.json"
    if not f.exists(): return Polygon()
    models_noted(); p = [shapely.make_valid(Polygon(p)) for p in json.loads(f.read_text())]; p = shapely.union_all(shapely.set_precision(p, .01), grid_size=.01).buffer(.6); shapely.prepare(p); return p


def beside_stairs(x, y, room=.35):
    """Trees and lamps that the map or the scan puts on an outdoor staircase stand beside it in reality: the nearest place next to the steps, for arrays of places.
    pipeline/21_stairs.py lists the staircases, so it runs before step 06."""
    import shapely; f = ROOT / "cities" / CITY / "models" / "outdoor-stairs.json"; x, y = np.array(x, float), np.array(y, float)
    if not f.exists(): return x, y, 0
    all_ = json.loads(f.read_text()); steps = shapely.union_all([shapely.LineString(np.array(q[2:]).reshape(-1, 2)).buffer(q[1] / 2 + room, cap_style="square") for q in all_["flights"] + [[*q[:2], *q[5:]] for q in all_.get("up", []) if q[2] == 3]]); shapely.prepare(steps)
    on = np.nonzero(shapely.contains_xy(steps, x, y))[0]
    for k in on: e = steps.boundary; q = e.interpolate(e.project(shapely.Point(x[k], y[k]))); x[k], y[k] = q.x, q.y
    return x, y, len(on)


_raised = None
ON_FOOT = ("footway", "path", "cycleway", "pedestrian", "track", "bridleway")
HEADED = ("motorway", "trunk", "primary", "secondary", "tertiary", "residential", "unclassified", "living_street")


def underpasses(seg):
    """Maps call it a tunnel where a walk or a bike path leads below a street, also where that street stands on a bridge of its own. Such a place is
    open at both ends, and people go through: it is ground like the path in front of it. Notes those stretches, from 0 to 1, in `open` of each way.
    Where the scan shows no way down in front of it, step 03 says so (`closed` in passages.json), and it stays a tunnel: better none than one across the street."""
    import shapely
    file = CACHE / "passages.json"; closed = json.loads(file.read_text()).get("closed", []) if file.exists() else []
    over = [substring(s["geometry"], a, b, normalized=True) for s in seg if s["subtype"] == "road" and s["class"] in HEADED for a, b in flagged(s, "is_bridge")]; tree = shapely.STRtree(over)
    for s in seg:
        if s["subtype"] != "road" or s["class"] not in ON_FOOT: continue
        s["open"] = [[a, b] for a, b in flagged(s, "is_tunnel") if s["id"] not in closed and len(tree.query(substring(s["geometry"], a, b, normalized=True), "crosses"))]


def closed(seg, floors, near=3, short=6):
    """The ways whose stretch below a bridge has no floor. `floors`: places along every passage that the scan shows (edges.passages)."""
    import shapely
    known = shapely.multipoints(np.array([p[:2] for p in floors]).reshape(-1, 2)).buffer(near); return [s["id"] for s in seg for a, b in s.get("open") or [] if substring(s["geometry"], a, b, normalized=True).difference(known).length > short]


def tunnels(s):
    """The stretches of a way that run through a real tunnel, not through an open underpass."""
    return [t for t in flagged(s, "is_tunnel") if list(t) not in (s.get("open") or [])]


def levels(s, measured=True):
    """-> list of (kind, start, end) on the original way. Stretches that the street profile found to stand
    on a structure (raised.json, written by step 03) count as bridges, whatever the map says."""
    global _raised
    if _raised is None: f = CACHE / "raised.json"; _raised = json.loads(f.read_text()) if f.exists() else {}
    key = "rail_flags" if s["subtype"] == "rail" else "road_flags"
    open_ = s.get("open") or []
    cuts = [("tunnel", a) for a in flagged(s, "is_tunnel", key) + flagged(s, "is_covered", key) if list(a) not in open_] + [("bridge", a) for a in flagged(s, "is_bridge", key)]
    if measured: cuts = [(a[2] if len(a) > 2 else "bridge", a[:2]) for a in _raised.get(s["id"], [])] + cuts
    for lv in s["level_rules"] or []:
        # a railway below the street runs in a tunnel, also where its other end is a bridge
        if lv["value"] < 0 and not open_ and (not cuts or s["subtype"] == "rail"): cuts.append(("tunnel", lv["between"] or [0, 1]))
    up = [lv for lv in s["level_rules"] or [] if lv["value"] > 0] if s["class"] == "service" else []
    if up and (not flagged(s, "is_bridge", key) or max(lv["value"] for lv in up) > 1): cuts = [("tunnel", lv["between"] or [0, 1]) for lv in up] + cuts      # inside or on top of a car park: not modelled
    if not cuts: return [("ground", 0., 1.)]
    ts = sorted({0, 1} | {t for _, a in cuts for t in a}); out = []
    for a, b in zip(ts, ts[1:]):
        if b - a < 1e-4: continue
        m = (a + b) / 2; k = next((k for k, i in cuts if i[0] <= m <= i[1]), "ground")
        out.append((k, a, b))
    return out


def split(s, measured=True):
    """-> list of (kind, line) with kind ground / bridge / tunnel."""
    g = s["geometry"]
    return [(k, g if a == 0 and b == 1 else substring(g, a, b, normalized=True)) for k, a, b in levels(s, measured)]
