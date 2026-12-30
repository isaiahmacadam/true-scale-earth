# Patterns

Copy a template and change it. That is faster than reading rules, and it keeps the game fast and easy to look after. A test runs every template, so they work.

This page says how things are built. What went wrong before, and how to avoid it, is in [Faults we met](COMMON_FAULTS.md): read only the part that fits your work.

| To add | Copy | Example in the game |
|---|---|---|
| A landmark | [templates/landmark.js](../templates/landmark.js) | `cities/vancouver/models/jack-poole-plaza.js` |
| A row of old shops, building by building | [OLD-STREETS.md](OLD-STREETS.md) | `cities/vancouver/models/water-street-west.json` |
| A church or another Gothic building | [CHURCHES.md](CHURCHES.md) | `cities/vancouver/models/christ-church.js` |
| An old bank, store or other building with columns | [OLD-BUILDINGS.md](OLD-BUILDINGS.md) | `cities/vancouver/models/old-department-store.js` |
| A hospital, a mall or another stack of flat-roofed blocks | [HOSPITALS-AND-MALLS.md](HOSPITALS-AND-MALLS.md) | `cities/vancouver/models/mount-saint-joseph.js` |
| Doors, lobbies and wall colours of ordinary buildings | [STREET-LEVEL.md](STREET-LEVEL.md) | `cities/vancouver/street/hastings.json` |
| The real colours of a block, from open photos | [REAL_BUILDINGS.md](REAL_BUILDINGS.md) | the rows that `packs/<city>/steps/` collects |
| Bike lanes, their symbols, green crossings and curbs | `pipeline/20_bikeways.py`, kinds in [DATA_FORMAT.md](DATA_FORMAT.md) | `bikes` in `src/city/tile.worker.js` |
| Forest trails, named walks with stops, lookouts and what grows by a lake | `cities/<city>/walks.json`, then `python3 pipeline/23_trails.py` | `cities/vancouver/walks.json` |
| Which way the slabs of sidewalks and plazas lie | `pipeline/21_slabs.py` | `way` in `src/city/tile.worker.js`, `bend` in `src/core/wear.js` |
| Curb ramps at crossings, tracks and garages | `pipeline/21_ramps.py` | `src/city/ramps.js` |
| Trees and street furniture that keep out of buildings | `pipeline/23_inside.py`, always the last step | `tools/check-inside.mjs` |
| A shop to walk into | [templates/room.js](../templates/room.js), explained in [ROOMS.md](ROOMS.md) | `cities/vancouver/rooms/wrong-name-coffee.js` |
| A whole building to walk through | the second half of [ROOMS.md](ROOMS.md) | `cities/vancouver/rooms/central-library.js`, `tests/insides.test.js` |
| Sheds and halls whose roofs come from the laser scan | [SHEDS.md](SHEDS.md) | `cities/vancouver/models/granville-island-market.json` |
| A look for many buildings | [templates/building-type.js](../templates/building-type.js) | `src/city/styles.js` |
| A bench, sign or other street object | [templates/prop.js](../templates/prop.js) | `src/world/props.js` |
| Building sites with fences, frames and cranes | a list of building permits for the city, then `pipeline/21_sites.py` | `src/world/sites.js` |
| A picture texture for a person's face, hair or clothes | [PEOPLE_TEXTURES.md](PEOPLE_TEXTURES.md) | [src/world/person.js](../src/world/person.js), a guest with `?person=new` |
| A flag | `s.flag()` or `raise()`, with the design in [src/world/flags.js](../src/world/flags.js) | `cities/vancouver/models/city-hall-grounds.js` |
| Paving between a sloping street and a level deck | `s.ground()` for an outline, `s.run()` for a path. Both lay it evenly ([src/world/even.js](../src/world/even.js)), so it doesn't look like waves | `cities/vancouver/models/robson-square.js` |
| A holiday, with lights that go up by the date | [HOLIDAYS.md](HOLIDAYS.md) | `cities/vancouver/festive/christmas.json` |
| A surface | [templates/surface.js](../templates/surface.js) | `src/core/surfaces.js` |
| A sound | a line in [src/sound/recipes.js](../src/sound/recipes.js), or `sound.learn()` in a city's model | `cities/vancouver/models/city-sounds.js` |
| A vehicle to ride, only after the maintainer's yes | [templates/vehicle.js](../templates/vehicle.js) | `src/play/scooter.js` |

## Rules behind them

