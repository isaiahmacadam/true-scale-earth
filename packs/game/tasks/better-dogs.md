# Better dogs

- State: open
- Size: small
- Reach: everywhere
- 3D: yes
- After: nothing
- Files: `src/world/dogs.js`

Dogs on leads. Two or three clearly different breeds from one shape would do much.

What has to keep working, and how many triangles there may be, is under `"dogs"` in `tools/models.json`. How it is compared and what counts: "Make a better model" in CONTRIBUTING.md. Partly better is welcome too, one part at a time and finished.

## Done when

- [ ] Standing beside the dog, its head, ears, legs and walk look right.
- [ ] `npm run compare-models -- dogs` shows it clearly better close by, no worse from afar, and under the limit.
- [ ] Everything under "must" for `dogs` still works, tried in the game.
- [ ] `npm run speed` passes, and the pull request has the table of the efficiency pass.
