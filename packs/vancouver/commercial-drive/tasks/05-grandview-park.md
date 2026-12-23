# Grandview Park

- State: open
- Size: medium
- Reach: place
- 3D: yes
- After: nothing
- Files: `packs/vancouver/commercial-drive/models/grandview-park.js`, `packs/vancouver/commercial-drive/looks/grandview-park.json`, `packs/vancouver/commercial-drive/facts/grandview-park.md`

The Drive's living room, on the west side between William and Charles. Start with a fact sheet: paths, playground, memorial, seats, slopes, what is grass and what is paved, and where people play bocce. Trees come from the city's data, so don't model them.

A war memorial is shown plainly and with respect. Leave out names on it.

**Good place to stop:** after the fact sheet, then after paths and slopes.

## Done when

- [ ] The fact sheet has a source and a date for each line.
- [ ] The model follows [templates/landmark.js](../../../../templates/landmark.js) and names its sources, dates and the AI model.
- [ ] Heights are at most 2 m off the laser scan.
- [ ] It stays within the landmark limits in `tools/limits.json`.
- [ ] `node tools/check-floating.mjs`, `node tools/check-flicker.mjs` and `npm run speed` pass for the small city (`CITY=area-commercial-drive`).
- [ ] You looked at it from the street, from above and at night.
