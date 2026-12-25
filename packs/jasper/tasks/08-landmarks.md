# Landmarks as plain shapes

- State: ours
- Size: large
- Reach: area
- 3D: yes
- After: 01-ground
- Files: `cities/jasper/landmarks.json`, `cities/jasper/models/*`

The buildings and things that a local names at once: the Information Centre, the station, the library and old fire hall, the churches, the lodge, the steam locomotive and the bear and totem figures in town. Look up what really stands there today before you choose.

First the shape, exact to 0.3 m from the scan: walls, roofs, chimneys, porches, in the right colours. `templates/landmark.js` is where you begin, and `docs/PATTERNS.md` says how. Use the materials that the game has. No new shaders, no fine detail yet.

One landmark after the other, each finished. **Good place to stop:** after any one.

Works of art, and above all Indigenous ones: name the artist and the nation, show the work as it stands today, and leave it out if the owners ask for that.

## Done when

- [ ] Five landmarks stand, and `check_shapes.py` finds nothing unexplained in them.
- [ ] Each names its sources, its date and what is a guess.
- [ ] `npm run speed` stays within its limits.
