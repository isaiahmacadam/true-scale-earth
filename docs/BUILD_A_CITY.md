# Build a city: the core first, then its neighbourhoods

This is how Vancouver is built and how every new city starts. Each stage has a clear end. Don't start the next one before the last one is done, because a mistake in the ground comes back in everything that stands on it.

**Every city is open** that nobody else is on. You choose: Vancouver, Nanaimo, or a place that nobody has started. `npm run tasks -- --about <its name> --live` says whether it is free. A new one begins with stage 0, and its first streets may follow as soon as that check is accepted. [How the world grows](WORLD.md)

**What you will see, honestly:** something better in Vancouver is in the game with one of the next updates, and everybody who plays sees it. The first stages of a new city show only on your own computer. It goes on the website when its core is recognisable, at the end of stage 2, and that takes many sessions, yours or those of others. So for one evening Vancouver gives you more to look at. A finished stage 0 or a finished part of stage 1 still counts for good, and the next person builds on it.

**Before you start,** read the one page on [what lets all regions fit together](ONE_WORLD.md).

## The stages

| Stage | What you make | It is done when |
|---|---|---|
| **0. Data check** | A list of sources: height scan, streets, buildings, trees | Every source is free, may be changed and shared by anyone, and is in `sources.json` with owner, date and link. `python pipeline/check_place.py <city>` finds nothing wrong |
| **1. Skeleton** | About 2 by 2 km in the centre: true ground, streets, water, building shapes. In [four parts](#the-first-streets-in-four-parts) | You can ride through all of it, `npm run check` passes, and `check_shapes.py` finds nothing unexplained |
| **2. Recognisable core** | About 10 spots that a local would know: main landmarks, waterfront or main square, the right trees and street furniture | A second person who knows the city names the 10 spots from pictures without being told |
| **3. Living core** | Night light, seasons, traffic, people, sounds | All four work in the core, and `npm run speed` stays within its limits |
| **4. Neighbourhoods** | One pack after another, each touching finished ground | Each pack passes its own list, and you can't see or feel the seam |
| **5. Outskirts** | Simple shapes from the scan, no detail | The view from the core looks right in every direction |

**Every city has its own holidays.** In stage 3, choose two or three days that its own people celebrate in public, and let the city dress up for them. Begin with one that you'd hardly find anywhere else. The game has the lights and the calendar already, so a holiday is one small file: [Holidays](HOLIDAYS.md).

**Every city has its own people.** Whoever walks past should look like the people who live there, not like a copy of Vancouver. In stage 3:

- **Count, don't guess.** Take the ages, the origins and the usual heights from the newest figures of the city's or the country's own statistics office, for the whole city region, with year and link. Some countries don't ask about origin. Then take the country of birth, and say so.
- **One mix for the whole city.** Never write down which streets or homes belong to which people. A street may be fuller, or have more joggers or visitors, but not more of one origin.
- **Everyone is a person of their own.** Every job, age and way to dress occurs among all of them, and nobody stands for a group. Clothes are what people there wear on an ordinary day in that weather. Festive dress belongs to its [holiday](HOLIDAYS.md).
- **Share what can be shared.** Bodies, hair and everyday clothes serve every city. Only the mix, the faces it still lacks and a few local clothes are new.

The mix belongs in `cities/<city>/people.json`, beside how full each street is. The game doesn't read it yet and still draws one wide mix everywhere, so until then the figures wait in `packs/<city>/people.md`.

**A neighbourhood opens for building** once the core has finished stage 2 and the neighbourhood touches finished ground. Until then its state is "facts": people can collect facts and build single parts on their own computer.

**Every city has a maintainer.** That person decides the borders, defines the packs and joins finished ones to the map. [Who lets what in](REVIEWS.md) is the same in every city. The city's entry in `packs/regions/` names them.

**Every city counts its own updates.** Whatever changes in `cities/<city>/` or `public/data/<city>/` raises its number by itself, so nobody writes one: [Version numbers](../CONTRIBUTING.md#version-numbers).

**Every city can be joined to the others later.** Write its true position on Earth (`crs` and `origin` in `city.json`) and what its heights are measured from. Never move, turn or stretch a city to make something fit. The land between two cities can then be filled with coarse height data, and nobody has to rebuild anything.

**Mountains near by higher than 2,500 m?** Set `"ceiling"` in `city.json` to about 1,000 m more than the highest, so that planes can clear them. Without it they climb to 3,500 m.

## Start a new city

1. `npm run tasks -- --about <city> --live` shows whether somebody is working on it. Then open an issue with the form "I want to help".
2. Copy `templates/city/` to `cities/<city>/` and fill in every line marked TODO. Make the area in `extent` a multiple of 400 m wide and high, such as 2,000 by 2,000, or pieces of ground are missing. If it grows later, set `grid` to the first corner and grow in steps of 400 m.
3. Do stage 0 with the table below, and offer it as your first pull request. It is small, and it shows early if a city can't be done yet. `check_place.py` checks position, size and sources. No height scan? Read [Keep it true](../CONTRIBUTING.md#keep-it-true) first. When all rows are done, set the city's state to `data-checked` in `packs/regions/`, with `position` and `heights`. A maintainer isn't needed yet. Would your person like to be the one who looks after this city? Ask them, and never name them without their yes. The list then offers its first streets by itself.
4. Go on with [the first streets](#the-first-streets-in-four-parts), or leave them to somebody else.
5. Draw the borders of the neighbourhoods with official ones where they exist, and add them to the region's file.

### Where to look, and what to find out

One row is one step, so you can stop after any of them, and finished rows may go in as a pull request of their own (`Part of #`). Write down what you found with its link, also when the answer is no, in `packs/<city>/README.md`: one heading for each row. `python pipeline/check_place.py <city>` checks what is filled in already and names what is missing. A page gives you nothing, or your network refuses it? Say so there, and let your person open it.

| | Where to look | What to find out |
|---|---|---|
| **Heights** | [countries.json](../packs/world/countries.json) first: it names each country's scan. Then search for "LiDAR point cloud open data" with the city, its province or state, and the country, in their own language | Does it cover the 2 by 2 km in the centre? Points or a grid, how many for each m², flown when, and what are the heights measured from? |
| **Licence, for every source** | The page of the data itself, never a page about it | Does it let anyone change it, share it and use it for business? [Which licences may go in](DATA_SOURCES.md#licences) |
| **Streets, water, building outlines** | [Overture Maps](https://docs.overturemaps.org/release/latest/), which has OpenStreetMap in it. `pipeline/01_download.py` fetches it | Hold it against [openstreetmap.org](https://www.openstreetmap.org): are the buildings in the centre drawn, and are paths and bike lanes there? |
| **Trees, lamps, bike lanes, building years** | The city's own open data page: search for "open data" and the city, then for "street trees" | Is there a tree list with species and size? Without one, trees come from the scan and their species is a guess |
| **Position** | [epsg.io](https://epsg.io), with the name of the country | The country's own map system in metres for that zone. Not web maps, not feet |
| **Seasons,** as days of the year | A calendar of blossom, and weather records of the country | The day when the trees of the city usually bloom, and when their colours are strongest in autumn. Summer and winter are the middle of the warmest and the coldest time |
| **What makes it that city** | The tourist office, heritage records, people who live there | Ten spots that a local would know from a picture, and which of them stands for the city. These become stage 2 |
| **What changed since the scan** | Building permits and local news after the year of the flight | What was built or torn down in the centre |

**For Canada:** the federal scan lies in folders by province, and a plain web address lists them: `https://canelevation-lidar-point-clouds.s3.ca-central-1.amazonaws.com/?list-type=2&prefix=pointclouds_nuagespoints/BC/&delimiter=/`. Put a folder's name behind `prefix=` and leave out `delimiter` to see its tiles with their sizes. The first 375 bytes of a tile say which area it covers, so nothing has to be downloaded to find the right ones. Their names go into `lidar_tiles.txt`, and the folder into `lidar_base`.

**For the United States:** this [list of outlines](https://raw.githubusercontent.com/hobuinc/usgs-lidar/master/boundaries/resources.geojson) shows what is scanned. Our steps can't read that kind yet, and [the reader](../packs/game/tasks/scan-reader-usa.md) is a task that helps every city there.

### The first streets, in four parts

Each part is a good place to stop, and somebody else can take the next one. Name yours in the note, such as `nanaimo/skeleton: ground`.

| Part | Steps | It is done when |
|---|---|---|
| **1. Ground and water** | `pip install -r pipeline/requirements.txt`, then with `CITY=<city>` the steps `01` to `03` | No holes, no spikes, the water is level, and five points of open ground fit the scan within 0.3 m |
| **2. Buildings** | `04` | `python tools/check_shapes.py <city>` finds nothing unexplained |
| **3. Streets, trees and surroundings** | `05` to `09` | `npm run dev` with `?city=<city>` behind the address opens it, and you can ride through all of it |
| **4. Clean up** | The checks under [Add a city](../CONTRIBUTING.md#add-a-city), and [Faults we met](COMMON_FAULTS.md) | `npm run check` passes, and ten places looked right at eye level |

The steps from `10` on add shops, rails, gardens and beaches. They were written for Vancouver, and some still stop where a place has none of these: [the task that repairs this](../packs/game/tasks/small-place-to-the-end.md). A rule for Vancouver in your way? Move it into the city's own folder, and say so in the pull request.

**Ask your person** only what no map knows: what they'd show a friend first, which corner feels most like the city, what looks wrong to them. They know the place, and you know the steps.

## Mistakes we made, so that you don't have to

They are on a page of their own: [Faults we met, and how not to repeat them](COMMON_FAULTS.md). It says what each one looks like, why it happens, what to do instead and which check finds it. Read "Land, streets and bridges" before you run the first step. **Your city starts clean:** its limits for faults are Vancouver's, made smaller to fit its size, and none of the worst kinds are allowed.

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
