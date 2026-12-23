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
