# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Paving is level up to its edge. The scan runs on over that edge: down a quay to the water, or down into a sunken court,
a light well or the ramp of a parkade. A height grid turns such a drop into a slope that bends the paving, so the land gets
its own height here, and the drop is left to walls."""
import numpy as np, shapely
from scipy import ndimage as ndi
from common import *
from raster import burn

WILD = ("beach", "sand", "shingle", "wetland", "grass", "grassland", "wood", "forest", "scrub", "shrub", "heath", "rock", "bare_rock", "cliff", "reef", "tree_row",
        "park", "garden", "golf_course", "recreation_ground", "nature_reserve", "national_park", "dog_park", "village_green", "allotments", "flowerbed", "meadow", "pitch", "farmland", "cemetery")
ON_FOOT = ("footway", "path", "cycleway", "pedestrian", "steps", "track")
BEYOND = 14             # metres that the level of the land carries on past the shore: the height grid of the game looks 8 m around itself


def push_pull(v, w, n=11):
    """Fill gaps by averaging down a pyramid and blending back up."""
    if n == 0 or min(v.shape) < 4:
        m = (v * w).sum() / max(w.sum(), 1e-6)
        return np.where(w > 0, v, m)
    h, k = v.shape
    ph, pk = h % 2, k % 2
    vv, ww = np.pad(v, ((0, ph), (0, pk)), "edge"), np.pad(w, ((0, ph), (0, pk)), "edge")
    s = lambda a: a[::2, ::2] + a[1::2, ::2] + a[::2, 1::2] + a[1::2, 1::2]
    W_ = s(ww); V_ = np.where(W_ > 0, s(vv * ww) / np.maximum(W_, 1e-6), 0)
    c = push_pull(V_, np.minimum(W_, 1), n - 1)
    up = ndi.zoom(c, 2, order=1, grid_mode=True, mode="nearest")[:h, :k]
    a = np.clip(w, 0, 1)
    return v * a + up * (1 - a)


def slopes():
    """The slopes of boulders and grass that paving.json names under `shores`, and the shores under `natural` in seawall.json."""
    from paving import SPEC, along; import shore
    named = SPEC.get("shores", []); out = [shore.natural()]
    if named:
        sea = shapely.union_all([r["geometry"] for r in layer("water") if r["class"] == "ocean"]).intersection(shapely.box(X0 - OX, Y0 - OY, X1 - OX, Y1 - OY)); rings = [shapely.LineString(r) for p in shapely.get_parts(sea) if p.geom_type == "Polygon" for r in (p.exterior, *p.interiors)]
    for s in named:
        a, b = shapely.points(s["from"]), shapely.points(s["to"]); ring = min(rings, key=lambda r: r.distance(a) + r.distance(b)); out.append(along(ring, s["from"], s["to"]).buffer(s["grass"], cap_style="flat"))
    return shapely.union_all(out)


def banks():
    """The same by the metre: natural ground, whatever the map leaves out about it."""
    g = slopes(); return burn([g], 1.0) > 0 if not g.is_empty else np.zeros((H // 2, W // 2), bool)


def hard_ground(seg):
    """Paved, as far as the map tells: everything that is not a beach, a park or a wood, and the walks inside those."""
    wild = burn([r["geometry"] for n in ("land", "land_use") for r in layer(n) if r["class"] in WILD and r["geometry"].geom_type in ("Polygon", "MultiPolygon")], 1.0)
    walks = burn([g.buffer(2.5) for r in seg if r["subtype"] == "road" and r["class"] in ON_FOOT for k, g in split(r) if k == "ground"], 1.0)
    return ~(wild | banks()) | walks


def refill(v, lost):
    """The height of the places in `lost`, from the land around them, joined to it without a step."""
    v = np.where(lost, push_pull(np.where(lost, 0, v).astype(np.float32), (~lost).astype(np.float32)), v); seam = ndi.binary_dilation(lost, iterations=3) & ndi.binary_dilation(~lost, iterations=3)
    return np.where(seam, ndi.gaussian_filter(v, 1.5), v).astype(np.float32)


def brink(v, sea, hard, inside, reach=16, drop=1.):
    """Paving beside the water where the scan already looks down the quay or onto the boulders at its foot. A lower walk is
    kept: it is flat, and at least 4 m wide. So is a trail on the shore below a bluff: no quay here stands more than 5 m above the sea."""
    wet = ndi.distance_transform_edt(~sea); land = np.where(sea | ~hard, -99, v); disk = np.hypot(*np.mgrid[-5:6, -5:6]) <= 5
    strip = (wet <= 4) & (ndi.distance_transform_edt(~hard) <= 3)              # a few metres of grass between a walk and the water belong to the walk
    near = ~sea & (hard | strip) & (wet <= reach); high = ndi.grey_dilation(land, footprint=disk); gy, gx = np.gradient(ndi.gaussian_filter(v, .7))
    level = ndi.binary_opening((np.hypot(gx, gy) < .12) & (v > CFG["sea_level"] + 1.6), iterations=2); lost = near & ~inside & (high - v > drop) & ~level
    lost |= near & ~inside & (v < CFG["sea_level"] + 1.2) & (high > CFG["sea_level"] + 1.8)
    lost &= high < CFG["sea_level"] + 5
    lost = ndi.binary_dilation(ndi.binary_opening(lost, iterations=1), iterations=2) & near; print("paving at the water's edge brought back to its level:", int(lost.sum()), "m2"); return refill(v, lost | sea), lost


def hollows(v, hard, seg, sea, deep=.6, most=6000):
    """Closed hollows in paving: sunken courts, light wells, ramps of parkades, holes of building sites. Nobody can roll out of
    one without a wall or a gate, so none of them is ground. The same goes for trenches up to 26 m wide beside a street: ramps and
    light wells that open into a building. Hollows with a street or a railway in them are real."""
    low = v[::2, ::2]; full = ndi.grey_closing(low, 61)                       # up to 120 m wide, then sink onto the land until only what is closed all round stays full
    for _ in range(90):
        new = np.maximum(low, ndi.grey_erosion(full, 3))
        if not (full - new > .01).any(): break
        full = new
    keep = burn([g.buffer(4) for r in seg for k, g in split(r) if k == "ground" and (r["subtype"] == "rail" or r["class"] in ("trunk", "primary", "secondary", "tertiary", "residential", "unclassified"))], 1.0)
    pit = np.repeat(np.repeat(full - low > .25, 2, 0), 2, 1); depth = np.repeat(np.repeat(full - low, 2, 0), 2, 1); lab, n = ndi.label(pit & ~sea); k = np.arange(1, n + 1)
    size = np.bincount(lab.ravel(), minlength=n + 1); most_ = np.concatenate([[0], ndi.maximum(depth, lab, k)]); paved = np.bincount(lab.ravel(), hard.ravel(), n + 1); street = np.bincount(lab.ravel(), keep.ravel(), n + 1)
    rail = burn([g.buffer(14) for r in seg if r["subtype"] == "rail" for k, g in split(r) if k == "ground"], 1.0); town = burn([r["geometry"].buffer(45) for r in seg if r["subtype"] == "road" and r["class"] in ("primary", "secondary", "tertiary", "residential", "unclassified")], 1.0)
    trench = (np.repeat(np.repeat(ndi.grey_closing(low, 13), 2, 0), 2, 1) - v > 1) & town & hard & ~rail & ~sea
    fill = (most_ > deep) & (size < most) & (size > 12) & (paved > .6 * size) & (street < 12); fill[0] = False; lost = ndi.binary_dilation(fill[lab] | trench, iterations=4) & ~keep & ~sea
    print("closed hollows in paving:", int(fill.sum()), "covering", int(size[fill].sum()), "m2, trenches beside streets", int(trench.sum()), "m2"); return refill(v, lost), lost


def beyond(v, sea, bed):
    """Past the shore the land carries on at its own level for a few metres, so that nothing bends down before the edge. The game
    knows from a mask of its own where the water begins, see Terrain.level and Terrain.ground."""
    d, (j, i) = ndi.distance_transform_edt(sea, return_indices=True); w = np.clip((BEYOND - d) / 3, 0, 1); land = ndi.gaussian_filter(np.where(sea, v[j, i], v), 1.5); return np.where(sea, land * w + bed * (1 - w), v).astype(np.float32)
