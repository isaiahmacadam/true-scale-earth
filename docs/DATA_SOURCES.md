# Which data may go in

## Heights, the best source first

| | Source | Label in the game |
|---|---|---|
| 1 | Official laser scan with points | measured |
| 2 | Official height model of roofs and ground, 1 m or finer | measured |
| 3 | Photogrammetry: shapes computed from many overlapping photos, [done like this](#photogrammetry) | measured, once it was compared with official heights. Estimated until then |
| 4 | Official 3D city model with building heights | measured, if its owner says it was surveyed |
| 5 | Heights or storeys in OpenStreetMap, city records or permits | mapped |
| 6 | Storeys counted on photos, times 3 m for homes and 3.7 m for offices | estimated |

[packs/world/countries.json](../packs/world/countries.json) says what each country has. Is yours missing or marked `unknown`? That is a tiny ask: `npm run tasks -- --give tiny --in world`.

**Not for buildings:** free height maps of the whole world, such as Copernicus GLO-30. One value covers 30 by 30 m, houses and trees included. It is fine for far hills. Heights of buildings that were estimated by an AI from satellite pictures are often several metres off, and some of these sets forbid business use, so we don't use them.

## Photogrammetry

It can be as exact as a scan, and it can also be bent or a tenth too large without anybody noticing. So:

- **Photos that you may use for this:** your own, or ones whose licence allows changes and business use. The table below holds for what you compute from them too. Never pictures from Google Earth, Street View or another map.
- **Tie it to the ground:** at least four points around the building, and one high up, whose true position and height are known from an official source. Photos alone don't know how large something is.
- **Compare it** with the scan or the official heights, and write down the largest difference that you found. [How close it has to be](ONE_WORLD.md#shapes-match-what-was-measured)
- **Send clean shapes, not the raw mesh.** Rebuild it with flat walls and few corners, within the budget for a landmark, and make its look in code. The photos stay with you or behind a link.
- **By drone?** Only where it is allowed, never over people, and never into windows or yards.

## Licences

City data here is under the Open Database License (ODbL), because it builds on OpenStreetMap. Everything mixed with it must allow that. This follows the [list of the OpenStreetMap Foundation](https://osmfoundation.org/wiki/Licence/Licence_Compatibility), read on 2026-12-23.

| Licence | May it go in? |
|---|---|
| Public domain, CC0, ODbL, Open Government Licence 2 and 3, CDLA Permissive 2 | Yes |
| The open data licence of a Canadian province or city | Yes, if it stands on [this list](https://osmfoundation.org/wiki/OGL_Canada_and_local_variants) of the same foundation. Vancouver and Victoria do (read on 2026-12-26) |
| CC BY | Only after the owner agrees in writing. Put the link to that answer into `sources.json` as `permission` |
| Another national open licence | Ask first with the form "Idea", with a link to its text |
| Anything with NC (no business), ND (no changes) or SA (same licence) | No |
| Google Maps, Street View, Earth, Apple Maps, Bing pictures | No, not even to look at |

A photo that we only look at is different: we write down what we see in our own words, and the photo never goes in.

## Check a new city

`python pipeline/check_place.py <city>` reads `city.json` and `sources.json`. It finds the mistakes that would make everything be built twice:

- a map system in feet or degrees
- a web map, which draws Vancouver one and a half times too large
- the grid of another zone, which turns north by several degrees
- heights that aren't measured from the sea, seasons that belong to the other half of the world, or no word on which side people drive (`drives`)
- ground that another city has already
- an area, centre or time zone that doesn't fit together, or no word on how people there write the time (`where.clock`: 12 for 8:33 PM, 24 for 20:33)
- a licence that can't be mixed with OpenStreetMap

The steps read scans in the COPC format today. Readers for other kinds are open tasks in [packs/game](../packs/game/README.md).

## Where we don't work

**Mainland China** is closed for now. Private surveying and mapping has been [illegal there since 2002](https://en.wikipedia.org/wiki/Restrictions_on_geographic_data_in_China), and we don't want anybody to get into trouble. If you live in a place with a similar law, tell us with the form "Idea".
