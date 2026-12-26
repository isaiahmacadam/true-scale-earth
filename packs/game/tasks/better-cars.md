# Better cars, vans and buses

- State: open
- Size: large
- Reach: everywhere
- 3D: yes
- After: nothing
- Files: `src/world/cars.js`, `src/world/carbody.js`, `src/world/carkinds.js`

Cars, vans and trucks got new bodies in December 2026: the proportions of cars on the street, wheel arches, lamps and a face of their own for each kind. Their measures stand in `carkinds.js`, and `carbody.js` makes the shape from them. Look at them first with `npm run compare-models -- cars`. Invent the designs: no real make, badge or name.

**What is left, one part at a time.** Each is a piece of work of its own and a good place to stop. Name yours in the note, such as `game/better-cars: far away`.

| Part | What it needs |
|---|---|
| **Far away** | All kinds together have 35,502 triangles from afar and may have 30,000 (measured 2026-12-25). Bring them below that, and nobody should notice |
| **The bus** | Only its front is new. It is made in `cars.js`, apart from the others: sides, doors, windows with depth, wheel arches |
| **More kinds** | What is common in this city and missing: `CAR_KINDS` says what there is. A new kind goes to the end of that list |
| **One kind, closer** | Take the one that looks weakest beside a photo of a real street, and finish it |

What has to keep working, and how many triangles there may be, is under `"cars"` in `tools/models.json`. How it is compared and what counts: "Make a better model" in CONTRIBUTING.md. Partly better is welcome too, one part at a time and finished.

## Done when

- [ ] From the sidewalk each kind is recognised at once: small car, SUV, van, taxi, bus.
- [ ] `npm run compare-models -- cars` shows it clearly better close by, no worse from afar, and under the limit.
- [ ] Everything under "must" for `cars` still works, tried in the game.
- [ ] `npm run speed` passes, and the pull request has the table of the efficiency pass.
