# City files

`pipeline/09_pack.py` writes these files and `src/city/format.js` reads them. The format is plain, so other engines can read it too.

`public/data/<city>/city.json` is ordinary JSON: origin, area, tile list (tiles are numbered from `grid`, so numbers can be negative), sources, place names and landmarks. The coordinate system is in `crs`. All positions are metres from `origin`: x east, y north, z up.

Every `.bin` file is gzip. Unpacked, it holds:

1. Four bytes: the length of the header, as a little-endian whole number.
2. The header, as JSON: `{"meta": {...}, "arrays": {"name": [type, offset, count], ...}}`.
3. The arrays, one after another. `offset` counts bytes from the end of the header. Types are named as in NumPy, such as `int16`, and are little-endian.

| File | Holds |
|---|---|
| `terrain.bin` | Ground heights on a 4 m grid, bridge decks on a 2 m grid, where you can ride, and where the open water begins (`water`, one bit per metre along the shore) |
| `tiles/<column>_<row>.bin` | Buildings, streets, kerbs, trees and street furniture for one 400 m square |
| `homes.bin` | Optional, from `pipeline/13_homes.py`: which buildings are apartment towers, walk-ups and old warehouses, their year built, and the look that fits it. What people have seen goes into `cities/<city>/fronts.json` and wins. Points at buildings in the tiles, so run it again after they are rebuilt |
| `porches.bin` | Optional, from `pipeline/17_porches.py`, fetched after the start: the front door of each house. `at` on the wall, east and north in 1/50 m from the house before it, `out` its direction to the street (65535 is a full turn from east), `kind` the porch (0 steps, 1 along the front, 2 on half of it, 3 balcony) plus 4 times the age of the house plus 16 for a gabled or 32 for a hipped roof plus 64 and 128 where there is a window under the gable at the far and the near end of the ridge, `size` width, depth, height of its floor and length of the wall in 1/10 m, `mid`, `ridge` and `roof` the middle, direction, rise and half sizes of the roof. Door and street are recorded, `meta.guessed` names what is not |
| `network.bin` | Lanes, junctions, traffic lights and footpaths, for traffic |
| `marinas.bin` | Moored boats and what stands on the floating docks, by `pipeline/14_marinas.py`. Boats: `bxy` east and north in 1/50 m, `ba` direction of the bow (0 to 65535 is a full turn from east), `bs` length and beam in 1/10 m, `bk` 0 motorboat, 1 with a mast, 2 yacht, plus 4 when it lies at anchor. Dock furniture: `fxy`, `fa` the same way, `fk` 0 pile, 1 cleat, 2 power post, 3 box, 4 life ring. Dock edges: `exy` two ends in 1/50 m, water on the right. If the file is missing, the boats in `city.json` are used. |
| `gardens.bin` | Optional, by `pipeline/16_gardens.py` after the tiles: front walks, hedges, fences, low walls, garden beds, shrubs, bins and the poles of the lanes, fetched after the start. Only the property lines are data, the rest follows rules and is a guess. `tiles`: column, row, and where the tile's lines, things and poles end in the lists. Places count from the corner of the tile in `meta.unit` metres. Lines: start `lx` `ly`, step to the end `lu` `lv`, kind `lk`, height `lh` in 1/50 m (width, for walks and beds). Things: `tx` `ty`, kind `tk`, size `ts` in cm, turn `ta` in 1/255. Poles: `px` `py`, direction of the lane `pa`, twice the number of the lane `pn`, plus 1 where the pole itself is mapped and comes from the tile. The kinds are listed in `src/world/gardens.js` |
| `parks.json` | Optional, by `pipeline/18_parks.py`: courts, fields and playgrounds, fetched after the start. `fields` lists what is played there (`k`, the kinds are in `src/world/parks.js`), its middle `x` `y`, direction `a`, length `l` and width `w` in metres. For a ball diamond the place is home plate and the direction points to centre field. `courts` has a list of courts `c` (t tennis, p pickleball) and the corners of the fence around them `f`. `play` has its outline `o`. Outlines and sports are data, fences, goals and play equipment are guesses |
| `streets.bin` | Street names and lines, for the map |
| `maps.bin` | Roof heights on a 2 m grid, treetops and how open the sky is on a 4 m grid |
| `sky.bin` | Treetops and how open the sky is on a 2 m grid, fetched once the ride can begin |
| `beaches.bin` | Where the beaches are, for waves, wet sand, shallows and beach grass, written last by `pipeline/18_beaches.py` from the packed tiles and fetched once the ride can begin. A dot every `cell` metres: `beach` 0 to 255 how much of a beach it is, and, as differences along each row, `far` metres to the water's edge (0 to 255 is `-inland` to `seaward`), `deep` depth of the water (0 to `deep` m) and `lawn` metres to the grass (`-edge` to `edge`, positive on the sand). `line`: points along the water's edge as x, y and how much of a beach in 1/100. How the bottom slopes is in `cities/<city>/beaches.json` |
| `far.bin` | Mountains and buildings outside the detailed area |
| `shops.bin` | The types of shop, and `tiles`: which tiles have a file in `shops/`. A city without this file has plain ground floors |
| `shops/<column>_<row>.bin` | Shop fronts of one tile, loaded with it, written by `pipeline/11_shops.py` after all other steps. `wall`: left and right end of each front seen from the street, x and y, in cm. `rec`: per shop its type, name, line under the name, sidewalk width in 10 cm, house number, tile column and row, building in that tile. The texts are in `meta` |

To save space, many arrays store the difference from the previous value, or steps of a fixed size. The writing and reading code are the exact description of each array.

`gable`, in a tile: for a pitched roof the part it lies on, the direction of its ridge and how far it rises above the walls. A direction of 8 or more means a hipped roof, turned by 8 less. Bits 6 and 7 of `bflag` give the age of a house: 1 built before 1946, 2 before 1990, 3 later, 0 unknown.

`fore`, in a tile on a natural shore: rock and sand between the seawall and the water, one `uint16` for every whole metre (401 by 401), 0 where there is none. The low ten bits are centimetres above -1 m, 1024 marks sand and 2048 marks the rim that runs on underneath the land.

`ownDecks` in `city.json`: outlines of bridges whose edges, railings and supports a landmark model draws. The roadway itself still comes from the tile.

## Trust and sizes

- `public/places.json`: for each city, `show` (`latest`, `hidden`, or the full id of the commit to go back to), `checked` (the last commit that a second person confirmed) and `areas`. An area has a name, an outline (`"all"` or corners in city metres), a label, its source and date, who added what, who confirmed it, and confirmed reports that are still open. `src/city/places.js` reads it.
- `cities/<city>/wildlife.json`: the animals along the water, how many in each month, how large, where the orcas swim and from where to watch them. Each has a `source`, and `guess` says what nobody has counted. A city without this file has none.
- `cities/<city>/special.json`: evenings with fireworks (`fireworks`), from where they go up and where to watch (`sites`), and other moments worth seeing (`moments`). Each date has a source. An evening that is no longer held has `last`, its last year, and then runs only when somebody picks it. The file explains its own fields.
- `cities/<city>/lights.json`: landmarks whose lights change colour, and their colours on special days.
- `tools/classes.json`: the normal size of every kind of object.
- `cities/<city>/exceptions.json`: real things outside a normal size (`size`) or more than 2 m from the laser scan (`scan`).
