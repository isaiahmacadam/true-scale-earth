# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Road paint and lanes: lines never cross, stay on the road, nothing solid stands in a lane, and no strip of sidewalk inside a crossing.
usage: python pipeline/check_lanes.py     after 05_ground.py and 06_nature_props.py"""
import pickle, sys
import numpy as np, shapely
from shapely import STRtree
from shapely.geometry import LineString, Point
import lanes
from footing import DECK, DOCK, Driven, lane_area
from common import *

NAMES = {0: "bench", 1: "hydrant", 2: "waste basket", 3: "bus stop", 4: "bicycle parking", 5: "bicycle station", 6: "post box", 7: "bollard", 8: "lamp", 9: "power pole", 10: "traffic light", 11: "lamp", 12: "planter", 13: "fountain", 15: "stop sign"}


if __name__ == "__main__":
    G, P = (pickle.load(open(CACHE / f, "rb")) for f in ("ground.pkl", "props.pkl")); wrong = []
    for a, _ in lanes.crossed(G["marks"]): x, y = a.centroid.coords[0]; wrong.append((x, y, "painted lines cross"))
    road = G["final"]["road"].buffer(.4); shapely.prepare(road)
    inside = shapely.box(X0 - OX, Y0 - OY, X1 - OX, Y1 - OY).buffer(-1); shapely.prepare(inside)
    for kind, c in G["marks"]:
        if inside.contains(LineString(c)) and kind < 16 and kind != lanes.BAR and not road.contains(LineString(c)) and LineString(c).difference(road).length > 1: x, y = LineString(c).difference(road).centroid.coords[0]; wrong.append((x, y, "paint beside the road"))
    road_only = G["final"]["road"]; shapely.prepare(road_only); groups = {}
    for level, streets in ((0, G["streets"]), (DECK, G["decks"])): areas = [q for r in streets if r["cls"] != "living_street" and "lay" in r and (q := lane_area(r)) is not None]; groups[level] = areas, STRtree(areas)
    for kind, x, y, _ in P["props"]:
        level, kind = int(kind) & (DECK | DOCK), int(kind) & 63
        if kind not in NAMES or level == DOCK or (level == 0 and not road_only.contains(Point(x, y))): continue
        areas, t = groups[level]
        if any(areas[k].buffer(-.25).contains(Point(x, y)) for k in t.query(Point(x, y), "intersects")): wrong.append((x, y, NAMES[kind] + (" in a lane of a bridge" if level else " in a lane")))
    driven = Driven(G["streets"])
    wrong += [(x, y, "parked car in a lane") for x, y, a, _ in P["cars"] if driven.under(x, y, a)] + [(x, y, "parked cars in the same spot") for x, y, a, _ in P["cars"] if not driven.under(x, y, a) and not driven.park(x, y, a)]
    lines = [lanes.course(r) for r in G["streets"]]; tree = STRtree(lines)
    wrong += [(*q.centroid.coords[0], "raised strip inside a crossing") for q in shapely.get_parts(G["final"]["sidewalk"]) if q.geom_type == "Polygon" and q.area > 2 and inside.contains(q)
              and lanes.stray(q, lines, tree) and q.exterior.intersection(road).length > .95 * q.exterior.length]
    kinds = {}
    for x, y, w in wrong: kinds.setdefault(w, []).append((round(x), round(y)))
    for w, at in kinds.items(): print(f"WRONG {w}: {len(at)}, at", *at[:12])
    print(f"{sum(len(a) for a, _ in groups.values())} roadways and {len(G['marks'])} painted marks looked at,", "nothing wrong" if not wrong else f"{len(wrong)} things to fix"); sys.exit(bool(wrong))
