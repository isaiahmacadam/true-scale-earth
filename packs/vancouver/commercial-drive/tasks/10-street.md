# The street itself: paving, lamps, seats, bike racks

- State: open
- Size: medium
- Reach: area
- 3D: yes
- After: nothing
- Files: `packs/vancouver/commercial-drive/paving/street.json`, `packs/vancouver/commercial-drive/facts/street.md`

What is the sidewalk made of, how wide is it, which lamps and seats stand there, where do the lanes change at First Avenue? Write it down with sources, then add it in the form of `cities/vancouver/paving.json`. Use the surfaces and props that exist.

Bike lanes matter to us: we want really good ones. Compare each one in the pack with the city's bikeway data.

**Good place to stop:** after the fact sheet.

## Done when

- [ ] The fact sheet has a source and a date for each line.
- [ ] Lanes, parking and crossings match the facts on both sides of First Avenue.
- [ ] `python pipeline/check_lanes.py` and `node tools/check-roads.mjs` find nothing new in the small city.
- [ ] You rode from Venables to Broadway and back without a bump or a stop.
