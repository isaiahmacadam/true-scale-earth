# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Building permits: what was torn down since the laser scan, and how many storeys stand there now.

The scan is ten years old, and the open map keeps outlines of buildings that are long gone. The City's list of permits names every
demolition and the storeys of every new building since 2017. A permit is only a plan, so it counts here when something else says that it
was carried out: the tax roll has a building of that year, or no building at all, or the open map shows the new one or the site.
Only the date, the address, the kind of work and use and the description are fetched, never who applied. A city without such a list
keeps what the map and the scan say."""
import collections, datetime, math, re
import numpy as np, shapely

SCAN = 2017                                         # permits before this year are for buildings that the scan has seen
WAIT = 120                                          # days between a demolition permit and the day we believe it
NUMBER = dict(one=1, two=2, three=3, four=4, five=5, six=6, seven=7, eight=8, nine=9, ten=10, eleven=11, twelve=12)
STOREYS = re.compile(r"\b(\d+|" + "|".join(NUMBER) + r")\s*(?:\([^)]*\))?\s*[-– ]?\s*(?:1/2)?\s*-?\s*stor(?:e?y|ies)")
SMALL = re.compile(r"laneway|accessory|garage \(")    # a second, small building on the lot
HOUSE = re.compile(r"(?:one|two|single|multi)[- ]?(?:family|detached)|duplex|multiplex|detached house|multiple (?:conversion )?dwelling")     # a garage or a laneway house often comes in the same permit
HOMES = re.compile(r"residential|dwelling|rental|apartment|condo|social housing")
WHOLE = re.compile(r"\bto grade\b|demolish (?:the|this) existing (?!accessory|garage|portion)[\w ]{0,40}building on this site")      # wins over PART: such permits often speak of the basement or of salvage too
PART = re.compile(r"partial|portion|interior|below[- ]grade|(?:demolish|remove|deconstruct)[a-z]* (?:the |this |an? |existing |exisiting |detached |fire[- ]damaged? )*(?:garage|accessory|shed|carport|canopy|awning|pool|shell)")
BURNT = re.compile(r"\bfire[- ]+damage|damaged? (?:by|due to) (?:a )?fire|\bburnt down")


def storeys(text):
    """To construct a 14-storey (13 floors) hotel -> 14"""
    m = STOREYS.search((text or "").lower()); return int(NUMBER.get(m[1], m[1])) if m else None


def tall(n, office):
    """Metres from the street to the roof of a building of n storeys: the middle of what the scan measured on 650 buildings of 8
    storeys and more whose storeys the map knows, offices 4.0 to 4.2 m each, homes 2.9 to 3.1."""
    return n * 4.05 if office else 2.9 * n + 3


def months(n):
    """How long a building of n storeys takes, from the permit to the day when people move in. A rule of thumb, not a source."""
    return 14 + .8 * n


def day(v): return v if isinstance(v, datetime.date) else datetime.date.fromisoformat(str(v)[:10])


def read(rows, lots, spots):
    """Permits on lots -> {lot: dict(homes=[day of a permit for a new house], down=[(day, storeys or None, whether it had burnt)], up=[(day, storeys or None, office)])}. spots: address -> point, for permits whose own point lies on the street."""
    tree = shapely.STRtree(lots); out = collections.defaultdict(lambda: dict(down=[], up=[], homes=[]))
    for r in rows:
        when = day(r["issuedate"]); say = (r["projectdescription"] or "").lower()
        fresh = r["typeofwork"] == "New Building"; small = fresh and bool(SMALL.search(say))
        if when.year < SCAN or small and not HOUSE.search(say) or r["typeofwork"] != "New Building" and PART.search(say) and not WHOLE.search(say): continue
        at = tree.query(r["g"], "within")
        if not len(at) and spots.get(place(r["address"])) is not None: at = tree.query(spots[place(r["address"])], "within")
        if not len(at): at = tree.query_nearest(r["g"], max_distance=12)
        if not len(at): continue
        use = str(r["propertyuse"])
        if fresh and HOUSE.search(say) and (storeys(say) or 2) < 4: out[int(at[0])]["homes"].append(when)
        if small: continue
        if r["typeofwork"] == "New Building": out[int(at[0])]["up"].append((when, storeys(say), "Office" in use and "Dwelling" not in use and not HOMES.search(say)))
        else: out[int(at[0])]["down"].append((when, storeys(say), bool(BURNT.search(say))))
    return out


def place(text, street=None):
    """1166 W PENDER STREET, Vancouver -> ("1166", "W PENDER"), from a permit or from the list of addresses alike"""
    m = re.match(r"0*(\d+)\s+([^,#]*)", f"{text} {street}" if street else text or "")
    return (m[1], re.sub(r"\s+(STREET|ST|AVENUE|AV|DRIVE|DR|ROAD|RD|WAY|PLACE|PL|LANE|CRESCENT|CR|BOULEVARD|BLVD)$", "", m[2].strip().upper())) if m else None


def judge(lot, year, today, b):
    """One building against the permits of its lot -> "gone", (storeys, whether they are offices) of what stands there now, the year of a house that
    took the place of an older one, or None: nothing to say.
    b: osm (whether a person drew the outline), seen (day the map last changed it), site (the map shows a building site there),
    floors and top (what the map says, and how high most of the roof is in the scan)."""
    up = max((q for q in lot["up"] if q[1]), key=lambda q: q[1], default=None); down = [q for q in lot["down"] if (today - q[0]).days > WAIT]
    high = max((q[1] for q in down if q[1]), default=None); beside = b["top"] > 9 and high and b["top"] > 4.6 * high + 6      # a lower building beside it was torn down
    # the open map can show the new building before the tax roll does: with its storeys, or in an outline changed long after the permit
    since = (b["seen"] - up[0]).days if up and b["osm"] and b["seen"] and not b["site"] and (today - up[0]).days > 730 else 0
    drawn = up and ((b["floors"] or 0) >= .7 * up[1] and b["top"] < 2.2 * b["floors"] or since > (365 if year == 0 else 730 if down and not beside else math.inf))
    if up and (year >= SCAN or drawn): return up[1:] if up[1] > 3 else None
    if year >= SCAN or not down or beside: return None
    when = max(q[0] for q in down); ago = lambda d: (today - max(d, when)).days / 30.4
    # built long ago by any measure, though nobody has told the map: the old outline stands in for the new one
    if not b["site"]:
        if up and up[1] > 4 and ago(up[0]) > 1.6 * months(up[1]): return (*up[1:], True)
        if b.get("house") and any(ago(d) > 2 * months(2) for d in lot.get("homes", ())): return when.year + 1
    if any(q[2] for q in down) or not b["osm"] or b["site"] or year == 0 or b["seen"] and when > b["seen"]: return "gone"
    return when.year + 1 if b.get("house") and (today - when).days > 365 else None      # somebody has mapped it since: the next house stands there


def of(outlines, facts, sites):
    """What the permits say about each outline -> list of "gone", (storeys, offices) or None.
    facts: per outline the dict b of judge() without site, and peak, the highest part of its roof; sites: outlines of building sites on the open map."""
    from open_data import DATA, DIR, city_layer
    if not {"permits", "parcels", "taxes"} <= set(DATA.get("sets", {})): return [None] * len(outlines)
    import pyarrow.parquet as pq
    built = collections.defaultdict(int)
    for r in pq.read_table(DIR / "taxes.parquet", columns=["land_coordinate", "year_built"]).to_pylist(): built[r["land_coordinate"]] = max(built[r["land_coordinate"]], int(r["year_built"] or 0))
    rows = city_layer("permits"); lots = [q for q in city_layer("parcels") if q["g"].geom_type in ("Polygon", "MultiPolygon")]; shapes = [q["g"].buffer(0) for q in lots]; tree = shapely.STRtree(shapes); dug = shapely.STRtree(sites)
    spots = {place(q["civic_number"], q["std_street"]): q["g"] for q in city_layer("addresses") if q["civic_number"] and q["std_street"]}
    if not rows: return [None] * len(outlines)      # a small area where nobody has asked for one
    said = read(rows, shapes, spots); today = max(day(r["issuedate"]) for r in rows); on = collections.defaultdict(list); out = [None] * len(outlines)
    for i, p in enumerate(outlines):
        k = max(tree.query(p, "intersects"), key=lambda k: shapes[k].intersection(p).area, default=None)
        if k is not None and int(k) in said: on[int(k)].append(i)
    for k, own in on.items():
        for i in own:
            f = dict(facts[i], site=len(dug.query(outlines[i].centroid, "within")) > 0, seen=day(facts[i]["seen"]) if facts[i]["seen"] else None); out[i] = judge(said[k], built[lots[k]["tax_coord"]], today, f)
        # a permit is for one building: the largest outline of the lot, unless the scan has seen it already. After a demolition it saw the one before
        new = [i for i in own if type(out[i]) is tuple]; best = max(new, key=lambda i: outlines[i].area, default=None)
        for i in new:
            if len(out[i]) > 2: out[i] = out[i][:2] if i == best and outlines[i].area >= 200 else "gone"       # one building in place of all that were torn down
        new = [i for i in new if out[i] != "gone"]
        for i in new:
            if i != best or outlines[i].area < 200 or not said[k]["down"] and any(facts[j]["peak"] > .8 * tall(*out[i]) for j in own): out[i] = None
    return out
