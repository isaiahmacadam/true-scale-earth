# Canada Day: flags and red and white

- State: open
- Size: small
- Reach: city
- 3D: yes
- After: nothing
- Files: `cities/vancouver/festive/canada-day.json`

July 1. In 2026 the day was held at Canada Place from 11 am to 6 pm ([Daily Hive](https://dailyhive.com/vancouver/canada-together-vancouver)). That page says nothing about how the place was decorated, so this is the first thing to find out: which flags hung where, on Canada Place, on lamp posts, on houses, and which colours the sails had that night.

Build only what you can show. The sails take their colours from the holiday's file, so they can go first. The game has the flag already, in `src/world/flags.js`. More flags, on lamp posts or porches, wait for [the small decorations](../../../game/tasks/small-decorations.md). The fireworks stay as they are: they were last held in 2019.

Some people mark this day quietly or not at all. Keep it to the places where it is really celebrated.

## Done when

- [ ] Each decoration has a photo link or a page from one of the last three years.
- [ ] Flags hang the right way up, at a true size, and move with the wind like the others.
- [ ] You looked at Canada Place from the water, from the promenade and at night.
- [ ] `node --test tests/festive.test.js` and `npm run speed` pass.
