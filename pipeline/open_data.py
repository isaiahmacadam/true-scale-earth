# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""City open data portals (Opendatasoft): download, cache, and read in local metres.

Which datasets a city offers is listed in cities/<city>/city.json under "open_data": the portal, its licence and a map
from our name to the portal's dataset id, or to {"id", "select", "where"} when only some columns or rows are needed. A city without a portal simply leaves it out, and every step that uses
city_layer() falls back to OpenStreetMap and the laser scan. Run this file to download everything that is listed: a list that is named
there but not on disk stops the build, because the city once lost all its real street lamps that way."""
import json, subprocess, sys, time, urllib.parse
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from common import *

DATA = CFG.get("open_data", {})
DIR = CACHE / "open"


def fetch(name):
    f = DIR / f"{name}.parquet"
    if f.exists() and f.stat().st_size > 0: return f"{name}: kept"
    ask = DATA["sets"][name]; ask = dict(ask) if isinstance(ask, dict) else {"id": ask}
    url = f"{DATA['portal']}/api/explore/v2.1/catalog/datasets/{ask.pop('id')}/exports/parquet"; tmp = f.with_suffix(".part")
    if ask: url += "?" + urllib.parse.urlencode(ask)
    subprocess.run(["curl", "-fsS", "--retry", "3", "-m", "600", "-o", str(tmp), url], check=True); tmp.rename(f)
    (DIR / f"{name}.json").write_text(json.dumps(dict(source=url, licence=DATA["licence"], fetched=time.strftime("%Y-%m-%d")))); return f"{name}: {f.stat().st_size >> 10} KB"


def city_layer(name, inside=True):
    """Rows of one city dataset with geometry "g" in local metres, or an empty list when this city has none."""
    f = DIR / f"{name}.parquet"
    if name not in DATA.get("sets", {}): return []
    if not f.exists() or not f.stat().st_size: raise SystemExit(f"The city list \"{name}\" is named in city.json, but {f} is missing. Run python3 pipeline/open_data.py first. Without it the map gets made-up objects in place of the real ones.")
    import pyarrow.parquet as pq, shapely
    from pyproj import Transformer
    tr = Transformer.from_crs(4326, CFG["crs"], always_xy=True); out = []
    for r in pq.read_table(f).to_pylist():
        g = r.pop("geom", None) or r.get("geo_point_2d")
        if not g: continue
        g = shapely.transform(shapely.from_wkb(g), lambda c: np.column_stack(tr.transform(c[:, 0], c[:, 1])) - [OX, OY])
        if inside and not (X0 - OX < g.centroid.x < X1 - OX and Y0 - OY < g.centroid.y < Y1 - OY): continue
        r["g"] = g; out.append(r)
    return out


if __name__ == "__main__":
    DIR.mkdir(parents=True, exist_ok=True)
    with ThreadPoolExecutor(4) as ex:
        for line in ex.map(fetch, DATA.get("sets", {})): print(line)
