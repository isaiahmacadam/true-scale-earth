# Small decorations for every holiday, first a pumpkin

- State: open
- Size: medium
- Reach: everywhere
- 3D: yes
- After: nothing
- Files: `src/life/festive.js`, `src/world/festive.js`, `src/world/festive/pumpkin.js`, `tests/festive.test.js`, `docs/HOLIDAYS.md`

A holiday in the game can light trees, strings, homes and one tall tree. What is missing is the small thing on the steps: a pumpkin, a lantern, a flag, a wreath. Build one place for them, so that the next kind is one new file and nothing else.

- **A part `things` in the holiday's file.** It says which kind, and where: on the front steps of a share of the homes, on the lamp posts or across the lane of a named street, or at one exact spot.
- **A kind is one file,** `src/world/festive/<kind>.js`, found by its name, the way `cities/<city>/models/` works. It is loaded only while its holiday is up.
- **All things of a kind are one drawing.** Copy `Pool` in `src/world/scatter.js`.
- **The pumpkin is the first kind:** ribs, a stem, a few different sizes and faces, and a warm light inside after dark that doesn't flicker.

Read [docs/HOLIDAYS.md](../../../docs/HOLIDAYS.md) for the rules and limits, and add your part to it, so that the next person finds it there. Halloween, Lunar New Year and others wait for this one.

Good place to stop: after the pumpkin on the steps.

## Done when

- [ ] A second kind can be added with one file. You tried it with a plain box and took it out again.
- [ ] The pumpkins stand on the steps, not in the air or in the wall. Nobody rides through them and nothing blocks the door.
- [ ] On a day without a holiday nothing of it is loaded.
- [ ] One draw call for each kind, and the pull request has the table of the efficiency pass.
- [ ] The tests know the new part, and `npm run speed` passes.
