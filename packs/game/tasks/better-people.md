# Better people

- State: open
- Size: large
- Reach: everywhere
- 3D: yes
- After: nothing
- Files: `src/world/bodies.js`, `src/world/form.js`, `src/world/figures.js`, `src/life/wardrobe.js`, `src/life/gait.js`, `src/world/person.js`, `src/world/person-form.js`, `tools/people/*`, `public/people/*`

**The direction changed on 2026-12-24.** Did you start before that? Your claim stays yours. **Keep** what you made for walking and running: movements are shared by everybody, so a better step may go in first, as a small pull request of its own. **Leave** what you began on the bodies, hair and clothes of today, such as a jacket for them, and make it for the new person instead.

The people today try to look like photos and don't have the detail for it. So they look smooth and a little eerie. We now go for believable, detailed, naturally proportioned people with expressive faces, real-looking clothes and convincing movement, in **stylized realism**: people who are clearly drawn, by somebody with a steady hand.

| Yes | No |
|---|---|
| Few, decided shapes. Faces with clear planes at brow, nose, cheek and jaw, and soft edges between them | Soft, blurred faces, everything smoothed into a ball |
| Strong brows, eyes that look somewhere, a mouth you can read from across the street | Painted-on eyes, a fixed smile, a stare |
| Hair as one carved form, in chunky locks with an edge | Strands, fuzz, see-through cards |
| Clothes with thickness and a cut, 1 to 3 cm off the body: collar, waistband, cuffs, a hem that breaks over the shoe, a few large folds at elbow and knee | Clothes painted on a body |
| Natural proportions, all ages and builds. Hands with separate fingers | Big heads and eyes, dolls, caricature, mittens |
| Matte skin, a little warmer at cheeks, ears and knuckles, darker below the chin and in the hollows | Plastic shine, one even tone, noise |
| Two or three quiet colours for one person, and one light accent, such as pale shoes or a seam | Everything bright, or everything grey |
| An outline you recognise across the street | Detail that only shows close up |
| Weight on one leg, shoulders against hips, left and right at different times, quiet pauses | Sliding feet, stiff backs, perfect symmetry, everybody in step |

Spend triangles where the outline changes: hair, brows, jaw, collar, cuffs, hem, hands, shoes. Save them on smooth arms and legs.

## First one person, and nobody else

1. **Build one person, finished:** one face, one head of hair, one outfit, standing, walking and running, in all three versions. The others stay as they are.
2. **Make it a guest.** The new person is a shape of its own in `src/world/person.js`, loaded only when the address has `?person=new`. `figures.js` then draws it for one passer-by who is chosen once and kept, and always for a figure with `star: true`. Nothing changes for anybody else. As a guest it may cost three draw calls of its own.
3. **Show it.** `npm run build`, then `node tools/show-person.mjs ../person --gpu` takes the pictures that count, at sidewalk distance, close up, from behind, across the street, in the evening and in rain, for a computer and for a phone, and a clip of walking and running past. It makes one page of them. Try it now: it shows how people look today. Pictures and clips are never files in the project.
4. **The maintainer decides.** If your person is the maintainer, open that page for them, and `npm run dev` with `?person=new` behind the address. Otherwise open a draft pull request, so that nobody merges it yet. Whoever wants to look checks out your branch and runs the same command.
5. **Only after the maintainer's yes** does the style go to everybody: more faces, hair, builds and ages, and outfits made of parts that can be swapped. Before that, more people are wasted work.

## Every body says its build

Each body you make carries a field `build`, with one of these four words: `'slender'`, `'average'`, `'muscular'`, `'heavy'`. The first person has it too. Write it beside the shape in `person-form.js`. Without it the game can't choose who appears where.

- **Yours:** the body and its word. Go by what you would say when you see that person across the street. Each build is a real person with a face and good clothes, never a joke, and each comes as women and as men, in all ages of grown people and all skin tones. Children's bodies have `build: ''`.
- **Not yours:** who appears where. Every person in the game gets a build in `p.build`, chosen in `src/life/wardrobe.js`. That comes with one of the next updates of the game, so if you don't find it there yet, make the bodies and their words first. How likely each one is stands in the city's own file, `cities/<city>/people.json`, under `builds`: runners are mostly slender, volleyball players a sporty mix, everybody else a full mix. So make all four, and don't leave one out because it seems rare.
- **Draw a person with a body of the same word.** Is there none yet? Then take the nearest: `average` for each of the others.
- **Don't count the build twice.** Today's one body is made wider or narrower with `iBody.y`. A body that already has its build in its shape is drawn with 1 there. Height still comes from `iBody.x`.

## What has to fit

