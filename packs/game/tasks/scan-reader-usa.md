# Read laser scans of the United States

- State: open
- Size: medium
- Reach: everywhere
- 3D: no
- After: nothing
- Files: `pipeline/scans_ept.py`, `tests/scans_ept_test.py`

The US has free scans of most of the country in the [EPT format](https://registry.opendata.aws/usgs-lidar/), a tree of small files on a web server. Our steps read COPC files. Write a reader that takes a city's `extent` and `crs` from `city.json` and writes one LAZ file in the city's map system, with metres for all three axes and the original point classes. Then `pipeline/02_rasters.py` can use it as it is.

US scans are often in the web map system EPSG:3857, which stretches everything, and heights can be in feet. Convert both. Use `laspy`, `pyproj` and `numpy`, which are in `pipeline/requirements.txt`.

**Good place to stop:** after reading one node of the tree correctly.

## Done when

- [ ] `python pipeline/scans_ept.py <city>` writes the file, and loads only the nodes that touch the extent.
- [ ] The test makes a tiny scan of its own, needs no internet, and checks position, height and class of a point, also from feet.
- [ ] A distance of 100 m between two points of the scan is 100 m in the result, within 0.1%.
- [ ] You tried it on one real square kilometre, and the pull request says which, with the size and time.
