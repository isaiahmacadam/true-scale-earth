# Vancouver pedestrians and runners

This is a desktop WebGL integration of Microsoft's Rocketbox characters. See CREDITS.md and sources.json for the MIT notice, source revision and individual files.

## See the change

Run `npm ci` and `npm run dev`. Start a Vancouver ride in a desktop browser with people enabled. Every build shows the new cast. To compare the original crowd, append `?person=old` or build with `VITE_PEOPLE=old`. The existing `?person=new` single-person experiment still runs on its own.

There are 70 people and 181 outfits, including 24 looks on seven runners. The others comprise 48 street, 18 office, 24 outerwear and seven work looks, 14 of four children, 20 in swimwear, eight with a safety vest, three of police and 15 with grey hair for older people. Six of the swimmers are a body and a head of two people (join.mjs). Vests and one-piece swimsuits are painted by where a dot of the picture lies on the body (`where` in paint.mjs). Keys 116–120 have ordinary clothing.

## What changes

- The simulation still decides who spawns, their build, route, speed and run club membership. Figures switches everybody after play begins. The first eligible frame assigns an identity and outfit, using the weather at that time. A woman is drawn as a woman and a man as a man (`woman` in catalog.json), because heights differ. A runner whose build is missing gets another build. Repeated faces and colours are penalized among visible neighbours with the same build, less so for whoever is common. The choice persists while the actor exists. Each identity gets a single weighted draw even when several outfits fit. Warm layers and jackets get more weight on cold or rainy days. How often each person is out belongs to the city: `outfits` in its people.json, with defaults in `person-harbour.js`. Whoever has less than a quarter of the largest weight is rare and is let through exactly as often as their share says. Otherwise a crowd shows them far too often, because the penalty for repeats gives everybody a turn. After adding people, count a few thousand passers-by (the test "rare clothes stay rare" shows how).
- Keep the original figures for touch, recovery, other cities, unsupported renderers, missing data and whatever is farther away than 70 m. There they get the colours and the cut of the outfit they stand in for (tones.mjs). `wears` in `person-harbour.js` says which outfits belong to whom: children, police, cleaners and outreach workers, and swimmers have their own. The children are modelled at about eleven, so smaller ones get a larger head for their height. Heavy and muscular adults are average ones made broader bone by bone in `person-motion.js`. Older ones have outfits of their own with grey hair, or a face that looks older as it is. More than three slender runners together will repeat a face.
- Whatever `src/life/gait.js` has a movement for works for the new people too: `src/world/person-table.js` reads its 17 bones for the 35 joints. Sitting, a picnic or volleyball come from there altogether. Walking and standing stay captured movements, and only the arm that holds a phone, a cup, an umbrella or a bag comes from the table. Hands are bent to where the table has them, so they meet the ball or the guitar the game puts there. `src/world/person-things.js` has the things. They lie in the same shared buffer and cost no drawing order. `tests/person-table.test.js` checks all movements for all people.
- The new performer uses 35 joints and up to four weights per vertex. The original 17-joint gait table is unchanged. Movement follows actual travel, scaled by stature. `src/world/person-rig.js` recovers the joints from the motion files and finds when each foot stands. `src/world/person-motion.js` changes speed the way people do: longer strides first, a slightly quicker rhythm, and a run above 2 m/s. A captured walk is never simply played faster. `src/life/steps.js` decides where the feet go, so stepping aside, turning, starting and stopping are real steps, and the legs are bent to match up to 46 m away. Club members have a second clip for walking, and everybody else borrows the run of a slender runner of the same sex. `tests/person-steps.test.js` measures sliding, rhythm and jolts for everyone in the catalog. Idle and blink timing are offset per actor. These are body animations with eyelid motion, without speech or independent eye tracking.
- The batch shares one material, one matrix texture and one 16-layer 512 px sRGB texture array. The latter takes 21.33 MiB including mipmaps. At most three mesh or motion requests and one picture decode run concurrently. The renderer copies decoded bitmaps directly into GPU layers. A shared geometry buffer of 1.6 MB serves the closest actors first: five in the near version, eleven more in the middle one and 48 far away. Everybody keeps their place in it while they are drawn. When it fills, more distant actors use lower detail or the original figures. Inactive files are evicted when the decoded cache exceeds 5 MB. The original figures remain available during streaming. The batch adds a visible draw and can also cast shadows.
- Near uses up to 5,350 triangles within 11 m. Middle uses at most 1,420 within 33 m. Far uses at most 310 with sampled vertex colours to 70 m. Graphics settings, projected size, texture pressure and available slots can force a coarser level. Beyond that distance the original figures take over. Check changes of detail on approach and in a dense group.

## Rebuild the runtime files

