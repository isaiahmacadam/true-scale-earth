# Better cars, vans and buses

- State: open
- Size: large
- Reach: everywhere
- 3D: yes
- After: nothing
- Files: `src/world/cars.js`, `src/world/carbody.js`

The traffic is made of simple shapes. Real proportions, windows with depth, lamps, mirrors, wheel arches and tidy gaps between the panels are what is missing. Invent the designs: no real make, badge or name.

What has to keep working, and how many triangles there may be, is under `"cars"` in `tools/models.json`. How it is compared and what counts: "Make a better model" in CONTRIBUTING.md. Partly better is welcome too, one part at a time and finished.

## Done when

- [ ] From the sidewalk each kind is recognised at once: small car, SUV, van, taxi, bus.
- [ ] `npm run compare-models -- cars` shows it clearly better close by, no worse from afar, and under the limit.
- [ ] Everything under "must" for `cars` still works, tried in the game.
- [ ] `npm run speed` passes, and the pull request has the table of the efficiency pass.
