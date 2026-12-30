# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Which marked crossing points have a path across a street? Which walking edges and controls reach them?

CITY=vancouver python tools/crossing-inventory.py > crossings.json
Uses the local Overture cache for the same release as the built city. Counts points, so a divided street can have two.
A match is evidence to inspect. It need not be a whole crossing, a current marking or even on the same level.
"""
import json, math, sys
from pathlib import Path
from shapely import LineString, STRtree, box

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "pipeline"))
import common
from container import unpack


def lines(points, lengths, unit):
    start = 0
    for n in lengths:
        end = start + 2 * int(n)
        yield LineString(points[start:end].reshape(-1, 2) * unit)
        start = end


def bearing(line, point):
    d = line.project(point)
    a, b = line.interpolate(max(0, d - 3)), line.interpolate(d + 3)
    return math.atan2(b.y - a.y, b.x - a.x)


def marked(roads, paths, segments, walks, records):
    area = box(common.X0 - common.OX, common.Y0 - common.OY, common.X1 - common.OX, common.Y1 - common.OY)
    for row in common.layer("infrastructure"):
        p = row["geometry"]
        if row["class"] != "crossing" or p.geom_type != "Point" or not area.contains(p): continue
        tags = dict(row["source_tags"] or [])
        style = tags.get("crossing:markings", "")
        if tags.get("foot") == "no" or not any(k in style for k in ("zebra", "ladder", "lines")): continue
        streets = roads.query(p, "dwithin", 1.25)
        if not len(streets): continue
        street = min(streets, key=lambda j: p.distance(roads.geometries[j]))
        heading = bearing(roads.geometries[street], p)
        # There can be a sidewalk at the very same point. Require more than 45 degrees across the road.
        across = [j for j in paths.query(p, "dwithin", .6) if abs(math.sin(bearing(paths.geometries[j], p) - heading)) > math.sin(math.pi / 4)]
        if not across: continue
        j = min(across, key=lambda j: (p.distance(paths.geometries[j]), -paths.geometries[j].length))
        # Use the path direction so that nearby perpendicular crossings get distinct lists.
        path = paths.geometries[j]
        direction = bearing(path, p)
        # One Overture path can alternate between sidewalk and crosswalk. Keep both rules at a boundary.
        at = path.project(p, normalized=True)
        rules = [r for r in segments[j]["subclass_rules"] or []
                 if not r.get("between") or r["between"][0] <= at <= r["between"][1]]
        edges = [dict(edge=int(i), kind=int(records[i, 2]), control=int(records[i, 3]))
                 for i in sorted(walks.query(p, "dwithin", .8))
                 if abs(math.cos(bearing(walks.geometries[i], p) - direction)) > math.cos(math.radians(28))]
        yield dict(at=[round(p.x, 2), round(p.y, 2)], style=style, signal=tags.get("crossing") == "traffic_signals",
                   subclass=segments[j]["subclass"], fraction=at, rules=rules, point=row["id"], path=segments[j]["id"],
                   sources=[s["record_id"] for s in row["sources"] or []], walks=edges)


def inventory():
    meta, data = unpack((common.OUT / "network.bin").read_bytes())
    rec = data["rec"].reshape(-1, 12)
    roads = STRtree([g for g, r in zip(lines(data["pts"], rec[:, 11], meta["unit"]), rec) if not r[10] & 2])
    wrec = data["wrec"].reshape(-1, 6)
    walks = STRtree(list(lines(data["wpts"], wrec[:, 5], meta["unit"])))
    segments = [s for s in common.layer("segment") if s["class"] in ("footway", "pedestrian", "path")]
    return list(marked(roads, STRtree([s["geometry"] for s in segments]), segments, walks, wrec))


if __name__ == "__main__":
    print(json.dumps(inventory(), indent=1))
