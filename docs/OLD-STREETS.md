# Old shop streets

`src/world/oldfront.js` draws old main-street buildings from a short description each. Vancouver's Gastown, Victory Square, Chinatown, West Cordova and Hastings use it, about 14 to 20 buildings to a file: `cities/vancouver/models/water-street-*.json`, `maple-tree-square.json`, `carrall-street.json`, `cambie-and-cordova.json`, `victory-square.json`, `pender-street-*.json`, `cordova-street-west.json` and `hastings-street-*.json`, each with a small `.js` beside it. Copy one pair for the next street.

Write only `i` and `l` by hand. `python3 pipeline/old_streets.py cities/<city>/models/<name>.json --say` measures the rest from the map and the laser scan: `o`, `z`, `e`, `low` and `up`. What you know better goes into `fix`, which wins over the measurement: `h` (roof above the street), `o`, `z`, `up`, `low`, or `e` with the number of the wall. An entry without `i` is left as you wrote it.

Sizes are metres. A building without `seen` and `known` is a guess: its size is measured, its look only fits its age, and it stays plain and quiet.

| Word of a building | Meaning |
|---|---|
| `i` | id of the mapped building that this one replaces, also listed in `landmarks.json` |
| `o` | outline, counter-clockwise |
| `z` | lowest ground, street level, roof |
| `e` | one entry per wall: `f` street front, `u` street front above a lower part that stands before it, `r` plain back wall with windows, `q` blind wall, a number for a blind wall that starts at that height because a neighbour hides the rest |
| `bare` | written by `node tools/side-walls.mjs --write`, never by hand: the strips of such a wall that the neighbour does not hide after all, because it stands a step back or is lower at one end. `src/world/oldfront.js` lets each strip go on a little behind the neighbour's corner and turns it out there, so that the gap between two houses is closed. Run it after every change to an outline, a height or `e`; a test fails otherwise |
| `l` | the look, below. A list when several fronts share one building, with `p` as the share of the width |
| `end`, `main` | which look the other street walls take, and which wall is the main one |
| `esc` | fire escape: wall, distance along it |
| `patio` | tables under umbrellas: wall, colours, how far out |
| `crown` | a roof that curves inward: colour `c`, steps `p` (how far in, how high), dormers `dorm` (height, width, height of the window, round top), `rail`, or `glass` |
| `low`, `up` | lower parts and roof storeys: outline and heights. A third entry of `low` lists the sides that stand free and get windows and doors |
| `slope` | `1` where the streets around the building lie at different heights: each gets its own ground floor, and the shop windows step down with the sidewalk |
| `on` | on a slope, the street from which the floors `n` are counted, by its full name. The script then measures the street level on that side |
| `big` | one tall window with a round top over several floors: wall, where along it, width, foot, spring of the arch |
| `tags` | large tags on a wall: wall, along it, height above the street, width, height. A building with `walk` also gets some by itself, on piers and bare side walls |
| `walk` | width of the sidewalk from the wall to the curb of the map, how much lies on it from 0 to 1, and before which wall (the longest one that looks north or south, if left out). Or a list of these for a corner. See below |
| `own` | walls that look different from the rest: the number of the wall and the words of the look that change there |
| `shops` | the shops along a wall, by the number of the wall, from left to right: see below |
| `giant` | round columns over several floors in front of a wall: wall, radius, a list of places along it, foot, top, `1` for a beam over all of them. Needs `market.js`, see below |
| `gable` | an old house behind the shop front, its gable to the street: wall, how far back, how deep, height of the ridge, wall colour, roof colour |
| `seen` | the photo it was drawn after: `VHF 57-w-cordova-st` is the page heritagesitefinder.ca/location/57-w-cordova-st-vancouver-bc of the Vancouver Heritage Foundation, `Commons …` a file on Wikimedia Commons. `beside it` means that the building stands at the edge of that photo. The photos are only looked at, never stored here |
| `known` | what a written source says about it, in our own words, with the source in front: `historicplaces.ca 2504` is the page historicplaces.ca/en/rep-reg/place-lieu.aspx?id=2504. A colour that no source names is a guess, and says so |

