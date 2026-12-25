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


def lidar(name, folder="laz"):
    """One tile of the scan. Its name may have folders in it, for a list with tiles of several scans."""
    dst = CACHE / folder / name.split("/")[-1]
    if dst.exists():
        return
    dst.parent.mkdir(exist_ok=True)
    tmp = dst.with_suffix(".part")
    urllib.request.urlretrieve(CFG["lidar_base"] + name, tmp)
    tmp.rename(dst)
    print(name)


def older(tiles, cell=10):
    """A newer scan may not reach every corner. `lidar_fill` in city.json lists tiles of an older one: only their points where the newer
    one saw nothing within `cell` metres go into the build. Mixed freely, a house that is gone would stand again, because the highest point wins."""
    import laspy
    w, h = (X1 - X0) // cell, (Y1 - Y0) // cell; seen = np.zeros((h, w), bool)
    def cells(p):
        i, j = ((np.asarray(p.x) - X0) // cell).astype(int), ((np.asarray(p.y) - Y0) // cell).astype(int); ok = (i >= 0) & (i < w) & (j >= 0) & (j < h); return i, j, ok
    for f in sorted((CACHE / "laz").glob("*.laz")):
        if f.name.startswith("fill_"): continue
        with laspy.open(f) as src:
            for p in src.chunk_iterator(4_000_000): i, j, ok = cells(p); seen[j[ok], i[ok]] = True
    print("the newer scan covers", f"{seen.mean():.1%}", "of the area")
    for name in tiles:
        name = name.split("/")[-1]; dst = CACHE / "laz" / f"fill_{name.replace('.copc', '')}"; tmp, n = dst.with_name("part_fill.tmp"), 0
        with laspy.open(CACHE / "laz_fill" / name) as src:
            head = laspy.LasHeader(point_format=src.header.point_format, version=src.header.version); head.offsets, head.scales = src.header.offsets, src.header.scales
            with laspy.open(tmp, mode="w", header=head, do_compress=True) as out:
                for p in src.chunk_iterator(4_000_000): i, j, ok = cells(p); ok[ok] = ~seen[j[ok], i[ok]]; n += int(ok.sum()); out.write_points(p[ok])
        if n: tmp.replace(dst)
        else: tmp.unlink(); dst.unlink(missing_ok=True)
        print("older scan,", name, n, "points")


if __name__ == "__main__":
    listed = lambda key: (ROOT / "cities" / CITY / CFG[key]).read_text().split() if key in CFG else []
    tiles, fill = listed("lidar_tiles"), listed("lidar_fill")
    with ThreadPoolExecutor(6) as ex:
        list(ex.map(overture, LAYERS))
        list(ex.map(lidar, tiles))
        list(ex.map(lambda t: lidar(t, "laz_fill"), fill))
    if fill: older(fill)
