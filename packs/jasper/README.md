# Jasper, Alberta

The second place in True Scale Earth, and the first one in the mountains. Its maintainer is Isaiah Macadam. A first rough map is built and can be ridden: `npm run dev`, then open the address it prints with `?city=jasper`, or choose Jasper on the start page. It isn't offered on the website yet.

**Groundwork first.** Now we collect what is true about Jasper and put it where the game reads it already. How large forests, mountains close by and snow are drawn is decided later, for all places at once.

| Now, in Jasper's own files | Not yet |
|---|---|
| Ground, streets, water, trails, buildings, trees, the railway, landmarks as plain shapes, local life as data | New graphics code, shaders, and any change in `src/`, `pipeline/` or `tools/` |

Do you need something that the game or a pipeline step can't do? Add it to [MISSING.md](MISSING.md) and go on with the next thing. Never build a workaround into Jasper's data.

**Only these folders are Jasper's:** `cities/jasper/`, `packs/jasper/`, `public/data/jasper/`. Nothing else changes, so Jasper and the rest of the game never get in each other's way.

## The town as it is today

In July 2024 a wildfire destroyed 358 buildings in Jasper, about a third of the town. People lost their homes here, and many are building them again now.

- **Buildings and trees come from the scan of 12 and 13 October 2024,** flown after the fire. The scan of 2019 only fills ground that the newer one doesn't reach, never a house or tree that is gone.
- **What has been built since** comes from newer map data and public records. Known to be under construction? Then it is an ordinary building site. Nothing known? Then it is an empty lot with grass or gravel.
- **No ruins, ash, burned homes or fire as scenery,** no jokes about it, and nothing that says which family lost what. Burned forest on the slopes is part of the landscape, and is shown calmly as it stands.
- Say what is known and from when. The numbers change every week.

| Fact | Source |
|---|---|
| 358 structures destroyed | [Municipality of Jasper, rebuild numbers](https://jasper-alberta.ca/p/rebuild-numbers), updated 23 November 2026 |
| 28 September 2026: 72 finished, 93 under construction, 46 with a permit, 52 applied for, 111 not yet | [Parks Canada, dashboard](https://parks.canada.ca/pn-np/ab/jasper/gestion-management/serviceimmobilier-realty/retablissement-recovery/stat-dashboard) |
| Lot by lot | [Rebuild map](https://experience.arcgis.com/experience/c2188c5085024da0895831df496e159b/page/Page?views=Legend). Not read yet: check first whether its terms allow this use |
| How buildings in Jasper have to look | [Architectural Motif Guidelines](https://parks.canada.ca/pn-np/ab/jasper/gestion-management/serviceimmobilier-realty/amg) |

## What the first map is made of

- Area: 2.4 by 2.8 km around the station, tiles of 400 m. Heights in the files count from 900 m above the sea (`base` in `city.json`), because the town lies at about 1,060 m.
- 941 buildings that the 2024 scan shows. 372 outlines on bare ground were left out: nearly all come from a map made before the fire.
- 34 of the flat outlines come from OpenStreetMap, and 13 of those were drawn in 2025 or 2026. They may be new houses, so somebody has to look (task 02).
- Good spots to compare, in metres from the origin: Information Centre (62, 371), station (140, 243), library (-122, 366), hospital (-177, 242), Activity Centre (-184, 646), Aquatic Centre (-240, 599).
- Outside the first map: Lac Beauvert (1487, 942), Jasper Park Lodge (1667, 1330), Old Fort Point (1577, -540).

## The work in pieces

Each task has files of its own, so several sessions can work side by side, each in its own copy of the project on its own branch. **01 comes first where the table says so.** Only task 01 rebuilds the map and adds `public/data/jasper/` to a commit. All others build it on their own computer to look at their work, and leave that folder out.

| Task | Waits for |
|---|---|
| [01 Ground and extent](tasks/01-ground.md) | nothing, start here |
| [02 Buildings as they stand today](tasks/02-buildings.md) | nothing for the facts, 01 for the rest |
| [03 Railway](tasks/03-railway.md) | nothing |
| [04 River, lakes and shores](tasks/04-water.md) | 01 |
| [05 Trails](tasks/05-trails.md) | 01 |
| [06 Trees and burned forest](tasks/06-trees.md) | nothing for the facts, 01 for the places |
| [07 Mountains](tasks/07-mountains.md) | nothing |
| [08 Landmarks as plain shapes](tasks/08-landmarks.md) | 01 |
| [09 Local life](tasks/09-local-life.md) | nothing |
| [10 Shops](tasks/10-shops.md) | 02 |

## Build it on your own computer

Needs Python 3.11 or newer, Node 22 or newer, and about 10 GB of free disk.

```
npm ci
python3 -m venv .venv && .venv/bin/pip install -r pipeline/requirements.txt
.venv/bin/python pipeline/build_city.py jasper
npm run dev
```

The first build downloads about 2 GB of laser scans and takes some 10 minutes. After that, `--from 05` starts at a later step: 04 for facts about buildings, 05 for the ground, 09 for a landmark. `--list` shows what would run.
