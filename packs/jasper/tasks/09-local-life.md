# Local life

- State: ours
- Size: medium
- Reach: city
- 3D: no
- After: nothing
- Files: `cities/jasper/wildlife.json`, `cities/jasper/events.json`, `cities/jasper/lines.json`, `cities/jasper/festive/*`, `packs/jasper/people.md`, `packs/jasper/facts/wildlife.md`, `packs/jasper/facts/seasons.md`

What makes a day in Jasper different from a day anywhere else, as data that the game reads already.

1. **Animals:** elk in the streets in fall, bighorn sheep, ravens, magpies, ground squirrels, geese, loons, bears that keep away from town. Which, where, how many, in which months. `docs/DATA_FORMAT.md` says what `wildlife.json` can hold today. Animals that the game can't draw yet go into `facts/wildlife.md`. People keep the distance that Parks Canada asks for.
2. **The year:** the dark sky festival, winter in January, Canada Day, when the lakes open, when each season is at its best. Exact days with sources. The four days under `seasons` in `city.json` are guesses: put better ones into `facts/seasons.md`, and task 01 takes them over.
3. **What people say in passing:** kind, funny, about the weather, the elk and the tourists. Never about the fire.
4. **Who lives there and who visits:** `people.md`, from the newest census, as "Every city has its own people" in `docs/BUILD_A_CITY.md` describes.

## Done when

- [ ] Every animal, date and number has a source, or says "guess".
- [ ] At least 15 lines, each with a word on why it is local.
- [ ] The game starts with the new files, and the animals that it can draw are there.
