# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""The ground between the shops and their street. The map says "homes" for a whole block, also where its ground floor is a row of shops, and
homes have grass around them. In front of a shop people walk up to the window."""
import collections, json
import numpy as np, shapely
from shapely import STRtree
from common import CITY, ROOT

FAR = 16           # m from the edge of the road: a shop further back stands on a mall or in a yard, and the map is right about what lies before it
WIDE = 9           # m around the building


def doorsteps(built, streets):
    """What lies between each building with a shop and the street of that shop. `built` is the outline of all buildings, `streets` as in step 05."""
    shops = json.loads((ROOT / "cities" / CITY / "shops.json").read_text()) if (ROOT / "cities" / CITY / "shops.json").exists() else []
    lots = sorted({(p[0], p[2], p[3]) for e in shops for p in e["at"]}); parts = np.array([p for p in shapely.get_parts(built) if p.geom_type == "Polygon"], object)
    if not lots or not len(parts): return shapely.Polygon()
    ways = collections.defaultdict(list); out = []
    for s in streets: ways[s["name"]].append(s)
    house, dist = STRtree(parts).query_nearest(shapely.points([l[1:] for l in lots]), max_distance=25, return_distance=True, all_matches=False)
    for i, j in house.T:
        near = [s for s in ways[lots[i][0]] if s["g"].distance(parts[j]) < s["w"] + FAR]
        for s in near: out.append(parts[j].buffer(WIDE, join_style="mitre").intersection(s["g"].buffer(s["g"].distance(parts[j]) + 3, cap_style="flat")))
    return shapely.union_all(out).difference(built)
