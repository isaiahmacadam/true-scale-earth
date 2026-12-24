# Pride on Davie Street

- State: open
- Size: small
- Reach: area
- 3D: yes
- After: nothing
- Files: `cities/vancouver/festive/pride.json`

Rows of light hang between the lamp posts on both sides of Davie Street, from Burrard to Jervis Street. They can take any colour. On ordinary nights they glow purple, and they were put up in time for Pride ([Daily Hive, 2017](https://dailyhive.com/vancouver/permanent-rainbow-led-strip-lighting-installed-davie-village)). In 2026 the parade was on Sunday, August 2, and the festival filled Davie Street between Burrard and Jervis ([Miss604](https://miss604.com/2026/07/vancouver-pride-parade-route-schedule/)).

Find out whether they still hang there, how high, and which days they show the rainbow. Then build that, in the rainbow's right order. `strings` in the holiday's file can do it: one string from each lamp post to the next, with six colours in one set. Two limits today: you type in the places of the lamp posts yourself, and each string starts somewhere else in the row of colours. If that spoils it, say so before you change the code. Flags and banners only where a photo shows them, in the design that was used that year.

The purple of ordinary nights is there all year, so it isn't a holiday. If it still shines, say so in the pull request, and it becomes a task of its own.

## Done when

- [ ] The days, the height and the colours have a source from one of the last three years, or are called a guess.
- [ ] You rode the three blocks at night in both directions. The light falls softly on the sidewalk and doesn't blink.
- [ ] `node --test tests/festive.test.js` and `npm run speed` pass.
