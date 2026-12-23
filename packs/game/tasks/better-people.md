# Better people

- State: open
- Size: large
- Reach: everywhere
- 3D: yes
- After: nothing
- Files: `src/world/bodies.js`, `src/world/form.js`, `src/world/figures.js`, `src/life/wardrobe.js`, `src/life/gait.js`

The people on the sidewalks are good enough to start with and still look poor close by: faces, hands, hair, and how clothes sit and move.

What has to keep working, and how many triangles there may be, is under `"people"` in `tools/models.json`. How it is compared and what counts: "Make a better model" in CONTRIBUTING.md. Partly better is welcome too, one part at a time and finished.

The body in `src/world/form.js` is made by the scripts in `tools/people/`. If yours comes from another source, say where from: it must be your own work or free for any use (CC0).

## Done when

- [ ] At iPhone size and from across the street they look like ordinary people of different ages and builds.
- [ ] `npm run compare-models -- people` shows it clearly better close by, no worse from afar, and under the limit.
- [ ] Everything under "must" for `people` still works, tried in the game.
- [ ] `npm run speed` passes, and the pull request has the table of the efficiency pass.
