# Better boats

- State: open
- Size: medium
- Reach: everywhere
- 3D: yes
- After: nothing
- Files: `src/world/boats.js`

Sailboats, motorboats and yachts of the harbour. The little ferries have a file of their own, `src/world/little-ferries.js`. Look for the right shape of the hull at the waterline, railings, rigging and cabins.

What has to keep working, and how many triangles there may be, is under `"boats"` in `tools/models.json`. How it is compared and what counts: "Make a better model" in CONTRIBUTING.md. Partly better is welcome too, one part at a time and finished.

## Done when

- [ ] From the seawall each kind is recognised at once.
- [ ] `npm run compare-models -- boats` shows it clearly better close by, no worse from afar, and under the limit.
- [ ] Everything under "must" for `boats` still works, tried in the game.
- [ ] `npm run speed` passes, and the pull request has the table of the efficiency pass.
