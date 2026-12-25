# Load only the city that you visit

- State: ours
- Size: large
- Reach: everywhere
- 3D: no
- After: nothing
- Files: `src/main.js`, `src/city/models.js`

The program listed the hand-made models of every city, so it grew for everybody with each new one. Now each city has a list of its own, and only the city that you visit loads its list: 432 KB at the start with one city and with ten. `tools/own.mjs` makes the lists, and `tests/own.test.js` keeps it so.

## Done when

- [ ] With ten copies of a city, the program at the start is as large as with one.
- [ ] A fault in one city's files can't stop another city from starting.
