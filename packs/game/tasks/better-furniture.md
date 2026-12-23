# Better street furniture

- State: open
- Size: medium
- Reach: everywhere
- 3D: yes
- After: nothing
- Files: `src/world/props.js`

Benches, bins, lamps, hydrants, bike racks, bollards and signs. Measure the real ones of the city, or work from open photos.

What has to keep working, and how many triangles there may be, is under `"furniture"` in `tools/models.json`. How it is compared and what counts: "Make a better model" in CONTRIBUTING.md. Partly better is welcome too, one part at a time and finished.

## Done when

- [ ] Each one is recognised as the one that stands in this city.
- [ ] `npm run compare-models -- furniture` shows it clearly better close by, no worse from afar, and under the limit.
- [ ] Everything under "must" for `furniture` still works, tried in the game.
- [ ] `npm run speed` passes, and the pull request has the table of the efficiency pass.
