# What the game can't do yet for Jasper

Written down here while the groundwork is made, solved later in the shared code for every place at once. One line each: what is missing, where you noticed it, and what happens instead. Add yours at the end of its part.

## Where it stands (25 December 2026)

**Paused and unfinished. Not for the website: `public/places.json` keeps Jasper on "building".** Task 01-ground is begun, not done.

- **Done:** the map now reaches from the town to Old Fort Point, Lac Beauvert and the lodge. 98.1% of the ground lies within 1 m of the 2024 scan, and `check_place.py` passes.
- **How it was packed:** with one line of `pipeline/09_pack.py` changed on a copy outside the project (see "Docks on lakes" below). The pipeline as it is here stops at that point.
- **Checks that fail on the larger map:** bumps in streets 9 (limit 4), surfaces lying in one 51 (23), grass against paving 98,717 (426), robot rider falls 3 (0), paths leaning sideways 9.2% (3%), ground: gap 921 (845), crack 124 (35), steep 3,408 (218), bend 1,801 (236), bank 1,600 (55), in houses 2 (0), boughs 87 (79), rough places on streets 2 (0) and on rides 9 (6), railway deck at (-862, -587) with a step of 1.8 m, bridge of Athabasca Road at (732, -971), and 26 of 1,144 buildings that differ from the scan. Most of these kinds of fault were in the first, smaller map too: its numbers stand in `tasks/01-ground.md`.
- **Not run:** `npm run build`, `npm run check` as a whole, `npm run speed`.
- **Next:** the first three points under "Found with the larger map", then build again and run the checks.

## Drawing

- **The edge of the map on a slope.** The land beyond the map is kept lower than the map's edge (`src/world/far.js`), which works in a flat city. Here gaps and steep walls show along the edge. Seen east of the station.
- **Mountains close by.** `pipeline/20_mountains.py` draws mountains far behind a city, on one side of it. Around Jasper they begin at the last house, on every side.
- **Forest over whole valleys and slopes.** Outside the map there are no single trees yet.
- **Snow on the ground** in the town, and snow lines that differ from slope to slope.
- **Burned forest:** standing grey trunks without needles, and fireweed between them.
- **A fast, milky river** with gravel banks. Water is level in the game, and the Athabasca falls along its way.

## Making the map

- **Railway tracks on the ground.** The yard is an empty area of gravel. `pipeline/12_rail.py` is made for Vancouver's SkyTrain.
- **Heights end 635 m above `base`.** Enough for the town and the valley, not for a ride to a summit.
- **Building sites** come from Vancouver's building permits (`pipeline/permits.py`). Another town has no way yet to say "a house is being built here".
- **Parked cars:** 4,586 in the first map, by the rules for Vancouver's streets. Too many for a town of about 5,000 people (guess).
- `pipeline/19_across.py` and `pipeline/20_mountains.py` don't know `base` yet.

## Found with the larger map

- **Water that crosses the edge of the map** gets no surface (`pipeline/09_pack.py`, `not p.within(box(...))`). The Athabasca and the Miette are gorges about 125 m deep with stone walls. Cutting the water at the edge should repair it (not tried).
- **Land without a name on the map becomes city paving,** also on cliffs and in the forest.
- **Docks on lakes** stop the packing with "too many docks would go", because Lac Beauvert lies far above sea level. What was used for this map: `if CFG.get("sea", True) and len(stay) < len(all_) * .97` in `pipeline/09_pack.py`. The docks are then left out.
- **The railway bridge over Connaught Drive** at (587, 2280) lies about 7 m too low, across the road.
- **Old Fort Trail** at (1294, -364) drops 8.2 m. The scan shows something about 7 m above the ground there, probably stairs (guess), and the map calls it a path.
- **Old Fort Point Road** has steps of about 5 cm at the ends of its bridge, and wheels stand 0.39 m off the drawn road at (1259, -374).
- **A city without `homes.bin`:** solved. Many tools took the extra message `news` for the tile and stopped with "reading 'length'". Still open: the game logs an error because `beaches.bin` is missing.
- **Packing crashes again and again on a Mac** (seen on macOS 27.2). A worker made by `fork` opens `pyproj`, which writes to the system's log, and that is not safe there. New workers follow and crash too, without an end: stop it with `pkill -f 09_pack.py`. With `OS_ACTIVITY_MODE=disable` in the environment it ran through. A likely repair, not tried: load the layers that `looks.on_land` needs before the first `spread()`. `pipeline/14_marinas.py` and `pipeline/19_across.py` make workers the same way.
