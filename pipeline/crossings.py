# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Where a walk or a cycleway changes its use along the way, in the direction and fractions of the source segment."""
from typing import NamedTuple
import shapely
from shapely.geometry import LineString, Point
from shapely.ops import substring
from common import levels


class Section(NamedTuple):
    source: dict
    start: float
    end: float
    level: str
    role: str | None
    line: LineString


def sections(s, measured=True):
    """Read the intervals before clipping, rounding corners or reversing a one-way track.

    A whole-way label fills gaps. Two conflicting labels on the same stretch leave its use unknown.
    Retain the original segment and range for access rules and for matching the crossing point.
    """
    g = s["geometry"]
    rules = [(r["value"], *(r["between"] or (0., 1.))) for r in s.get("subclass_rules") or []]
    for level, lo, hi in levels(s, measured):
        ends = sorted({lo, hi, *(x for _, a, b in rules for x in (a, b) if lo < x < hi)})
        for a, b in zip(ends, ends[1:]):
            roles = {v for v, start, end in rules if start <= (a + b) / 2 < end}
            role = next(iter(roles), s.get("subclass")) if len(roles) <= 1 else None
            line = g if a == 0 and b == 1 else substring(g, a, b, normalized=True)
            if line.length > 0: yield Section(s, a, b, level, role, line)


def style(tags, whole=False):
    """Paint evidence on one leg. A signal by itself only retains the existing pair on a whole, mapped crossing."""
    kind = tags.get("crossing")
    ink = tags.get("crossing:markings", "")
    tokens = {v.split(":")[0] for v in ink.split(";")}
    if "no" in tokens or kind == "unmarked": return None
    if tokens & {"zebra", "ladder"} or kind == "zebra": return "zebra"
    if tokens & {"lines", "yes"}: return "pair"
    # Both tags say the crossing is painted. The zebra pattern is an estimate when the style is missing.
    if not ink and kind in ("uncontrolled", "marked"): return "zebra"
    if whole and not ink and kind == "traffic_signals": return "signal"
    return None


def legs(g, points, whole):
    """Use only nodes on this part of the walk. Where divided approaches disagree, each owns its end."""
    at = {}
    for p, tags in points:
        if g.distance(p) > .15: continue
        d = g.project(p)
        k = style(tags, whole)
        at[d] = k if d not in at or k == at[d] else None
    ordered = sorted(at.items())
    start = 0.
    for i, (d, k) in enumerate(ordered):
        end = (d + ordered[i+1][0]) / 2 if i+1 < len(ordered) else g.length
        if i + 1 < len(ordered) and ordered[i+1][1] == k:
            # A single mapped way may turn between two separately marked roadways.
            # Split at the actual corner only when both legs have their own evidence.
            if k not in ("pair", "zebra"): continue
            chord = LineString([g.coords[0], g.coords[-1]])
            corners = [Point(p) for p in g.coords if d < g.project(Point(p)) < ordered[i+1][0]]
            corner = max(corners, key=chord.distance, default=None)
            if corner is None or chord.distance(corner) <= 1.2: continue
            end = g.project(corner)
        if k and end - start >= 3: yield substring(g, start, end), k
        start = end


def off_pavers(l, bare):
    """A small contact at a curb can be cut off. Keep the full stripe width outside the paving."""
    band = l.buffer(1.6, cap_style="flat")
    if not bare.intersects(band): return l
    touch = band.intersection(bare)
    if touch.area > .05 * band.area: return None
    at = shapely.line_locate_point(l, shapely.points(shapely.get_coordinates(touch)))
    if at.max() < 1: return substring(l, at.max() + .04, l.length)
    if at.min() > l.length - 1: return substring(l, 0, at.min() - .04)
    return None


