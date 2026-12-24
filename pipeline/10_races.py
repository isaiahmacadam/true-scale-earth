# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Race courses: races.json and races.geojson in the city's folder become one small file in local metres.

It needs no other step, so a corrected course is live after `python pipeline/10_races.py`."""
import json, math
import numpy as np
from pyproj import Transformer
from shapely.geometry import LineString, Point
from common import *

SRC = ROOT / "cities" / CITY
WAIT = 420                                  # m between two notice boards along a course
BEND, REACH = 50, 26                        # degrees within so many metres either way: worth an arrow


def inside(x, y, m=0): return X0 - OX + m < x < X1 - OX - m and Y0 - OY + m < y < Y1 - OY - m


def way(line, d, r=8.):
    """Point and running direction at a distance along the course."""
    p, a, b = line.interpolate(d), line.interpolate(max(0, d - r)), line.interpolate(min(line.length, d + r))
    return p.x, p.y, math.atan2(b.y - a.y, b.x - a.x)


def nearest(line, x, y, a, guess):
    """Where on the course a point belongs: close by, run in the right direction, and not far from the distance it names."""
    best, at = 1e9, guess
    for d in np.arange(max(0, guess - 900), min(line.length, guess + 900), 2.):
        px, py, b = way(line, d); turn = abs(math.atan2(math.sin(a - b), math.cos(a - b)))
        e = math.hypot(px - x, py - y) + 30 * max(0, turn - .9) + abs(d - guess) * .02
        if e < best: best, at = e, d
    return at


def corners(line):
    """Turns of the course: [distance, 1 left or -1 right], one for each bend."""
    out, d = [], REACH
    while d < line.length - REACH:
        a, b = way(line, d - REACH * .6)[2], way(line, d + REACH * .6)[2]; t = math.atan2(math.sin(b - a), math.cos(b - a))
        if abs(t) > math.radians(BEND):
            span = np.arange(d, min(d + 2 * REACH, line.length), 2.); k = [abs(math.atan2(math.sin(way(line, s + 8, 6)[2] - way(line, max(0, s - 8), 6)[2]), math.cos(way(line, s + 8, 6)[2] - way(line, max(0, s - 8), 6)[2]))) for s in span]
            at = float(span[int(np.argmax(k))]); out.append((at, 1 if t > 0 else -1)); d = at + 2 * REACH
        else: d += 6
    return out


def main():
    cfg = json.loads((SRC / "races.json").read_text()); data = json.loads((SRC / "races.geojson").read_text())["features"]
    tr = Transformer.from_crs("EPSG:4326", CFG["crs"], always_xy=True)
    xy = lambda c: tuple(np.subtract(tr.transform(*c), (OX, OY)))
    r1 = lambda *v: [round(float(q), 1) for q in v]; races = []
    for race in cfg["races"]:
        own = [f for f in data if f["properties"]["race_id"] == race["id"]]
        rows = sorted((f for f in own if f["properties"]["kind"] == "line"), key=lambda f: f["properties"]["segment_order"]); pts = []
        for f in rows:
            for c in f["geometry"]["coordinates"]:
                p = xy(c)
                if not pts or math.dist(p, pts[-1]) > .3: pts.append(p)
        line = LineString(pts); scale = line.length / (race["km"] * 1000); stops = []
        for f in (f for f in own if f["properties"]["kind"] != "line"):
            p = f["properties"]; kind = {"distance_marker": "km", "water_station": "water", "music_or_cheering": "music", "halfway": "half"}.get(p["kind"], p["kind"]); x, y = xy(f["geometry"]["coordinates"])
            d = {"start": 0., "finish": line.length}.get(kind); d = nearest(line, x, y, math.radians(90 - p["running_direction_deg"]), p["km"] * 1000 * scale) if d is None else d
            stops.append((kind, d + 12 * (kind == "half"), p["km"]))       # clear of the flag for the same distance
        stops += [("left" if t > 0 else "right", max(0, d - 16), 0) for d, t in corners(line)]
        stops += [("notice", d, 0) for d in np.arange(60, line.length, WAIT)]
        spots = []
        for kind, d, km in sorted(stops, key=lambda s: s[1]):
            x, y, a = way(line, d)
            if inside(x, y, 30): spots.append([kind, km, *r1(x, y), round(a, 3)])
        # the course as the map draws it, cut where it leaves the city
        runs, run = [], []
        for x, y in line.simplify(.8).coords:
            if inside(x, y): run.append((x, y))
            elif run: runs.append(run); run = []
        if run: runs.append(run)
        full = sum(LineString(r).length for r in runs if len(r) > 1) / line.length
        races.append({**race, "inside": round(full, 2), "runs": [[v for p in r for v in r1(*p)] for r in runs if len(r) > 1], "spots": spots})
        print(f'{race["name"]:24s} {line.length / 1000:5.1f} km, {full:4.0%} inside, {len(spots)} things along it, {sum(s[0] in ("left", "right") for s in spots)} arrows')
    out = OUT / "races.json"; out.write_text(json.dumps({"races": races}, separators=(",", ":"))); print(out.stat().st_size, "bytes")


if __name__ == "__main__": main()
