# Stage 2 for Richmond: the recognisable core

**Eight spots were built by 2026-12-30. Stage 2 is open until a second person familiar with Richmond recognises the core.** See [progress](#progress) for the evidence and remaining gaps. The rest was written as a handoff and stays for whoever builds the next spots. The goal is in [Build a city](../../docs/BUILD_A_CITY.md): about ten spots that a local would know, and somebody who knows Richmond names them from pictures without being told.

Stage 1 is finished: the map has true ground, streets, water, trees and building shapes. Away from the eight spots every front is still a guess of the pipeline.

## Before you start

1. Follow [AGENTS.md](../../AGENTS.md), starting with your own model in [APPROVED_MODELS.md](../../APPROVED_MODELS.md).
2. Ask your person whether you may leave the note on GitHub for this work (`richmond/core: station`). There is none yet.
3. Work on a branch of your own. Fetch it before every push, because more than one agent works on this fork. Never force-push.
4. Try the web addresses [below](#web-addresses-to-allow). If some are refused, give your person the list of those, and go on with what needs none.

## Set up

```
npm ci
npm install --no-save playwright && npx playwright install chromium
pip install -r pipeline/requirements.txt
npm run build
CITY=richmond node tools/look-around.mjs /tmp/pictures --at "155,487,180"
```

Without `CITY=richmond` that last tool shows Vancouver at the same coordinates and says nothing.

**The checks need 11 repairs that are not in `main` yet.** Each is on a branch of its own on this fork. Put them together in a folder of their own, which is never pushed, and check there:

```
git worktree add --detach ../with-repairs HEAD
cd ../with-repairs
for b in changed-since-the-scan ditches-in-land-check faint-echoes no-home-records shared-edges canals-as-water stairs-in-the-air walls-in-one-plane ground-check-water-and-courtyards lawn-check-clock; do
  git fetch https://github.com/peterfan727/true-scale-earth.git "$b" && git merge --no-edit FETCH_HEAD || break
done
```

Before rebuilding the terrain, run `python tests/low_ground_test.py` in the combined checkout. The [changed-since-the-scan branch](https://github.com/peterfan727/true-scale-earth/tree/changed-since-the-scan) includes `low-ground`. Without it, step 03 can fill real low land below 0.95 m and ignore the pits listed in the city configuration. If Git stops at the two additions under `Next` in `CHANGELOG.md`, keep both entries, finish the merge and resume with the remaining branches. Building map data for Richmond also works only there. Copy the files that it writes to `public/data/richmond/` back to your branch, and never the repairs.

## The spots

Positions are metres east and north of the origin, from Overture 2026-12-16.0. They mark the middle of the building or lake, not a door or a viewpoint.

| Order | Spot | About where | To know |
|---|---|---|---|
| 1 | Richmond–Brighouse Station from across No. 3 Road | 164, 256 | Begin here. [Wikimedia Commons](https://commons.wikimedia.org/wiki/Category:Richmond%E2%80%93Brighouse_station) has about 20 photos of it |
| 2 | City Hall forecourt | 86, -276 | Its outdoor stairs are in the map, near 45, -302. Their widths and materials are partly guesses |
| 3 | Minoru Chapel from the park path | -556, 154 | [Commons](https://commons.wikimedia.org/wiki/Category:Minoru_Chapel) has a category for it |
| 4 | Cultural Centre and Library entrance | -190, -189 | The art gallery and the museum are mapped in or beside this building, so three of the ten views may show one place |
| 5 | Minoru Centre for Active Living, pool frontage | -517, -241 | Newer than the 2016 scan. Its height comes from 2024 |
| 6 | Minoru Arenas entrance | -320, -152 | [Commons](https://commons.wikimedia.org/wiki/Category:Minoru_Arenas) has a category for it |
| 7 | The mall entrance, looking back to the station | 7, 154 | The mall gets an invented name, see below. Homes and towers beside it are new |
| 8 | Minoru Lakes from the waterside path | -413, 296 | Last. The park south of the lakes is being rebuilt until about summer 2027 |
| | Richmond Art Gallery and Richmond Museum | -178, -224 | Ask your person which other spots a local would name first. Candidates on the map: No. 3 Road below the SkyTrain (155, 487), the canal by River Road (-745, 962), Brighouse Fire Hall No. 1 (-633, -292) |

**Take one spot to the end before you begin the next.** One spot is one pull request.

## Steps for each spot

1. **Photos.** Find at least two by different people, with their date, on a site that lets programs read it. Look at them only as [PHOTO_LINKS.md](../../docs/PHOTO_LINKS.md) says. Write down the link, author, date and what you learned. No photo goes into the project.
2. **Measure** outline and roofs in the 2016 points, and in the 2024 grids where it is newer. [The pack](README.md#heights) names both. For new work the two grids agree with 2016 within about 0.1 m on open ground.
3. **Build.** Colours, roof and style go into `cities/richmond/landmarks.json`. For a model, copy [the template](../../templates/landmark.js) to `cities/richmond/models/` and add its name to `_models.files`, where `outdoor-stairs` already is. Limits and patterns: [PATTERNS.md](../../docs/PATTERNS.md). Large flat-roofed buildings: [HOSPITALS-AND-MALLS.md](../../docs/HOSPITALS-AND-MALLS.md).
4. **Surroundings:** the right trees, lamps, benches and paving, as far as photos show them.
5. **Compare** with a photo from the same place at eye level, and answer the five questions under [World class at its size](../../CONTRIBUTING.md#world-class-at-its-size). Is one answer no? Make the piece smaller.
6. **Check** with the 11 repairs in place: `npm test`, `npm run build`, `npm run speed`, `node tools/check.mjs --as-on-main --no-rides`, `CITY=richmond python tools/check_shapes.py richmond`, and the rides that fit the spot. Read [Faults we met](../../docs/COMMON_FAULTS.md) about buildings first.
7. **Commit and push** after every finished step. Commits that change 3D end with both model lines, see APPROVED_MODELS.md. Then show your person pictures, outside the repository.

The stage is done when somebody who knows Richmond has named the spots from the pictures. Only a person can do that, never an AI.

## What must not go in

- Map data of the City of Richmond. Its terms don't allow it, see [Licences](README.md#licences).
- Anything from Google Street View or Google Earth. Flickr is closed to programs, so a person has to look there.
- Real names of shops and of the mall. Overture's place names are full of them. City Hall, the station, parks and other public places keep theirs.
- Pictures, scan files, and links to a chat.
- A guess that isn't marked as one.

## Known weak spots of stage 1

- `check_decks.py` marks 2 SkyTrain decks, one of which ends in the air. Look at them while you build the station.
- 21 of 26 mapped outdoor stairs are not drawn.
- 4,425 m² beside houses lies too low, much of it raised courtyards over parkades.
- Three towers and one podium by the mall were unfinished in 2024, so their heights are estimates.
- No tree has a known species.

## Web addresses to allow

For the agent's internet access in Codex, choose "Common dependencies" and add these. Reading is enough, so allow only GET, HEAD and OPTIONS.

| Address | For | Needed |
|---|---|---|
| `commons.wikimedia.org`, `upload.wikimedia.org` | Photos to look at | Yes |
| `canelevation-lidar-point-clouds.s3.ca-central-1.amazonaws.com` | The 2016 points | Yes |
| `nrs.objectstore.gov.bc.ca` | The 2024 height grids | Yes |
| `overturemaps-us-west-2.s3.us-west-2.amazonaws.com`, `s3.us-west-2.amazonaws.com` | Streets and outlines, for step 01 | Yes |
| `api.openstreetmap.org`, `www.openstreetmap.org` | Checking single objects | Yes |
| `www.richmond.ca` | News, dates and facts, never map data | Yes |
| `cdn.playwright.dev`, `playwright.download.prss.microsoft.com` | The browser for pictures, unless the setup script installs it | Yes |
| `catalogue.data.gov.bc.ca`, `open.canada.ca`, `datacube.services.geo.ca` | Pages about the scans and their licences | Helps |
| `docs.overturemaps.org`, `epsg.io`, `osmfoundation.org`, `en.wikipedia.org` | Reference | Helps |
| `truescale.earth` | The project's own pages | Helps |

GitHub, npm and PyPI are part of "Common dependencies". All but the two for Playwright were tried on 2026-12-30, from another environment and not from Codex. If one is still refused, note the address that the error names.

## When to hand it back

Hand it back to your person when a needed source stays refused, when no usable photo of a spot exists, or when the checks can't run in your environment. Push what is finished, and write below: what is done, what is missing, and the exact error or address. Never fill a gap with a guess to get further.

## Progress

The start at (127, 234) looks across No. 3 Road towards the station at (164, 254).

| # | Spot | State | Model in `cities/richmond/models/` |
|---|---|---|---|
| 1 | Richmond–Brighouse Station | Built. Two running trains of two cars, no operator's marks | `brighouse-station.js` |
| 2 | City Hall forecourt | Built, with tower, round council chamber, pool and cascade. West of the pool the planted terrace 5 m up and its wide stair, from the scan only: no photo of that side was found | `city-hall.js`, `city-hall-terrace.js` |
| 3 | Minoru Chapel | Built, with its flower beds. Its hedges are in `greenery.json` | `minoru-chapel.js` |
| 4 | Cultural Centre and Library entrance | Built, with the whole building and the pool in the plaza | `cultural-centre.js` |
| 5 | Minoru Centre for Active Living | Built, with its seven waved roofs, canopies and the raised terraces around it, from the 2024 scan. The sides that no photo shows are plain panels | `active-living.js` |
| 6 | Minoru Arenas entrance | Built, both rinks and the two gateways. The only photo of the front is from 2006 | `minoru-arenas.js` |
| 7 | Mall entrance | Built from one photo: the arch on No. 3 Road across from the station, at (119, 238), without any name | `mall-entrance.js` |
| 8 | Minoru Lakes | Four boardwalks and the boulders of the east shore. The willows are still ordinary trees | `minoru-lakes.js` |

Every model says at its top what was measured, what is from photos and what is a guess. The photos are in `cities/richmond/landmarks.json`.

**The test by a person, 2026-12-30:** the contributor behind this work named all eight pictures without names correctly: spots 1 to 4 and 6 to 8, and City Hall's terrace. The lakes came with a question mark, as "Minoru Park". They knew the list of spots beforehand. Spot 5 was built later and wasn't among the pictures.

**Independent recognition check still needed.** Show a second Richmond resident one unlabelled eye-level view per place in shuffled order. Include the Minoru Centre for Active Living and count City Hall and its terrace once. Keep the map and list out of sight. Record the date, the names they give and any uncertain answers before revealing the list. Recheck missed locations after revisions.

**Still open:**

- Spot 5: who took the six photos that a contributor sent, and when. Photos of the south wall's western part, the west wall south of the court, the plant yard, and the east end of the north hall. The map also has two narrow stairs there that aren't built yet, at (-481, -198) and (-499, -166).
- A newer photo of the front of the Arenas, and a second photo of the lakes since they were rebuilt.
- A photo of the terrace west of City Hall. Its walls, paving and rails are guesses.
- The mall has a second arch at (71, 130) and a long blue glass roof behind it, and a new entrance to the west that opened in 2026. None of them is built.

**For whoever changes a model with ground of its own** (`s.clear`, `s.ground`): the hole in the mapped ground is part of the tiles, so run `node tools/built.mjs richmond`, then step 05, `21_stairs.py`, steps 06 to 09, `21_slabs.py` and `23_inside.py`. It needs the shared repairs that [PR 43](https://github.com/isaiahmacadam/true-scale-earth/pull/43) waits for.
