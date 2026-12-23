# Commercial Drive

Vancouver's "Drive": a long street of small shops and cafés, with a park, old wooden houses on both sides and a busy train station at its south end. This pack is the complete example that other packs copy.

**State: facts.** The ground between here and downtown isn't finished, so nothing from this pack is on the big map yet. You can still do every open task, because the pack runs [as a small city on your own computer](../../../docs/BUILD_A_CITY.md#build-a-pack-on-your-own-computer).

## Border

| Side | Border | Who builds that street |
|---|---|---|
| West | Clark Drive | the neighbour, Strathcona |
| North | the lane north of Adanac Street, along Grandview-Woodland's official border in the west | the neighbour to the north |
| East | Victoria Drive | this pack |
| South | Broadway | this pack |

The exact line is in [packs/regions/lower-mainland.json](../../regions/lower-mainland.json). The rule behind the table: a border street belongs to the pack on its north or west side.

## What makes it recognisable

Someone who knows the Drive should say "that's the Drive" within five seconds. In this order:

1. **Many narrow shop fronts.** Most are about 25 feet (7.6 m) wide [1], so a block has a new front every few steps.
2. **An uneven roofline.** One to three storeys side by side, especially between Grant and Kitchener [1]. Never one long, even row.
3. **Grandview Park** on the west side between William and Charles, open to the street.
4. **Life on the sidewalk:** more than 90 cafés, restaurants and bars [1], many with chairs and awnings outside.
5. **Wooden houses in the side streets:** steep gables, porches, bay windows, shingles, strong colours [3].
6. **The mountains** straight ahead when you look north.
7. **The station at Broadway:** two raised tracks, stairs and bridges above a deep railway cutting, the Grandview Cut.

## Facts, with where they come from

| Fact | Source |
|---|---|
| North of First Avenue: one lane each way, with parking at the curb. South of it, the street is two lanes wider | [1] |
| At Gravely Street the road has four to six lanes | [2] |
| Streetcars ran here in the early 20th century. The last tracks were taken out in about 1954 | [1] |
| Called "Little Italy" from about 1967. People play bocce in Grandview Park | [1] |
| Buildings may be 10.7 m high, or 13.8 m with special permission | [2] |
| The brick corner building with three shop fronts at the south-east corner of Charles Street is Edwardian and has three storeys: the Dunedin Building | [1] |
| Britannia Community Centre opened in 1976, with schools, a library and a pool | [1], [2] |
| The indoor shopping gallery near First Avenue is from 1986, in pastel colours, with a covered street inside | [1] |
| The post office building is from 1961, plain and modern | [1] |
| A "picture frame" stands in Adanac Street since 2012 | [2] |

Sources, all read on 2026-12-23:
[1] [Heritage Vancouver, Commercial Drive](https://heritagevancouver.org/top10-watch-list/2016/7-commercial-drive/), 2016.
[2] [City of Vancouver, Commercial Drive workshop backgrounder](https://vancouver.ca/files/cov/commercial-drive-workshop-backgrounder.pdf).
[3] [City of Vancouver, Grandview-Woodland heritage and character](https://vancouver.ca/files/cov/gw-heritage-character-info-package.pdf).

These are some years old. The tasks "facts" check what is still true today.

**Photos to look at** (look only, never save them here): [Commons, Commercial Drive](https://commons.wikimedia.org/wiki/Category:Commercial_Drive,_Vancouver) and [Mapillary at First Avenue](https://www.mapillary.com/app/?lat=49.2695&lng=-123.0697&z=17). The links weren't opened when this was written, so the first "facts" task checks them.

## The same open data as the core

`python pipeline/area.py packs/vancouver/commercial-drive` sets it up and prints the commands. They download:

| What | From | Licence |
|---|---|---|
| Heights of ground, roofs and trees | Federal laser scan, 6 tiles listed in `pack.json` | Open Government Licence - Canada |
| Streets, sidewalks, building outlines, lamps | OpenStreetMap through Overture Maps | ODbL |
| Street trees with species, lamps, hydrants, fountains, lanes | [opendata.vancouver.ca](https://opendata.vancouver.ca) | Open Government Licence - Vancouver |

Tried on 2026-12-23: the scan tiles took about two minutes to download, and the other steps a few minutes more. The result is a small city of 1.2 by 2.1 km that takes up about 2.3 MB.

## Buildings and streets by importance

Use the building's id, never its business name. Positions are metres from Vancouver's origin, east and north.

| Order | What | Id or place | Level to reach | Task |
|---|---|---|---|---|
| 1 | The Drive itself: road, sidewalks, trees, lamps | Venables to Broadway | 2 | 10 |
| 2 | Shop fronts, Venables to Kitchener | both sides | 2 | 03 |
| 3 | Shop fronts, Kitchener to Sixth | both sides | 2 | 04 |
| 4 | Grandview Park | 3605 to 3735, -1283 to -1192 | 3 | 05 |
| 5 | The brick corner at Charles Street | probably `ea31fa86-39c2-46a3-8417-936f69fe010b`, check it | 3 | 08 |
| 6 | Station, tracks and Grandview Cut | around 3730, -2380 | 3 | 07 |
| 7 | Britannia | 3391 to 3690, -1177 to -932 | 2 | 06 |
| 8 | Indoor shopping gallery near First Avenue | `4239ad6d-e8fa-4b36-9c50-8f9556e98ef0` | 2 | 04 |
| 9 | Post office building | `5cbb03c7-4661-4209-9d6f-1a869a5c3e79` | 2 | 04 |
| 10 | Wooden houses in the side streets | everything else | 1, the shared house kinds do the rest | none, `pipeline/houses.py` makes them |

What the levels mean: [How accurate is a building?](../../../CONTRIBUTING.md#how-accurate-is-a-building)

## Budget

- All limits in `tools/limits.json` count here too, for example 160,000 triangles for one hand-made model.
- At most **8 hand-made models**, and **4 MB** of download for the whole pack. It is 1.4 MB before anybody adds something.
- Use shared kinds of houses, props and surfaces first. A model of its own is for places that people know by sight.

## Compare the same pictures

[views.json](views.json) has eight fixed viewpoints:

```
npm run build
npm install --no-save playwright
CITY=area-commercial-drive VIEWS=packs/vancouver/commercial-drive/views.json node tools/views.mjs pictures/after pictures/before
```

Keep the pictures on your computer, or link to them in the pull request.
