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
6. Repair what the robot's rides find: `node tools/world-checks.mjs <job> jasper`, each a minute or less. In the first, smaller map of 25 December 2026 (2.4 by 2.8 km) these were above their limit, which stays as it is:

| Job | What it found | Limit |
|---|---|---|
| `ground` | 1038 steep places, 776 banks, 772 bends, 71 cracks, 63 boughs, 53 seams, 2 inside a house, 2 afloat | 83, 21, 90, 13, 30, 26, 0, 0 |
| `bent` | 9186 m² of paving steeper than 1 in 3 | 2877 m² |
| `paths` | 31,734 places where grass stands on paving or a lawn stays bare, some of them around -1550, -780 | 426 |
| `overlap` | 61 places where two surfaces lie in one | 9 |
| `roam`, `roads` | 15 steps on 83 km, 1 rough place on 38 km of street | 7, 0 |
| `humps` | 4 humps along paths by the water, up to 3.2 m at -1241, -136 | 1 |
| `shore` | 7.1% of the paths lean sideways by more than 8 in 100 | 3% |
| `inside`, `standing` | 1 tree through a raised road, 2 things in the water or in the air | 0, 0 |

Most limits are Vancouver's, made smaller for the size of the map (`tools/limits.mjs`), so some places may turn out to be right in a mountain town: say so with a source, don't change the limit.

**Good place to stop:** after step 1, and again after step 4.

## Done when

- [ ] 95% of the ground lies within 1 m of the scan, and the rest is explained.
- [ ] You can ride from the station to the lodge and to Old Fort Point without a gap, a step or a wall in the road.
- [ ] `python pipeline/check_place.py jasper` finds nothing wrong, and `python tools/check_shapes.py jasper` finds nothing in the ground.
- [ ] `npm run check -- --no-rides` passes for Jasper, or the pull request lists what doesn't and why.
- [ ] The new map in `public/data/jasper/` is in the commit, once, at the end.
