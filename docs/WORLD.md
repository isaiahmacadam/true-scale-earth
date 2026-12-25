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
| Building | Vancouver, Victoria and Jasper. `"building": true` in `packs/regions/` says so, and a check looks at it |

Other cities open once these show that it works. A finished data check decides which is next.

## Before a second city goes online

The start page has a list of places: a press on the big name opens it. Each place loads as a page of its own, so only one is in memory. A place with `"show": "building"` in `public/places.json` is offered on your own computer and in test versions, and publishing leaves it out. `latest` puts it online.

These were measured on 2026-12-23 with copies of the game. The tasks are in [packs/game](../packs/game/README.md).

- Done: the program at the start no longer grows with every city. Each city has a list of its own models, rooms, people and dates, made by `tools/own.mjs`, and only the city that you visit loads its list. It is 432 KB with one city and with ten (before: 445 and 468). The limit is 450.
- The website grows by about 30 MB for each city. GitHub Pages allows [1 GB](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits).
- `public/places.json` can hide a city, but not one place in it.

The game loads only the city that you visit. The rest of the plan is not built yet: each city gets a project of its own with its own helpers and its own checks. Then no city can slow down or break another.

## Names and borders

Use the names on local signs, in the local language, with a second one where the signs have two. The game draws no borders between countries. Where people disagree about a place, show what stands there, and leave the argument out.
