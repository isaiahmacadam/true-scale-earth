# Better trees

- State: open
- Size: large
- Reach: everywhere
- 3D: yes
- After: nothing
- Files: `src/world/trees.js`

The trees of the city by shape: broad, narrow, weeping, conifer and palm. Trunks, the way branches start, and leaves that do not look like cards are what is missing close by.

What has to keep working, and how many triangles there may be, is under `"trees"` in `tools/models.json`. How it is compared and what counts: "Make a better model" in CONTRIBUTING.md. Partly better is welcome too, one part at a time and finished.

## Done when

- [ ] Under a tree and across a park both look natural, in summer, fall and winter.
- [ ] `npm run compare-models -- trees` shows it clearly better close by, no worse from afar, and under the limit.
- [ ] Everything under "must" for `trees` still works, tried in the game.
- [ ] `npm run speed` passes, and the pull request has the table of the efficiency pass.
