# One world, many regions

Every region is built by somebody else, and they still have to fit together. So what counts is the result, not the tool that made it. A place without a laser scan is just as welcome.

## Shapes match what was measured

Whatever a shape is made from, it is compared with the best measurement there is, and it names its source. The best source first: open laser scan, photogrammetry, official outlines and heights. Where none exists, it is an estimate, marked as one, that anybody may improve. [Which sources, and under which licence](DATA_SOURCES.md)

| | Aim for | At most | Checked by |
|---|---|---|---|
| Middle height of a roof, building up to 6 m high | 0.5 m | 2 m | `tools/check_shapes.py`, where there is a scan |
| The same, any higher building | 1 m | 2 m | the same |
| Outline and position of a building | 1 m | 2 m | A reviewer. No program yet |
| Open ground | 0.3 m | 1 m, for 95% of it | `tools/check_shapes.py` |
| Trees and lamps that the city has a list of | 1 m | 3 m, and at most a quarter missing in any square of 100 m | `tools/check_lists.py`. Heights of trees often come in classes, 3 m wide in Vancouver: a reviewer |
| Height counted from storeys, where nothing was measured | one storey | one storey, or 10% above ten storeys | A reviewer, on a dated photo |

**Why these numbers?** Two metres are less than one storey, and a storey too many is what people notice, on a house and on a tower alike. So the limit doesn't grow with the building. It can be reached: of 23,638 buildings in Vancouver, 95% lie within 2 m of the scan and 93% within 1 m. For towers above 60 m it is 89% (compared on 2026-12-25). On a garage 1 m is a lot already, so small buildings aim closer. Of 39,608 trees in Vancouver's list, 95.1% stand within 3 m, each counted once.

## Regions fit beside each other

| | What holds everywhere | Checked by |
|---|---|---|
| **Size and position** | True metres, at the true place on Earth | `pipeline/check_place.py` |
| **Height** | Above the sea, in a named national or world system. Never above an ellipsoid, as plain GPS gives it | `pipeline/check_place.py` |
| **Edges** | No ground belongs to two cities. Where two meet, streets and ground go on without a gap, and without a step above 5 cm | `pipeline/check_place.py` for the first. The rest is [an open task](../packs/game/tasks/region-edges.md) |
| **Sun, clock and seasons** | The real sun for the place, its time zone, and its own summer and winter | `pipeline/check_place.py` |
| **Streets** | People drive on the side that is right there, `drives` in `city.json` | `pipeline/check_place.py`. The game can only drive on the right so far: [an open task](../packs/game/tasks/left-side-traffic.md) |
| **What makes a place** | Its own plants, people, vehicles, signs and language, each from a source. Never a copy of Vancouver's | A reviewer who knows the place |
| **Weight** | Each region stays within the same [budgets](PATTERNS.md#budgets), so none slows down the others | `npm run check`, `npm run speed` |

## Places that need care

Build what anybody can see from a public street or in the open scan, and stop there.

- **Sacred places:** with respect, by the name their own people use. Nothing from inside, and no ceremony, unless those it belongs to agreed in public. Leave out what they ask to leave out.
- **Homes and private ground:** the outside only. No names, no contents, nothing that says who lives there or when they are away.
- **Military places, prisons, power and water works:** only their outline and height from open official data, and their public front. No equipment, no guards, no inside. Where the law forbids even that, leave the ground plain.

Not sure? Leave it out, and ask with the form "Idea".

## Fun goes on top

Events, animals, vehicles, jokes and games are welcome. They lie on top of the true place, in files of their own. Without them the place is whole, and nothing real was moved, removed or repainted for them. A holiday's lights go up and come down, a race leaves its street as it was.

## Worlds that aren't real

The code and the true places may be the base for any other world: a city in the year 2300, a flooded one, one with dragons. Build it in your own copy, under its own name, with the [credit](../LICENSE-EXCEPTION.md) and the licences of the [code](../LICENSE) and the [data](../LICENSE-DATA.md). It doesn't go onto the real Earth here, because nobody could tell any more what is true. A better tool, material or model that you made for it is welcome back.

How: make your copy with "Fork" on GitHub, write its new name into the title and the start page, say there that it is changed from True Scale Earth, and leave the credit as it stands. Then change what you like. No note or idea has to be left here for it.

## It gets better over time

- **A better source may replace a weaker one at any time,** also in finished places.
- **Every place keeps its source, its date and how sure we are:** measured, mapped or estimated, in `public/places.json`.
- **Nothing becomes less exact.** A change that would lower the label of a place is stopped (`npm run tasks -- --diff main`). Was it wrong all along? A report with a link lowers the label by itself until it is repaired.
- **What is in may stay.** When a standard rises, older work becomes an ask for improvement, and is not thrown out.
