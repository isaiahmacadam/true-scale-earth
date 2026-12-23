# Better seals, water birds, herons and orcas

- State: open
- Size: medium
- Reach: everywhere
- 3D: yes
- After: nothing
- Files: `src/world/animals.js`

The animals along the seawall and in the harbour. Take shapes and colours from good descriptions and open photos of the species that live there.

What has to keep working, and how many triangles there may be, is under `"animals"` in `tools/models.json`. How it is compared and what counts: "Make a better model" in CONTRIBUTING.md. Partly better is welcome too, one part at a time and finished.

## Done when

- [ ] A local names each animal without help.
- [ ] `npm run compare-models -- animals` shows it clearly better close by, no worse from afar, and under the limit.
- [ ] Everything under "must" for `animals` still works, tried in the game.
- [ ] `npm run speed` passes, and the pull request has the table of the efficiency pass.
