# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Does a new city lie where it really is, and at its true size? Run it before anything is built.

usage: python pipeline/check_place.py <city>

A wrong map system is easy to pick and hard to see: feet instead of metres, a web map that stretches everything by half,
or a grid for the next zone that turns north by several degrees. Everything built on it would have to be built again."""
import json, math, re, sys
from pathlib import Path
import numpy as np

ROOT = Path(__file__).resolve().parent.parent
STRETCH = .001      # a metre on the map may differ from a real one by 0.1%, 1 m in a kilometre
TURN = 3.0          # degrees between the map's north and true north
CORE = 10_000       # m, no side of the first area may be longer
MIDDLE = 23.5       # degrees of latitude on both sides of the equator without a summer and a winter
SHARED = 100_000    # m2, what two cities may both cover: map grids don't meet in one straight line
NOT_SEA = r"ellipsoid|WGS ?-?84|GRS ?-?80|\bGPS\b|above ground|unknown"
SOURCES = ("what", "name", "by", "surveyed", "licence", "url", "area")
CLOSED = r"non[- ]?commercial|no[- ]?deriv|\bNC\b|\bND\b|share[- ]?alike|\bBY-SA\b|all rights reserved"


def wrong_place(c):
    """What is wrong with a city.json, in plain words."""
    from pyproj import CRS, Geod, Transformer
    from pyproj.exceptions import CRSError
    todo = [k for k, v in c.items() if "TODO" in json.dumps(v)]
    if todo:      # half filled in: say what is missing, and check what is there already
        said = [f"still marked TODO: {', '.join(todo)}"]
        return said if set(todo) & {"crs", "origin", "extent", "bbox", "where"} else said + [w for w in wrong_place({**c, **{k: None for k in todo}}) if w.split(":")[0] not in todo]
    try: crs = CRS(c["crs"])
    except CRSError: return [f"crs: {c['crs']} is not a map system"]
    out = []
    if not crs.is_projected: return [f"crs: {crs.name} counts in degrees, a map system in metres is needed, such as the UTM zone of the city"]
    unit = crs.axis_info[0]
    if abs(unit.unit_conversion_factor - 1) > 1e-9: return [f"crs: {crs.name} counts in {unit.unit_name}, metres are needed"]
    ox, oy = c["origin"]; back, there = Transformer.from_crs(crs, 4326, always_xy=True), Transformer.from_crs(4326, crs, always_xy=True); lon, lat = back.transform(ox, oy)
    if not (math.isfinite(lon) and math.isfinite(lat)): return ["origin: this point is not on the map"]
    earth = Geod(ellps="GRS80")
    for name, dx, dy in (("east", 1000, 0), ("north", 0, 1000)):
        a, _, real = earth.inv(lon, lat, *back.transform(ox + dx, oy + dy))
        if abs(1000 / real - 1) > STRETCH: out.append(f"crs: 1 km to the {name} on this map is {real:.0f} m in reality. Use the UTM zone of the city or its official map system")
        if name == "north" and abs(a) > TURN: out.append(f"crs: north on this map points {abs(a):.1f} degrees away from true north. This is the grid of another zone")
    x0, y0, x1, y1 = c["extent"]
    if not (x0 < x1 and y0 < y1): return out + ["extent: must be west, south, east, north"]
    if not (x0 <= ox <= x1 and y0 <= oy <= y1): out.append("origin: lies outside the extent")
    if max(x1 - x0, y1 - y0) > CORE: out.append(f"extent: {(x1 - x0) / 1000:g} by {(y1 - y0) / 1000:g} km is too much to begin with, about 2 by 2 km is right")
    w, s, e, n = c["bbox"]; lons, lats = back.transform([x0, x1, x0, x1], [y0, y0, y1, y1])
    if not (w <= min(lons) and s <= min(lats) and e >= max(lons) and n >= max(lats)): out.append(f"bbox: must cover the extent, which is {min(lons):.4f}, {min(lats):.4f}, {max(lons):.4f}, {max(lats):.4f}")
    px, py = there.transform(c["where"]["lon"], c["where"]["lat"])
    if not (x0 <= px <= x1 and y0 <= py <= y1): out.append(f"where: {c['where']['lat']}, {c['where']['lon']} lies outside the extent")
    try:
        from zoneinfo import ZoneInfo; ZoneInfo(c["where"]["tz"])
    except Exception: out.append(f"where: {c['where'].get('tz')} is not a time zone, it looks like America/Vancouver")
    if len(str(c.get("heights") or "")) < 4 or re.search(NOT_SEA, str(c["heights"]), re.I): out.append("heights: must name the system above sea level that they are measured from, such as CGVD2013 or EGM2008. Heights above an ellipsoid (WGS 84, plain GPS) can be 100 m off")
    if c.get("drives") not in ("left", "right"): out.append("drives: says on which side of the road people drive there, left or right")
    out += wrong_seasons(c.get("seasons") or {}, c["where"]["lat"])
    if c["where"].get("clock") not in (12, 24): out.append("where: clock says how people there write the time, 12 for 8:33 PM or 24 for 20:33")
    return out


def wrong_seasons(days, lat):
    """Summer in July is right for Vancouver and wrong for Sydney."""
    if abs(lat) < MIDDLE: return []
    warm = lambda d: 152 <= d <= 273                       # June to September
    cold = lambda d: d >= 335 or d <= 90                   # December to March
    fits = {"Summer": warm, "Winter": cold} if lat > 0 else {"Summer": cold, "Winter": warm}
    return [f"seasons: {k} on day {days.get(k)} of the year doesn't fit a place {'north' if lat > 0 else 'south'} of the equator" for k, ok in fits.items() if not (isinstance(days.get(k), int) and 1 <= days[k] <= 366 and ok(days[k]))]


def wrong_neighbours(c, others):
    """Two cities may touch, but no piece of ground belongs to both."""
    from pyproj import Transformer
    from shapely import box, segmentize, transform
    out, own = [], box(*c["extent"])
    for o in others:
        to = Transformer.from_crs(o["crs"], c["crs"], always_xy=True); theirs = transform(segmentize(box(*o["extent"]), 500), lambda p: np.column_stack(to.transform(p[:, 0], p[:, 1])))
        both = own.intersection(theirs).area
        if both > SHARED: out.append(f"extent: {both / 1e6:.2f} km2 belong to {o['name']} already. Let the two only touch")
    return out


def wrong_sources(sources):
    """What is wrong with a sources.json."""
    out = []
    for s in sources:
        name = s.get("name") or s.get("what") or "a source"; gaps = [k for k in SOURCES if not s.get(k) or "TODO" in str(s[k])]
        if gaps: out.append(f"{name}: {', '.join(gaps)} missing")
        if not str(s.get("url", "")).startswith("https://"): out.append(f"{name}: the link must begin with https://")
        if re.search(CLOSED, str(s.get("licence", "")), re.I): out.append(f"{name}: \"{s['licence']}\" can't go into our data, see docs/DATA_SOURCES.md")
        elif re.search(r"\bCC[- ]BY\b|Attribution", str(s.get("licence", "")), re.I) and not s.get("permission"): out.append(f"{name}: {s['licence']} needs the owner's written yes before it is mixed with OpenStreetMap. Link to it in a line \"permission\"")
    return out


def data_only(city, root=ROOT):
    """Stage 0 has source files but no surfaces to compare. A published city must always have its map."""
    if (root / "public/data" / city / "city.json").exists() or city in json.loads((root / "public/places.json").read_text()):
        return False
    for region in (root / "packs/regions").glob("[a-z]*.json"):
        for entry in json.loads(region.read_text())["cities"]:
            if entry["id"] == city:
                return entry["state"] == "data-checked"
    return False


def main(city):
    folder = ROOT / "cities" / city; c = json.loads((folder / "city.json").read_text()); place = wrong_place(c)
    if not place: place = wrong_neighbours(c, [json.loads(f.read_text()) for f in sorted(folder.parent.glob("*/city.json")) if f.parent != folder and not f.parent.name.startswith("area-") and "TODO" not in f.read_text()])
    wrong = [f"city.json, {w}" for w in place] + [f"sources.json, {w}" for w in wrong_sources(json.loads((folder / "sources.json").read_text()))]
    print("\n".join(f"WRONG {w}" for w in wrong) or f"ok    {city} lies in the right place, at its true size, fits beside the other cities, and its sources may be used"); return 1 if wrong else 0


if __name__ == "__main__":
    if len(sys.argv) != 2: sys.exit("Which city? For example: python pipeline/check_place.py nanaimo")
    sys.exit(main(sys.argv[1]))
