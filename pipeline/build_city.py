# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Builds a whole city with one command: every step in the right order, and none that the city has nothing for.

usage: python pipeline/build_city.py <city> [--from 05] [--to 09] [--list]

--from starts at a later step, for a change that doesn't touch the ones before it: new building facts need 04 onward, new ground 05
onward, a new landmark model 09 onward. --list only says what would run. What a step prints goes to .cache/<city>/log/, and the end
of it is shown when a step fails. It stops there: the steps after it would build on something broken."""
import json, os, subprocess, sys, time
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
# step, and what the city has to bring for it: files in cities/<city>/, or "sea". The order matters: 21_sites runs again after 09, which
# replaces the whole data folder, and what reads the shops comes after 11.
STEPS = [("01_download",), ("02_rasters",), ("03_terrain",), ("04_buildings",), ("05_ground",), ("21_sites",), ("21_stairs",), ("06_nature_props",), ("07_far",), ("08_network",), ("09_pack",), ("21_sites",),
         ("10_races", "races.json"), ("11_shops", "shops.json"), ("12_rail", "rail.json"), ("13_homes",), ("15_wires", "@way_tags.json"), ("14_marinas", "sea"), ("16_gardens",), ("17_porches",), ("18_beaches",), ("18_parks",),
         ("20_mountains", "mountains.json"), ("19_across", "across.json"), ("20_seawall",), ("19_street", "shops.json"), ("20_bikeways", "@open/bikeways.parquet"), ("21_ramps", "shops.json"), ("22_paths", "shops.json"), ("22_yards",), ("23_inside",), ("23_trails", "walks.json")]


def lacks(city, need):
    """Why a step has nothing to do here, or nothing."""
    if need == "sea": return "" if json.loads((ROOT / "cities" / city / "city.json").read_text()).get("sea", True) else "no sea"
    file = ROOT / ".cache" / city / need[1:] if need[0] == "@" else ROOT / "cities" / city / need
    return "" if file.exists() else f"no {need.lstrip('@')}"


def main():
    args = sys.argv[1:]; take = lambda flag, other: args[args.index(flag) + 1] if flag in args else other
    first, last = take("--from", "00"), take("--to", "99"); city = args[0] if args and args[0][0] != "-" else None
    if not city or not (ROOT / "cities" / city / "city.json").exists(): raise SystemExit(__doc__)
    names = [s[0] for s in STEPS]; low = next((i for i, n in enumerate(names) if n[:2] == first or first == "00"), None); high = max((i for i, n in enumerate(names) if n[:2] == last), default=len(names) - 1)
    if low is None: raise SystemExit(f"there is no step {first}")
    log = ROOT / ".cache" / city / "log"; env = {**os.environ, "CITY": city}; begun = time.time()
    if (ROOT / "public/data" / city / "terrain.bin").exists() and "--list" not in args:      # the ground that landmark models lay down themselves
        subprocess.run(["node", str(ROOT / "tools/built.mjs"), city], env=env, check=True, stdout=subprocess.DEVNULL)
    for name, *needs in STEPS[low:high + 1]:
        why = [w for w in (lacks(city, n) for n in needs) if w]
        if why or "--list" in args: print(f"{name:16}", "left out: " + ", ".join(why) if why else "runs"); continue
        log.mkdir(parents=True, exist_ok=True); t = time.time(); print(f"{name:16}", end=" ", flush=True)
        with open(log / f"{name}.txt", "w") as f: code = subprocess.run([sys.executable, str(ROOT / "pipeline" / f"{name}.py")], env=env, stdout=f, stderr=subprocess.STDOUT).returncode
        print(f"{time.time() - t:4.0f} s", flush=True)
        if code: print("".join((log / f"{name}.txt").read_text().splitlines(True)[-25:])); raise SystemExit(f"{name} failed. All it said: .cache/{city}/log/{name}.txt")
    if "--list" not in args: print(f"done in {(time.time() - begun) / 60:.0f} min. To look at it: npm run dev, then open the address it prints with ?city={city}")


if __name__ == "__main__": main()
