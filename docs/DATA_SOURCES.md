# Which data may go in

## Heights, the best source first

| | Source | Label in the game |
|---|---|---|
| 1 | Official laser scan with points | measured |
| 2 | Official height model of roofs and ground, 1 m or finer | measured |
| 3 | Official 3D city model with building heights | measured, if its owner says it was surveyed |
| 4 | Heights or storeys in OpenStreetMap, city records or permits | mapped |
| 5 | Storeys counted on photos, times 3 m for homes and 3.7 m for offices | estimated |

[packs/world/countries.json](../packs/world/countries.json) says what each country has. Is yours missing or marked `unknown`? That is a tiny ask: `npm run tasks -- --give tiny --in world`.

**Not for buildings:** free height maps of the whole world, such as Copernicus GLO-30. One value covers 30 by 30 m, houses and trees included. It is fine for far hills. Heights of buildings that were estimated by an AI from satellite pictures are often several metres off, and some of these sets forbid business use, so we don't use them.

## Licences

City data here is under the Open Database License (ODbL), because it builds on OpenStreetMap. Everything mixed with it must allow that. This follows the [list of the OpenStreetMap Foundation](https://osmfoundation.org/wiki/Licence/Licence_Compatibility), read on 2026-12-23.

| Licence | May it go in? |
|---|---|
| Public domain, CC0, ODbL, Open Government Licence 2 and 3, CDLA Permissive 2 | Yes |
| CC BY | Only after the owner agrees in writing. Put the link to that answer into `sources.json` as `permission` |
| Another national open licence | Ask first with the form "Idea", with a link to its text |
| Anything with NC (no business), ND (no changes) or SA (same licence) | No |
| Google Maps, Street View, Earth, Apple Maps, Bing pictures | No, not even to look at |

A photo is different: we look at it and write down what we see in our own words. It never goes in.

## Check a new city

`python pipeline/check_place.py <city>` reads `city.json` and `sources.json`. It finds the mistakes that would make everything be built twice:

- a map system in feet or degrees
- a web map, which draws Vancouver one and a half times too large
- the grid of another zone, which turns north by several degrees
- an area, centre or time zone that doesn't fit together, or no word on how people there write the time (`where.clock`: 12 for 8:33 PM, 24 for 20:33)
- a licence that can't be mixed with OpenStreetMap

The steps read scans in the COPC format today. Readers for other kinds are open tasks in [packs/game](../packs/game/README.md).

## Where we don't work

**Mainland China** is closed for now. Private surveying and mapping has been [illegal there since 2002](https://en.wikipedia.org/wiki/Restrictions_on_geographic_data_in_China), and we don't want anybody to get into trouble. If you live in a place with a similar law, tell us with the form "Idea".
