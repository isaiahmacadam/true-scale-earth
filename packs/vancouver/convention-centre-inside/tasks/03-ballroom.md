# West Building: the ballroom

- State: open
- Size: medium
- Reach: place
- 3D: yes
- After: 01-plan, 02-city-foyer
- Files: `cities/vancouver/models/inside-ballroom.js`

One open room whose ceiling falls by more than 6 m toward a leaning wall of glass, with box lanterns at many heights. Use one lantern many times (instances), not one mesh each.

**Good place to stop:** before the lanterns.

## Done when

- [ ] The room meets its outline, floor height and doors in `plan.json` exactly.
- [ ] Sizes match the facts in the README to 0.5 m.
- [ ] You can walk through every public door and never fall through a floor.
- [ ] The model follows [templates/landmark.js](../../../../templates/landmark.js), names sources, dates and the AI model, and stays within the landmark limits.
- [ ] From the street, by day and by night, the building still looks right through its glass.
- [ ] `npm run check` and `npm run speed` pass.
