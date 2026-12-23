# A better bike and scooter

- State: open
- Size: medium
- Reach: everywhere
- 3D: yes
- After: nothing
- Files: `src/play/bike.js`, `src/play/scooter.js`

They are on the screen nearly all the time, seen from behind and from the seat: the handlebar, the hands, the cables and the display.

What has to keep working, and how many triangles there may be, is under `"rides"` in `tools/models.json`. How it is compared and what counts: "Make a better model" in CONTRIBUTING.md. Partly better is welcome too, one part at a time and finished.

## Done when

- [ ] The view from behind and the view from the seat both hold up while riding.
- [ ] `npm run compare-models -- rides` shows it clearly better close by, no worse from afar, and under the limit.
- [ ] Everything under "must" for `rides` still works, tried in the game.
- [ ] `npm run speed` passes, and the pull request has the table of the efficiency pass.
