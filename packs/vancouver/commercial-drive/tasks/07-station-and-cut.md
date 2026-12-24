# Commercial-Broadway Station and the Grandview Cut

- State: open
- Size: large
- Reach: place
- 3D: yes
- After: nothing
- Files: `packs/vancouver/commercial-drive/models/station.js`, `packs/vancouver/commercial-drive/models/grandview-cut.js`, `packs/vancouver/commercial-drive/looks/station.json`, `packs/vancouver/commercial-drive/facts/station.md`

The most complicated place in the pack, so read [Faults we met](../../../../docs/COMMON_FAULTS.md#land-streets-and-bridges) first. Two train lines cross at different heights, above a railway cutting with streets on bridges. `pipeline/05_ground.py` already draws bridges and `pipeline/12_rail.py` the tracks, from the map and the scan. Look at what is there before you model anything: on 2026-12-23 the viewpoint "station-and-cut" showed the raised track with jagged, wrong pieces near the station. Find out why first. If the cause is in the pipeline, report it with the form "Something is broken", because it would come back elsewhere.

No operator logos or real signs. The station keeps its real name.

**Good places to stop:** after the fact sheet, after the cutting with its slopes and bridges, after the platforms and roofs, after the stairs.

## Done when

- [ ] The fact sheet has a source and a date for each line.
- [ ] You can ride over every bridge, and walk from the street up to a platform.
- [ ] `python pipeline/check_decks.py` finds nothing new.
- [ ] The model follows [templates/landmark.js](../../../../templates/landmark.js) and names its sources, dates and the AI model.
- [ ] Heights are at most 2 m off the laser scan.
- [ ] It stays within the landmark limits in `tools/limits.json`.
- [ ] `node tools/check-floating.mjs`, `node tools/check-flicker.mjs` and `npm run speed` pass for the small city (`CITY=area-commercial-drive`).
- [ ] You looked at it from the street, from above and at night.