def painted(walks, road, streets, points, rails, bare):
    """Ground-level paint axes only. Keep the separate walks, median gaps and access rules intact."""
    import math
    from shapely import STRtree
    nodes = STRtree([p for p, _ in points])
    roads = STRtree(streets)
    tracks = STRtree(rails)
    candidates = []
    for g, whole in walks:
        on = [points[i] for i in nodes.query(g, "dwithin", .15)]
        if not any(style(t, whole) for _, t in on): continue
        # Clip to each actual piece of carriageway. A median must never be bridged by the chord.
        x, y, X, Y = g.bounds
        local = shapely.clip_by_rect(road, x - 2, y - 2, X + 2, Y + 2)
        for piece in shapely.get_parts(g.intersection(local)):
            if piece.geom_type != "LineString" or piece.length < 3: continue
            for leg, k in legs(piece, on, whole):
                l = LineString([leg.coords[0], leg.coords[-1]])
                if l.length < 3 or l.length > 30 and k == "signal": continue
                if l.difference(local).length > .05 or any(l.distance(Point(p)) > 1.2 for p in leg.coords): continue
                if len(tracks.query(l, "dwithin", 1.6)): continue
                l = off_pavers(l, bare)
                if l is None or l.length < 3: continue
                p = l.interpolate(.5, normalized=True)
                street = streets[roads.nearest(p)]
                d = street.project(p)
                a, b = street.interpolate(max(0, d-2)), street.interpolate(d+2)
                dx, dy = l.coords[-1][0] - l.coords[0][0], l.coords[-1][1] - l.coords[0][1]
                if abs(math.sin(math.atan2(b.y-a.y, b.x-a.x) - math.atan2(dy, dx))) < .55: continue
                candidates.append((l, k))
    # An explicit marking wins over a signal estimate. Don't emit two copies at a shared corner.
    areas = [l.buffer(1.55, cap_style="flat") for l, _ in candidates]
    tree = STRtree(areas)
    used = set()
    for i in sorted(range(len(areas)), key=lambda j: (candidates[j][1] == "signal", -areas[j].area, j)):
        l, k = candidates[i]
        start, end = 0., l.length
        allowed = True
        for j in tree.query(areas[i]):
            if j not in used: continue
            overlap = areas[i].intersection(areas[j])
            if overlap.area < .001: continue
            # Two walks can share a corner. Stop short of the other paint there, never in mid-road.
            at = shapely.line_locate_point(l, shapely.points(shapely.get_coordinates(overlap)))
            first = at.mean() < l.length / 2
            # At an acute shared corner the last stripe can meet the side of the next crossing.
            # Allow at most one crossing width there and preserve at least three quarters of the leg.
            corner = Point(l.coords[0 if first else -1])
            shared = k != "signal" and candidates[j][0].boundary.distance(corner) < .15
            limit = max(1.7, min(3., l.length / 4)) if shared else 1.7
            cut = (at.max() if first else l.length - at.min()) + .04
            if cut > limit:
                allowed = False
                break
            if first: start = max(start, cut)
            else: end = min(end, l.length - cut)
        if not allowed or end - start < 3: continue
        if start or end < l.length:
            l = substring(l, start, end)
            areas[i] = l.buffer(1.55, cap_style="flat")
        used.add(i)
        yield l, k


def walk_path(coords, a, b):
    """Pack the approach and the crossing at the same graph node, even across a rounding boundary."""
    path = list(LineString(coords).simplify(.25).coords)
    path[0], path[-1] = a, b
    return path


def walking(s, g):
    """Split a surviving path at its original role boundaries. Preserve a shared vertex at every cut.

    Bridge adjustments, walls and water can shorten or shift the geometry. Never reconnect a gap they removed.
    """
    if s["class"] != "footway" or not s.get("subclass_rules"):
        yield g, s.get("subclass")
        return
    pieces = list(sections(s))
    if len(pieces) == 1:
        yield g, pieces[0].role
        return
    source = s["geometry"]
    cuts = [0.]
    for d in sorted(g.project(shapely.Point(p.line.coords[0])) for p in pieces[1:]):
        if d - cuts[-1] > .3 and g.length - d > .3: cuts.append(d)
    cuts.append(g.length)
    for a, b in zip(cuts, cuts[1:]):
        d = source.project(g.interpolate((a + b) / 2), normalized=True)
        role = next((p.role for p in pieces if p.start <= d < p.end), None)
        yield substring(g, a, b), role