| Word of a look | Meaning |
|---|---|
| `c`, `fin` | wall colour and kind: `brick`, `painted` brick, rough `stone`, `smooth` |
| `t`, `k`, `s` | colour of the trim, the window bars and the shop front |
| `n`, `g` | floors above the shop, height of the ground floor |
| `b` or `bw` | number of window bays, or their width |
| `w`, `h`, `per`, `cols`, `light` | window: share of the bay, share of the floor, how many to a bay, upright bars, a small pane above |
| `arch`, `hood`, `surround`, `sill` | round (`1`) or shallow (`seg`) top, what sits above (`lintel`, `cap`, `arch`), a painted frame, `0` for no sill. A wall without sills, or a `smooth` one, counts as modern: its back gets straight windows, an old one gets shallow arches |
| `rows` | the same words for one floor at a time, from the bottom, also `c` for its wall and `pilc` for its piers, `b` for its number of bays, and `arcs` for windows with a round top among straight ones, a list such as `[0, 1]` that counts from the left |
| `crown` | what stands on a `cap`: `1` for a small round top, `'v'` for a small gable |
| `dia` | diamonds of brick between the windows: their colour, and from which floor |
| `pil`, `line` | width of the upright piers between bays, a ledge at every floor |
| `cor`, `br`, `dent`, `par` | how far the cornice stands out, spacing of its brackets and of its small blocks, height of the wall above the roof |
| `corc` | colour of the cornice where it is not the trim's |
| `bow`, `bowc`, `bowg` | bay windows, `1` on every other bay, `2` on every bay, or a list such as `[0, 3]` that names the bays from the left, their colour, and how much wall shows on each side of one, in metres |
| `log`, `iron` | in `rows`: `1` for a balcony set back into the building over the whole width, with columns, lamps and an iron railing in this colour; with `arch` the openings have round tops |
| `mez` | height of a low half floor above the shop, part of `g` |
| `eave` | a strip of glazed roof tiles with raised corners on the wall above the cornice: colour, how far out, how high. Needs a `par` of about 2 |
| `ped`, `pedt` | the middle of the front rises above the roof: share of the width, height, `1` for a round top, and the year on it |
| `balc` | balconies: every how many bays, from which bay, from which floor |
| `can`, `rail` | how far a glass roof over the sidewalk reaches, `1` for flower boxes and a railing on a low roof |
| `arcade`, `grand` | warehouse arches at street level, one big arch over the door |
| `kind` | what is in the shop window: `goods`, `food`, `shop`, or `empty` for papered over. `home` is a ground floor without shops, with windows and a lit entrance: for housing, halls, courts and offices, which must not look like closed shops |
| `gc`, `gfin` | colour and kind of the wall on the ground floor, where it differs: for `pier` and `arcade` |
| `block` | `1` for panes of glass blocks |
| `base`, `pier`, `bay` | stone at the foot, shop piers in the wall's material, width of a shop window |
| `shut` | how the shop windows are closed, one letter each from left to right and then again: `o` open, `r` shutter, `t` shutter with a tag, `h` shutter halfway, `g` folding grille, `w` boards with posters, `p` painted glass. At an open shop the window with the door stays free |
| `ply` | share of the upper windows that are boarded up |
| `open` | `1` for open decks without glass, as in a parking garage |
| `aw` | awning colours |
| `tub` | round awnings over the shops, one entry each: colour `c`, words `t` and their colour `ink`, colour of a loose cloth below `s`, colour of a flat board instead `box`, share of the width `p`, and what lies on tables under it, `goods` `1` for fresh and `2` for dried. Needs `market.js`: the model of the street imports `src/world/market.js`, as it does `worn.js` for closed shops |
| `sign` | invented name, its colour, and a board over the sidewalk: board colour, tube colour, word, how many times larger. Besides Latin letters there are 米 rice, 茶 tea, 玉 jade and 花 flowers |

## Shops

`shops` names every shop of a wall: `{"1": [{"is": "cafe", "t": "SLOW BOAT", "n": 2}, {"is": "vacant"}]}`.

| Word of a shop | Meaning |
|---|---|
| `is` | what it sells, one of `TYPES` in `src/city/shopfronts.js`, or `vacant` |
| `t` | its invented name, or a plain word such as NOODLES. Without it the front stays without a sign |
| `n` | how much of the wall it takes, compared with its neighbours |
| `own` | `1` for the shop that the `sign` of the look belongs to: it keeps the board over the sidewalk |

`src/world/oldshops.js` puts the room behind the glass and writes the sign, with the same code as every other shop in the city: goods, opening hours and light at night follow from `is`, and the lettering follows from the name. A vacant shop has paper on its windows or a bare room behind them, and some have a sign for lease. Where a wall has no `shops`, its `kind` and its `sign` decide as before.

In Vancouver the order, the trades and the vacant shops come from the City's Storefronts Inventory of 2026 (open data). Its points are the middle of a lot, so a shop is matched by lot, street and house number: which side of a shared front a shop lies on is certain, its exact width is not. Take the trade from such a list, never the name. An address of a social service gets no sign.

The back of a building (`r`) is drawn down to the ground there, which may lie a storey lower than the street: shallow arches, loading doors, barred windows, drainpipes.

