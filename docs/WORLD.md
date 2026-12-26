# How the world grows

**Every place starts from open data, never empty.** Shared rules turn a laser scan and a map into ground, streets, trees and buildings. What the data doesn't say is guessed by a rule, quietly, and marked as a guess. So a better rule improves every city at once, and that is worth more than one more place.

**Then every place climbs, step by step.** The levels are under [How accurate is a building?](../CONTRIBUTING.md#how-accurate-is-a-building): structure, appearance, detail, photo model.

- One step fits one ask. When it is done, the list offers the next one by itself: `tools/next-steps.mjs` reads the gaps in the city files.
- A better source may replace a weaker one at any time. Every place keeps its source and how sure we are.
- A step replaces only what it improves. Never make a place less accurate, and never slower than the [budgets](PATTERNS.md#budgets) allow.
- The older version stays in the project's history, so every step can be taken back.
- Places that many people visit, and those furthest behind, come first.

## What helps most

1. **Everywhere:** a shared rule, a reusable part, a tool, a checked data source for a country.
2. **City:** facts and rules for a whole city.
3. **Area:** one small neighbourhood or a piece of street, done fully.
4. **Place:** one building or one question.

One of these finished to the end helps more than ten that are half done. Don't start a second place because the first one got hard.

## Which places are open

| | Where |
|---|---|
| Facts, photo links, reviews, data checks | Everywhere, except where making maps is against the law ([why](DATA_SOURCES.md#where-we-dont-work)) |
| Building | Every city whose data check is accepted: its state in `packs/regions/` is then `data-checked` or later. Vancouver is on the map already, so what you make better there is seen soonest |
| Not free now | Cities with `"ours"` and the number of an issue in `packs/regions/`: the project's own builders are on them. Photos and facts are welcome in that issue |

Whoever helps chooses the place. `"building": true` in `packs/regions/` marks the cities that the list also asks small questions about, such as their holidays.

## Before a second city goes online

These were measured on 2026-12-23 with copies of the game. The tasks are in [packs/game](../packs/game/README.md).

- Done: the program at the start no longer grows with every city. Each city has a list of its own models, rooms, people and dates, made by `tools/own.mjs`, and only the city that you visit loads its list. It is 432 KB with one city and with ten. The limit is 450.
- The website grows by about 30 MB and 600 files for each city, and at Cloudflare by twice that, because the files of the city lie there under a second address too. Visitors get it from Cloudflare, which allows [20,000 files](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/) of at most 25 MB each. GitHub Pages gets the same files as a reserve and allows [1 GB](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits).
- `public/places.json` can hide a city, but not one place in it.

The game loads only the city that you visit. The rest of the plan is not built yet: each city gets a project of its own with its own helpers and its own checks. Then no city can slow down or break another.

## Names and borders

Use the names on local signs, in the local language, with a second one where the signs have two. The game draws no borders between countries. Where people disagree about a place, show what stands there, and leave the argument out.
