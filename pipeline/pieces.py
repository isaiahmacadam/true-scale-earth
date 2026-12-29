# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""The pieces of one building from level to level (04_buildings.py), and a check that none of them stands above everything that the scan saw there."""
import numpy as np, shapely
from shapely.geometry import Polygon
from scipy import ndimage as ndi


def apart(region, tall, wx, wy):
    """Which pieces of a building go on up to the next level, and which end here? Asked piece by piece: a tower and the trees on the low roof beside it
    were once taken together, the tower was 86% of the area, and so the trees became pillars of 91 m. -> pieces that go up, pieces that end"""
    up, low = [], []
    for g in region:
        on = shapely.contains_xy(g, wx, wy); (up if not on.any() or tall[on].mean() > .5 else low).append(g)
    return (up, low) if up else (region, [])


def setback(g, z, level, tall, wx, wy):
    """On an almost full next floor, look for a solid terrace left at the previous height.
    The grid is half a metre. Close single gaps between returns, open away narrow fringes."""
    low = ~tall & (np.abs(z - level) < 1.6)
    if low.sum() < 128: return None
    low &= shapely.contains_xy(g, wx, wy)
    if low.sum() < 128: return None
    patches, _ = ndi.label(ndi.binary_opening(ndi.binary_closing(low), iterations=2))
    for i, bounds in enumerate(ndi.find_objects(patches), 1):
        patch = patches[bounds] == i
        if patch.sum() >= 128 and low[bounds][patch].mean() > .7:   # at least 32 m² at this level
            return ndi.binary_dilation(low, iterations=4) & ~tall   # trace to the wall or past the mapped edge
    return None


def terraces(prisms, cuts, look, steps, holes, accepted=None):
    """Split the affected floor last, leaving the tower and every small roof above it in place."""
    out = []
    cuts = sorted(cuts, key=lambda c: c[1])
    for original, lo, hi in prisms:
        g = original
        for q, at, strip in cuts:
            if original is not q or not lo + 1.5 < at < hi - 3: continue
            # Do not take any support from rooms, screens or a storey above the terrace.
            above = [p for p, bottom, _ in prisms if abs(bottom - hi) < .01 and p.intersects(strip)]
            support = shapely.union_all(above)
            pieces = shapely.get_parts(g.difference(strip.difference(support)))
            if not len(pieces): continue
            upper = max(pieces, key=lambda p: p.area).simplify(.25)
            if upper.geom_type != "Polygon" or not upper.is_valid or upper.area < .75 * g.area or g.area - upper.area < 25: continue
            # Simplification can nick a corner outside the cut. Allow only one square centimetre of roundoff.
            terrace = g.difference(upper)
            if upper.minimum_clearance < .1 or any(terrace.intersection(p).area > .0001 for p, bottom, _ in prisms if abs(bottom - hi) < .01): continue
            # Trace can join separate returns or cut right across a second wing. Check the actual area
            # to be lowered a second time in the original grid, before accepting the split.
            if sum(p.area > 8 for p in pieces) > 1 or upper.difference(g).area > .01: continue
            # A wall thinner than 2 m can be left standing along a planted edge. The same 8 m² as in trace().
            opened = upper.buffer(-1, join_style="mitre").buffer(1.01, join_style="mitre")
            if upper.difference(opened).area > 8: continue
            z = look(terrace)
            if len(z) < 100 or abs(np.median(z) - at) > 1.6 or np.mean(z < (at + hi) / 2) < .75: continue
            # 49 proposed cuts on 48 buildings. Quartiles of cell-to-cell steps .03 and .16 m,
            # upper fence .355 m. Below it, rough patches with many echoes can still be crowns.
            step = steps(terrace)
            if step > .35 or step > .16 and holes(terrace) > .53: continue
            if accepted is not None: accepted.append((hi, at, terrace))
            out.append([g, lo, at])
            g, lo = upper, at
        out.append([g, lo, hi])
    return out


def court(prisms, record, accepted=None):
    """A measured court in heights.json. Move the existing continuous floor and its joint together.
    The survey outline clears only the wall standing on it. It must not cut a support under another storey."""
    clear, level = Polygon(record["clear"]), record["level"]
    floors = [i for i, (g, lo, hi) in enumerate(prisms) if abs(hi - level) < .5 and lo < level and g.intersects(clear)]
    if len(floors) != 1: raise ValueError(f"check the measured floor of {record['id']}")
    floor, _, old = prisms[floors[0]]
    out = []
    for i, (g, lo, hi) in enumerate(prisms):
        if i == floors[0]: hi = level
        elif lo == old and g.intersection(floor).area > 0:
            lo = level
            upper = g.difference(clear) if g.intersects(clear) else g
            if upper.geom_type != "Polygon" or upper.is_empty or not upper.is_valid or lo >= hi:
                raise ValueError(f"check the measured court of {record['id']}")
            if any(p.intersection(g).difference(upper).area > .0001 for p, bottom, _ in prisms if bottom == hi):
                raise ValueError(f"the court cuts a support of {record['id']}")
            if accepted is not None and upper.area < g.area: accepted.append((hi, level, g.difference(upper)))
            g = upper
        out.append([g, lo, hi])
    return out


