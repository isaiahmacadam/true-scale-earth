# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Compares the trees and street lamps in the game with the city's own lists: whatever the city has written down stands in the game, at its true place.

usage: python tools/check_lists.py [city]        lists the places where too many are missing, and exits with an error if there are any

The lists come from the portal in cities/<city>/city.json each time ("open_data"), so nobody can submit a list of their own. A tree or a lamp is there
when one stands within 3 m of its listed place, and each one counts once. What a hand-made model sets itself isn't seen. Up to a quarter of a square of 100 m may be missing: lists are older than some streets. A square where
they are really gone, or where a model brings its own, goes into exceptions.json with the rule "list". Needs Python with numpy, requests, pyproj and scipy. Takes half a minute."""
import json, sys
from pathlib import Path
import numpy as np, requests
from pyproj import Transformer
from scipy.sparse import csr_matrix
from scipy.sparse.csgraph import maximum_bipartite_matching
from scipy.spatial import cKDTree

ROOT = Path(__file__).resolve().parent.parent; sys.path.insert(0, str(ROOT / "pipeline"))
import container

NEAR, SQUARE, SHARE, FEW = 3.0, 100, .25, 4      # m, m, the part of a square that may be missing, and how many are too few to judge
LAMPS = (8, 11, 22, 23, 24, 25, 26, 38, 40, 45, 46)      # LIGHTS in src/world/props.js. + 64 stands on a terrace
CITY_SAYS = 16                                   # in the kind of a tree: it comes from the city's list


def listed(conf, name, columns):
    """Places in the city's list, in metres from the middle of the city, and the rows they come from."""
    data, (ox, oy), (x0, y0, x1, y1) = conf["open_data"], conf["origin"], conf["extent"]; ask = data["sets"][name]; ask = ask if isinstance(ask, dict) else {"id": ask}
    r = requests.get(f"{data['portal']}/api/explore/v2.1/catalog/datasets/{ask['id']}/exports/json", params={"select": ",".join(["geo_point_2d", *columns]), **({"where": ask["where"]} if "where" in ask else {})}, timeout=300); r.raise_for_status()
    rows = [q for q in r.json() if q["geo_point_2d"]]; x, y = Transformer.from_crs(4326, conf["crs"], always_xy=True).transform([q["geo_point_2d"]["lon"] for q in rows], [q["geo_point_2d"]["lat"] for q in rows])
    x, y = np.array(x), np.array(y); inside = (x > x0) & (x < x1) & (y > y0) & (y < y1)
    return np.column_stack([x - ox, y - oy])[inside], [q for q, i in zip(rows, inside) if i]


def drawn(city):
    """Trees and things on the street as the finished city has them: east, north, kind."""
    out = ROOT / f"public/data/{city}"; trees, things = [np.zeros((0, 3))], [np.zeros((0, 3))]
    for f in sorted((out / "tiles").glob("*.bin")):
        m, a = container.unpack(f.read_bytes())
        for to, at, kind in ((trees, "txy", "tk"), (things, "oxy", "ok")):
            if at in a: to.append(np.column_stack([a[at].reshape(-1, 2) / 50 + [m["x"], m["y"]], a[kind]]))
    by_hand = ROOT / f"cities/{city}/greenery.json"
    if by_hand.exists(): trees.append(np.array([(*t["at"], t["kind"]) for p in json.loads(by_hand.read_text())["places"] for t in p["trees"]], float).reshape(-1, 3))
    return np.concatenate(trees), np.concatenate(things)


def alone(places, there):
    """True for every listed place that is left without a tree or lamp of its own."""
    if not len(places) or not len(there): return np.ones(len(places), bool)
    near = cKDTree(places).query_ball_point(there, NEAR); b = np.concatenate([[k] * len(n) for k, n in enumerate(near)]).astype(int); a = np.concatenate(near).astype(int)
    return maximum_bipartite_matching(csr_matrix((np.ones(len(a)), (a, b)), (len(places), len(there))), "column") < 0


def missing(places, there, rules=(), what="tree"):
    """How many of the listed places have nothing of their own near them, and the squares where that is too many: middle, how many, of how many."""
    gone = alone(places, there); squares = []
    for at in np.unique(np.floor(places[gone] / SQUARE), axis=0):
        here = (np.floor(places / SQUARE) == at).all(1); n, of = int((gone & here).sum()), int(here.sum()); x, y = (int(v) for v in at * SQUARE + SQUARE / 2)
        if n >= FEW and n > SHARE * of and not any(e["rule"] == "list" and e["what"] == what and e["at"] == [x, y] and n <= e["value"] for e in rules): squares.append(((x, y), n, of))
    return int(gone.sum()), sorted(squares, key=lambda s: -s[1])


def columns(conf, name): return ["height_m", "genus_name"] if name == "trees" and conf["open_data"]["portal"] == "https://opendata.vancouver.ca" else []
def standing(rows): return np.array([(q.get("height_m") is None or q["height_m"] >= 1.5) and q.get("genus_name") not in ("STUMP", "PLANTING") for q in rows], bool)      # a stump or an empty planting place is no tree
def lamps(things): return things[np.isin(things[:, 2].astype(int) & ~64, LAMPS), :2]


def main():
    city = next((a for a in sys.argv[1:] if not a.startswith("-")), "vancouver"); conf = json.loads((ROOT / f"cities/{city}/city.json").read_text()); sets = conf.get("open_data", {}).get("sets", {}); bad = False
    file = ROOT / f"cities/{city}/exceptions.json"; rules = json.loads(file.read_text())["list"] if file.exists() else []; trees, things = drawn(city)
    for name, what in (("trees", "tree"), ("lamps", "lamp")):
        if name not in sets: print(f"{city} names no official list of {name}. Is there one? Then it belongs in city.json, and in the game"); continue
        places, rows = listed(conf, name, columns(conf, name)); places = places[standing(rows)] if name == "trees" else places
        there = trees[:, :2] if name == "trees" else lamps(things); n, squares = missing(places, there, rules, what)
        print(f"{name}: {len(places)} in the city's list, {1 - n / max(len(places), 1):.1%} of them stand in the game, within {NEAR:g} m")
        for (x, y), k, of in squares: bad = True; print(f"WRONG {what}s of the city's list that are missing in the 100 m around, at {x}, {y}: {k} of {of}")
        if name == "trees" and (trees[:, 2].astype(int) & CITY_SAYS).any():
            own = trees[(trees[:, 2].astype(int) & CITY_SAYS) > 0, :2]; far = own[(cKDTree(places).query(own)[0] if len(places) else np.full(len(own), np.inf)) > 6];
            print(f"trees marked as the city's own: {len(own)}, {len(far)} of them are not in its list")
            for x, y in far: bad = True; print(f"WRONG tree marked as the city's own, but not in its list, at {x:.1f}, {y:.1f}: 1 tree")
    return int(bad)


if __name__ == "__main__": sys.exit(main())
