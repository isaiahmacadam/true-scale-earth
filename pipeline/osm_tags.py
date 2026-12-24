# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""The OpenStreetMap tags that Overture leaves out, such as lanes, turn lanes and cycle tracks.

Overture names the OpenStreetMap way behind every street, and the Daylight distribution has all ways with their tags as
open files (OpenStreetMap contributors, ODbL). It is not sorted by place, so this reads every id once: about ten
minutes, 18 GB of reading, and a small result. Run it once for a city; later steps work without it, with fewer facts."""
import os, sys, time
from concurrent.futures import ThreadPoolExecutor
import pyarrow as pa, pyarrow.compute as pc, pyarrow.fs as fs, pyarrow.parquet as pq
from common import *

RELEASE = "v1.58"                                       # 2024-11-12, the last one so far
FILE = CACHE / "way_tags.json"


def way_ids():
    import re
    return sorted({int(m[1]) for r in pq.read_table(CACHE / "ov" / "segment.parquet", columns=["sources"]).column(0).to_pylist() for q in r or [] if (m := re.match(r"w(\d+)@", q["record_id"] or ""))})


if __name__ == "__main__":
    ids = way_ids(); want = pa.array(ids, pa.int64()); t0 = time.time(); found = {}
    store = fs.S3FileSystem(anonymous=True, region="us-west-2", proxy_options=os.environ.get("HTTPS_PROXY"))
    files = store.get_file_info(fs.FileSelector(f"daylight-openstreetmap/parquet/osm_features/release={RELEASE}/type=way/"))
    def one(f):
        q = pq.ParquetFile(store.open_input_file(f.path), pre_buffer=True); out = {}
        for g in range(q.num_row_groups):
            t = q.read_row_group(g, columns=["id", "tags"], use_threads=False); t = t.filter(pc.is_in(t["id"], value_set=want))
            out.update((r["id"], dict(r["tags"])) for r in t.to_pylist())
        return out
    with ThreadPoolExecutor(int(sys.argv[1]) if len(sys.argv) > 1 else 4) as ex:
        for k, r in enumerate(ex.map(one, files)):
            found.update(r)
            if k % 10 == 9: print(k + 1, "of", len(files), "files", len(found), "of", len(ids), "ways", round(time.time() - t0), "s", flush=True)
    FILE.write_text(json.dumps({"_source": f"Daylight Map Distribution {RELEASE}, 2024-11-12, OpenStreetMap contributors, ODbL", "ways": found}))
