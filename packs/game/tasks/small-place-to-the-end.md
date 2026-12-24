# Let the map tools finish a small place

- State: wait
- Size: medium
- Reach: everywhere
- 3D: no
- After: nothing
- Files: `pipeline/10_races.py`, `pipeline/11_shops.py`, `pipeline/12_rail.py`, `pipeline/15_wires.py`, `pipeline/16_gardens.py`, `pipeline/18_beaches.py`, `pipeline/19_across.py`, `pipeline/19_street.py`, `tests/small_place_test.py`

A new city starts with one or two square kilometres. The later map steps were written for all of Vancouver, and each one stops when a place lacks something: no railway, no race, no beach, no building permits, no far shore. A volunteer's first build ends there with an error that says nothing useful.

A step that has nothing to do should say so in one line and go on. A step that misses something it really needs should say what, and how to get it.

This opens when the repair of the earlier steps, 03 to 09, is on GitHub. Steps with higher numbers that arrive by then belong to it too.

## Done when

- [ ] A place of about 1 by 1 km in its own folder in `cities/`, away from sea and rails, runs through every step without an error, and the game starts in it.
- [ ] Each step that was skipped said so in one plain line.
- [ ] Vancouver's files come out exactly as before.
- [ ] `tests/small_place_test.py` checks the skipping without downloaded data.
