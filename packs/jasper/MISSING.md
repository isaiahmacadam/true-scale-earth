# What the game can't do yet for Jasper

Written down here while the groundwork is made, solved later in the shared code for every place at once. One line each: what is missing, where you noticed it, and what happens instead. Add yours at the end of its part.

## Drawing

- **The edge of the map on a slope.** The land beyond the map is kept lower than the map's edge (`src/world/far.js`), which works in a flat city. Here gaps and steep walls show along the edge. Seen east of the station.
- **Mountains close by.** `pipeline/20_mountains.py` draws mountains far behind a city, on one side of it. Around Jasper they begin at the last house, on every side.
- **Forest over whole valleys and slopes.** Outside the map there are no single trees yet.
- **Snow on the ground** in the town, and snow lines that differ from slope to slope.
- **Burned forest:** standing grey trunks without needles, and fireweed between them.
- **A fast, milky river** with gravel banks. Water is level in the game, and the Athabasca falls along its way.

## Making the map

- **Railway tracks on the ground.** The yard is an empty area of gravel. `pipeline/12_rail.py` is made for Vancouver's SkyTrain.
- **Heights end 635 m above `base`.** Enough for the town and the valley, not for a ride to a summit.
- **Building sites** come from Vancouver's building permits (`pipeline/permits.py`). Another town has no way yet to say "a house is being built here".
- **Parked cars:** 4,586 in the first map, by the rules for Vancouver's streets. Too many for a town of about 5,000 people (guess).
- `pipeline/19_across.py` and `pipeline/20_mountains.py` don't know `base` yet.
