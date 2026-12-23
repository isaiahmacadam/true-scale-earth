# Take Vancouver's own rules out of the shared steps

- State: wait
- Size: medium
- Reach: everywhere
- 3D: no
- After: nothing
- Files: `pipeline/styles.py`, `cities/vancouver/districts.json`, `tests/styles_test.py`

`pick` in `pipeline/styles.py` guesses what a building looks like. It knows Vancouver's old brick streets and its West End as numbers in the code, so another city would get them in random places. Move such areas to a file of the city, with a border, a name and what is typical there. A city without the file gets the plain guesses.

This opens when the current work on ordinary buildings is finished.

## Done when

- [ ] For Vancouver, `pick` gives the same answer as before for every building, and a test compares a few hundred.
- [ ] A city without `districts.json` works.
- [ ] No coordinates are left in `styles.py`.
