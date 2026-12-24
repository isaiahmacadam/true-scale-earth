# Remembrance Day: wreaths at Victory Square

- State: open
- Size: small
- Reach: place
- 3D: yes
- After: game/small-decorations
- Files: `cities/vancouver/festive/remembrance-day.json`, `src/world/festive/wreath.js`

On November 11 people lay wreaths of red poppies at the cenotaph in Victory Square. In 2026 the ceremony was from 10 to 11:30 am, and the wreaths were laid at 11:10 ([Global News](https://globalnews.ca/news/12145457/bc-2026-vancouver-remembrance-day-ceremony/)).

This is a day to remember, not a decoration. Only the wreaths on the steps, from that morning on, and nothing else: no lights, no sound, no message on the screen, no points.

Find out how many wreaths there are, how they lie, and how long they stay. The cenotaph is in `cities/vancouver/models/victory-square.js`. Leave out the names and badges on the ribbons.

## Done when

- [ ] Number, place and days have a source, or are called a guess.
- [ ] The wreaths lie on the steps without floating or sinking in, and up close you can tell the poppies.
- [ ] You read this again before you sent it in, and nothing in it could hurt somebody who lost someone.
- [ ] `node --test tests/festive.test.js` and `npm run speed` pass.