`shut`, `tags` and `walk` come from `src/world/worn.js`, which a street has to import. It shows streets where many people live outside, as they are: closed shops, bags, blankets, carts, tarps, a few tents, paper at the kerb. Agreed with the maintainer: with dignity and never as a joke or a target, no people as scenery for it, no drug use, no crime, nothing that can be broken or taken, and always 1.5 m of free sidewalk. Which windows are closed follows a count, on Hastings Street the City of Vancouver's survey of shop fronts in spring 2026, where about one in four stood empty.

**Not prettier than it is.** The maintainer, 24 December 2026: East Hastings must not look more gentrified than it is. This holds from Abbott Street to Dunlevy Avenue, strongest from Carrall to Main, and for the corners of the streets that cross it.

- Most shops are open, and still look closed: about half have a grille, a shutter or boards over part of the front. `shut` belongs on every front with shops, also on open ones.
- `walk` belongs on every front: .95 from Carrall to Main, .65 to Gore, .5 to Dunlevy, .6 from Abbott to Carrall, .3 west of that and on the streets beside it. The order of the blocks follows the City's requests for cleaning in 2026, the numbers are our estimate.
- Walls, shutters and fences carry tags, some painted over. The concrete is stained.
- Leave out what the street doesn't have: flower boxes, café tables on the sidewalk, strings of lights, fresh paint, joke names about poverty, drugs or illness. Something nice that is really there, such as a mural, a neon sign or a garden, is welcome with its source.
- Not worse than it is, either: no needles, no scenes of misery, nobody lying injured. The people there are neighbours, drawn with the same care as everybody else. `src/life/neighbours.js` puts them beside the things that `walk` lays along the walls, on streets that `people.json` calls `quiet`: they sit, stand and talk, sort a bag, look after a dog. No begging pose, no sad one, and nobody jokes about them.

`tests/old-streets.test.js` checks the first two points.

## Rough streets and alleys

The maintainer, 25 December 2026: the rough places get more real, respectfully, and aren't made to look like a clean part of town. Real before clean. `cities/<city>/rough.json` says where, and how much, from 0 to 1. Only name a place there that is like that, with a source.

| In the file | What it does | Drawn by |
|---|---|---|
| `streets`, `alleys` | stains, gum, butts, scraps and mended slabs on the ground, and in alleys patches, tar seams and a wet middle | `src/world/grime.js`, as part of the ground |
| `walls`, `fronts` | single walls and hoardings, and the streets of shops, where paint goes: `much`, and `paint` for how thick it lies on top of that | see the next line |

`cities/<city>/rough-walls.json` is written by a tool and is fetched once somebody comes near:

| In the file | What it does | Drawn by |
|---|---|---|
| `paint` | tags, large quick letters, painted-over patches, posters, and the dirt of the wall itself, splashed up from the ground or run down from above | `src/world/graffiti.js`, all of them in one order |
| `things` | dumpsters, wheeled bins, bags whole and torn, cardboard, pallets, and dumped mattresses, armchairs and carts | `src/world/rough.js`, only near an alley that one can see into |

- `paint` and `things` aren't placed by hand: `node tools/blank-walls.mjs --write` (a minute) looks for flat, empty walls in the models of the buildings and puts them there. Run it again when a building on these streets changes. Its picks are a guess, how much of it is not.
- The letters are our own and spell nothing. Never copy a real tag, and never a mural: those are somebody's work.
- Paint stays off windows, except shop windows on the streets in `fronts`, and off buildings that aren't made by hand yet. Where `walk` is above .9, this paint takes the place of the simple tags of `src/world/worn.js` at street level.
- At most 16,384 pieces of paint, or they no longer fit into one order.
- An alley stays open: 3 m free for whoever rides through.
- Belongings on the sidewalk come from `belongings()` in `src/world/worn.js`. They leave room for somebody to sit beside them. They are somebody's home: neat or not, never a joke, never in the way.
- Tents only on East Hastings between Abbott and Gore, and few: that is where the City's reports name them, and the long rows of 2022 are gone. In Chinatown the record shows graffiti, litter and dumped things, so that is what stands there, with a few belongings and no tents.
- Needles are in the City's record and are left out on purpose.

`tests/rough.test.js` checks this. The numbers come from the City's 3-1-1 requests and its count of street litter, both in [CREDITS.md](../CREDITS.md).

Every building has two versions, made from the same description by `src/world/later.js`. The simple one, about 80 triangles, is always there. The detailed one is put together when the camera is within 150 m, its small parts within 80 m, and given back beyond 210 m. So a street may be long, but keep an eye on how much stands within 150 m of one spot.

Names are invented, never close to a real one.
