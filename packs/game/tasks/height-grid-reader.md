# Use height models instead of points

- State: open
- Size: medium
- Reach: everywhere
- 3D: no
- After: nothing
- Files: `pipeline/scans_grid.py`, `tests/scans_grid_test.py`

The Netherlands, New Zealand and others offer finished grids: one of the ground and one of everything on it, 0.5 or 1 m fine. `pipeline/02_rasters.py` makes the same two pictures from points (`dtm` and `dsm`, 0.5 m) and saves them for the later steps. Write a step that makes them from two GeoTIFF grids.

Reading GeoTIFF needs a package that we don't have yet. Compare what `scikit-image` can already read with the smallest alternative, and ask with the form "Idea" before you add one.

**Good place to stop:** after the ground.

## Done when

- [ ] The two files have the same shape, unit and direction as those of `02_rasters.py`, and a test compares them on a made-up hill with a house.
- [ ] Holes in the grid are filled in the same way, and water stays flat.
- [ ] You tried it on one real square kilometre, and the pull request says which.
