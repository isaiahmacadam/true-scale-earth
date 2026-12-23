# Collect facts: Venables to Kitchener

- State: open
- Size: medium
- Reach: area
- 3D: no
- After: nothing
- Files: `packs/vancouver/commercial-drive/facts/north.csv`

For every building that touches the Drive, write one row: building id, street number, storeys, material and colour of the front, roof, kind of ground floor, one thing that you would recognise it by, source, date of the source, and "sure" or "guess".

Find ids in the small city's `buildings.json` in `.cache/`, or on [openstreetmap.org](https://www.openstreetmap.org) by position. Photos: only the sites in [Which photo links we open](../../../../CONTRIBUTING.md#which-photo-links-we-open), and your own eyes if you live there. Never Google Street View.

**Good place to stop:** after any block. Write which one was the last.

Also open the photo links in the pack's README and report in your pull request if one is dead.

## Done when

- [ ] Every building that touches the Drive in this stretch has a row, both sides.
- [ ] Every row has a source and a date, or says "guess".
- [ ] No business name appears. Say "bakery", not its name.
- [ ] `npm run check` passes.
