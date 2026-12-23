# A better helicopter

- State: open
- Size: medium
- Reach: everywhere
- 3D: yes
- After: nothing
- Files: `src/world/helicopter.js`, `src/play/helicopter.js`

The helicopter that people fly. It is seen from behind for minutes at a time, and from the cockpit.

What has to keep working, and how many triangles there may be, is under `"helicopter"` in `tools/models.json`. How it is compared and what counts: "Make a better model" in CONTRIBUTING.md. Partly better is welcome too, one part at a time and finished.

## Done when

- [ ] The view from behind and the cockpit both hold up while flying.
- [ ] `npm run compare-models -- helicopter` shows it clearly better close by, no worse from afar, and under the limit.
- [ ] Everything under "must" for `helicopter` still works, tried in the game.
- [ ] `npm run speed` passes, and the pull request has the table of the efficiency pass.
