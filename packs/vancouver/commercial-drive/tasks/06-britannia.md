# Britannia schools and community centre

- State: open
- Size: large
- Reach: place
- 3D: yes
- After: nothing
- Files: `packs/vancouver/commercial-drive/models/britannia.js`, `packs/vancouver/commercial-drive/looks/britannia.json`, `packs/vancouver/commercial-drive/facts/britannia.md`

Several low buildings from different years, joined by covered walks and small squares, between the Drive and the schools to the west. The part from 1976 is plain and modern. Real heights come from the scan.

Schools are places for children: show the buildings, no people on the school grounds and nothing about daily routines.

**Good places to stop:** after the fact sheet, after the outer shapes, after the walks between them.

## Done when

- [ ] The fact sheet has a source and a date for each line.
- [ ] You can walk from the Drive through to the schools without a dead end that doesn't exist.
- [ ] The model follows [templates/landmark.js](../../../../templates/landmark.js) and names its sources, dates and the AI model.
- [ ] Heights are at most 2 m off the laser scan.
- [ ] It stays within the landmark limits in `tools/limits.json`.
- [ ] `node tools/check-floating.mjs`, `node tools/check-flicker.mjs` and `npm run speed` pass for the small city (`CITY=area-commercial-drive`).
- [ ] You looked at it from the street, from above and at night.
