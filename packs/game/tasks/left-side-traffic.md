# Drive on the left where people do

- State: wait
- Size: medium
- Reach: everywhere
- 3D: no
- After: nothing
- Files: `src/life/network.js`, `src/life/traffic.js`, `pipeline/08_network.py`, `tests/left-side.test.js`

In roughly a third of the world's countries people drive on the left. The game knows only the right: lanes, turns, parked cars, bus stops, signals and the boarding side of a bus all follow from that. `drives` in `cities/<city>/city.json` says `left` or `right` already, and nothing reads it yet.

Swap the side in as few places as possible, best where the lanes are made, so that everything after it follows by itself.

This opens when the first city with traffic on the left has passed its data check.

## Done when

- [ ] A small test city with `"drives": "left"` has every car, bus and bike on the left, also in turns and at bus stops, and nobody drives against the arrows.
- [ ] Parked cars point the right way, and signals and stop lines stand on the side where drivers there see them.
- [ ] Vancouver comes out exactly as before.
- [ ] `tests/left-side.test.js` checks both sides on a crossing made up for the test.
