# Ground and extent

- State: ours
- Size: large
- Reach: city
- 3D: no
- After: nothing
- Files: `cities/jasper/city.json`, `cities/jasper/lidar_tiles.txt`, `cities/jasper/lidar_fill.txt`, `cities/jasper/sources.json`, `cities/jasper/exceptions.json`, `cities/jasper/places.json`, `public/data/jasper/*`

Make the true ground of the town and the valley floor beside it. Everything else stands on this, so it is finished first and checked hardest.

1. Build the map as it is (`pipeline/build_city.py jasper`) and ride through it. Write down what is wrong with the ground.
2. Make the area larger, so that the lodge, the lakes, Old Fort Point and the river lie inside: west 425600, south 5856800, east 429600, north 5861200 is the suggestion. Keep `grid` as it is and grow in steps of 400 m, or every tile gets another number. Make `bbox` fit.
3. Add the scan tiles for the new area. `lidar_tiles.txt` holds the scan of 2024 (`PC/Jasper_2024`), `lidar_fill.txt` the one of 2019 (`NRCAN/Jasper_Park_2019_2`), which only fills squares that 2024 doesn't reach. Choose by the corners in each file's header, never by its name alone. `PC/Jasper_2025` was flown on 16 October 2025 and doesn't reach the town centre: use it where it is newer.
4. Compare the ground with both scans, and look at every place that differs by more than 1 m.
5. Look at the streets: names, widths, sidewalks, crossings, the underpass and bridges. Mistakes in the map itself are repaired in OpenStreetMap by somebody who knows, not here.

**Good place to stop:** after step 1, and again after step 4.

## Done when

- [ ] 95% of the ground lies within 1 m of the scan, and the rest is explained.
- [ ] You can ride from the station to the lodge and to Old Fort Point without a gap, a step or a wall in the road.
- [ ] `python pipeline/check_place.py jasper` finds nothing wrong, and `python tools/check_shapes.py jasper` finds nothing in the ground.
- [ ] `npm run check -- --no-rides` passes for Jasper, or the pull request lists what doesn't and why.
- [ ] The new map in `public/data/jasper/` is in the commit, once, at the end.
