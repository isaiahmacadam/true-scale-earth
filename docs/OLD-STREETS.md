# Old shop streets

`src/world/oldfront.js` draws old main-street buildings from a short description each. Vancouver's Gastown, Victory Square, Chinatown, West Cordova and Hastings use it, about 14 to 20 buildings to a file: `cities/vancouver/models/water-street-*.json`, `maple-tree-square.json`, `carrall-street.json`, `cambie-and-cordova.json`, `victory-square.json`, `pender-street-*.json`, `cordova-street-west.json` and `hastings-street-*.json`, each with a small `.js` beside it. Copy one pair for the next street.

Write only `i` and `l` by hand. `python3 pipeline/old_streets.py cities/<city>/models/<name>.json --say` measures the rest from the map and the laser scan: `o`, `z`, `e`, `low` and `up`. What you know better goes into `fix`, which wins over the measurement: `h` (roof above the street), `o`, `z`, `up`, `low`, or `e` with the number of the wall. An entry without `i` is left as you wrote it.

Sizes are metres. A building without `seen` is a guess: its size is measured, its look only fits its age.

| Word of a building | Meaning |
|---|---|
| `i` | id of the mapped building that this one replaces, also listed in `landmarks.json` |
| `o` | outline, counter-clockwise |
| `z` | lowest ground, street level, roof |
| `e` | one entry per wall: `f` street front, `u` street front above a lower part that stands before it, `r` plain back wall with windows, `q` blind wall, a number for a blind wall that starts at that height because a neighbour hides the rest |
| `l` | the look, below. A list when several fronts share one building, with `p` as the share of the width |
| `end`, `main` | which look the other street walls take, and which wall is the main one |
| `esc` | fire escape: wall, distance along it |
| `patio` | tables under umbrellas: wall, colours, how far out |
| `crown` | a roof that curves inward: colour `c`, steps `p` (how far in, how high), dormers `dorm` (height, width, height of the window, round top), `rail`, or `glass` |
| `low`, `up` | lower parts and roof storeys: outline and heights. A third entry of `low` lists the sides that stand free and get windows and doors |
| `slope` | `1` where the streets around the building lie at different heights: each gets its own ground floor, and the shop windows step down with the sidewalk |
| `on` | on a slope, the street from which the floors `n` are counted, by its full name. The script then measures the street level on that side |
| `big` | one tall window with a round top over several floors: wall, where along it, width, foot, spring of the arch |
| `tags` | large tags on a wall: wall, along it, height above the street, width, height |
| `walk` | width of the sidewalk, and how much lies on it from 0 to 1, see below |
| `own` | walls that look different from the rest: the number of the wall and the words of the look that change there |
| `shops` | the shops along a wall, by the number of the wall, from left to right: see below |
| `giant` | round columns over several floors in front of a wall: wall, radius, a list of places along it, foot, top, `1` for a beam over all of them. Needs `market.js`, see below |
| `gable` | an old house behind the shop front, its gable to the street: wall, how far back, how deep, height of the ridge, wall colour, roof colour |
| `seen` | date of the photo it was checked against |
| `known` | what a written source says about it, where no photo was seen |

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
| `bow`, `bowc` | bay windows, `1` on every other bay, `2` on every bay, or a list such as `[0, 3]` that names the bays from the left, and their colour |
| `log`, `iron` | in `rows`: `1` for a balcony set back into the building over the whole width, with columns, lamps and an iron railing in this colour |
| `mez` | height of a low half floor above the shop, part of `g` |
| `eave` | a strip of glazed roof tiles with raised corners on the wall above the cornice: colour, how far out, how high. Needs a `par` of about 2 |
| `ped`, `pedt` | the middle of the front rises above the roof: share of the width, height, `1` for a round top, and the year on it |
| `balc` | balconies: every how many bays, from which bay, from which floor |
| `can`, `rail` | how far a glass roof over the sidewalk reaches, `1` for flower boxes and a railing on a low roof |
| `arcade`, `grand` | warehouse arches at street level, one big arch over the door |
| `kind` | what is in the shop window: `goods`, `food`, `shop`, or `empty` for papered over. `home` is a ground floor without shops, with windows and a lit entrance: for housing, halls, courts and offices, which must not look like closed shops |
| `base`, `pier`, `bay` | stone at the foot, shop piers in the wall's material, width of a shop window |
| `shut` | how the shop windows are closed, one letter each from left to right and then again: `o` open, `r` shutter, `t` shutter with a tag, `h` shutter halfway, `g` folding grille, `w` boards with posters, `p` painted glass |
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

Every building has two versions, made from the same description by `src/world/later.js`. The simple one, about 80 triangles, is always there. The detailed one is put together when the camera is within 150 m, its small parts within 80 m, and given back beyond 210 m. So a street may be long, but keep an eye on how much stands within 150 m of one spot.

Names are invented, never close to a real one.
