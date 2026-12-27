# Looking for openings in buildings

Run from the project root. The command exits with 1 when it finds a place to inspect. Output goes outside the project. Keep the pictures there too.

```
node tools/check-buildings.mjs closed vancouver waterfront 7_3 --out /tmp/views
node tools/check-buildings.mjs closed vancouver --changed HEAD --out /tmp/views
node tools/check-buildings.mjs closed vancouver tiles --part 1/12 --out /tmp/views --resume
node tools/check-buildings.mjs closed vancouver models --part 1/12 --out /tmp/views --resume
```

Use a commit in place of HEAD to compare the working tree with that version. A changed room or plan selects its owners. A shared change in the renderer selects the whole city. For a complete run, use the same selection for every part, changing 1 to 2 and so on up to 12. The parts can share an output folder. Run once more with `--resume` and without `--part` to collect them. It also checks anything missing or stale. Use separate folders for the earlier and later versions.

* `city.json` lists the findings in order, with the strongest view of each place. A map name is the tile and the building number in that tile. A hand-made name can cover a group of buildings. A place is a ten-metre cell for one kind of finding, distance and room state. Neither the number of places nor the number of groups counts individual holes.
* The eye and target are in city metres, east, north, up. `area` estimates how much is exposed in a view in square metres. For the map this is the area represented by the samples, for a hand model it is the projected area of the visible pixels. `score` sums the estimates across views. These are for sorting the list. Measure the actual edges before changing a model.
* `blocker` names a mapped building in the way of the representative view. Its plan and height are an approximation. These rows move down the list and still fail. A sheet, a low parapet or the sill at the front of the glass can also need a closer look.
* `views.json` gives up to twenty cameras for `VIEWS=/tmp/views/views.json node tools/views.mjs /tmp/pictures` after a build. Use the same cameras before and after. A camera in the game selects its own level of detail. A forced distance combined with a loaded room may only be reproducible in the geometry check.
* Use `--shapes /path/to/shapes.json` for a version 1 table from the shape survey. Rows with the same building name appear separately under `shapes` with the survey, coverage and unchecked counts. The shape survey has no say in whether a sight line passes. Run `protrusions` in place of `closed` for the check of parts sticking through walls, or `all` for both in sequence, in a checkout with `check-poking.mjs`.

For a hand model the check projects the packed geometry in 41 directions, from below to straight down, at five distances. It follows rays through the visible backs and to exposed room surfaces. It repeats with the room in place and checks the faces taken out for it, even if the space beyond a lost pane is empty. For the map it starts inside the parts, under the roof, above the bottom and behind the walls. It tests the worker's triangles with each set of shop fronts and the far boxes. Both checks use nearby facade and roof heights. A sample can miss a thin gap. Keep the checks of slit edges and upright walls too.

An open door belongs in `cities/<city>/open-backs.json` under `openings`, with the model name or the room file followed by `/inside`. Give its name, both bottom corners in city metres, height and the reason on the plan. A walkable shop gets those measures from its own room door. Only a line through that rectangle can use the opening. A real pane needs its glass in the drawing.
