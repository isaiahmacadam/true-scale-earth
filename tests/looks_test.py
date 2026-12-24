# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""A building that the open map says nothing about looks like a home where people live, and only there. usage: python tests/looks_test.py"""
import sys
from collections import Counter
from pathlib import Path
import shapely
sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "pipeline"))
import looks
from styles import pick

LAND = dict(residential=[shapely.box(-1000, -3000, 0, -2000)], retail=[shapely.box(-1000, -3000, -900, -2000)], industrial=[shapely.box(500, -3000, 600, -2000)])
looks.on_land = lambda x, y, *kinds: any(g.contains(shapely.Point(x, y)) for k in kinds for g in LAND.get(k, []))
looks.recorded = lambda *_: None

def house(i, **more): return dict(dict(id=f"{i:08x}", cls=None, sub=None, home=None, gable=None, year=1977, top=11., base=3., front=3., area=600.), **more)
def seen(x, y, **more): return Counter(looks.look(house(i, **more), x, y, {})[0] for i in range(400))

among, shops, open_land = seen(-500, -2500), seen(-950, -2500), seen(3000, -2500)
assert among["stucco"] > 320 and not among["ribbon"], among                                    # low homes of the seventies: mostly pale stucco, no bands of office windows
assert shops["ribbon"] and open_land["ribbon"], (shops, open_land)                              # a row of shops and unmarked land stay as they were
assert seen(-500, -2500, area=110., top=6.)["house"] == 400                                     # a small low one is a house
assert not looks.silent_home(house(1, cls="office"), -500, -2500) and not looks.silent_home(house(1, sub="education"), -500, -2500)
for i in range(200): assert looks.look(house(i, cls="office", sub="commercial", top=22.), -500, -2500, {})[0] == pick(house(i, cls="office", sub="commercial", top=22.), -500, -2500)[0]     # what the map does say stays
assert seen(3000, -2500, front=looks.CFG["sea_level"] + .5)["shed"] == 400                       # what floats beside a dock is a boat shed
print("looks: ok")
