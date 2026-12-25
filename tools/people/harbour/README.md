# Vancouver pedestrians and runners

This is a desktop WebGL integration of Microsoft's Rocketbox characters. See CREDITS.md and sources.json for the MIT notice, source revision and individual files. Toronto Simulator supplied no code, art or animations.

## See the change

Run `npm ci` and `npm run dev`. Start a Vancouver ride in a desktop browser with people enabled. Every build shows the new cast. To compare the original crowd, append `?person=old` or build with `VITE_PEOPLE=old`. The existing `?person=new` single-person experiment still runs on its own.

There are 55 people and 120 outfits, including 24 looks on seven runners. The others comprise 48 street, 18 office, 22 outerwear and eight work looks. Keys 116–120 have ordinary clothing. Their five fictional circumstances are authoring notes only. The game does not infer housing status or assign people to neighbourhoods from appearance.

## What changes

- The simulation still decides who spawns, their build, route, speed and run club membership. Figures switches eligible adults after play begins. The first eligible frame assigns an identity and outfit, using the weather at that time. A woman is drawn as a woman and a man as a man (`woman` in catalog.json), because heights differ. A runner whose build is missing gets another build. Repeated faces and colours are penalized among visible neighbours with the same build. The choice persists while the actor exists. Each identity gets a single weighted draw even when several outfits fit. Warm layers and jackets get more weight on cold or rainy days. Weights are art direction, not a population survey. The model library has no verified per-character ethnicity field.
- Keep the original figures for touch, recovery, other cities, unsupported renderers, missing data, children, elders, unmatched builds, props and special interactions such as sitting. The new meshes cover three builds. Heavy adults still use the existing renderer. A transition to a special action can change the visible model. More than three slender runners together will repeat a face.
- The new performer uses 35 joints and up to four weights per vertex. The original 17-joint gait table is unchanged. Movement follows actual travel, scaled by stature. `src/world/person-rig.js` recovers the joints from the motion files and finds when each foot stands. `src/world/person-motion.js` changes speed the way people do: longer strides first, a slightly quicker rhythm, and a run above 2 m/s. A captured walk is never simply played faster. `src/life/steps.js` decides where the feet go, so stepping aside, turning, starting and stopping are real steps, and the legs are bent to match up to 46 m away. Club members have a second clip for walking, and everybody else borrows the run of a slender runner of the same sex. `tests/person-steps.test.js` measures sliding, rhythm and jolts for all 55 people. Idle and blink timing are offset per actor. These are body animations with eyelid motion, without speech or independent eye tracking.
- The batch shares one material, one matrix texture and one 16-layer 512 px sRGB texture array. The latter takes 21.33 MiB including mipmaps. At most three mesh or motion requests and one picture decode run concurrently. The renderer copies decoded bitmaps directly into GPU layers. A 748,400-byte shared geometry buffer serves the closest actors first. When it fills, more distant actors use lower detail or the original figures. Inactive files are evicted when the decoded cache exceeds 5 MB. The original figures remain available during streaming. The batch adds a visible draw and can also cast shadows.
- Near uses up to 5,350 triangles within 11 m. Middle uses at most 1,420 within 33 m. Far uses at most 310 with sampled vertex colours to 70 m. Graphics settings, projected size, texture pressure and available slots can force a coarser level. Beyond that distance the original figures take over. Check changes of detail on approach and in a dense group.

## Rebuild the runtime files

The shipped files work without conversion. For new artwork use an empty temporary directory outside the checkout. Copy this folder there. Use Node 26, Python 3, Blender 4.5.3 and ImageMagick 7. The two npm packages below are for conversion only. Do not add them to the game's dependencies.

```sh
npm install --no-save three@0.188.0 meshoptimizer@1.3.0
python3 fetch.py
blender --background --factory-startup --python-exit-code 1 --python sample.py
python3 cast.py
node make.mjs
node paint.mjs
node far.mjs
node compact.mjs Vancouver compact
```

fetch.py retrieves the pinned Microsoft files and checks their sizes and Git blob IDs. sample.py caches each import as JSON, so start clean when changing the importer. cast.py selects models, actions and palettes from plan.csv. The row numbers there are planning references. Generated looks.json is authoritative for outfit numbers. make.mjs prepares full-weight poses and three levels, paint.mjs packs the colour atlases and far.mjs samples distant colours. compact.mjs reads the intermediate glTF, looks.json and Blender samples.

A host that takes few files gets the cast in three packs (tools/text-data.mjs).

Compare compact/ with public/characters/ and Vancouver/people/*.webp with public/people/van-*.webp. For a new source, update sources.json, plan.csv, cast.py, the texture records, CREDITS.md and any outfit-specific colour masks. Review the weather weights in person-harbour.js if changing clothing. Keep the original copyright line in public/licences.txt. Make sure every character has a build and the same identity across levels.

## Checks before release

Run `node --test tests/person-steps.test.js tests/person-harbour.test.js tests/person.test.js tests/people.test.js tests/events.test.js`, `node tools/check-images.mjs`, `npm test`, `npm run build`, `npm run check -- --as-on-main` and `npm run speed`. Compare a full sidewalk with the same route and settings on the base revision. Test missing files, wet weather, idle transitions and run club pace changes. Keep textures off touch devices pending ten-minute device memory and frame-time measurements. WebGPU needs its own compatible shader implementation.
