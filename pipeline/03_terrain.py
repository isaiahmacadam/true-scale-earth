# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Clean bare-ground model: ignore ground returns inside building pits, fill smoothly,
smooth along streets. Writes ground.npy (1 m) and the 4 m grid the game loads."""
import json
import numpy as np, shapely
from scipy.ndimage import binary_dilation, binary_erosion, label, gaussian_filter, zoom, median_filter
from shapely.geometry import box
from common import *
from raster import burn
import beneath, bluffs, common, roads, edges, shore
from edges import push_pull


def terraces(v, dsm, inside, seg):
    """Raised plazas, podiums and quays that people walk on. The scan files them under "not ground", so the bare-ground
    model runs underneath them. A surface counts when it is flat, seen as a single echo, not a building, and can be
    walked onto: somewhere along its edge it meets the ground without a step."""
    from scipy.sparse import coo_matrix
    from scipy.sparse.csgraph import connected_components
    from scipy.ndimage import maximum_filter, minimum_filter, binary_opening, uniform_filter
    top = dsm.reshape(H // 2, 2, W // 2, 2).mean(axis=(1, 3)); e = np.load(CACHE / "echoes.npz"); leaf = uniform_filter(e["many"].astype(np.float32), 3) / np.maximum(uniform_filter(e["every"].astype(np.float32), 3), .05)
    road = burn([r["geometry"].buffer(9) for r in seg if r["subtype"] == "road" and r["class"] in roads.HALFW and r["class"] != "service"], 1.0)
    rough = maximum_filter(top, 3) - minimum_filter(top, 3); up = top - v; cand = (rough < .45) & (up > .35) & (up < 16) & (leaf < .25) & ~inside & ~road; cand = binary_opening(cand, iterations=2)
    k = np.full(v.shape, -1, np.int32); n = int(cand.sum()); k[cand] = np.arange(n); I, J = [], []
    for a, b in (((slice(None, -1), slice(None)), (slice(1, None), slice(None))), ((slice(None), slice(None, -1)), (slice(None), slice(1, None)))):
        m = cand[a] & cand[b] & (np.abs(top[a] - top[b]) < .4); I.append(k[a][m]); J.append(k[b][m])
    I, J = np.concatenate(I), np.concatenate(J); c, lab = connected_components(coo_matrix((np.ones(len(I), np.int8), (I, J)), (n, n)), False); area = np.bincount(lab, minlength=c)
    street = ~cand & ~inside & (np.abs(up) < .6); near = np.zeros(cand.shape, bool)                       # where a surface meets the ground, with room for a few stairs
    for d in (1, 2, 3):
        for a, b in (((slice(None, -d), slice(None)), (slice(d, None), slice(None))), ((slice(None), slice(None, -d)), (slice(None), slice(d, None)))):
            m = cand[a] & street[b] & (np.abs(top[a] - v[b]) < .25 + .3 * d); near[a] |= m; m = cand[b] & street[a] & (np.abs(top[b] - v[a]) < .25 + .3 * d); near[b] |= m
    touch = np.bincount(lab, weights=near[cand], minlength=c); keep = (area > 120) & (touch > np.maximum(6, .1 * np.sqrt(area))); out = np.zeros(cand.shape, bool); out[cand] = keep[lab]
    print("raised plazas and quays:", int(keep.sum()), "covering", int(out.sum()), "m2"); w = gaussian_filter(out.astype(np.float32), .8); z = gaussian_filter(np.where(out, top, 0).astype(np.float32), .8) / np.maximum(w, 1e-3); w = np.clip(w * 2 - .5, 0, 1); return v * (1 - w) + z * w


def drowned(g, sea):
    """Ground on the land side of the mapped shore that the scan shows as water or as a pit below it: land that was made, or
    building sites that were filled, after the scan. Its height has to come from the ground around it. Beaches may be low."""
    beach = burn(shapely.buffer([r["geometry"] for r in layer("land") if r["class"] in ("beach", "sand", "shingle", "wetland")], 15), 1.0)
    low = ~sea & ~beach & ~edges.banks() & (g < CFG["sea_level"] + .95); wide = binary_dilation(binary_erosion(low, iterations=5), iterations=6) & low
    parts, n = label(wide); size = np.bincount(parts.ravel()); keep = size > 300; keep[0] = False
    print("land under water in the scan:", int(keep.sum()), "places,", int(size[keep].sum()), "m2"); return binary_dilation(keep[parts], iterations=9) & ~sea


def supported(lab, top, flat, v, inside, sea, n):
    """The deck must meet land or level paving at its own height. A flat patch underneath a tree
    or beside a roof can pass the neighbourhood test below without supporting the raised surface."""
    y, x = np.nonzero(lab); z = top[y, x]; meets = np.zeros(n + 1, bool)
    # Look as far as the evenness test, only around the few raised cells. The deck cannot support itself.
    for dy, dx in np.argwhere(np.hypot(*np.mgrid[-3:4, -3:4]) <= 3) - 3:
        j, i = np.clip(y + dy, 0, lab.shape[0] - 1), np.clip(x + dx, 0, lab.shape[1] - 1)
        beside = (lab[j, i] == 0) & ~inside[j, i] & ~sea[j, i] & (np.abs(top[j, i] - z) < .25)
        on = beside & (flat[j, i] | (np.abs(v[j, i] - z) < .4))
        meets[lab[y[on], x[on]]] = True
    return meets


def quays(v, dsm, inside, sea, walks, reach=16):
    """Quays and decks stand on piles at the height of the land behind them. The scan files them under "not ground", so the
    bare-ground model sags to the water there. Where the scanned surface continues the level of the land, take it. A quay is even:
    below a wooded bank, branches at the height of the bank's top once passed for one and made the seawall path rise by 7 m."""
    from scipy.ndimage import distance_transform_edt, median_filter as mf, binary_opening, uniform_filter
    raw = dsm.reshape(H // 2, 2, W // 2, 2).min(axis=(1, 3)); top = mf(raw, 3); gy, gx = np.gradient(top); flat = (np.abs(raw - top) < .12) & (np.hypot(gx, gy) < .2)
    del raw, gy, gx
    even = uniform_filter(flat.astype(np.float32), 7); wet = distance_transform_edt(~sea); inland = (wet >= reach) & ~inside
    far, (j, i) = distance_transform_edt(~inland, return_indices=True); level = gaussian_filter(v, 2)[j, i]; grade = edges.steep(v); slope = uniform_filter((grade > edges.BANK).astype(np.float32), 9)[j, i] > .5; near = ~sea & (wet < reach) & (far < reach * 2) & ~edges.banks() & ~slope & ~binary_dilation(bluffs.cells(), iterations=8)      # bushes on a natural bank or a bluff are no quay, and no quay lies at the foot of a slope
    del wet, far, j, i, slope
    hit = binary_opening(near & ~inside & (level < CFG["sea_level"] + 12.5) & (np.abs(top - level) < 1.5) & (top - v > .4)); lab, n = label(hit, np.ones((3, 3))); n_ = np.maximum(np.bincount(lab.ravel()), 1); firm = np.bincount(lab.ravel(), (even > .25).ravel()) / n_ >= .3; firm[0] = False
    firm &= supported(lab, top, flat, v, inside, sea, n)
    print("treetops at the shore that are no quays:", int(n_[1:][~firm[1:]].sum()), "m2"); hit = firm[lab]; reachable = near & (distance_transform_edt(~hit) < 7); w = gaussian_filter(hit.astype(np.float32), 2.5); z = gaussian_filter(np.where(hit, top, 0).astype(np.float32), 2.5) / np.maximum(w, 1e-4)
    # A terrace can meet land at its own height but have a lower walk in front.
    # Keep the measured deck and any cell whose surface agrees with its height.
    strip = walks & reachable & ~inside & ~hit & (w > .02) & (z - v > .4) & (v > CFG["sea_level"] + 1.6) & (grade < .2) & (np.abs(z - top) > .4)
    # Stay clear of high terraces (STAGE in promenade.py). Require agreement over
    # a patch of paving, then follow the same strip under up to 10 cells of canopy.
    tall = binary_dilation(strip & (z - v > 1.7), iterations=10, structure=np.ones((3, 3)))
    lower = binary_opening(strip & ~tall & flat & (np.abs(top - v) < .4))
    lower = binary_dilation(lower, iterations=10, mask=strip, structure=np.ones((3, 3)))
    reachable &= ~lower
    out = np.where(reachable & (w > .02) & (z > v), z, v); fixed = out > v + .2; print("quays lifted to their scanned height:", int(fixed.sum()), "m2")
    return out.astype(np.float32), lower


def trenches(v, dsm, inside, wide=5):
    """Between two ways that run side by side at the foot of a bridge the bare-ground model can leave a pit a metre or two wide: it took the ramp for
    a building. The game keeps one height every 4 m, so such a pit pulled down the ways beside it, and the bridge ended on a lip. Where the scanned
    surface goes on level from side to side there is no pit."""
    from scipy.ndimage import grey_closing
    top = np.median(np.asarray(dsm).reshape(H // 2, 2, W // 2, 2).transpose(0, 2, 1, 3).reshape(H // 2, W // 2, 4), axis=2); full = grey_closing(v, (wide, wide)); pit = ~inside & (full - v > .3) & (np.abs(top - full) < .35)
    print("narrow pits that the scan does not show:", int(pit.sum()), "m2"); return np.where(pit, full, v).astype(np.float32)


if __name__ == "__main__":
    dtm, dsm = np.load(CACHE / "dtm.npy"), np.load(CACHE / "dsm.npy"); (CACHE / "passages.json").unlink(missing_ok=True)      # what an earlier run found out must not decide this one
    b = [r["geometry"] for r in layer("building")]
    inside = burn(shapely.buffer(b, 1.0), 1.0)
    water = shapely.unary_union([r["geometry"] for r in layer("water")
                                 if r["class"] in ("ocean",) or r["class"] in ("lagoon",)])
    sea = burn([water], 1.0)
    g = dtm.reshape(H // 2, 2, W // 2, 2).min(axis=(1, 3))
    seg = layer("segment"); ends = burn([r["geometry"].buffer(beneath.SIDE) for r in seg if r["subtype"] == "road" and r["class"] in roads.HALFW and r["class"] != "service"], 1.0) & ~burn([r["geometry"].buffer(beneath.TRACK) for r in seg if r["subtype"] == "rail"], 1.0)
    way = burn([q.buffer(3) for r in seg if r["subtype"] == "rail" for k, q in split(r) if k == "ground"], 1.0) > 0      # tracks below a station
    was = g; g = beneath.rim(g, dsm, ends & ~inside & ~sea); print("ground that goes on beside streets, where the scan sees a bridge:", int((g > was + .3).sum()), "m2"); del was
    # keep only cells that are plausible ground
    med = median_filter(g[::4, ::4], 15)
    med = zoom(med, 4, order=1, grid_mode=True, mode="nearest")
    lost = drowned(g, sea); ok = ~inside & ~sea & (np.abs(g - med) < 9) & ~lost
    was = ok; ok = beneath.reached(g, ok, ~inside & ~sea & ~lost); print("ground at the foot of high walls that is real after all:", int((ok & ~was).sum()), "m2"); del was
    # The filling halves the grid again and again. Counted from one fixed corner, known ground stays as it is when the map grows.
    px, py = [int(-(c - e)) % 2048 for c, e in zip(CFG.get("fill_from", [X0 - OX, Y0 - OY]), (X0 - OX, Y0 - OY))]; from_ = lambda a: np.pad(np.where(ok, a, 0).astype(np.float32), ((py, 0), (px, 0)))
    v = push_pull(from_(g), from_(1))[py:, px:]
    v = gaussian_filter(beneath.land(v, inside, ok, way), 1.6)      # smoothed only after the land under the houses is level at their walls, or the slope there would sag into the street
    # everything that reads the scan from here on, streets above all, sees the filled land instead of the water
    fill, over = np.repeat(np.repeat(v, 2, 0), 2, 1), np.repeat(np.repeat(lost, 2, 0), 2, 1); dtm, dsm = np.where(over, fill, dtm).astype(np.float32), np.where(over, np.maximum(dsm, fill), dsm).astype(np.float32); g = np.where(lost, v, g)
    hard, walks = edges.hard_ground(seg)
    v = terraces(v, dsm, burn(b, 1.0) > 0, seg).astype(np.float32)
    v, lower = quays(v, dsm, inside, sea, walks); del walks
    v, _ = edges.brink(v, sea, hard, inside, lower=lower); del lower
    v = beneath.land(v, inside, ~inside & ~sea, way)      # again, now that plazas and quays lie at their real height
    floors, led, along = edges.passages(seg, dtm, dsm); top, even = beneath.paved(dsm); over = even & (top - v > 1.5) & ~inside; del top, even; v, _ = edges.hollows(v, hard, seg, sea, led=led, house=inside, over=over); v = edges.floored(v, floors)
    shut = common.closed(seg, [p for f in [*floors, *along] for p in f])
    for r in seg: r["open"] = [] if r["id"] in shut else r.get("open")
    (CACHE / "passages.json").write_text(json.dumps(dict(floor=[[round(float(q), 2) for q in p[:3]] for f in floors for p in f[::4]], ends=[[round(float(q), 2) for q in f[k, :2]] for f in floors for k in (0, -1) if f[k, 3]], closed=shut)))      # step 05 ends a deck there, and step 09 tells the game where a bridge must be thin
    v = shore.bench(v, dtm, inside, sea, seg)
    # Solve for the streets, then again with what that taught: which stretches stand on structures the map does not mention.
    known = {}
    def learn(more):
        for k, l in more.items(): known.setdefault(k, []).extend(l)
        (CACHE / "raised.json").write_text(json.dumps(known)); common._raised = known; return bool(more)
    learn({}); xy, z, chains, raised = roads.solve(seg, dtm, dsm); learn(raised); learn(roads.heads(seg, xy, z, chains, dtm, dsm)); learn(roads.ramps(seg, xy, z, chains))
    for _ in range(4):
        xy, z, chains, _r = roads.solve(seg, dtm, dsm, measured=True); flat = roads.flatten(v, xy, z, chains)
        if not learn(roads.conflicts(flat, xy, z, chains)): break
    learn(roads.supported_walkways(seg, roads.walkways(seg, v, dsm)))
    chains += roads.touch(flat, xy, z, chains); pick = lambda f: np.concatenate([c["n"] for c in chains if f(c)] or [[]]).astype(int)
    np.savez(CACHE / "profile.npz", xy=xy, z=z, bridge=pick(lambda c: c["kind"] == "bridge"), flat=np.setdiff1d(pick(lambda c: c.get("flat")), pick(lambda c: c["kind"] == "bridge" and not c.get("flat"))))
    land = v; v = edges.floored(edges.let_by(roads.flatten(v, xy, z, chains), land, led), floors);      # and the floors once more: the street above lifted them too
    v = np.where(sea, land, trenches(v, dsm, inside))
    # below the water the seabed slopes away from the shore
    from scipy.ndimage import distance_transform_edt
    off = distance_transform_edt(sea).astype(np.float32); v = edges.beyond(v, sea, CFG["sea_level"] - .4 - np.clip((off - 5) * .3, 0, 7))
    lag = burn([r["geometry"] for r in layer("water") if r["class"] in ("lagoon", "lake", "pond")], 1.0)
    np.save(CACHE / "ground.npy", v.astype(np.float32))
    np.save(CACHE / "sea.npy", sea)
    q = (np.round(v.reshape(H // 8, 4, W // 8, 4).mean(axis=(1, 3)) * 50) / 50).astype(np.float32)          # cell centres, 4 m, in steps of 2 cm: a sixth less to download
    np.save(CACHE / "ground4.npy", q)
    print("ground range", q.min(), q.max(), q.shape)
    # sanity: how far the smoothed model is from LiDAR ground returns on open land
    e = np.abs(v - g)[ok]
    print("abs error vs LiDAR ground, median %.2f p95 %.2f m" % (np.median(e), np.percentile(e, 95)))
