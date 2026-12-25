# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Nothing stands in the way: a tree, lamp or bollard that the map puts in a lane or in the middle of a path moves to the
nearest free spot beside it. Mapped positions are a metre or two off, and so are the middles of the paths."""
import math
import numpy as np, shapely, shapely.ops
from shapely import STRtree
from shapely.geometry import Point
from common import tunnels

WALK = 1.15             # metres from the middle of a path or sidewalk to a trunk or a post
KERB, WALL = .45, .5    # metres from the kerb, and from a house
REACH = 4.5             # further away it would stand somewhere else altogether
NEAR = 2.8              # and so far for what the city has measured: tools/check_lists.py looks for it within 3 m
LAMPS = {8, 46}         # the city has a list of its lamps
NOT_WALKED = {"is_covered", "is_indoor"}
STAYS = {3, 5, 7, 9, 10, 13, 14, *range(16, 22), 27, 28, 29, 30, 34, 35, 37, 43, 44}      # stands where it belongs, see KINDS in src/world/props.js: shelters, bike docks, bollards, poles, signals, fountains, art, railings and walls


def walked(segments):
    """The lines that people walk along, the same ones as in step 08."""
    for s in segments:
        if s["subtype"] == "road" and s["class"] in ("footway", "path", "pedestrian") and s["subclass"] != "crosswalk" and not any(f.get("values") and set(f["values"]) & NOT_WALKED for f in s["road_flags"] or []) and not tunnels(s): yield s["geometry"]


class Ways:
    def __init__(self, G, segments, buildings, lines=()):
        self.road = shapely.union_all([G["final"]["road"], G["final"]["bike"]]); self.near_road = self.road.buffer(KERB); self.wet = shapely.union_all([G["sea"], G["lake"]]).buffer(.3); self.strips = G.get("strips", Point()).buffer(.25)      # paths as wide as the scan shows them, see widths.py
        self.deck = G["road_deck"]; self.lines = [*walked(segments), *lines]; self.tree = STRtree(self.lines); self.houses = list(buildings); self.home = STRtree(self.houses)
        for g in (self.road, self.near_road, self.wet, self.deck, self.strips): shapely.prepare(g)
        a = np.arange(24) * math.tau / 24; self.ring = [(r * math.cos(k), r * math.sin(k)) for r in np.arange(.3, REACH + .01, .3) for k in a]      # the nearest spots first

    def free(self, p, walk=WALK):
        return not (self.near_road.contains(p) or self.wet.contains(p) or self.strips.contains(p) or len(self.tree.query(p, "dwithin", walk)) or len(self.home.query(p, "dwithin", WALL)))

    def blocks(self, p):
        """Does whatever stands here stand in a lane, or right where people walk?"""
        return self.road.contains(p) or self.strips.contains(p) or len(self.tree.query(p, "dwithin", .8)) > 0

    def aside(self, x, y, needles=False, room=None, listed=False):
        """The same spot if it is in nobody's way, else the nearest that is free, else None. Needle trees have low boughs and
        stand further off if they can. `room` says whether another thing already stands at a spot. What the city has `listed` was measured,
        the middle of a path was drawn by hand: it moves no further than NEAR, and stays if only a path is in its way."""
        p = Point(x, y)
        if self.deck.contains(p) or not self.blocks(p): return x, y
        if listed:
            for walk in (WALK, .85, .6):
                for u, v in self.ring:
                    if math.hypot(u, v) <= NEAR and (room is None or room(x + u, y + v)) and self.free(Point(x + u, y + v), walk): return x + u, y + v
            return None if self.road.contains(p) or self.wet.contains(p) else (x, y)
        for walk in ((2.4,) if needles else ()) + (WALK, .85):
            for u, v in self.ring:
                if (room is None or room(x + u, y + v)) and self.free(Point(x + u, y + v), walk): return x + u, y + v
        return None

    def prune(self, T, wide, needles, quays=()):
        """Boughs do not hang across a walk: somebody cuts them back. A needle tree right beside a quay (`quays`: its edge, the width of
        its walk) stands a little further from it, and its crown ends about where the walk begins. Changes the places in T in place, gives back the crowns' new widths."""
        low = np.flatnonzero(needles & np.isin(T[:, 3].astype(int) & 7, (1, 5))); p = shapely.points(T[low, :2]); far = np.full(len(low), 99.); tree = STRtree(p)
        for edge, w in quays:
            for i in tree.query(edge, "dwithin", w + 5):
                d = edge.distance(p[i]); q = shapely.ops.nearest_points(edge, p[i])[0]; go = min(w + 2.6 - d, 2.)
                if go > 0 and d > .3:
                    n = Point(p[i].x + (p[i].x - q.x) / d * go, p[i].y + (p[i].y - q.y) / d * go)
                    if not self.near_road.contains(n) and not self.wet.contains(n) and not len(self.home.query(n, "dwithin", WALL)): p[i] = n; T[low[i], :2] = n.x, n.y; d += go
                far[i] = min(far[i], max(d - w, .3))
        i, d = self.tree.query_nearest(p, max_distance=6, return_distance=True, all_matches=False); far[i[0]] = np.minimum(far[i[0]], np.maximum(d - .9, .3))
        out = wide.copy(); out[low] = np.minimum(wide[low], np.maximum(far + .35, wide[low] * .5)); print("needle trees cut back beside a walk", int((out < wide - .05).sum()), "of", len(low)); return out

    def furniture(self, P):
        """The same for rows of [kind, x, y, angle]. What belongs in the way stays there, and so does whatever stands on a bridge or a dock."""
        in_way = [int(k) < 64 and int(k) not in STAYS and not self.deck.contains(Point(x, y)) and self.blocks(Point(x, y)) for k, x, y, _ in P]
        taken, out, moved, lost = {}, [], 0, 0
        def stand(x, y): taken.setdefault((round(x), round(y)), []).append((x, y))
        def room(x, y): return all(math.hypot(x - u, y - v) > 1 for i in (-1, 0, 1) for j in (-1, 0, 1) for u, v in taken.get((round(x) + i, round(y) + j), ()))
        for (_, x, y, _), w in zip(P, in_way):
            if not w: stand(x, y)
        for (kind, x, y, a), w in zip(P, in_way):
            q = self.aside(x, y, room=room, listed=int(kind) in LAMPS) if w else (x, y)
            if q is None: lost += 1; continue
            if w: stand(*q); moved += 1
            out.append([kind, *q, a])
        print("street furniture moved off roads and paths", moved, "no room, left out", lost); return out