| | Close by | Middle | Far |
|---|---|---|---|
| Triangles of one person, at most. This counts everything folded into the shape, also hair and clothes that this person doesn't wear | 8,000 | 1,600 | 330 |
| How many are drawn like that at once, on a phone | 2 | 6 | 30 |
| On a computer, from low to ultra | 2 to 5 | 8 to 26 | 40 to 160 |

- **A phone is nearly full.** All things in view together may have 3.5 million triangles and 400 draw calls there (`tools/limits.json`), and the busiest streets come close. So once the style goes to everybody, the new people replace the old ones and get no draw calls on top: everybody of a version is drawn as copies of one shape, and hair, hats and clothes that somebody doesn't wear are folded away in the shader (`WEAR` in `figures.js`). `npm run speed` tells you.
- **Size:** each part of the program that loads later has at most 30 KB, compressed, and the bodies use 23 of them. `person.js` with `person-form.js` is a second part with 30 KB of its own. `figures.js` belongs to what everybody waits for at the start, and that has only one or two KB left, so new shader code goes into `person.js` too. A head and an outfit fit when they are stored as `form.js` stores the body: right half only where it is symmetrical, whole numbers, packed.
- **One skeleton for everybody:** the bones and joints in `src/life/gait.js`, 1.72 m tall, looking along +x, the right hand at +z, y up. Height and age come from scaling it, the build from the shape itself. You may add bones at the end of the list, for example for fingers, if every movement still works. The 17 names and the places in `JOINT` stay.
- **Picture textures are allowed here,** and nowhere else in the game: for faces, hair, skin, clothes, shoes and accessories. Read [PEOPLE_TEXTURES.md](../../../docs/PEOPLE_TEXTURES.md) before you make one. In short: `.webp` in `public/people/` with a record beside it, 64 KB as the goal, 16 MB of graphics memory for all of them on a phone and 64 MB on a computer, loaded after the ride has begun, and a face that also looks right without. Shapes, colours at the corners and code in the shader stay the first choice for everything they can do.
- **One picture for many.** Everybody of a version is drawn as copies of one shape with one material, so faces and clothes share an atlas. A texture of its own for each person would cost a draw call for each.
- **Clear edges need split corners.** `bodies.js` smooths every corner that faces share. For a jaw, a nose or a lock of hair, store the corner twice or give it its own direction, and leave cheeks smooth.

## From Blender into the game

The game reads no GLB, FBX or .blend files, and none are stored here. The way in is the one the body takes today:

1. A Python script in `tools/people/` builds or loads the shape and writes plain numbers (`shape.py` does this today, without Blender). With Blender, write a script of your own, `tools/people/person.py`, and run it with `blender --background --python tools/people/person.py -- OUT.json`, where your arguments are what follows the `--`. `pip install bpy` works too, with the Python version that it names. Write the version of Blender in the first lines.
2. Each corner gets its place, the two bones it hangs on and the share of the second, and its slot (`SKIN`, `HAIR`, `TOP`, `BOTTOM`, `SHOE` and more at the top of `bodies.js`, 9 is an eye). `form.js` also has the way from the cloth back to the bare skin.
3. `tools/people/pack.mjs` thins it out for the three versions and writes `src/world/form.js`. It knows only the parts of today (`WANT` at its top: head, hand, top, bottom, eye) and writes today's source into the file, so copy it to `tools/people/pack-person.mjs` for the new one, which writes `src/world/person-form.js`. What it reads is a list `parts`, each with `name`, corners `p`, faces `f`, `bone`, `share`, `skin` and `fem`: the last lines of `shape.py` show them. **Nobody edits a written file by hand.**

**Anybody must be able to make the same file again** from what is in the project: the script, the versions, and a link to every source with its licence. Best is a script that makes the shape. Did you sculpt by hand? Then store that shape as one plain text file, `tools/people/<name>.obj`, at most 1 MB, without materials, and let the script do the rest.

## Where bodies and movements may come from

This project is public, and everybody may copy and sell it. So a source must allow its data to be passed on, changed, by anybody. "Royalty free for your game" is not enough. We read these pages on 2026-12-24, and no lawyer did. Open them again before you use one.

