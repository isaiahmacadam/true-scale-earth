# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Everything beyond the detailed area: mountains (Terrain Tiles) and simplified far buildings."""
import io, math, urllib.request
import numpy as np, shapely
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
from pyproj import Transformer
from scipy.ndimage import map_coordinates
from common import *

Z, HALF, STEP = 10, 48000, 200
FAR_BBOX = CFG.get("far_bbox") or [CFG["bbox"][0] - .08, CFG["bbox"][1] - .05, CFG["bbox"][2] + .08, CFG["bbox"][3] + .05]      # where simple buildings are drawn, about 5 km around the map


def terrain():
    tr = Transformer.from_crs(CFG["crs"], "EPSG:3857", always_xy=True)
    n = 2 * HALF // STEP + 1; a = np.linspace(-HALF, HALF, n); gx, gy = np.meshgrid(a, a)
    mx, my = tr.transform(gx + OX, gy + OY); R = 20037508.342789244; N = 2 ** Z * 256
    px, py = (mx + R) / (2 * R) * N - .5, (R - my) / (2 * R) * N - .5
    tx0, tx1, ty0, ty1 = int(px.min() // 256), int(px.max() // 256), int(py.min() // 256), int(py.max() // 256)
    def get(t):
        u = f"https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{Z}/{t[0]}/{t[1]}.png"
        im = np.asarray(Image.open(io.BytesIO(urllib.request.urlopen(u, timeout=60).read())).convert("RGB"), np.float32)
        return t, im[..., 0] * 256 + im[..., 1] + im[..., 2] / 256 - 32768
    M = np.zeros(((ty1 - ty0 + 1) * 256, (tx1 - tx0 + 1) * 256), np.float32)
    with ThreadPoolExecutor(8) as ex:
        for (x, y), im in ex.map(get, [(x, y) for x in range(tx0, tx1 + 1) for y in range(ty0, ty1 + 1)]):
            M[(y - ty0) * 256:(y - ty0 + 1) * 256, (x - tx0) * 256:(x - tx0 + 1) * 256] = im
    z = map_coordinates(M, [py - ty0 * 256, px - tx0 * 256], order=1) - BASE
    np.savez(CACHE / "far.npz", z=z.astype(np.float32), step=STEP, half=HALF); print("far terrain", z.shape, z.min(), z.max())
    return z


def buildings(z):
    import pyarrow.compute as pc, pyarrow.dataset as ds, pyarrow.fs as fs, pyarrow.parquet as pq
    dst = CACHE / "far_buildings.parquet"
    if not dst.exists():
        s3 = fs.S3FileSystem(anonymous=True, region="us-west-2"); x0, y0, x1, y1 = FAR_BBOX; b = lambda k: pc.field("bbox", k)
        t = ds.dataset(f"overturemaps-us-west-2/release/{CFG['overture_release']}/theme=buildings/type=building/", filesystem=s3, format="parquet").to_table(
            columns=["geometry", "height", "num_floors", "class"], filter=(b("xmin") < x1) & (b("xmax") > x0) & (b("ymin") < y1) & (b("ymax") > y0))
        pq.write_table(t, dst)
    T = pq.read_table(dst); g = shapely.from_wkb(T["geometry"].to_pylist()); tr = Transformer.from_crs("EPSG:4326", CFG["crs"], always_xy=True)
    c = shapely.get_coordinates(shapely.minimum_rotated_rectangle(shapely.transform(g, lambda q: np.column_stack(tr.transform(q[:, 0], q[:, 1])))))
    m = shapely.get_num_coordinates(shapely.minimum_rotated_rectangle(g)) == 5
    if len(c) != 5 * len(g): c = np.vstack([shapely.get_coordinates(shapely.minimum_rotated_rectangle(shapely.transform(q, lambda q: np.column_stack(tr.transform(q[:, 0], q[:, 1]))))) for q in g[m]])
    c = c.reshape(-1, 5, 2)[:, :4] - [OX, OY]
    H_ = np.array([(h or (f or 0) * 3.05) for h, f in zip(T["height"].to_pylist(), T["num_floors"].to_pylist())])
    H_ = H_[m] if len(H_) != len(c) else H_
    ctr = c.mean(1); u = c[:, 1] - c[:, 0]; v = c[:, 2] - c[:, 1]; w, d = np.hypot(*u.T), np.hypot(*v.T); ang = np.arctan2(u[:, 1], u[:, 0])
    out = ~((ctr[:, 0] > X0 - OX + 5) & (ctr[:, 0] < X1 - OX - 5) & (ctr[:, 1] > Y0 - OY + 5) & (ctr[:, 1] < Y1 - OY - 5))
    k = out & (w * d > 55)
    H_ = np.where(H_ > 2, H_, np.clip(4 + np.sqrt(w * d) * .16, 5, 10))
    gz = map_coordinates(z, [(ctr[:, 1] + HALF) / STEP, (ctr[:, 0] + HALF) / STEP], order=1)
    np.save(CACHE / "far_b.npy", np.column_stack([ctr, w, d, ang, H_, gz])[k].astype(np.float32)); print("far buildings", k.sum())


if __name__ == "__main__":
    buildings(terrain())
