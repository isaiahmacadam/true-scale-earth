# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""How each building looks, and how we know.

Order of trust, per building: a hand-set entry in cities/<city>/landmarks.json, then what helpers
noted from dated photos in packs/<city>/steps/, then the wall colour, wall material and roof colour
recorded in the open map, then a believable guess from the building's use, size and neighbourhood. The source is packed with every building, so a
guess can always be told apart from a record and corrected.
"""
import csv, re
from collections import defaultdict
import numpy as np
from common import CFG
from styles import PAINTS, PALETTE, pick

GUESS, MATERIAL, COLOUR, HAND = 0, 1, 2, 3          # wall source, stored in the building flags (bits 3-4)
ROOF_KNOWN = 32                                     # flag: roof colour is recorded or hand-set
_rows = None


def _load():
    global _rows
    import pyarrow.parquet as pq
    from common import CACHE
    cols = ["id", "height", "facade_color", "facade_material", "roof_color"]
    own = {r["id"]: r for r in pq.read_table(CACHE / "ov" / "building.parquet", columns=cols).to_pylist()}
    parts = defaultdict(list)
    for r in pq.read_table(CACHE / "ov" / "building_part.parquet", columns=cols + ["building_id"]).to_pylist():
        parts[r["building_id"]].append(r)
    for v in parts.values():
        v.sort(key=lambda r: -(r["height"] or 0))   # the tallest part speaks for the building
    _rows = own, parts


def recorded(bid, key):
    if _rows is None: _load()
    own, parts = _rows
    for r in [own.get(bid, {}), *parts.get(bid, [])]:
        if r.get(key): return r[key]
    return None


# someone who writes "blue" on the map means a bluish wall, not the pure blue of a screen
PLAIN = {"#0000ff": "#4d6379", "#ff0000": "#8c4538", "#00ff00": "#5f7a58", "#008000": "#4f6b4a", "#ffff00": "#c9b45c", "#00ffff": "#7fa3a8", "#ff00ff": "#8f5f7f", "#ffa500": "#b9793f"}


def _hex(c):
    c = c.lower() if c and re.fullmatch(r"#[0-9a-fA-F]{6}", c) else None
    return PLAIN.get(c, c)


def _style(material, b, guess):
    home, tall = b["sub"] == "residential" or b["cls"] in ("apartments", "residential"), b["top"] - b["front"] > 25
    return {
        "brick": "brick", "clay": "brick", "stone": "stone", "marble": "stone", "metal": "shed", "cement_block": "shed",
        "glass": "condo" if home else "glassoffice",
        "concrete": "slab" if home else "ribbon" if tall else "slab",
        "wood": guess if guess in ("house", "stucco") else "stucco", "plaster": "stucco", "plastic": guess,
    }.get(material, guess)


_land = {}


def on_land(x, y, *kinds):
    """Whether a place lies on land that the open map marks as one of these kinds of use."""
    if kinds not in _land:
        import shapely
        from common import layer
        _land[kinds] = shapely.STRtree([g if g.is_valid else g.buffer(0) for g in (r["geometry"] for r in layer("land_use") if r["class"] in kinds) if "Polygon" in g.geom_type])
    from shapely import Point
    return len(_land[kinds].query(Point(x, y), "within")) > 0


_paint = None


def _sunlit(h):
    """A paint maker's shade as a wall in the game: strong, light colours burn in our sun (gold turns orange), so the stronger and lighter one is, the greyer it is written."""
    import colorsys
    a, l, v = colorsys.rgb_to_hsv(*(int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)))
    return "#" + "".join(f"{round(c * 255):02x}" for c in colorsys.hsv_to_rgb(a, l * (1 - .7 * l * v), v * (1 - .12 * l)))


def _tin(h, n):
    """The number of the nearest of the first n shades in PAINTS, 0 for none."""
    rgb = lambda c: [int(c[i:i + 2], 16) for i in (1, 3, 5)]
    return min(range(1, n + 1), key=lambda k: sum((a - b) ** 2 for a, b in zip(rgb(PAINTS[k]), rgb(h)))) if h else 0


