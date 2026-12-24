# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Make a small city of its own from one neighbourhood pack, so that you can build and ride it without the rest.

usage: python pipeline/area.py packs/vancouver/commercial-drive     then run the commands that it prints

The small city lives in cities/area-<name>/ on your computer only. It has the same origin and settings as the real city,
so every position stays true when the pack joins it. Only the laser scan tiles that the pack lists are downloaded."""
import json, shutil, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
MARGIN = 150                                             # m around the border, so that the edge can be compared too
PARTS = ["streets", "quays", "squares", "commons", "land"]          # lists in a paving file


def border(city, place):
    """The border has one home, the region's file."""
    for f in sorted((ROOT / "packs/regions").glob("[a-z]*.json")):
        for c in json.loads(f.read_text())["cities"]:
            for p in c.get("places", []):
                if (c["id"], p["id"]) == (city, place): return p["border"]
    raise SystemExit(f"No border for {city}/{place} in packs/regions/")


def join(files):
    """Many small files, one per task, become one. The same building twice is a mistake, so it stops."""
    out = {}
    for f in files:
        for k, v in json.loads(f.read_text()).items():
            if isinstance(v, list) and isinstance(out.get(k), list): out[k] += v
            elif k in out and not k.startswith("_"): raise SystemExit(f"{k} is in two files, the second one is {f}")
            else: out[k] = v
    return out


def main(folder):
    from pyproj import Transformer
    folder = Path(folder).resolve(); pack = json.loads((folder / "pack.json").read_text()); city = json.loads((ROOT / "cities" / pack["city"] / "city.json").read_text())
    name = f"area-{folder.name}"; out = ROOT / "cities" / name; (out / "models").mkdir(parents=True, exist_ok=True)
    lon, lat = zip(*border(pack["city"], folder.name)); x, y = Transformer.from_crs(4326, city["crs"], always_xy=True).transform(lon, lat)
    extent = [int(min(x) - MARGIN) // 100 * 100, int(min(y) - MARGIN) // 100 * 100, -(-int(max(x) + MARGIN) // 100) * 100, -(-int(max(y) + MARGIN) // 100) * 100]
    a, b = Transformer.from_crs(city["crs"], 4326, always_xy=True).transform([extent[0], extent[2]], [extent[1], extent[3]])
    city.update(id=name, name=pack["name"], extent=extent, bbox=[round(a[0] - .003, 4), round(b[0] - .002, 4), round(a[1] + .003, 4), round(b[1] + .002, 4)], lidar_tiles="lidar_tiles.txt")
    for k in ("route", "tallest"): city.pop(k, None)
    (out / "city.json").write_text(json.dumps(city, indent=2)); (out / "lidar_tiles.txt").write_text("\n".join(pack["scan_tiles"]) + "\n")
    shutil.copy(ROOT / "cities" / pack["city"] / "sources.json", out)
    ox, oy = city["origin"]; sx, sy = Transformer.from_crs(4326, city["crs"], always_xy=True).transform(*pack["start"])
    (out / "places.json").write_text(json.dumps({"spawn": {"xy": [round(sx - ox, 1), round(sy - oy, 1)], "look": [round(sx - ox, 1), round(sy - oy + 50, 1)], "label": pack["name"]}, "neighbourhoods": [[pack["name"], round(sx - ox), round(sy - oy)]], "finds": []}))
    looks = join(sorted((folder / "looks").glob("*.json"))); models = sorted((folder / "models").glob("*.js"))
    for f in models: shutil.copy(f, out / "models")
    looks["_models"] = {**looks.get("_models", {}), "files": [f.stem for f in models]}
    (out / "landmarks.json").write_text(json.dumps(looks, indent=2))
    ground = {**{k: [] for k in PARTS}, **join(sorted((folder / "paving").glob("*.json")))}; (out / "paving.json").write_text(json.dumps(ground, indent=2))
    steps = " && ".join(f"python pipeline/{p.name}" for p in sorted((ROOT / "pipeline").glob("0[1-9]_*.py"))).replace("01_download.py", "01_download.py && python pipeline/open_data.py")
    print(f"{name}: {(extent[2] - extent[0]) / 1000:.1f} by {(extent[3] - extent[1]) / 1000:.1f} km, {len(pack['scan_tiles'])} scan tiles\n\nexport CITY={name}\n{steps}\nnpm run dev        then open the address it shows, with ?city={name} behind it")


if __name__ == "__main__":
    main(sys.argv[1])
