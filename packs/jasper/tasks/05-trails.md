# Trails

- State: ours
- Size: medium
- Reach: city
- 3D: no
- After: 01-ground
- Files: `cities/jasper/walks.json`

The trails that start in town, on both sides of the valley: the bench above the town, Old Fort Point, the loops around the lakes, and the Discovery Trail around the town.

`cities/vancouver/walks.json` is the example: named walks that follow the mapped paths, each with source and date. `pipeline/23_trails.py` runs by itself once Jasper has this file.

Which trails are open, closed since the fire or rerouted? Parks Canada publishes this. Write the date beside it.

## Done when

- [ ] At least five named walks run from end to end in the game.
- [ ] Surface, width and steps of each are from a source, or say "guess".
- [ ] A trail that is closed today says so.