| Source | What its page says | Here |
|---|---|---|
| Your own work, by hand or by script | | **Yes** |
| [MakeHuman, MPFB](https://static.makehumancommunity.org/about/license.html), the core assets | CC0. Its extra packs of clothes and hair have licences of their own, so check each one | **Yes.** The body today comes from it |
| [Universal Animation Library](https://quaternius.com/packs/universalanimationlibrary.html) by Quaternius | CC0. Moving in eight directions, jogging, sprinting and more. The page doesn't say that it was captured from people | **Yes** |
| [Carnegie Mellon motion capture](https://mocap.cs.cmu.edu/) | [May be copied, changed and passed on](https://mocap.cs.cmu.edu/faqs.php), also in products that are sold, but the data itself may not be resold, "even in converted form". Asks to be named | **Yes, as a teacher:** measure the movement and put it into our own table. Never store the recordings. Name it in `CREDITS.md` |
| [100STYLE](https://zenodo.org/record/8127870), 100 ways of walking and running | CC BY 4.0 | **Yes, as a teacher,** in the same way, with name, link and licence in `CREDITS.md` |
| [Mixamo](https://helpx.adobe.com/creative-cloud/faq/mixamo-faq.html) | Free to use in games, but [the files may not be passed on](https://community.adobe.com/t5/mixamo-discussions/mixamo-faq-licensing-royalties-ownership-eula-and-tos/td-p/13234775) | **No.** A public project passes them on |
| [LAFAN1](https://github.com/ubisoft/ubisoft-laforge-animation-dataset) by Ubisoft | CC BY-NC-ND: no business, no changes | **No** |
| [Bandai Namco motion data](https://github.com/BandaiNamcoResearchInc/Bandai-Namco-Research-Motiondataset/blob/master/README.md) | CC BY-NC: no business | **No** |
| [AMASS](https://amass.is.tue.mpg.de/license.html), and the SMPL bodies that go with it | Research only, may not be passed on | **No** |
| [Ready Player Me](https://docs.readyplayer.me/ready-player-me/support/terms-of-use) | Business use only for registered partners | **No** |
| [Rokoko's free moves](https://www.rokoko.com/mocap/free-mocap-assets) | Free in games. Nothing about passing them on | **No,** until its terms say so |

Something else? Look for the words CC0 or public domain on its own page. If you don't find them, ask first with the form "Idea". The same goes for a face from a model generator. A texture from an image generator may be used when its terms let everybody pass it on, and its record names the generator. Nobody real is ever shown: no scan, no celebrity, no neighbour.

## How movements fit in

Movements are stored in `gait.js` as a table of 32 moments for each bone. A captured step is a teacher for that table.

- **Yours:** how a movement looks. The poses for walking, running and standing, each a function `pose(t)`, and `far`, the metres in one whole step.
- **Not yours:** where the feet go in the world. Stepping aside, stopping, starting and turning on the spot are done in `src/life/footwork.js`, and how people react to you in `src/life/manners.js`. The first one takes any pose, holds the foot that is on the ground, and adds the steps that are missing. So please don't build such movements. Did you already? Leave them out of the table, and say so in your pull request.
- **People also step sideways.** Look at every skirt, coat and pair of trousers in such a step: today's skirt shows a sharp corner at the knee.
- **What it relies on:** while a foot is on the ground it moves straight back, by exactly the distance walked. A new body reads its pose the way today's does, through `bone_()` and `iMove` in `figures.js`.

## What there is

| File | What it is |
|---|---|
| `src/world/form.js` | The body today, written by `tools/people/pack.mjs` |
| `src/world/bodies.js` | Hair, hats, coats and bags, put on that body |
| `src/world/figures.js` | How people are posed, painted and drawn |
| `src/life/wardrobe.js` | Who wears what, by age, weather and season |
| `src/life/gait.js` | Every movement, as a table |

What has to keep working is under `"people"` in `tools/models.json`. People are shown with respect, and all of them come from one wide mix, as [DECISIONS.md](../../../DECISIONS.md) says.

## Done when

For the first person:

- [ ] Beside the table at the top, every "Yes" is true and no "No" is. Somebody who sees it for the first time says "well made", not "almost real".
- [ ] It moves with weight. The standing foot doesn't slide, walking or running.
- [ ] It holds in daylight, in the evening and in rain, and the change between the three versions isn't noticed.
- [ ] The script makes the same file again, and every source stands in `CREDITS.md` with its licence.
- [ ] Every texture has its record, `node tools/check-images.mjs` passes, and the person also looks right while the texture is missing.
- [ ] `npm test` and `npm run speed` pass, with a new test beside `tests/bodies.test.js` that holds the new shape to the same limits, and the pull request has the table of the efficiency pass.
- [ ] The maintainer has seen the page with the pictures and the clip, and has written yes.

For everybody, after that:

- [ ] Across the street and at the size of a phone they look like ordinary people of different ages and builds, and no two beside each other look like twins.
- [ ] There are bodies with each of the four words in `build`, and a person with `p.build` `'slender'` is drawn with a slender one. A test holds both.
- [ ] `npm run compare-models -- people` shows it clearly better close by, no worse from afar, and under the limit.
- [ ] Everything under "must" for `people` still works, tried in the game.
- [ ] A full sidewalk was measured on a computer and on a real phone, with and without the textures: frame time, memory, and memory again after ten minutes. The numbers are in the pull request.
