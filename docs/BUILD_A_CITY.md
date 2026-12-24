# Build a city: the core first, then its neighbourhoods

This is how Vancouver is built and how every new city starts. Each stage has a clear end. Don't start the next one before the last one is done, because a mistake in the ground comes back in everything that stands on it.

**Open for building now:** Vancouver and Victoria. For every other city, stage 0 is welcome, and it decides which city is next. [How the world grows](WORLD.md)

## The stages

| Stage | What you make | It is done when |
|---|---|---|
| **0. Data check** | A list of sources: height scan, streets, buildings, trees | Every source is free, may be changed and shared by anyone, and is in `sources.json` with owner, date and link. `python pipeline/check_place.py <city>` finds nothing wrong |
| **1. Skeleton** | About 2 by 2 km in the centre: true ground, streets, water, building shapes | You can ride through all of it, `npm run check` passes, and `check_shapes.py` finds nothing unexplained |
| **2. Recognisable core** | About 10 spots that a local would know: main landmarks, waterfront or main square, the right trees and street furniture | A second person who knows the city names the 10 spots from pictures without being told |
| **3. Living core** | Night light, seasons, traffic, people, sounds | All four work in the core, and `npm run speed` stays within its limits |
| **4. Neighbourhoods** | One pack after another, each touching finished ground | Each pack passes its own list, and you can't see or feel the seam |
| **5. Outskirts** | Simple shapes from the scan, no detail | The view from the core looks right in every direction |

**A neighbourhood opens for building** once the core has finished stage 2 and the neighbourhood touches finished ground. Until then its state is "facts": people can collect facts and build single parts on their own computer.

**Every city has a maintainer.** That person decides the borders, defines the packs and joins finished ones to the map. [Who lets what in](REVIEWS.md) is the same in every city. The city's entry in `packs/regions/` names them.

**Every city can be joined to the others later.** Write its true position on Earth (`crs` and `origin` in `city.json`) and what its heights are measured from. Never move, turn or stretch a city to make something fit. The land between two cities can then be filled with coarse height data, and nobody has to rebuild anything.

## Start a new city

1. Look in `packs/regions/` whether somebody is working on it, then open an issue with the form "I want to help".
2. Copy `templates/city/` to `cities/<city>/` and fill in every line marked TODO. Make the area in `extent` a multiple of 400 m wide and high, such as 2,000 by 2,000, or pieces of ground are missing. If it grows later, set `grid` to the first corner and grow in steps of 400 m.
3. Do stage 0, and offer it as your first pull request. It is small, and it shows early if a city can't be done yet. [Which data may go in](DATA_SOURCES.md) lists scans and licences, and `check_place.py` checks position, size and sources. No height scan? Read [Keep it true](../CONTRIBUTING.md#keep-it-true) first.
4. Stop here unless the city is open for building. If it is, do stage 1 with the steps under "Add a city" in [CONTRIBUTING.md](../CONTRIBUTING.md#add-a-city).
5. Draw the borders of the neighbourhoods with official ones where they exist, and add them to the region's file.

## Mistakes we made, so that you don't have to

- **Ground that bends into the water.** At quays, the scan sees the water beside the edge. Look at every shoreline from the side. `check_land.py` finds land below the water.
- **Buildings mapped twice.** Two sources can both have the same building, a little apart. The walls then flicker. `check-overlap.mjs` and `check-flicker.mjs` find them.
- **Noise read as roofs and trees.** Cranes, masts, cables, birds and boats are in the scan too. Something very tall, thin or alone is probably not a building.
- **Raised tracks measured on roofs beside them.** A bridge or track needs one smooth line through its own points only. `check_decks.py` looks at each one.
- **Lamps under bridges.** A map shows a lamp as a dot, without saying on which level it stands. `check-standing.mjs` finds the ones in the water.
- **Ramps that turn into rock.** The laser scan also sees gangways and decks, and what stands beside the seawall counts as shore. `tools/built.mjs` therefore writes down every surface of the models that people walk on, `pipeline/overhead.py` keeps rock, trees and lamps clear of them and of bridges, and `check-through.mjs` looks for what still comes up through one.
- **A tower that is newer than the scan** looks like a mistake. Find its real height, and write it down as an exception with the source.
- **A loud guess.** A guessed brick front among glass towers catches the eye at once. Guesses stay plain and fit their neighbours.

## What a pack is

A pack is one neighbourhood with everything that somebody needs to build it as well as the core. It lives in `packs/<city>/<neighbourhood>/`:

| File | What is in it |
|---|---|
| `README.md` | What makes the place recognisable, the open data and how to fetch it, facts with links, buildings by importance |
| `pack.json` | Where you start, the scan tiles, the budget for drawing and download |
| `views.json` | Fixed viewpoints, so that everybody compares the same pictures |
| `tasks/` | The work in small pieces, one file each |
| `facts/`, `looks/`, `shops/`, `paving/`, `models/` | What contributors add. Each task has its own file there, so two people never change the same one |

The border is in the region's file. [Commercial Drive](../packs/vancouver/commercial-drive/README.md) is the complete example. Copy it for a new pack.

**Border streets.** A border runs along the middle of a street. The street itself, with both sidewalks, belongs to the pack on its north or west side. Everything behind the sidewalk belongs to the pack on that side.

**The same quality everywhere.** The levels are under [How accurate is a building?](../CONTRIBUTING.md#how-accurate-is-a-building). In a pack, every building reaches level 1. The main street and everything named in the pack reach level 2, and the few most important ones level 3.

## Build a pack on your own computer

You don't need the whole city, which would be a download of about 14 GB. This makes a small city out of one pack:

```
pip install -r pipeline/requirements.txt
python pipeline/area.py packs/vancouver/commercial-drive
```

It prints the next commands. They fetch the same open data that the core was made from: the laser scan, Overture Maps and the city's own records. Then you can ride through your neighbourhood, with everything at its true position. The small city stays on your computer and is never part of a pull request. Neither is anything in `public/data/`: the maintainer rebuilds that when a pack joins.

## How a pack joins the map

This is the maintainer's work, and it is done in one go:

1. Make the city's `extent` larger and add the new scan tiles.
2. Move the pack's `looks`, `shops`, `paving` and `models` to the city's folder, and merge the small files into the city's own.
3. Run all pipeline steps and all checks.
4. Compare the viewpoints, and look at each border street from both sides: height of the ground, road lines, trees and lamps.
5. Set the pack to "done" and add it to `public/places.json` with the people who made it.
