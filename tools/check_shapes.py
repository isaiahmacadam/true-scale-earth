# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Compares the buildings and the ground in the game with the official laser scan.

usage: python tools/check_shapes.py [city]        lists what differs and exits with an error if anything unexplained does
       python tools/check_shapes.py [city] --write     adds what differs to exceptions.json, for you to explain one by one

The scan is downloaded from its official host each time, so nobody can submit a scan of their own. Needs Node and
pipeline/requirements.txt. Takes about a minute for 20 km2."""
import json, subprocess, sys, tempfile
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import laspy, numpy as np
from laspy.copc import Bounds

ROOT = Path(__file__).resolve().parent.parent
OFFICIAL = ("https://canelevation-lidar-point-clouds.s3.ca-central-1.amazonaws.com/",)      # a new host needs the maintainer's yes
ROOF = 2.0        # m, how far the middle roof height of a building may be from the scan: less than one storey
GROUND = 1.0      # m, the same for open ground, for at least 95% of it
NOISE = (7, 18)   # point classes that the surveyor marked as errors
city = next((a for a in sys.argv[1:] if not a.startswith("-")), "vancouver")
conf = json.loads((ROOT / f"cities/{city}/city.json").read_text())


def drawn(folder):
    subprocess.run(["node", ROOT / "tools/surface.mjs", city, folder], check=True)
    about = json.loads(Path(folder, "about.json").read_text()); shape = about["h"], about["w"]
    return about, *(np.fromfile(Path(folder, f"{n}.bin"), t).reshape(shape) for n, t in (("top", np.float32), ("ground", np.float32), ("owner", np.uint16)))


def scanned(name):
    """Points of one scan file inside the city, about two per square metre: x, y, height, class."""
    (x0, y0, x1, y1), (ox, oy) = conf["extent"], conf["origin"]
    with laspy.CopcReader.open(conf["lidar_base"] + name) as f:
        lo, hi = np.maximum(f.header.mins[:2], (x0, y0)), np.minimum(f.header.maxs[:2], (x1, y1))
        if (hi <= lo).any(): return np.zeros((0, 4), np.float32)
        p = f.query(bounds=Bounds(mins=lo, maxs=hi), resolution=2)
        p = p[~np.isin(np.asarray(p.classification), NOISE)]
        return np.column_stack([p.x - ox, p.y - oy, p.z - conf.get("base", 0), p.classification]).astype(np.float32)


def filled(points, older, cell=10):
    """With an older scan's points where the newer one saw nothing within `cell` metres, as pipeline/01_download.py joins them."""
    x0, y0, x1, y1 = conf["extent"]; w = (x1 - x0) // cell; seen = np.zeros(w * ((y1 - y0) // cell), bool)
    at = lambda p: np.floor((p[:, 1] - y0 + conf["origin"][1]) / cell).astype(int).clip(0, (y1 - y0) // cell - 1) * w + np.floor((p[:, 0] - x0 + conf["origin"][0]) / cell).astype(int).clip(0, w - 1)
    seen[at(points)] = True; return np.concatenate([points, older[~seen[at(older)]]])


def main():
    if not conf.get("lidar_base"): print(f"{city} has no laser scan, so its areas can be called \"mapped\" at most."); return 0
    if not conf["lidar_base"].startswith(OFFICIAL): print("WRONG the laser scan is not from a known official host:", conf["lidar_base"]); return 1
    listed = lambda key: (ROOT / f"cities/{city}" / conf[key]).read_text().split() if key in conf else []; names, fill = listed("lidar_tiles"), listed("lidar_fill")
    with tempfile.TemporaryDirectory() as folder, ThreadPoolExecutor(5) as pool:
        game = pool.submit(drawn, folder); points = np.concatenate(list(pool.map(scanned, names))); points = filled(points, np.concatenate(list(pool.map(scanned, fill)))) if fill else points; about, top, ground, owner = game.result()
    h, w = top.shape; i, j = np.floor(points[:, 0] - about["extent"][0]).astype(int), np.floor(points[:, 1] - about["extent"][1]).astype(int)
    keep = (i >= 0) & (j >= 0) & (i < w) & (j < h) & (points[:, 2] > -8) & (points[:, 2] < conf.get("z_max", 260)); points, at = points[keep], (j * w + i)[keep]
    scan = np.full(w * h, -np.inf, np.float32); np.maximum.at(scan, at, points[:, 2]); owner, top, ground = owner.ravel(), top.ravel(), ground.ravel()

    # the ground, where the scan reached it and nothing is built
    bare = (points[:, 3] == 2) & (owner[at] == 0); off = np.abs(points[bare, 2] - ground[at[bare]]); share = float((off <= GROUND).mean()); wrong = []
    print(f"ground: {share:.1%} within {GROUND:g} m of the scan, at least 95% needed")
    if share < .95: wrong.append("ground"); print(f"WRONG {city} open ground that is off the scan: {(1 - share) * 100:.1f}%, limit 5%")

    # every building: the middle one of its differences, so that a tree or a mast doesn't count
    cell = np.flatnonzero((owner > 0) & np.isfinite(scan)); cell = cell[np.argsort(owner[cell], kind="stable")]; edge = np.searchsorted(owner[cell], np.arange(len(about["list"]) + 1)); diff = top[cell] - scan[cell]
    file = ROOT / f"cities/{city}/exceptions.json"; known = json.loads(file.read_text()) if file.exists() else {"list": []}; rules = [e for e in known["list"] if e["rule"] == "scan"]
    seen = excused = 0; new = []
    for b, thing in enumerate(about["list"]):
        if not thing or edge[b + 1] - edge[b] < 12: continue
        seen += 1; d = round(float(np.median(diff[edge[b]:edge[b + 1]])), 1); (x, y) = thing["at"]
        if abs(d) <= ROOF: continue
        if any(np.hypot(e["at"][0] - x, e["at"][1] - y) <= 3 and abs(e["value"] - d) <= max(2, abs(e["value"]) * .1) for e in rules): excused += 1
        else: new.append(dict(rule="scan", what=thing["what"], at=[x, y], value=d))
    print(f"buildings: {seen} compared, {seen - excused - len(new)} within {ROOF:g} m of the scan, {excused} explained in exceptions.json, {len(new)} not explained; {len(list(filter(None, about['list']))) - seen} too small to compare")
    for e in sorted(new, key=lambda e: -abs(e["value"])): print(f"WRONG {e['what']} at {e['at'][0]}, {e['at'][1]}: {abs(e['value'])} m {'higher' if e['value'] > 0 else 'lower'} than the scan")
    if "--write" in sys.argv: known["list"] += new; file.write_text(json.dumps({**known, "list": []}, indent=2)[:-4] + "[\n" + ",\n".join("    " + json.dumps(e, ensure_ascii=False) for e in known["list"]) + "\n  ]\n}\n"); print("written to", file)
    return 1 if wrong or new else 0


if __name__ == "__main__": sys.exit(main())
