# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""The last road and bike strokes, after both sets of crossings exist but before matching traffic to stop bars."""
import numpy as np
import shapely
from shapely import LineString, STRtree
import lanes


def road_marks(meta, a):
    """All parts of a tile's road paint in world coordinates, including parts carried over from another tile."""
    at = 0
    p = a["mark"].reshape(-1, 2) / 50 + [meta["x"], meta["y"]]
    for k, n in zip(a["markk"], a["markn"].astype(int)):
        if not k & 32 and n > 1: yield int(k), p[at:at+n]
        at += n


def bands(rows):
    """Reserve the full width through gaps between zebra bars, paired lines, white squares or green blocks."""
    pairs = STRtree([g for k, g in rows if k == lanes.CROSS])
    for k, g in rows:
        if k == lanes.CROSS:
            yield g.buffer(.1, cap_style="flat")
            # Each line is 1.45 m from the axis. The other might be in another tile or split into pieces.
            for d in (-2.9, 2.9):
                across = g.offset_curve(d)
                if any(across.intersection(pairs.geometries[i].buffer(.07, cap_style="flat")).length > .1
                       for i in pairs.query(across, "dwithin", .07)):
                    yield g.buffer(d, single_sided=True)
        elif k == lanes.BAR: yield g.buffer(.61, cap_style="flat")
        elif k == 35: yield g.buffer(1.75, cap_style="flat", join_style="mitre", mitre_limit=2.)
        elif k == 38: yield g.buffer(.75, cap_style="flat")


class Clearances:
    def __init__(self, marks):
        rows = [(k & ~16, LineString(c)) for k, c in marks if (k & ~16) in (3, 4, 6, 35, 38)]
        self.areas = STRtree(list(bands(rows)))
        self.stops = STRtree([g for k, g in rows if k == lanes.STOP])
        self.moved = self.held = 0
        self.shifted = []

    def setback(self, g, tile, paved):
        # lanes.paint goes from the centre towards the driver's right. Move the entire bar upstream.
        # A shared bar at a tile edge or one without known road behind it keeps its traffic reference.
        if not tile.contains_properly(g): return g
        a, b = np.asarray(g.coords)[[0, -1]]
        v = b - a
        if np.linalg.norm(v) < 1.2: return g
        back = np.array([v[1], -v[0]]) / np.linalg.norm(v)
        for d in np.arange(1., 8.1, .25):
            q = LineString(np.round((np.array(g.coords) + d * back) * 50) / 50)
            if not tile.contains_properly(q): break
            if len(self.areas.query(q, "dwithin", .95)): continue
            if len(self.stops.query(q, "dwithin", .6)): continue
            if any(q.distance(h) < .6 for h in self.shifted): continue
            if paved(q):
                self.shifted.append(q)
                return q
        return g

    def finish(self, marks, tile, paved, deck=False):
        for k, c in marks:
            kind = int(k) & ~16
            if bool(k & 16) != deck or kind in (3, 4, 35, 36, 38, 40):
                yield k, c
                continue
            g = LineString(c)
            margin = {6: .25, 34: .63, 37: .63, 39: .17}.get(kind, 1.23 if 8 <= kind < 16 else .08)
            ids = self.areas.query(g, "dwithin", margin)
            if not len(ids):
                yield k, c
            elif kind == lanes.STOP:
                q = g if deck else self.setback(g, tile, paved)
                self.held += q is g
                self.moved += q is not g
                yield k, np.asarray(q.coords)
            elif kind in (lanes.WHITE, lanes.YELLOW, lanes.DASH, lanes.YDASH, 32, 33, 39):
                hidden = shapely.union_all(self.areas.geometries[ids]).buffer(margin)
                if kind < 16:
                    for t, p in lanes.clip_strokes(k, g, hidden): yield t, np.asarray(p)
                else:
                    for q in shapely.get_parts(g.difference(hidden)):
                        if q.geom_type == "LineString" and q.length > (3 if kind == 39 else 1):
                            yield k, np.asarray(q.coords)
            # Arrows and symbols are indivisible.
