# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Apartment towers: which buildings are homes, when they were built, and what that says about their look.

Year built and ownership come from the city's property tax records, joined to each building through the parcel it stands
on. The records say nothing about a facade, so glass colour, frame colour and balconies stay guesses, but guesses that fit
the decade. Reads the finished tiles and writes homes.bin, so it repacks nothing: run it again after step 09. A city
without such records simply has no homes.bin, and its buildings keep the look that looks.py gave them.

Below the towers come the walk-ups of three or four floors. Their age decides too: brick with pale lintels and a cornice until 1930,
plain stucco until 1959, balconies and painted panels until 1979, balconies and white trim after that. Brick is a guess for the
first kind, but one that fits what was built then, and only its muted colours are used.

The warehouses in fronts.json name the zone of old warehouses, where the city's zoning rules ask for masonry in earth tones and for windows
of several panes. So brick is no wild guess there. Loading docks lie on the uphill side of the streets that once had a rail
line, under steel canopies, and `docks` says which streets these are and which way the docks look.

Shops, offices and workshops go by their decade too, outside the zones that fronts.json lists under `leave` (downtown, whose streets are
described one by one). The records know the year and whether the zone is for trade or for industry. That a shop of 1912 has muted
brick, one of 1950 pale stucco and one of 1970 bands of windows with painted panels is a guess, as are all the colours.

