# Read laser scans that come as plain LAZ tiles

- State: open
- Size: small
- Reach: everywhere
- 3D: no
- After: nothing
- Files: `pipeline/scans_laz.py`, `tests/scans_laz_test.py`

England, France and many other countries offer their scans as LAZ files, one for each square kilometre, sometimes packed in a ZIP file. Our steps read files from one folder on the web, by name (`pipeline/01_download.py`). Write a step that takes a list of addresses from `cities/<city>/lidar_tiles.txt`, loads and unpacks them safely, and converts them to the city's map system in metres, with the original point classes.

Unpack only files that end in `.laz` or `.las`, and never outside the target folder.

**Good place to stop:** after one file without a ZIP.

## Done when

- [ ] A tile in another map system ends up in the right place, within 5 cm of what `pyproj` says.
- [ ] A ZIP with a path like `../x.laz` is refused.
- [ ] The test makes its own tiny files and needs no internet.
- [ ] You tried it on one real tile from [England](https://data.gov.uk/dataset/f0db0249-f17b-4036-9e65-309148c97ce4/national-lidar-programme), and the pull request says which.