The shipped files work without conversion. For new artwork use an empty temporary directory outside the checkout. Copy this folder there. Use Node 26, Python 3, Blender 4.5.3 and ImageMagick 7. The two npm packages below are for conversion only. Do not add them to the game's dependencies.

```sh
npm install --no-save three@0.188.0 meshoptimizer@1.3.0
python3 fetch.py
blender --background --factory-startup --python-exit-code 1 --python sample.py
python3 cast.py
node join.mjs
node make.mjs
node paint.mjs
node far.mjs
node compact.mjs Vancouver compact
```

fetch.py retrieves the pinned Microsoft files and checks their sizes and Git blob IDs. sample.py caches each import as JSON, so start clean when changing the importer. cast.py selects models, actions and palettes from plan.csv. The row numbers there are planning references. Generated looks.json is authoritative for outfit numbers. make.mjs, paint.mjs and far.mjs take names of identities to do only those, compact.mjs after its two folders. join.mjs puts a head on another body. make.mjs prepares full-weight poses and three levels, paint.mjs packs the colour atlases and far.mjs samples distant colours. compact.mjs reads the intermediate glTF, looks.json and Blender samples.

A host that takes few files gets the cast in three packs (tools/text-data.mjs).

Older people have outfits of their own, made from finished pictures: `node tools/people/harbour/retouch.mjs` paints their hair grey strand by strand, adds records, credits and the colours for far away (table GREY), gives six swimmers the hair back that the painting of their swimsuits took, and mends a hole in a jacket. Run it with a folder behind it to look at the pictures first, and run it again whenever one of the pictures it starts from changes.

Then copy the results into the project and run `node tools/people/harbour/tones.mjs` there: it adds to the catalog what each outfit looks like from far away.

Two more steps make the shapes that are shown. Both take names of people to do only those, and both need `npm install --no-save meshoptimizer@1.3.0`:

1. `node tools/people/harbour/near.mjs` mends the near shape: corners of the skin beside the lips that were shaded like the inside of the mouth, and loose strands of hair that only blur into blocks.
2. `node tools/people/harbour/levels.mjs` makes the middle and the far shape from the near one. The middle shape is made in one go for the whole person, so that no gap opens between hair, scalp and collar. Only the face is made again with more care: there no corner may take a part of the picture that belongs elsewhere. What touches the ground, a seat or a backrest stays where it is in the near shape, because the game measures it there (`touching()`), and where an edge pulled back leaves a hole or lets the darker layer below show, what covered it is held and the shape made again (`closed()`). The same is done for an opening to look right through, beside a strand of hair or between collar and neck, for whoever had one (`openings()` in `look.mjs`, the names in `SHUT`). There the far shape is also made with five shares of its triangles for the head, and the one that is closed without coarser arms and legs is kept. Hair that is there twice, once for each side, is taken once (`once()`), because the game draws both sides anyway; where that opens cracks, twice. It tries four sizes for each person, draws the face with `look.mjs` from the front and the side and the whole head from all around, and keeps what looks most like the near shape. Look at everybody afterwards, also from behind: three needed another size (table PICK). `tests/person-faces.test.js` measures the result for everybody.

Last comes `python tools/people/squeeze.py`: it packs bodies and movements a quarter smaller with the same content, and leaves alone what is packed already. Compare compact/ with public/characters/ and Vancouver/people/*.webp with public/people/van-*.webp. For a new source, update sources.json, plan.csv, cast.py, the texture records, CREDITS.md and any outfit-specific colour masks. Review the weather weights in person-harbour.js if changing clothing. Keep the original copyright line in public/licences.txt. Make sure every character has a build and the same identity across levels.

### Rebuild Bay separately

Use another empty directory with the same tools and source files. After `sample.py`, run these commands instead of starting with `cast.py`.

```sh
node bay.mjs
node make.mjs
node far.mjs
node compact.mjs Vancouver compact
```

In the project, run `python tools/people/squeeze.py /path/to/compact` on that single-person output. Compare the four packed `bay-*.bin` files and `Vancouver/people/van-18[01].webp` with the shipped files. Merge just Bay's entry into the full catalog and run `node tools/people/harbour/tones.mjs` to add the distant colours and backpack. The optional vertex locks in make.mjs protect face and hand details only in the near mesh.

## Checks before release

Run `node --test tests/person-steps.test.js tests/person-faces.test.js tests/person-harbour.test.js tests/person-table.test.js tests/person.test.js tests/people.test.js tests/events.test.js`, `node tools/check-images.mjs`, `npm test`, `npm run build`, `npm run check -- --as-on-main` and `npm run speed`. Compare a full sidewalk with the same route and settings on the base revision. Test missing files, wet weather, idle transitions and run club pace changes. Keep textures off touch devices pending ten-minute device memory and frame-time measurements. WebGPU needs its own compatible shader implementation.
