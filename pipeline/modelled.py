# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Which places lie on a building that has a hand-made model. Lists of what was seen on a building (fronts.json, street/) are written by other
people than the models, so a building can get its model while its line is still in a list. Such a line does nothing: the step says so and goes on."""
import json
import shapely
from common import CACHE, CITY, ROOT


def without(entries, buildings=None, marks=None):
    """entries with "at": [east, north] -> (those on buildings that the map draws, those on buildings with a model)"""
    marks = marks if marks is not None else json.loads((ROOT / "cities" / CITY / "landmarks.json").read_text())
    own = {k for k, v in marks.items() if isinstance(v, dict) and v.get("model")}
    taken = shapely.STRtree([shapely.Polygon(q["o"]) for b in (buildings if buildings is not None else json.loads((CACHE / "buildings.json").read_text())) if {b["id"], b["name"]} & own for q in b["prisms"]])
    on = lambda e: len(taken.query(shapely.Point(e["at"]), "intersects")) > 0
    return [e for e in entries if not on(e)], [e for e in entries if on(e)]
