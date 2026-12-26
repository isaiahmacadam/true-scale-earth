# Better street furniture

- State: open
- Size: medium
- Reach: everywhere
- 3D: yes
- After: nothing
- Files: `src/world/props.js`

Benches, bins, lamps, hydrants, bike racks, bollards and signs. Measure the real ones of the city, or work from open photos.

**One piece at a time,** and each is a good place to stop. Name yours in the note, such as `game/better-furniture: the street lamp`. The ones that stand most often in Vancouver come first, because everybody passes them all the time (counted 2026-12-26):

| Piece, its name in `props.js` | How many stand there | Triangles today |
|---|---|---|
| Street lamp, `lamp` | 15,773 | 148 |
| Bench, `bench` | 2,343 | 168 |
| Bike rack, `rack` | 1,876 | 252 |
| Stop sign, `stop` | 1,868 | 96 |
| Hydrant, `hydrant` | 1,867 | 464 |
| Traffic light, `signal` | 1,583 | 484 |
| Bus shelter, `shelter` | 610 | 344 |
| Bin, `waste` | 522 | 192 |
| Drinking fountain, `fountain` | 227 | 96 |

There is no fixed limit of triangles for these yet. What stands often has to stay light, and `npm run speed` decides. In the pictures of `compare-models` small things are small, so look at yours in the game too, from two metres away.

What has to keep working is under `"furniture"` in `tools/models.json`. How it is compared and what counts: "Make a better model" in CONTRIBUTING.md. Partly better is welcome too, one part at a time and finished.

## Done when

- [ ] Each one is recognised as the one that stands in this city.
- [ ] `npm run compare-models -- furniture` shows it clearly better close by, and no worse from afar.
- [ ] Everything under "must" for `furniture` still works, tried in the game.
- [ ] `npm run speed` passes, and the pull request has the table of the efficiency pass.
