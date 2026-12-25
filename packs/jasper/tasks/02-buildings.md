# Buildings as they stand today

- State: ours
- Size: large
- Reach: city
- 3D: no
- After: nothing
- Files: `cities/jasper/heights.json`, `packs/jasper/facts/buildings.csv`, `packs/jasper/facts/rebuilding.csv`

Which buildings stand in Jasper today, and what they look like. Read "The town as it is today" in the [README](../README.md) first.

1. **What is new since the scan.** Go through the outlines from OpenStreetMap that lie flat in the scan of October 2024, first those drawn in 2025 and 2026. For each: finished, being built, or an empty lot, with source and date. They go into `facts/rebuilding.csv`: longitude, latitude, state, storeys, height if known, source, date, sure or guess. Never a name or a story of the people who live there.
   Then run `python tools/check_shapes.py jasper` (20 seconds). In the first, smaller map 920 of 939 buildings lie within 2 m of the scan, and it names 19 that don't. At about eleven of them the scan lies at most 2 m or so above the ground, so the house may be gone. Look each one up in a second source, and only what is really gone goes under `gone` in `heights.json`, with source and date. The others stand, but with a wrong height or outline.
2. **What the others look like,** street by street, from Connaught Drive outward: storeys, material and colour of the walls, kind and colour of the roof, one thing you would recognise it by, source, date. They go into `facts/buildings.csv`.
3. **Rules for the whole town.** What do the Architectural Motif Guidelines ask for: stone at the base, logs, roof pitch, colours? Ten lines at the top of `facts/buildings.csv`, starting with `#`, with links.
4. Once 01 is done: heights of finished new buildings go into `heights.json`, in the form that `docs/DATA_FORMAT.md` describes.

**Good place to stop:** after any street. Write which one was the last.

## Done when

- [ ] Every outline that lies flat in the scan has a row, or the file says which are left.
- [ ] Both sides of Connaught Drive and Patricia Street are complete.
- [ ] Every row has a source and a date, or says "guess".
- [ ] No business name and no name of a resident appears.
