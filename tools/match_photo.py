# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Says which building is which on a photo: finds the camera from a few buildings you know, then names what any dot shows.

usage: python tools/match_photo.py CITY near LAT,LON,METRES                 lists the buildings around a place
       python tools/match_photo.py CITY fit PHOTO --from E,N,HEIGHT --towards E,N [--wide 60] BUILDING@LEFT,RIGHT,TOP ...
       python tools/match_photo.py CITY who PHOTO X,Y [X,Y ...]             names the buildings at these dots, nearest first

BUILDING is a point inside it in metres, as `near` prints it: -1488,161. Does it have several roofs? Then add the height
of the one that you mean: -1488,161,56. LEFT, RIGHT and TOP are the dots on the photo where its edges
and its roof are, - for one that is hidden. Five or six buildings are enough, near and far, left and right. --from is about
where the photo was taken, --towards a point in its middle, --wide about how many degrees it shows. A guess will do.
`fit` writes PHOTO.camera.json and PHOTO.drawn.jpg, the outlines of our map over the photo. How to use it: docs/REAL_BUILDINGS.md.
Photos are only looked at. They never go into the project. Needs numpy, scipy, shapely, pyproj and Pillow."""
import json, os, sys
from pathlib import Path
import numpy as np

SPREAD = np.array([200, 200, 30, 20, .5, 10])       # how far the first guess may be off: metres east, north and up, degrees, share of the photo's width, degrees up or down
GOOD, FAR, OWN = 8, 2500, 20                        # dots that a known edge may miss on a photo 2,048 dots wide, metres that we look into the picture, metres around the camera: the building that the photographer stood in
COLOURS = ["#ff3030", "#30ff60", "#ffe030", "#40c0ff", "#ff80ff", "#ffa040"]


def project(cam, size, points):
    """Points of the city (metres east, north, up) -> dots across, dots down, metres from the camera."""
    x, y, z, turn, focal, tilt = cam; turn, tilt = np.radians([turn, tilt]); p = np.asarray(points, float).reshape(-1, 3) - [x, y, z]
    ahead = p[:, 0] * np.cos(turn) + p[:, 1] * np.sin(turn); right = p[:, 0] * np.sin(turn) - p[:, 1] * np.cos(turn)
    deep = np.maximum(ahead * np.cos(tilt) + p[:, 2] * np.sin(tilt), 1); up = p[:, 2] * np.cos(tilt) - ahead * np.sin(tilt)
    return size[0] / 2 + focal * right / deep, size[1] / 2 - focal * up / deep, deep


def fit(guess, size, known):
    """known: [(outline of the roof as points, left, right, top)], nan for what is hidden -> the camera, and by how many dots each edge misses."""
    from scipy.optimize import least_squares
    guess = np.asarray(guess, float); scale = SPREAD * [1, 1, 1, 1, size[0], 1]

    def misses(cam):
        out = []
        for roof, *seen in known:
            u, v, _ = project(cam, size, roof); out.append([u.min() - seen[0], u.max() - seen[1], v.mean() - seen[2]])
        return np.array(out)

    def error(step): m = misses(guess + step * scale).ravel(); return np.r_[m[~np.isnan(m)], step * 2]      # the last six keep it near the first guess where the photo doesn't decide
    cam = guess + least_squares(error, np.zeros(6), loss="soft_l1", f_scale=10).x * scale
    return cam, misses(cam)


def seen(cam, size, dot, buildings):
    """What stands behind a dot on the photo: [(metres away, building)], nearest first."""
    from shapely.geometry import LineString, Point
    x, y, z, turn, focal, tilt = cam; turn, tilt = np.radians([turn, tilt]); right, up = (dot[0] - size[0] / 2) / focal, (size[1] / 2 - dot[1]) / focal
    ahead, rise = np.cos(tilt) - up * np.sin(tilt), np.sin(tilt) + up * np.cos(tilt); way = np.array([ahead * np.cos(turn) + right * np.sin(turn), ahead * np.sin(turn) - right * np.cos(turn)]); long = np.hypot(*way); way /= long; rise /= long
    ray, out = LineString([(x + way[0] * 3, y + way[1] * 3), (x + way[0] * FAR, y + way[1] * FAR)]), []
    for b in buildings:
        if min(s[0].distance(Point(x, y)) for s in b["shapes"]) < OWN: continue
        for shape, low, top in b["shapes"]:
            hit = ray.intersection(shape)
            if hit.is_empty: continue
            far = [(px - x) * way[0] + (py - y) * way[1] for g in getattr(hit, "geoms", [hit]) for px, py in g.coords]; near, back = min(far), max(far)
            if low - 1 <= z + rise * near <= top + 1 or z + rise * near > top >= z + rise * back: out.append((near, b))        # its wall, or its roof seen from above
    first = {}
    for near, b in sorted(out, key=lambda o: o[0]): first.setdefault(b["at"], (near, b))
    return list(first.values())


def city(name):
    """The buildings of the map as the game draws them, each with a point inside its largest part."""
    os.environ["CITY"] = name; sys.path[:0] = [str(Path(__file__).resolve().parents[1] / "pipeline")]
    import tiles; from shapely.geometry import Polygon
    out = []
    for b in tiles.buildings():
        shapes = [(Polygon(r[0]).buffer(0), low, top) for r, low, top in b["parts"]]; shapes = [s for s in shapes if s[0].area > 1]
        if not shapes: continue
        main = max(shapes, key=lambda s: s[0].area * (s[2] - b["front"] + .1)); c = main[0].representative_point()
        boxes = np.array([s[0].bounds for s in shapes]); middle = (boxes[:, :2].min(0) + boxes[:, 2:].max(0)) / 2      # by its middle a row in packs/<city>/steps/ finds the building again
        out.append(dict(at=(round(c.x), round(c.y)), middle=middle, front=b["front"], top=max(s[2] for s in shapes), shapes=shapes, main=main, rgb=b["rgb"]))
    from pyproj import Transformer
    way = Transformer.from_crs("EPSG:4326", tiles.CFG["crs"], always_xy=True)
    return out, way, (tiles.OX, tiles.OY)


def corners(shape, height):
    return np.array([[*p, height] for g in getattr(shape, "geoms", [shape]) for p in g.exterior.coords])


def draw(photo, out, cam, buildings):
    """The top edge of every building over 8 m, drawn over the photo with its name, far ones first."""
    from PIL import Image, ImageDraw, ImageFont
    with Image.open(photo) as im: im = im.convert("RGB")
    pen, font, list_ = ImageDraw.Draw(im), ImageFont.load_default(max(12, im.width // 130)), []
    for b in buildings:
        u, v, deep = project(cam, im.size, corners(b["main"][0], b["main"][2]))
        if b["top"] - b["front"] > 8 and deep.min() > 5 and deep.mean() < FAR and u.max() > 0 and u.min() < im.width and 0 < v.mean() < im.height: list_.append((deep.mean(), u.min(), u.max(), v.min(), b))
    for i, (_, left, right, y, b) in enumerate(sorted(list_, key=lambda e: -e[0])):
        ink = COLOURS[i % len(COLOURS)]; pen.line([(left, y + 14), (left, y), (right, y), (right, y + 14)], fill=ink, width=2); pen.text((left + 2, y + 2), "%d,%d" % b["at"], fill=ink, font=font, stroke_width=2, stroke_fill="black")
    im.save(out, quality=88)


def numbers(text): return [float("nan") if v.strip() == "-" else float(v) for v in text.split(",")]


def main(args):
    if len(args) < 3 or args[1] not in ("near", "fit", "who"): raise SystemExit(__doc__)
    name, job, what, *rest = args; buildings, way, zero = city(name)

    def told(b): lon, lat = way.transform(*(b["middle"] + zero), direction="INVERSE"); return f"{b['at'][0]},{b['at'][1]}  lat,lon {lat:.5f},{lon:.5f}  {', '.join(str(h) for h in sorted({round(s[2] - b['front']) for s in b['shapes']}, reverse=True))} m high"
    if job == "near":
        lat, lon, metres = numbers(what); x, y = np.subtract(way.transform(lon, lat), zero)
        for far, b in sorted(((np.hypot(b["at"][0] - x, b["at"][1] - y), b) for b in buildings), key=lambda e: e[0]):
            if far > metres: break
            print(told(b), f"  wall in the game #{bytes(b['rgb']).hex()}")
        return
    from PIL import Image
    with Image.open(what) as im: size = im.size
    kept = Path(what + ".camera.json")
    if job == "who":
        if not kept.exists(): raise SystemExit("Find the camera first: python tools/match_photo.py CITY fit ...")
        for q in rest: print(q, "shows", ", behind it ".join(f"{told(b)}, {far:.0f} m away" for far, b in seen(json.loads(kept.read_text()), size, numbers(q), buildings)[:2]) or "no building")
        return
    say = {}
    for flag in ("--from", "--towards", "--wide"):
        if flag in rest: i = rest.index(flag); say[flag] = numbers(rest[i + 1]); del rest[i:i + 2]
    if "--from" not in say or "--towards" not in say or len(rest) < 4: raise SystemExit("Needs --from, --towards and at least four buildings, better six.\n\n" + __doc__)
    x, y, z = say["--from"]; east, north = say["--towards"]; focal = size[0] / 2 / np.tan(np.radians(say.get("--wide", [60])[0] / 2)); known, names = [], []
    for r in rest:
        place, edges = r.split("@"); px, py, *high = numbers(place); b = min(buildings, key=lambda b: np.hypot(b["at"][0] - px, b["at"][1] - py))
        if np.hypot(b["at"][0] - px, b["at"][1] - py) > 5: raise SystemExit(f"No building at {place}. See: python tools/match_photo.py {name} near LAT,LON,METRES")
        part = min(b["shapes"], key=lambda s: abs(s[2] - b["front"] - high[0])) if high else b["main"]; names.append(place); known.append((corners(part[0], part[2]), *numbers(edges)))
    cam, miss = fit([x, y, z, np.degrees(np.arctan2(north - y, east - x)), focal, 0], size, known); kept.write_text(json.dumps([round(float(v), 4) for v in cam])); draw(what, what + ".drawn.jpg", cam, buildings)
    for place, m in zip(names, miss): print(f"{place} misses by", ", ".join(f"{k} {v:+.1f}" for k, v in zip(("left", "right", "top"), m) if v == v), "dots")
    worst = np.nanmax(np.abs(miss)); limit = GOOD * max(1, size[0] / 2048)
    print(f"The camera stood at {cam[0]:.0f}, {cam[1]:.0f}, {cam[2]:.0f} m up. " + (f"Everything fits within {limit:.0f} dots. Now look at {what}.drawn.jpg." if worst <= limit else f"Something misses by {worst:.0f} dots: a building is mixed up, or its height is wrong in our map. Leave out one after the other, tops first, and use nothing before it fits."))
    return 0 if worst <= limit else 1


if __name__ == "__main__": sys.exit(main(sys.argv[1:]))
