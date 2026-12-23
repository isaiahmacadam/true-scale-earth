# The brick corner at Charles Street

- State: open
- Size: small
- Reach: place
- 3D: yes
- After: 01-facts-north
- Files: `packs/vancouver/commercial-drive/models/brick-corner.js`, `packs/vancouver/commercial-drive/looks/brick-corner.json`

The Dunedin Building at the south-east corner of the Drive and Charles Street: three storeys of brick from the Edwardian years, with three shop fronts, right across from Grandview Park. `src/world/front.js` helps with fronts that have real openings.

First make sure that the id in the README is the right building.

**Good place to stop:** after the plain shape with its windows.

## Done when

- [ ] The model follows [templates/landmark.js](../../../../templates/landmark.js) and names its sources, dates and the AI model.
- [ ] Heights are at most 2 m off the laser scan.
- [ ] It stays within the landmark limits in `tools/limits.json`.
- [ ] `node tools/check-floating.mjs`, `node tools/check-flicker.mjs` and `npm run speed` pass for the small city (`CITY=area-commercial-drive`).
- [ ] You looked at it from the street, from above and at night.