1. **Draw many as one.** The parts of a landmark or object are joined into one shape (`Kit`). Copies of the same thing are drawn together (`Pool` in `src/world/scatter.js`, `instances` in `src/world/site.js`).
2. **Share materials.** Use `kitMaterial()` or `Site`. Colour, shine and glow belong to the shape, so a new colour never needs a new material.
3. **Make surfaces in code.** No picture files, except [textures for people](PEOPLE_TEXTURES.md). Work in metres, so that nothing stretches.
4. **Show less from far away.** Give every object a drawing distance. Things seen near and far need two versions: cars switch at 34 m, trees turn into flat cards. Nobody may see the change, and one effect fades out exactly as much as the next one comes in: [how](COMMON_FAULTS.md#things-that-move-and-things-seen-near-and-far). Every moving part costs a draw call of its own, so hide moving parts from far away, as the Steam Clock does at 160 m. Hand-made buildings get their far version by themselves (`src/world/afar.js`): every corner moves into the nearest cube of 1 m, only what `Kit` makes thinner than 1.6 m stays as it is.
5. **What you see is what you hit.** Use `solid` for walls and roofs and `railing` or `seaRail` for rails, at the same corners as the visible shape. No invisible walls. A flat roof on which one can stand is drawn with `F.roof` or `F.box`, or told with `s.stand`: then a helicopter lands there. Never a canopy or glass, and only where the drawn roof lies at that height all over: skylights are holes (`stand(outline, z, holes)`), and a curved roof is not told.
6. **Keep the city out of the game code.** Anything true of one city only belongs in `cities/<city>/`.
7. **Create nothing on every frame.** Reuse objects in code that runs while you ride.
8. **Add no library or framework** without the maintainer's yes.
9. **Light with contrast, never evenly, never overdone.** How, and how to measure it: [LIGHT.md](LIGHT.md).

10. **Play sounds through the shared mix.** `sound.play('gull', { x, y, z })` for one, `sound.voice('car', { x, y, z })` for one that goes on. Never create audio nodes yourself. `node tools/hear.mjs <folder>` saves every single sound to listen to, and `node tools/listen.mjs` rides through the city and says whether something is too loud or clicks.

## Budgets

The checks stop anything over these limits, for the whole view and not only for your part. If your change goes over, make something cheaper. The numbers are in `tools/limits.json`.

| At most | Laptop | Phone | Measured on 2026-12-23 |
|---|---|---|---|
| Triangles in view | 6 million | 3.5 million | 3.0 and 1.9 million |
| Draw calls | 600 | 400 | 447 and 301 |
| Shapes in memory | 220 MB | 220 MB | 208 MB |
| Memory used by the program | 350 MB | 350 MB | 326 MB |
| Pictures on the graphics card | | 165 MB | 154 MB |
| Shapes, pictures and program together | | 690 MB | 669 MB |
| Colours and surfaces that all shapes share | 8,750 | 8,750 | see the line "colours that all shapes share" in `npm run speed` |
| Download before you can ride | 6 MB | 6 MB | 4.8 MB |
| Picture textures of the people, on the graphics card | 64 MB | 16 MB | 2.1 MB, for a guest on computers |
| Program at the start, compressed | 450 KB | 450 KB | 432 KB |
| Any part of the program that loads later | 30 KB | 30 KB | 28 KB |
| One 400 m tile | 400 KB | 400 KB | 307 KB |
| One landmark | 160,000 triangles, 16 draw calls, 15 KB | the same | see the line "landmarks" in `npm run check` |

`npm run speed` rides a fixed route of ten places and looks in four directions at each. It counts, because the free machines that run the checks have no graphics card.

**Colours and surfaces:** all shapes share one list, and it has room for 9,216. Every new mix of colour, roughness, metal, glow and finish takes a place in it. When the list is full, a new mix gets the nearest one that is there, so a wall may show a slightly different colour. Use a colour again where it is truly the same, and don't vary one by chance for every single thing. This limit goes up only when the list itself gets longer.

**Frame rate** has to be measured by you: run `npm run speed -- --fps` on main and on your change, on the same computer, and put both results in the pull request. Your change may cost at most 5%. In the game itself, pick Unlocked under Frame rate first: everybody begins with an even 30, and that hides a difference. On a phone, use "Show the frame rate" under More in Settings, which also says how many ms the graphics take.

## Where our own code breaks this

Please don't copy these. Fixing one is a welcome contribution.

- **Landmarks have no simple version.** They are drawn in full at any distance (rule 4).
- **A phone keeps the whole city in memory,** all 143 tiles, the same as a laptop.
- **You can ride through the seaplanes and the cruise ship.** They have no walls (rule 5).
- **A building type lives in three files** that must match by hand. A test checks that the names and numbers do.
