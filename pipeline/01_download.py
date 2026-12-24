# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Download the open data for a city: Overture Maps layers and LiDAR tiles."""
import urllib.request
from concurrent.futures import ThreadPoolExecutor
import pyarrow.compute as pc, pyarrow.dataset as ds, pyarrow.fs as fs, pyarrow.parquet as pq
from common import *

LAYERS = ["buildings/building", "buildings/building_part", "transportation/segment",
          "base/land_use", "base/land", "base/water", "base/infrastructure", "places/place"]


def overture(name):
    theme, kind = name.split("/")
    dst = CACHE / "ov" / f"{kind}.parquet"; want = json.dumps([CFG["overture_release"], CFG["bbox"]]); of = dst.with_suffix(".json")
    if dst.exists() and of.exists() and of.read_text() == want:      # a bigger map or a newer release is loaded again
        return
    dst.parent.mkdir(exist_ok=True)
    s3 = fs.S3FileSystem(anonymous=True, region="us-west-2")
    src = f"overturemaps-us-west-2/release/{CFG['overture_release']}/theme={theme}/type={kind}/"
    x0, y0, x1, y1 = CFG["bbox"]
    b = lambda k: pc.field("bbox", k)
    t = ds.dataset(src, filesystem=s3, format="parquet").to_table(
        filter=(b("xmin") < x1) & (b("xmax") > x0) & (b("ymin") < y1) & (b("ymax") > y0))
    pq.write_table(t, dst); of.write_text(want)
    print(kind, t.num_rows)


def lidar(name):
    dst = CACHE / "laz" / name
    if dst.exists():
        return
    dst.parent.mkdir(exist_ok=True)
    tmp = dst.with_suffix(".part")
    urllib.request.urlretrieve(CFG["lidar_base"] + name, tmp)
    tmp.rename(dst)
    print(name)


if __name__ == "__main__":
    tiles = (ROOT / "cities" / CITY / CFG["lidar_tiles"]).read_text().split()
    with ThreadPoolExecutor(6) as ex:
        list(ex.map(overture, LAYERS))
        list(ex.map(lidar, tiles))
