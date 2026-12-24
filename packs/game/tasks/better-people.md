# Better people

- State: open
- Size: large
- Reach: everywhere
- 3D: yes
- After: nothing
- Files: `src/world/bodies.js`, `src/world/form.js`, `src/world/figures.js`, `src/life/wardrobe.js`, `src/life/gait.js`, `tools/people/*`

The people on the sidewalks are good enough to start with and still look poor close by: faces, hands, hair, and how clothes sit and move.

What has to keep working, and how many triangles there may be, is under `"people"` in `tools/models.json`. How it is compared and what counts: "Make a better model" in CONTRIBUTING.md. Partly better is welcome too, one part at a time and finished.

| File | What it is |
|---|---|
| `src/world/form.js` | The body itself. **A program writes it, so never edit it by hand:** change `tools/people/shape.py` or `tools/people/pack.mjs` and run them again. Their first lines say how, and which free data and tools they need. Most improvements don't need that |
| `src/world/bodies.js` | Hair, hats, coats and bags, put on that body |
| `src/world/figures.js` | How people are posed, painted and drawn |
| `src/life/wardrobe.js` | Who wears what |
| `src/life/gait.js` | Every movement, as a table |

If your body comes from another source, say where from: it must be your own work or free for any use (CC0).

One person has at most 8,000 triangles close by, 1,600 in the middle distance and 330 far away. `tests/bodies.test.js` checks that.

**A good first step is one part, finished:** the face and hair close by, or the hands, or how a jacket moves. Then stop, or go on with the next one. `npm run dev` shows the game, and people are on every busy sidewalk.

## Done when

- [ ] At iPhone size and from across the street they look like ordinary people of different ages and builds.
- [ ] `npm run compare-models -- people` shows it clearly better close by, no worse from afar, and under the limit.
- [ ] Everything under "must" for `people` still works, tried in the game.
- [ ] `npm run speed` passes, and the pull request has the table of the efficiency pass.
