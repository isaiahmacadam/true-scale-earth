# Rooms you can walk into

Most shops are a front with a drawn room behind the glass. A room listed in `cities/<city>/rooms.json` is a real one: you walk in from the sidewalk, without loading, and sit down. `cities/vancouver/rooms/wrong-name-coffee.js` is the first. The code around it does the rest, so a room is one file and one line in a list.

## Add one

1. **Pick a front the game already has.** It must be in the city's `shops.json`, with an invented name. The walls, windows and door come from the real building.
2. **List it** in `cities/<city>/rooms.json`: `file`, `sign`, `where`, `no` (house number), `at` (middle of the front, in city metres), `deep` and `high`. The room has to fit inside the building. A test checks that.
3. **Copy [templates/room.js](../templates/room.js)** to `cities/<city>/rooms/<file>.js` and change it.
4. **Run `node --test tests/rooms.test.js`.** It walks in and out, tries to ride in, runs into every wall, and sits on every seat.
5. **Look at it** by day, at night and in the rain, from the street and from each seat.

## How it is measured

From the front, as seen from the street, in metres: `u` to the right along the wall, `q` into the room, `h` up from the floor. `way` is where something faces: `0` along `u`, a quarter turn (`Math.PI / 2`) out to the street.

| Call | What it does |
|---|---|
| `r.shell({...})` | Floor, walls, ceiling, window frames and the open door |
| `r.box`, `r.beam`, `r.drum`, `r.turned` | Shapes. Wood runs along the longest side by itself. `r.kit` has more |
| `r.lamp(u, q, h)` | A light. At most 12 |
| `r.plate(u, q, h, a, b)` | Something that throws a soft shadow on the floor |
| `r.solid`, `r.stop` | What you bump into. Put it where the visible thing is |
| `r.seat(u, q, high, way, up)` | A place to sit. `up` is where you stand afterwards |
| `r.person({...})` | Somebody who belongs there, with `hours` if not always |
| `r.text(u, q, h, w, t, way, draw)` | Words or a picture drawn in code. What you leave empty shows the wall |
| `r.tick = ({ sound, at }) => (dt, w, here, people) => {}` | What happens while the room is there: sounds, somebody calling a name |

## Rules

- **Everything is made up except the building.** No real business, logo, menu or picture. A photo may give you a mood, never a layout.
- **No picture files.** Surfaces are finishes in `src/world/room-material.js`.
- **Leave 1 m to walk.** Keep posts out of the view from a seat.
- **Bikes stay outside.** People on foot can go in, nobody rides in. This happens by itself.
- **A room costs nothing from far away.** It is built at 80 m, a little at a time, and given back at 100 m. Its code isn't loaded before that. Keep it under 60,000 triangles.
- **Light stays inside.** Lamps, daylight and shadows are worked out by the room's own material, so a room adds no lights to the city.

# Whole buildings, floor by floor

A landmark can be open from the street to its top floor. The Central Library in Vancouver is the first, `cities/vancouver/rooms/central-library.js`, and Waterfront Station the second. From afar it stays the plain closed landmark. Within 95 m its inside is built, a little at a time, and the panes that closed it give way. At 120 m all of it goes again.

## Add one

1. **Find out what is known.** Floor lists, tours and accessibility pages that the owner publishes, plans in heritage reports, photos to look at. Write in the head of the file what is known and what is guessed. Only show what the public may enter. A room for staff is a closed door.
2. **Put the measures that both files need** (outline, floor heights, openings) into `rooms/parts/<file>-plan.js`. What a room is put together from lies in `rooms/parts/`, so that it isn't counted as a room of its own. The landmark and its inside read the same numbers, so they can't drift apart.
3. **Open the landmark.** In `models/<file>.js`, everything that has to give way goes into a second `Site`: panes, and the walls in the doorway. A roof or floor of the landmark must not lie across an opening inside, such as an escalator's: `tests/open-wells.test.js` finds it. Add it as `const skin = shut.finish(); skin.name = 'shut <file>'; s.extra.push(skin)`, and add its walls, lamps and `moving` to those of the landmark. Floors below the hillside need `s.clear(outline, height)`. The mapped ground goes at the next build of the map, from step 05.
4. **List it** under `buildings` in `cities/<city>/rooms.json`: `file`, `name`, `where`, `at` (the middle) and `r` (how far it reaches from there). If the landmark is part of a larger model, `model` names that one, such as `waterfront`.
5. **Write the inside** in `rooms/<file>.js`: `export async function build(rest, { bare })` returns an `Inside`, `export const light` may tune its light (see below), `{}` is fine. Call `await rest()` after every larger piece, so that no picture waits for it. With `bare` nothing is drawn, only floors and walls are made. The tests use that. Words on walls and signs go through `b.words(...)` or `b.text({ say, f, u, z, h, wide })`: real letters, one drawing for the whole building, lit by the building's own light.
6. **Say where to walk:** `b.walk` is a list of `[u, v, storey]` from the street through every floor. `node --test tests/insides.test.js` follows it up and down, sends walkers into every wall and railing, tries a bike at the door, and sits on every seat.

