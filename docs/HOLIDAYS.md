# Add a holiday to your city

Every city can dress up for the days its people celebrate: Halloween, Canada Day, Diwali, Lunar New Year, a carnival, whatever belongs there. Each holiday is one file of its own, `cities/<city>/festive/<holiday>.json`, so many people can work at the same time. No code is needed for anything in the tables below. The lights go up and come down by themselves, every year.

**The example to copy:** the Christmas lights of Vancouver, in [`cities/vancouver/festive/christmas.json`](../cities/vancouver/festive/christmas.json). They go up on November 15 and stay until the end of January 1. The big tree in front of the Art Gallery comes on November 27, the day it is really lit.

## Which days to choose

- **The ones that your city's own people keep,** not only those that everybody knows. A day that only one neighbourhood keeps is worth more than one more Christmas street.
- **Only what can really be seen there.** A day that is celebrated indoors is a good fact, and no decoration.
- **More than one people, if more than one live there.** Use the name that they use themselves.
- **Faith with care.** Show public places that really dress up. Never mark which homes belong to which faith.
- **A day of mourning is not a decoration.** Show only what people really lay down or light, or leave it out.
- **No feasts that are over.** If something was last held years ago, say so, and leave it down.

Vancouver's open days, each with dates, sources and what to look for: [Holidays and seasons](../packs/vancouver/holidays/README.md). A new city keeps its own list in `packs/<city>/holidays.md`.

## The steps

1. **Pick one holiday that you can really see in the streets of your city.** Ask somebody who celebrates it, if you don't.
2. **Look up what is put up, where and when.** Note the page and the day you read it.
3. **Write the file.** The folder can be new. Start small: one street done well is better than a whole city at random.
4. **Look at it, by night and by day.** See below.
5. **Run `node --test tests/festive.test.js`.** It says in words what is missing.

## When

| You write | It means |
|---|---|
| `"from": [11, 15], "to": [1, 1]` | November 15 to the end of January 1, every year |
| `"dates": { "2027": [[2, 6], [2, 20]] }` | A holiday that moves: its days for each year, by the year in which it begins. It is not held in a year that isn't there |
| `from`, `to` or `dates` inside a part, such as `tree` | This part has days of its own |

Two holidays can be up at the same time, such as Diwali and Halloween. They may not use the same street or the same sails, and together they may light a quarter of the homes and a tenth of the balconies at most.

## What you can use

| Part | What it does |
|---|---|
| `colours` | Names for sets of colours, each `[red, green, blue]` from 0 to 1. The other parts use these names |
| `streets` | Lights wound round the street trees of a street. `share`: how many of the trees. `box`: only this part of the street |
| `strings` | Lights hung from one place to another, such as over a lane or a square: `between` two points `[east, north, metres above the ground]`, `sag` in the middle, `every` so many metres, `size` of a light in metres. The lights take the colours of a set one after another, in the order of the list. For a line along a sidewalk, write one string from each lamp post to the next |
| `tree` | One tall decorated tree with a star and a low fence |
| `sails` | Two colours for the floodlights under a fabric roof |
| `homes`, `balconies` | Lights on some houses and balconies, picked by chance. `share`: how many, at most a quarter of the homes and a tenth of the balconies |

Leave out what your holiday doesn't have. Places are in metres from the centre of the city, as everywhere in `cities/<city>/`.

## A whole season as an example

This one is made up to show how it is written, with a date that moves:

```json
{
  "id": "lunar-new-year",
  "name": "Lunar New Year",
  "dates": { "2027": [[2, 6], [2, 20]], "2028": [[1, 26], [2, 9]] },
  "guess": "An example only: days from the new moon to the lantern festival, the places are made up",
  "colours": { "lantern": [[1, 0.12, 0.03]], "gold": [[1, 0.6, 0.15], [1, 0.5, 0.1]] },
  "streets": [{ "street": "Main Street", "share": 0.5, "colours": { "gold": 1 }, "guess": "An example only" }],
  "strings": [{ "between": [[10, 20, 6], [10, 34, 6]], "sag": 0.8, "every": 1.2, "size": 0.3, "colours": { "lantern": 1 }, "guess": "An example only" }]
}
```

## Rules

- **A source, or an honest guess.** Every part has a `source` (a web page) with `looked` (the day you read it), or a `guess` that says what you don't know. It may have both.
- **Nothing overdone.** Most windows, trees and houses stay dark. That is what makes the lit ones beautiful, see [LIGHT.md](LIGHT.md).
- **Lights shine steadily.** Nothing flashes or blinks. This keeps the game safe for people who can't look at flashes.
- **No logos, no names of sponsors, no pictures in the repository.** Photos are for looking only.
- **Kind and correct.** Show how people celebrate, never a joke about a faith or a people.

## Look at it

Run `npm run build`. Then write a view with a day of the year (`day`, 1 to 366) and an hour, as in `tools/views.json`, and take its picture: `VIEWS=my-views.json node tools/views.mjs <folder>`. In the game, choose the day under Time and weather. Look at the day before and the day after too: everything must be gone.

To let people see it all year, add a row to `moments` in `cities/<city>/special.json`, as "Christmas lights" has one.

## What it costs

One drawing for each holiday that is up, for all its lights together. A tall tree adds two more, and their shadows: 7 drawings and 79,000 triangles beside the one at the Art Gallery. Far lights are left out by themselves. Out of season nothing is loaded. The limits are in [PATTERNS.md](PATTERNS.md#budgets).

## If something is missing

A pumpkin, a lantern with a shape or a row of flags needs a new part in the code. [Small decorations](../packs/game/tasks/small-decorations.md) is the open task for it, with a pumpkin as the first. For anything else, say so on GitHub first, so that two people don't build the same. Lights belong in `src/world/festive.js`, so that they stay one drawing. A shape of its own goes into its own file. Nothing may be loaded while no holiday is on. Then run `npm run speed`.