Concrete towers come in four kinds of front, FRONTS. Which one a tower gets is a guess from its shape, unless someone has
seen it: those are listed in cities/<city>/fronts.json with a photo.
"""
import collections, container, gzip, json, re, struct
import numpy as np, shapely
from common import *
from looks import COLOUR, HAND, MATERIAL
from modelled import without
from open_data import DATA, DIR, city_layer
from styles import STYLES, TRIM
from tiles import halls, streets

TALL, LOW, MANY = 16, 7, 8                          # metres from which this step speaks, the same for a podium beside a condo tower, and how many condos make a condo building
HOUSE, PLAIN = 200, 1931                            # square metres from which a low building can be a block of flats, and since when they are plain stucco
BLOCK, TOP = 300, 27                                # the same for the older ones, among which are large wooden houses, and how high those can be
CONDO, SLAB, STUCCO, BRICKS, RIBBON, SHED = (STYLES[k] for k in ("condo", "slab", "stucco", "brick", "ribbon", "shed"))
OLD, GLASS_FROM, BLUE_FROM, NOW_FROM = 1950, 1985, 2000, 2013  # before concrete towers, when towers turned to glass, when the glass turned blue, and today's kind
FRAMES = {1: ["#d9d4c8", "#cfc6b6", "#dcd9d2", "#c9c2b6", "#d8cdbd"], 2: ["#d4d6d4", "#c9cdcd", "#dcdcd8", "#bfc5c6"], 3: ["#e4e5e3", "#d5d8d8", "#b9bec0", "#eceae6"]}
BRICK = ["#a5705a", "#b07f68", "#9a6a58"]           # recorded as brick, in a tower: brick panels between the glass
WALKUP = {1: ["#d9d0b6", "#cfd0c4", "#c3cdb8", "#dcc7b4", "#e0dccf", "#bfc9c8", "#dccf9f"], 2: ["#dcd6c6", "#d3c8b0", "#e2dfd7", "#c6b99f", "#cdcbc4"], 3: ["#d6bfa4", "#dcc3b4", "#bfc7c6", "#cfb39c", "#dcd6c8", "#b4bdba", "#cbb999"]}      # stucco by age, all pale: a guess stays quiet
FRONTS = ["punched", "bands", "fins", "ends"]       # painted wall with single windows; window bands; dark strips between pale balconies; bare ends. In the order of FRONT in src/city/homes.js
CONCRETE = [["#e4e1d8", "#ddd4c0", "#cfc8b9", "#cbcac4", "#d9c2ad", "#e2d6b4", "#eceae4"], ["#c9bb9f", "#d6d0c2", "#bfb4a2", "#dcd8ce"], ["#5e4e42", "#6b5c50", "#57524d", "#7b6b5b"], ["#dedbd2", "#d3d0c8", "#cdc3b1", "#b9b4aa", "#e6e4de"]]
MASONRY = ["#857064", "#8f7967", "#a48f78", "#786459", "#ad9c86", "#94796a", "#80695f"]      # the muted brick of apartment blocks from before 1931
EARTH = ["#96604e", "#a5705a", "#8a5a48", "#a98468", "#b39a7c"]      # the masonry of a warehouse whose colour nobody has recorded
# Shops and offices, workshops and halls, by decade: see trade(). The number is the era in the shader. All muted: a guess stays quiet
SHOPS = {0: ["#e0dccf", "#d9d0b6", "#c3c9bd", "#dcc7b4", "#b9c4c4", "#cfd0c4", "#c9ad95", "#a9b3a6"], 1: ["#cdc8bb", "#bab2a1", "#dad6ca", "#a9a599", "#c2b49a", "#d9cdb4", "#b3b6b1"],
         2: ["#d9c3ac", "#cbb4a2", "#e3d9c6", "#b9c2bf", "#c4a793", "#d8cfc0", "#bdb3a2"], 3: ["#8c8f90", "#b8b5ae", "#6f6964", "#d6d4ce", "#a08c79", "#565b5d", "#c9c4b8"]}
WORKS = {0: ["#8b7567", "#9a8574", "#b7b0a1", "#a59a8b", "#7f7a72", "#c4bdae"], 1: ["#c9c2b2", "#a98f7a", "#b7b4aa", "#929c99", "#d4cdbb", "#9d8472"], 2: ["#c5c3ba", "#b1babb", "#d3ccb9", "#a9b1a4", "#c0ab91", "#dcd9d0"], 3: ["#cfcdc6", "#b5b9ba", "#dcdad4", "#a4a9ab", "#c6bda9"]}
SEEN = ROOT / "cities" / CITY / "fronts.json"


def rgb(h): return [int(h[i:i + 2], 16) for i in (1, 3, 5)]


def tile(f):
    """-> metadata and arrays of one tile, whole numbers as int64."""
    meta, d = container.unpack(f.read_bytes()); return meta, {k: v.astype(np.int64) if v.dtype.name != "float32" else v for k, v in d.items()}


def buildings(f):
    """The packed buildings of one tile: index, key, top above the street, and a point inside the highest part."""
    m, a = tile(f); q = o = 0; best, body, under, foot = {}, {}, {}, collections.defaultdict(list)
    rise = halls(a); sloped = {int(a["pb"][p]) for p in rise}
    for p, (b, n, (low, top)) in enumerate(zip(a["pb"], a["pr"], a["pz"].reshape(-1, 2))):
        top += round(rise.get(p, 0) * 100)                          # up to the ridge
        size = int(a["rn"][q:q + n].sum()); ring = a["xy"][o:o + 2 * a["rn"][q]].reshape(-1, 2); q += n; o += 2 * size
        first = best[b][1] if b in best else ring[0]                 # the first corner of the first part names the building
        size = shapely.Polygon(ring).area if len(ring) > 2 else 0; room = b in best and int(b) not in sloped and low > a["bz"][b * 4] + 800 and top - low < 700 and size < .3 * under[b]      # the room of the elevator is no storey, tile.worker.js has the same rule
        if not room: under[b] = size
        if b not in best or top > best[b][0] and not room: best[b] = (top, first, ring)
        if len(ring) > 2 and low <= a["bz"][b * 4] + 300: foot[b].append(ring)
        if len(ring) > 2 and (bulk := (top - low) * shapely.Polygon(ring).area) > body.get(b, (0,))[0]: body[b] = (bulk, ring)
    for b, (top, first, ring) in best.items():
        if len(ring) < 3: continue
        c = shapely.Polygon(ring / 50 + [m["x"], m["y"]]).buffer(0).representative_point()
        yield dict(body=shapely.Polygon(body[b][1] / 50 + [m["x"], m["y"]]).buffer(0) if b in body else shapely.Polygon(ring / 50 + [m["x"], m["y"]]).buffer(0), key=(int(first[0] + round(m["x"] * 50)), int(first[1] + round(m["y"] * 50)), int(a["bz"][b * 4 + 3])), top=(top - a["bz"][b * 4]) / 100, area=sum(shapely.Polygon(x).area for x in foot[b]) / 2500, c=c,
                   style=int(a["bstyle"][b]), known=int(a["bflag"][b]) >> 3 & 3, home=bool(a["bflag"][b] & 4), rgb=[int(v) for v in a["brgb"][b * 6:b * 6 + 3]])


def front(b):
    """A likely front for a concrete tower: long ones have bare ends, those with cut corners have bands or strips. -> number in FRONTS"""
    p = np.array(b["body"].minimum_rotated_rectangle.exterior.coords); w, l = sorted(np.hypot(*(p[1:3] - p[:2]).T)); corners = len(b["body"].simplify(.8).exterior.coords) - 1
    odds = [2, 2, 0, 6] if l > 1.35 * w else [2, 4, 3, 1] if corners >= 8 and b["top"] > 40 else [5, 2, 1, 4]
    return int(np.searchsorted(np.cumsum(odds) / sum(odds), (b["key"][2] * 13 + b["key"][1]) % 97 / 97, "right"))


def floors(b, style, era=1, trade=False):
    """Height of a storey: usual for a tower; in a walk-up what makes its floors end at the roof, as the ground floor is 3.4 m high in the shader."""
    if style == BRICKS and era == 1: h = b["top"] - 5.2; return float(np.clip(h / max(1, round(h / 3.9)), 3.3, 4.5))      # above a ground floor of 4.2 m, and a parapet of 1 m
    if style == SHED: return float(np.clip(b["top"] if b["top"] < 7.5 else b["top"] / round(b["top"] / 5), 3.4, 9))        # a hall is one floor as high as itself
    if style == RIBBON or trade: h = b["top"] - 4.2 - .6; return float(np.clip(h / max(1, round(h / (3.3 if style == STUCCO else 3.7))), 3., 4.4))
    if style not in (STUCCO, BRICKS): return 2.75 if style == SLAB else 2.9
    h = b["top"] - 3.4 - .3; return float(np.clip(h / max(1, round(h / (3. if style == BRICKS else 2.7))), 2.5, 3.4 if style == BRICKS else 3.1))


def walkup(b, rows, year, homes, strata):
    """A block of flats of three or four floors, or None. Pitched roofs, houses and whatever is known to be of brick or stone stay as they are."""
    zone = collections.Counter(re.match("[A-Z]*", r["zoning_district"] or "")[0] for r in rows).most_common(1)
    if b["known"] in (HAND, MATERIAL) or not homes or year < PLAIN or b["area"] < HOUSE or not LOW <= b["top"] < TALL or b["style"] in (STYLES["house"], STYLES["shed"], STYLES["brick"], STYLES["stone"]): return None
    if strata < 4 and not (zone and zone[0][0] in ("RM", "FM", "R", "CD", "DEOD", "C")): return None
    era = 1 if year < 1960 else 2 if year < 1980 else 3
    return STUCCO, era, year, b["rgb"] if b["known"] == COLOUR else rgb(WALKUP[era][(b["key"][2] * 7 + b["key"][0]) % len(WALKUP[era])])


def prewar(b, year, homes):
    """An apartment block from before 1931, or None."""
    if b["known"] == HAND or not homes or not 1885 < year < PLAIN or b["area"] < BLOCK or not LOW <= b["top"] < TOP or b["style"] in (STYLES["house"], STYLES["shed"]): return None
    return BRICKS, 2, year, b["rgb"] if b["known"] == COLOUR or b["known"] == MATERIAL and b["style"] in (BRICKS, STYLES["stone"]) else rgb(MASONRY[(b["key"][2] * 7 + b["key"][0]) % len(MASONRY)])


def warehouse(b, rows, year, area):
    """An old warehouse in one of the zones of fronts.json, or None."""
    if not any(r["zoning_district"] == area["zone"] for r in rows) or b["known"] == HAND or not 5 < b["top"] < 30: return None
    return BRICKS, 1, year, b["rgb"] if b["known"] == COLOUR or b["known"] == MATERIAL and b["style"] in (BRICKS, STYLES["stone"]) else rgb(EARTH[(b["key"][2] * 7 + b["key"][0]) % len(EARTH)])


def canopy(b, area, lines):
    """Where someone stands on the street before the loading dock of a warehouse, or None."""
    if any(b["body"].contains(shapely.Point(p)) for p in area["without"]): return None
    c = b["body"].centroid; lx, ly = np.array(area["look"]) / np.hypot(*area["look"]); near = []
    for on in lines:
        p = on.interpolate(on.project(c)); dx, dy = p.x - c.x, p.y - c.y; d = on.distance(b["body"])
        if d < 16 and dx * lx + dy * ly > .8 * np.hypot(dx, dy): near.append((d, [round(p.x, 1), round(p.y, 1)]))
    return min(near)[1] if near else None


def trade(b, rows, year, leave):
    """A shop, an office, a workshop or a hall, by the decade of its lot, or None. Not in the zones in `leave`, not for towers, not for garden sheds."""
    if not rows or not 1885 < year or b["known"] == HAND or b["home"] or b["area"] < 60 or b["top"] >= TALL + 4 or b["style"] in (STYLES["house"], STYLES["stone"]) or any(r["zoning_district"].startswith(tuple(leave)) or r["zoning_classification"] == "Historical Area" for r in rows): return None
    if b["known"] == MATERIAL and b["style"] != BRICKS: return None
    works = all(r["zoning_classification"] == "Industrial" for r in rows) or b["style"] == SHED; n = b["key"][2] * 7 + b["key"][0]; pick = lambda l: rgb(l[n % len(l)])
    age = 0 if year < 1931 else 1 if year < 1960 else 2 if year < 1980 else 3 if year < 2000 else 4
    if b["known"] == MATERIAL: j = BRICKS, 2 if age < 2 else 0, pick(MASONRY)
    elif works and b["area"] > 250: j = (BRICKS, 1, pick(WORKS[0])) if age == 0 and b["top"] > 6 else (SHED, max(1, min(age, 3)), pick(WORKS[max(1, min(age, 3))]))
    elif age == 0: j = (BRICKS, 2, pick(MASONRY)) if n // 7 % 5 < 3 else (STUCCO, 1, pick(SHOPS[0]))
    elif age == 1: j = STUCCO, 1, pick(SHOPS[0])
    else: j = RIBBON, age - 1, pick(SHOPS[age - 1])
    return j[0], j[1], year, b["rgb"] if b["known"] == COLOUR else j[2]


def judge(b, rows, mates):
    """What the records of its parcel say about a building; mates is how high the others on that parcel are. -> style, era (0 to 3), year, wall colour; or None to leave the building as it is."""
    years = [int(r["year_built"]) for r in rows if r["year_built"]]; year = int(np.median(years)) if years else 0
    strata = sum(r["legal_type"] == "STRATA" for r in rows); zone = collections.Counter(r["zoning_classification"] for r in rows).most_common(1)
    zone = zone[0][0] if zone else ""; homes = strata >= MANY or b["home"] or zone == "Residential"
    if zone != "Historical Area" and (old := prewar(b, year, homes)): return old
    if rows and zone != "Historical Area" and b["top"] < TALL and not (strata >= MANY and mates and max(mates) >= TALL) and (low := walkup(b, rows, year, homes, strata)): return low
    if b["known"] == HAND or b["top"] < (LOW if strata >= MANY and mates and max(mates) >= TALL else TALL) or not homes or not rows: return None
    if zone == "Historical Area" and not (b["top"] > 40 and year >= BLUE_FROM): return None      # old quarters look after themselves
    era = 3 if not year or year >= NOW_FROM else 2 if year >= BLUE_FROM else 1 if year >= GLASS_FROM else 0     # no year yet: too new for the records
    if not year and strata < MANY: return None
    if 0 < year < OLD: return None                    # brick and stone apartment blocks from before the war are no concrete towers
    if era and strata < MANY and sum(h >= TALL for h in mates) > 0: return None       # one year for several rental towers: it is that of the newest, so it says nothing about this one
    pick = lambda l: l[(b["key"][2] * 7 + b["key"][0]) % len(l)]
    if b["known"] == COLOUR: colour = b["rgb"]
    elif b["known"] == MATERIAL and b["style"] == STYLES["brick"]: colour = rgb(pick(BRICK))
    else: colour = rgb(pick(FRAMES[era] if era else CONCRETE[front(b)]))
    if era == 0 and b["known"] == MATERIAL and b["style"] != SLAB: return None                    # an old brick or stone block stays one
    return (CONDO if era else SLAB), era, year, colour


def main():
    if not (DIR / "taxes.parquet").exists(): print("no tax records for this city, nothing to do"); return
    import pyarrow.parquet as pq
    tax = collections.defaultdict(list)
    for r in pq.read_table(DIR / "taxes.parquet").to_pylist(): tax[r["land_coordinate"]].append(r)
    lots = [r for r in city_layer("parcels") if r["tax_coord"] in tax]; tree = shapely.STRtree([r["g"] for r in lots])
    out, seen, all_, on = [], collections.Counter(), [], collections.defaultdict(list)
    for f in sorted((OUT / "tiles").glob("*.bin")):
        for b in buildings(f): b["lots"] = [lots[k]["tax_coord"] for k in tree.query(b["c"], "intersects")]; all_.append(b); [on[k].append(b) for k in set(b["lots"])]
    sights = json.loads(SEEN.read_text())["list"] if SEEN.exists() else []; known, murals, docks, trims = [], {}, {}, {}
    area, leave = (json.loads(SEEN.read_text()).get(k) for k in ("warehouses", "leave")) if SEEN.exists() else (None, None); lines = [shapely.LineString(s["line"]) for s in streets() if s["name"] in area["docks"]] if area else []
    for b in all_:
        rows = [t for k in b["lots"] for t in tax[k]]; j = area and warehouse(b, rows, int(np.median([int(r["year_built"]) for r in rows if r["year_built"]] or [0])), area)
        if j and (p := canopy(b, area, lines)): docks[len(out)] = p
        j = j or judge(b, rows, [o["top"] for k in set(b["lots"]) for o in on[k] if o is not b])
        years = [int(r["year_built"]) for r in rows if r["year_built"]]; t = None if j or leave is None else trade(b, rows, int(np.median(years or [0])), leave); j = j or t
        face = front(b) if j and j[0] == SLAB else 0
        for s in sights:
            if b["top"] > TALL and b["body"].distance(shapely.Point(s["at"])) < 3: face = FRONTS.index(s["front"]); j = (SLAB, 0, j[2] if j else 0, rgb(s["wall"])); known.append(b["key"]); murals |= {len(out): s["mural"]} if "mural" in s else {}; trims[len(out)] = TRIM.index(s.get("trim"))
        if j: out.append((b["key"], (*j, face, round(floors(b, j[0], j[1], bool(t)) * 25)))); seen[(["old shop or office", "warehouse", "apartment block or shop until 1930"][j[1]] if j[0] == BRICKS else ["", "walk-up or shop until 1959", "walk-up until 1979", "walk-up from 1980"][j[1]] if j[0] == STUCCO else ["", "shop or office until 1979", "shop or office until 1999", "shop or office from 2000"][j[1]] if j[0] == RIBBON else ["", "workshop until 1959", "workshop until 1979", "workshop from 1980"][j[1]] if j[0] == SHED else ["concrete tower", "1985 to 1999", "2000 to 2012", "2013 and later"][j[1]]), "was right" if b["style"] == j[0] else "was wrong"] += 1
    a = dict(key=np.array([k for k, _ in out], np.int32).reshape(-1), style=np.array([j[0] for _, j in out], np.uint8), era=np.array([j[1] for _, j in out], np.uint8), year=np.array([j[2] for _, j in out], np.uint16), rgb=np.array([j[3] for _, j in out], np.uint8).reshape(-1), front=np.array([j[4] for _, j in out], np.uint8), fh=np.array([j[5] for _, j in out], np.uint8), seen=np.array([k in known for k, _ in out], np.uint8), trim=np.array([trims.get(i, 0) for i in range(len(out))], np.uint8))
    head, blob = {"meta": {"source": "property tax records and parcels, " + DATA["licence"], "guessed": ["rgb and front, where seen is 0"], "murals": murals, "docks": docks}, "arrays": {}}, bytearray()
    for k, v in a.items(): blob += b"\0" * (-len(blob) % 4); head["arrays"][k] = [v.dtype.name, len(blob), int(v.size)]; blob += v.astype(v.dtype.newbyteorder("<")).tobytes()
    h = json.dumps(head, separators=(",", ":")).encode(); h += b" " * (-(len(h) + 4) % 4)
    (OUT / "homes.bin").write_bytes(gzip.compress(struct.pack("<I", len(h)) + h + bytes(blob), 9, mtime=0))
    lost, done = without([s for s in sights if not any(b["top"] > TALL and b["body"].distance(shapely.Point(s["at"])) < 3 for b in all_)])
    if done: print("have a hand-made model now, their lines in fronts.json do nothing:", [s["at"] for s in done])
    assert len(known) + len(done) == len(sights), f"fronts.json: {len(sights)} towers, {len(known)} found, look at {[s['at'] for s in lost]}: the point has to lie on the largest block"
    print(collections.Counter(FRONTS[j[4]] for _, j in out if j[0] == SLAB)); print(len(out), "buildings,", (OUT / "homes.bin").stat().st_size, "bytes"); [print(f"{n:5}", *k) for k, n in sorted(seen.items())]


if __name__ == "__main__": main()
