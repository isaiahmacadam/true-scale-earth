# Join the pack to the big map

- State: wait
- Size: large
- Reach: area
- 3D: yes
- After: 01-facts-north, 02-facts-south, 03-looks-north, 04-looks-south, 05-grandview-park, 06-britannia, 07-station-and-cut, 08-brick-corner, 09-shops-north, 10-street, 11-shops-south, 12-local-look
- Files: `cities/vancouver/city.json`, `cities/vancouver/lidar_tiles.txt`, `cities/vancouver/landmarks.json`, `cities/vancouver/paving.json`, `cities/vancouver/shops.json`, `cities/vancouver/exceptions.json`, `public/data/vancouver/*`, `public/places.json`, `packs/regions/lower-mainland.json`

Only the city's maintainer does this, once the ground between downtown and Clark Drive is finished. The steps are under [How a pack joins the map](../../../../docs/BUILD_A_CITY.md#how-a-pack-joins-the-map).

## Done when

- [ ] All five steps are done and all checks pass.
- [ ] Everybody who worked on the pack is named in `public/places.json` and `CREDITS.md`, unless they prefer not to be.
