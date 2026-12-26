# Better trees

- State: open
- Size: large
- Reach: everywhere
- 3D: yes
- After: nothing
- Files: `src/world/trees.js`, `src/world/branches.js`

The trees of the city by shape: broad, narrow, weeping, conifer and more: `SHAPES` says which. Trunks, the way branches start, and leaves that do not look like cards are what is missing close by.

**One part at a time,** each a good place to stop: leaves close by, trunks and bark, the way branches start, one shape. Name yours in the note, such as `game/better-trees: leaves`.

What has to keep working is under `"trees"` in `tools/models.json`. How it is compared and what counts: "Make a better model" in CONTRIBUTING.md. Partly better is welcome too, one part at a time and finished.

## Done when

- [ ] Under a tree and across a park both look natural, in summer, fall and winter.
- [ ] `npm run compare-models -- trees` shows it clearly better close by, and no worse from afar. Trees have no limit of their own: the city has very many, so `npm run speed` decides.
- [ ] Everything under "must" for `trees` still works, tried in the game.
- [ ] `npm run speed` passes, and the pull request has the table of the efficiency pass.
