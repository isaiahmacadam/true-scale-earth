# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Does a new city lie where it really is, and at its true size? Run it before anything is built.

usage: python pipeline/check_place.py <city>

A wrong map system is easy to pick and hard to see: feet instead of metres, a web map that stretches everything by half,
or a grid for the next zone that turns north by several degrees. Everything built on it would have to be built again."""
import json, math, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
STRETCH = .001      # a metre on the map may differ from a real one by 0.1%, 1 m in a kilometre
TURN = 3.0          # degrees between the map's north and true north
CORE = 10_000       # m, no side of the first area may be longer
SOURCES = ("what", "name", "by", "surveyed", "licence", "url", "area")
CLOSED = r"non[- ]?commercial|no[- ]?deriv|\bNC\b|\bND\b|share[- ]?alike|\bBY-SA\b|all rights reserved"


def wrong_place(c):
    """What is wrong with a city.json, in plain words."""
    from pyproj import CRS, Geod, Transformer
    from pyproj.exceptions import CRSError
    todo = [k for k, v in c.items() if "TODO" in json.dumps(v)]
    if todo: return [f"still marked TODO: {', '.join(todo)}"]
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
    if c["where"].get("clock") not in (12, 24): out.append("where: clock says how people there write the time, 12 for 8:33 PM or 24 for 20:33")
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


def main(city):
    folder = ROOT / "cities" / city; wrong = [f"city.json, {w}" for w in wrong_place(json.loads((folder / "city.json").read_text()))] + [f"sources.json, {w}" for w in wrong_sources(json.loads((folder / "sources.json").read_text()))]
    print("\n".join(f"WRONG {w}" for w in wrong) or f"ok    {city} lies in the right place, at its true size, and its sources may be used"); return 1 if wrong else 0


if __name__ == "__main__":
    if len(sys.argv) != 2: sys.exit("Which city? For example: python pipeline/check_place.py victoria")
    sys.exit(main(sys.argv[1]))