def surveyed_roof(b, survey):
    """Replace the levels of one unchanged footprint from a newer scan. The ground and street stay as built."""
    if b["id"] != survey["id"]: raise ValueError(f"roof survey for {survey['id']} does not match building {b['id']}")
    if b["src"] != "lidar" or b["gable"]: raise ValueError(f"expected a flat lidar roof for {b['id']}")
    old = b["prisms"]
    if not old: raise ValueError(f"missing original roof for {b['id']}")
    bottom = min(p["z"][0] for p in old)
    feet = [p for p in old if p["z"][0] == bottom]
    top = max(p["z"][1] for p in old)
    if top != survey["previous"]: raise ValueError(f"roof of {b['id']} now at {top} m, expected {survey['previous']} m")
    if len(feet) != 1 or feet[0]["i"]: raise ValueError(f"changed ground parts for roof survey of {b['id']}")
    footprint = Polygon(feet[0]["o"])
    if not footprint.is_valid or not footprint.equals(Polygon(survey["outline"])):
        raise ValueError(f"changed outline for roof survey of {b['id']}")
    if not survey.get("source") or not survey.get("date"): raise ValueError(f"missing roof survey source for {b['id']}")

    def part(ring, lo, row):
        # Step 09 drops parts no taller than 80 cm. They cannot support the next level.
        if not np.isfinite(row["level"]) or row["level"] - lo <= .8 or type(row["pe"]) is not int or row["pe"] not in range(256):
            raise ValueError(f"check the surveyed roof of {b['id']}")
        return dict(o=ring, i=[], z=[lo, row["level"]], survey_edge=row["pe"])

    parts = [part(feet[0]["o"], bottom, survey)]
    for row in survey["above"]:
        if type(row["on"]) is not int or row["on"] not in range(len(parts)): raise ValueError(f"missing roof support for {b['id']}")
        support = parts[row["on"]]
        g, lo = Polygon(row["o"]), support["z"][1]
        if not g.is_valid or g.is_empty or not Polygon(support["o"]).covers(g):
            raise ValueError(f"unsupported surveyed roof of {b['id']}")
        if any(p["z"][1] > lo and row["level"] > p["z"][0] and g.intersection(Polygon(p["o"])).area > 0 for p in parts):
            raise ValueError(f"overlapping surveyed roofs of {b['id']}")
        parts.append(part(row["o"], lo, row))
    b["prisms"] = parts
    b["top"] = max(p["z"][1] for p in parts) - b["front"]


def excess(ring, holes, top, front, look):
    """Metres by which a piece stands above the highest tenth of what the scan saw inside its outline, 0 when most of it is right.
    look(polygon) gives the scanned heights in it."""
    p = Polygon(ring, holes).buffer(0); q = p.buffer(-.5); z = look(q if q.area > 4 else p)
    if len(z) < 16 or top - np.median(z) < .35 * (top - front): return 0.
    return max(0., float(top - np.percentile(z, 90)))


def leaves(p, look, share, roof, rise, steps=lambda p: 0.):
    """Is a low part on a roof really the trees that grow there? A crown is rough and lets part of the light through, so most pulses come back with
    several echoes. A room, a screen or a tank has a top. look(polygon): scanned heights, share(polygon): how much of the scan came back in several
    echoes, roof: height of the roof it stands on, rise: its own height, steps(polygon): how much the height changes from one half metre to the next, in
    the middle. Above 35 m hardly any trees grow and the same signs mean machines: measured on 7,081 parts, 4% look like this on roofs below 30 m and 0.4%
    above. A thin wall round machines is as rough, but nothing of it is left 1.5 m further in. A narrow piece of up to 30 m2 is the edge of a crown.
    A slice cut out of a crown at one height looks level as a whole and is still rough from step to step: on the 340 parts with many echoes, each looked at
    in the scan, rooms and machines change by .02 to .12 m and crowns by .16 or more. Above 27 m the conveyors of grain silos look the same, and so does
    a long ridge of glass, which is level from end to end. A roof of open beams lets the light through like a crown, but its beams lie at one height:
    see even(). Of 231 parts taken for trees, two were such roofs, of 76 and 166 m2 with .56 and .55 at one height. The next large one, a crown, has .32."""
    if roof > 35 or rise > 9: return False
    narrow = p.buffer(-1.5).is_empty
    if narrow and p.area > 30: return False
    q = p.buffer(-.7); q = q if q.area > 4 else p; z = look(q)
    if len(z) < 16: return False
    if (e := even(z)) > .75 or e > .45 and p.area > 40: return False      # a small piece of a crown can lie at one height by chance
    level, many = float((np.abs(z - np.median(z)) < .5).mean()), share(q)
    if level < .5 and many > .6 and not narrow: return True
    return roof < 27 and many > (.6 if narrow else .53) and steps(p) > .16 and not (level > .7 and long(p) > 5)


def even(z, band=.3):
    """The largest share of scanned heights that lies within `band` metres."""
    z = np.sort(z); return float((np.searchsorted(z, z + band, "right") - np.arange(len(z))).max() / len(z))


def long(p):
    """How many times longer than wide an outline is."""
    c = shapely.get_coordinates(shapely.minimum_rotated_rectangle(p)); a, b = sorted(np.hypot(*(c[k + 1] - c[k])) for k in (0, 1)); return b / max(a, .1)