## What an `Inside` gives you

`u` runs along the long side, `v` across, `k` is the storey from 0, heights are above its floor. `b.k[k]` has shapes for one storey (`box`, `drum`, `rod`, `F.rect`).

| Call | What it does |
|---|---|
| `b.deck(k, outline, holes, { top, ceiling, edge })` | A floor to walk on, its edges, and the ceiling below it |
| `b.rail(k, line, { glass, steel, wood })` | A glass railing that also stops you |
| `b.escalator(k, u0, u1, v0, v1, {...})` | From storey `k` up to the next, or down. It moves and carries you. Its handrails and landing go on 1.2 m beyond the steps at both ends: keep the floor free there. It returns the opening that the floor above needs |
| `b.flight(k, u0, u1, v0, v1)` | Stairs up to the next storey: the slope you walk on and its two sides. You draw the steps, on the heights that it returns |
| `b.pane`, `b.words` | Clear glass, letters |
| `b.stop`, `b.solid`, `b.door` | What you bump into. People on foot pass a door, a bike doesn't |
| `b.put(k, name, make, u, v, turn)` | Things there are many of. One drawing for each kind, however many stand there, and only on the storeys around you |
| `b.seat`, `b.person` | As in a room. People are only there while you are near enough to see them |
| `b.lamp(k, u, v, h, power)` | A lamp that you don't see itself, such as a strip behind a cornice |
| `b.extra.push((material) => mesh)`, `b.life` | A part that moves, such as the hands of a clock, and what moves it |
| `b.person({ …, out: true })` | Somebody under the open sky, on a terrace or in a roof garden. They stay away in rain and cold |
| `b.gate`, `b.level(u, v, z)` | The outline within which the landmark's walls give way, and the storey of a place (-1 is outside). Are there terraces or a roof garden to land on? Then put it in the plan that the landmark shares, and let the landmark tell its upper storeys with `s.indoors`: nobody gets out of an aircraft there |

## Its light

You don't place any daylight. When a building opens, `src/world/inlight.js` reads its floors, walls and ceilings and works out once how much sky and how many lamps every spot sees, and what the surfaces around throw back in their own colour. The hour and the weather then decide how bright the day is. So:

- **Openings** are where nothing solid stands. A window is a `b.pane` with no wall behind it, a glass roof is a hole in the ceiling. Draw walls, floors and ceilings with `b.k[k]` and `b.deck`, for what is drawn as glass lets the day in.
- **Lamps** are ceilings with the finish `OWN.ceiling`, which has rows of them, and every surface with a `glow` over .5. `glow` is how bright it is. A lamp behind a cornice is a `b.lamp`: it lights the ceiling, not you.
- **Colours bounce.** A red wall makes the floor beside it reddish. Paint surfaces as they are in white light and leave the mood to the light.
- **Soft shadows** on the floor come from whatever stands there. Things made with `b.put` count for them, but they don't block the day.
- **To tune it:** `export const light = { day: 1, lamps: .68, warm: [1, .86, .69] }`, the strength of the day, of the lamps, and the lamps' colour. Look at it at noon, under clouds and in the evening before you change anything.

`node --test tests/inlight.test.js` shows in a small hall what to expect. What good light looks like, in numbers, is in `docs/LIGHT.md`.

## Surfaces

Surfaces such as shelves full of books, carpet, ceilings with lamps and escalator steps are in `OWN` in `src/world/inside.js`. Keep a building under 300,000 triangles and 24 drawings. The test counts them.
