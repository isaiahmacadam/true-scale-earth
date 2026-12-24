# Sheds and halls with their real roofs

`pipeline/roofs.py` reads the shape of a roof from the laser scan, `src/world/sheds.js` puts walls, doors, windows and awnings on it. Granville Island in Vancouver uses both, for 55 buildings in four parts: `cities/vancouver/models/granville-island-{market,west,south,east}.json`, each with a small `.js` beside it.

To add a group: list the buildings with their map id and look, run `python pipeline/roofs.py cities/<city>/models/<name>.json`, name the ids and the model in `landmarks.json`, then run pipeline step 09. Sizes are metres.

| Word of a building | Meaning |
|---|---|
| `i` or `o` | first letters of the map id, or an outline drawn by hand |
| `price` | what one more length of roof costs: higher gives a simpler roof |
| `cap`, `flat`, `a`, `g` | height above which the scan shows something else, one height for a roof the scan can't see, direction of the ridge in degrees, height of the ground |
| `l` | the look, below |
| `f`, `w`, `u`, `t` | written by the tool: roof faces, walls, boxes on the roof, direction of the ridge |

| Word of a look | Meaning |
|---|---|
| `w`, `fin` | wall colour and kind: `rib`, `slat`, `panel`, `plain`, `brick`, `painted` |
| `r`, `rf`, `metal`, `tar`, `e` | roof colour, `shingle`, sheet metal on flat parts too, colour of flat parts, colour of the edge |
| `t`, `doors`, `base` | trim, door colours, a painted foot |
| `g`, `sides` | what the ground floor holds: `shop`, `glass`, `work`, `back`, `blank`, and the same for one wall by its number |
| `up`, `bay` | share of upper windows, width of a bay |
| `aw`, `bare` | awning colours, `null` for none, and walls that get no awning |
| `name` | invented names of shops, one or a list, for boards on the longest walls |
| `gable`, `steep`, `clere` | bars of a glazed gable, very steep roof faces are glass, `0` for no high windows |

A guess is said to be one in the head of the model file. The roof is measured, the look follows photos, and which bay has a door is a guess.

## A hall to walk into

A building from this list can be open. `"open": {"22": [2, 8]}` in its look takes the window or door out of bays 2 and 8 of wall 22, leaves a doorway and lets people through. What is inside comes from `src/world/hall.js` and a file of its own, such as `granville-island-market-inside.js`:

- `HALL` places the hall: one corner, direction, length, width and the height of its floor. Everything inside is measured from there.
- `outlines()` puts down at once what you feel: the floor, walls, stalls you bump into, a low ramp at every door.
- `inside()` gives the steps that build what you see, for `visited()`. It exists only while the camera is near.
- `Fit.many()` is for things that come in hundreds, such as apples. They share one shape: 7,000 of them take half a megabyte.
- The hall has its own light, `hallMaterial()`: rows of lamps that also burn by day, and windows that shine by day (`DAY`).
- `s.halls` keeps the rain out.

The model also tells the game about the hall, `s.halls.push({ f, W, D, z, open: [9, 18] })`: no rain falls inside, and between those hours you hear voices, from the open doors on and all round you inside.

`tests/market-hall.test.js` walks and rides through every door. A shop behind an ordinary front is something else, see [ROOMS.md](ROOMS.md).

## Small buildings that float

The marina's shop and the boat rental are ordinary sheds on a raft. Four more words describe them, and `pipeline/roofs.py` measures them like all the others:

| Word of a building | Meaning |
|---|---|
| `near` | how many metres the outline may move to where the scan shows the building: maps often draw floating things a little beside their place |
| `lift` | how much higher the water of the game stands than on the day of the scan. Compare a dock in the scan with a dock in the game: 0.7 m in Vancouver |
| `raft` in the look | a floating deck that reaches so many metres beyond the roof |
| `floors` in the look | how many floors share the height, where they are lower than usual |

Example: `cities/vancouver/models/marina-buildings.json`. `node tools/check-afloat.mjs` lists the buildings that still stand in the water like a house.

## Covered moorings

Rows of narrow roofs over the water with a boat under each: `pipeline/boathouses.py` finds every single roof in the scan and writes it to `cities/<city>/boathouses.json`, `src/world/boathouses.js` draws roofs, posts and docks, and `pipeline/14_marinas.py` puts the boats below. To add a row: put the first letters of its map id under `of`, or trace it under `drawn`, name the id with its model in `landmarks.json`, run the tool, then steps 04 to 14.
