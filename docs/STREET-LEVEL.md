# Doors at the sidewalk

Every larger building, and every low walk-up from two storeys with an address, gets the doors that its kind usually has: a lobby with a canopy, the entrance of an apartment house, a back door, a garage door. `pipeline/19_street.py` places them on the whole map in about 15 seconds. The main door stands on the street of the building's address and carries its real house number, both from the city's list of addresses. Shops come from `shops.json` and stay as step 11 left them, with one exception: where shops fill the whole front of a building over 22 m, those on one wall move together and leave 5 m for the main door.

The same step gives office blocks the look of their decade, from the year in the property tax records.

All of that is a guess about the single building. What you know better goes into `cities/<city>/street/<area>.json` and wins. You write facts there, no shapes and no code. How to find photos and tell the right building in them: [REAL_BUILDINGS.md](REAL_BUILDINGS.md).

## Describe a building

1. **See what stands there.** `python3 pipeline/19_street.py --near 455,140,80` lists the buildings within 80 m of a point, nearest first, and writes nothing. Points are metres east and north, as in the game.
2. **Write down what is different** from that list:

```json
{ "buildings": [
  { "at": [487, 157], "seen": "https://commons.wikimedia.org/wiki/File:Example.jpg, 2019",
    "look": { "kind": "stone", "wall": "#b9b2a2", "floor": 3.9 },
    "sides": { "Howe Street": [["lobby", 0.5, 325]], "back": [["garage", 0.8], ["backdoor", 0.15]] } }
] }
```

3. **Run** `python3 pipeline/19_street.py` and `python3 pipeline/22_paths.py`, which paves the way from each door over the lawn, then `node --test tests/street.test.js tests/shops.test.js tests/shops-drawn.test.js`. The step stops and says which entry is wrong. It prints `no room for` when a door doesn't fit.
4. **Look at it** at the eye height of a person, at 13:00 and at 21:00: `npm run build`, then `node tools/look-around.mjs <folder> --at 467,140,220 --hour 21`. Keep the pictures out of the repository.

| Word | Meaning |
|---|---|
| `at` | a point inside the building, better near its middle than at its edge |
| `seen` | link to the page of an openly licensed photo or a public record, and its year. No Google Street View or Google Earth, not even to look at |
| `guessed` | instead of `seen`: why you think so. One of the two has to be there |
| `look` | what differs from the list, any of these three. `kind`: `glass` (curtain wall), `ribbon` (bands of concrete and windows), `slab` (concrete with single windows), `stone`, `brick`, `stucco`, `condo`, `shed`, `piers` (apartments with piers in the colour of the wall from the street to the roof, between bays of greenish glass; only where a photo shows them). `wall`: colour of the wall in daylight. `floor`: height of a floor in metres |
| `sides` | all doors of the building, by the street they look at; `back` is every side without a street. `street` is a side whose street has no name on the map. Street names as in the list from step 1. Leaving `sides` out keeps the usual doors, `{}` means there are none |
| `above` | a second look for what stands on top, such as a glass tower over an old front: `from` is the height over the sidewalk where it begins, then `kind`, `wall` and `floor` as in `look`. The map must have the tower as a part of its own; step 19 stops if it hasn't |
| a door | kind, place along that side from 0 (left, seen from the street) to 1, and the house number if the city's list has it wrong |
| `note` | anything else worth knowing |

Kinds of doors: `lobby` (glass front 7 m wide with a canopy), `hotel` (10 m, larger canopy), `home` (one door with a panel of bells), `backdoor`, `garage`. They get narrower where a shop leaves less room.

## Rules

- No street prettier than it is: around East Hastings Street in Vancouver, read "Not prettier than it is" in [OLD-STREETS.md](OLD-STREETS.md) first.
- No names. The only text is the house number and the height of a garage door.
- A building with a model of its own (`landmarks.json`) is not in the list and can't be described here.
- When a model includes its own shop fronts, set `"own_shops": true` on each building that has them in `landmarks.json`. Step 11 then leaves the survey points inside that outline to the model. Other buildings on the same lot or in the same model file keep their shops unless marked too.
- At most 15 KB for an area. Doors cost no draw call of their own where a map tile has shops, and are drawn up to 180 m away, with all parts from 70 m.
- A new kind of door is code: `src/city/entries.js` draws them, `KINDS` in the step and `ENTRIES` there have to match.

Step 19 writes looks into the tiles. When you take a building out of a file or change its kind, the old look stays. Put the map files back first: `git checkout -- public/data && git clean -fdq public/data`.

## Raised loading docks

Where the sidewalk is an old loading dock, `cities/<id>/docks.json` describes the platform: its edge, its height at the edge and at the wall, stairs, ramps, railings and canopies. The file says what each word means, and Yaletown is the example. `src/world/docks.js` lays it out: you can ride and walk on it from the start, and it is drawn within 260 m only. Step 19 writes the height of the dock at every front that stands on it (`floors` in the shop files), so that shops and doors have their floor up there. A city shows its docks with a small model like `cities/vancouver/models/loading-docks.js`, listed in `landmarks.json`.

- Measure heights in a laser scan, 1 m apart along the edge. Thin railings are often missing in it, so look at a photo too.
- After a change run `python3 pipeline/19_street.py`, then `node --test tests/loading-docks.test.js`: against the edge, up the ramp and the stairs, off the edge.