def paint(b, x, y):
    """What is written down about the paint of an old house, see cities/<city>/paint.json -> (its own or None, those of its neighbourhood or None). A paint is the wall's colour and the number of its frames plus 8 times that of its gable."""
    global _paint
    if _paint is None:
        import json, shapely
        from common import CITY, ROOT
        f = ROOT / "cities" / CITY / "paint.json"; d = json.loads(f.read_text()) if f.exists() else dict(palette={}, houses=[], quarters=[]); shade = {k: _sunlit(v[0]) for k, v in d["palette"].items()}
        _paint = [(*h["at"], shade[h["body"]], _tin(shade.get(h.get("trim")), 7) + 8 * _tin(shade.get(h.get("gable")), 11)) for h in d["houses"]], [(shapely.Polygon(q["outline"]), q["before"]) for q in d["quarters"]]
    if b.get("home") != "house": return None, None
    from shapely import Point, Polygon
    here = Polygon(b["prisms"][0]["o"]).buffer(.3) if any(abs(h[0] - x) + abs(h[1] - y) < 25 for h in _paint[0]) else None
    own = next(((c, t) for u, v, c, t in _paint[0] if here is not None and here.contains(Point(u, v))), None)
    return own, [(c, t) for *_, c, t in _paint[0]] if any((b.get("year") or 9999) < before and g.contains(Point(x, y)) for g, before in _paint[1]) else None


def in_yard(x, y):
    """On the land of a works, a terminal or a yard. What stands there and says nothing about itself is a hall, a tank or a silo, never a block of offices."""
    return on_land(x, y, "industrial", "port", "depot")


def silent_home(b, x, y):
    """A building without a word about its use, on land where people live and nothing else is marked: a home, never an office."""
    if b["cls"] or b["sub"] or b.get("home") or not on_land(x, y, "residential"): return False
    return not on_land(x, y, "retail", "commercial", "industrial", "school", "college", "university", "hospital", "religious")


def notes(folder, project):
    """What helpers saw, from the .csv files in packs/<city>/steps/: (x, y, row). project turns longitude and latitude into metres in the city."""
    out = []
    for f in sorted(folder.glob("*.csv")):
        with open(f, newline="", encoding="utf-8") as h:
            out += [(*project(float(r["lon"]), float(r["lat"])), r) for r in csv.DictReader(h) if r["wall"] or r["colour"]]
    return out


def noted(found, boxes, near=3):
    """Which building each note is about: {number of the box: row}. A note gives the middle of the building's box, so it fits one within a few metres or none."""
    out = {}
    for x, y, r in found:
        d, i = min((((a + c) / 2 - x) ** 2 + ((b + e) / 2 - y) ** 2, i) for i, (a, b, c, e) in enumerate(boxes))
        if d <= near * near: out[i] = r
    return out


def trim(b, x, y, colour):
    """The paint of the frames and the gable of an old house in the wall colour it got from look(), as a number, see paint(). A house that took a colour of its neighbourhood takes the frames that go with it there."""
    own, near = paint(b, x, y); fits = [own[1]] if own and own[0] == colour else [t for c, t in near or [] if c == colour]
    return fits[int(b["id"][4:8], 16) % len(fits)] if fits else 0


def look(b, x, y, hand, note=None):
    """-> style name, wall colour, roof colour or None, flag bits saying where they came from."""
    own, near = paint(b, x, y); b = dict(b, yard=in_yard(x, y) or b["front"] < CFG["sea_level"] + .6, homes=silent_home(b, x, y), paints=near and [c for c, _ in near]); style, colour = pick(b, x, y); src = GUESS
    if own: colour, src = own[0], COLOUR
    material = recorded(b["id"], "facade_material")
    if material:
        s = _style(material, b, style); src = MATERIAL
        if s != style: style, colour = s, PALETTE[s][int(b["id"][:6], 16) % len(PALETTE[s])]
    c = _hex(recorded(b["id"], "facade_color"))
    if c: colour, src = c, COLOUR
    if note:                                          # two photographers make a colour known. With one it is used, and the list of photos wanted still asks for it
        if note["wall"]:
            s = _style({"stucco": "plaster"}.get(note["wall"], note["wall"]), b, style)
            if s != style: style, colour = s, PALETTE[s][int(b["id"][:6], 16) % len(PALETTE[s])]
        colour = _hex(note["colour"]) or colour; src = COLOUR if note["colour"] and note["link_2"] else max(src, MATERIAL)
    roof = _hex(recorded(b["id"], "roof_color"))
    if hand:
        style, colour, roof = hand.get("style", style), hand.get("color", colour), hand.get("roof", roof)
        if "color" in hand or "style" in hand: src = HAND
    return style, colour, roof, (src << 3) | (ROOF_KNOWN if roof else 0)
