# Better sounds

- State: open
- Size: large
- Reach: everywhere
- 3D: no
- After: nothing
- Files: `src/sound/mixer.js`, `src/sound/recipes.js`, `src/sound/kitchen.js`, `src/sound/around.js`, `src/play/sound.js`, `cities/vancouver/models/city-sounds.js`, `cities/vancouver/listen.json`, `src/world/sealife.js`, `src/world/fireshow.js`, `cities/vancouver/rooms/wrong-name-coffee.js`, `public/sounds/*`

The city is quiet, and nearly half of its sounds are switched off, because they were made without ears: someone wrote them as arithmetic and measured them, and nobody listened before a player did. **This task is for an agent that can really hear audio files.** Can't you? Say so and take another task. Never describe a sound that you didn't hear.

## How it should feel

Natural, quiet and peaceful, like a calm day by the water. The first player said what was wrong: "constant rustling" and "playful boing boing boing".

- Quiet is the normal state. Nothing goes on without a break while you stand still.
- Nothing playful, springy or made-up. A tone that slides in pitch is what gave the bad ones away.
- A few sounds that are right are worth more than many. If a sound can't be made real, leave it out and say so.
- Nobody hears crime, fear or pain.

## Listen first

| Command | What you get |
|---|---|
| `node tools/hear.mjs ../sounds` | Every sound as a WAV file, also the resting ones, and a page with play buttons, before and after your change. Takes ten seconds. Names behind it take only those, on a page `some.html`. Four things are not files and are heard only in a scene or in the game: the guitarist (`guitar-near --hear guitar`), your own motor and the wind of riding (`street-ride`, `scooter`), and the thump `land` |
| `npm run build && node tools/listen.mjs ../rides live-park --hear crow,dog` | A scene in the city as you would hear it, with resting sounds woken up. It prints which ones came: birds and dogs come by chance, so run it again if yours didn't come. The scenes are in `cities/vancouver/listen.json`. Needs Chrome |
| `npm run dev`, then `?hear=crow,song` or `?hear=all` behind the address | The same in the game itself |

Did your person name some sounds? Then listen to those first, and answer with them. Otherwise listen to **every** sound before you change one, and before you read how it is made. Write down in a table what you heard in your own words, whether someone who knows the place would take it for real, and what you suggest: keep, repair, replace or leave out. Show your person that table and recommend where to start. Listening needs no claim. Ask for the note on GitHub in that same message, before you change the first sound, and not again later.

## What there is

| File | What it is |
|---|---|
| `src/sound/recipes.js` | The sounds, each a few lines of arithmetic. The top explains every word |
| `src/sound/kitchen.js` | The toolbox they are made with: noise, filters, tones, grains |
| `src/sound/mixer.js` | The one mix: distance, direction, walls in between, volume. `RESTING` is the list of what is switched off |
| `src/sound/around.js` | Which sounds a place has, and when |
| `src/play/sound.js` | Tyres, engine, wind, steps, the vehicles near you |
| `cities/vancouver/models/city-sounds.js` | What only Vancouver has: the Nine O'Clock Gun, the noon horns, ship horns, crossing signals |

Three more places make sounds of their own. Change only the lines of the sound there: `BLOW` in `src/world/sealife.js`, the fireworks in `src/world/fireshow.js`, and `SOUNDS` in `cities/vancouver/rooms/wrong-name-coffee.js`. Music is its own task, `game/better-music`.

## What rests, and why

| Sounds | Why |
|---|---|
| Wind in leaves and needles, breeze, hum of the city, water at the wall, surf far out | Never stopped. If they come back, then as something that swells and goes away again |
| Gulls, crow, songbirds, dogs | Slid up and down in pitch, unreal |
| Every footstep, and the thump after a jump | "Still terrible", said the player about the steps made in code |
| Drip, creaking dock, ting of a mast, ball, shop bell, crossing signals | Springy or toylike |
| Wheels of the bike and scooter on cobblestone, brick and boards (`tyre-stone`, `tyre-boards`), the ticking while coasting and the hum of the motor (`freewheel`, `motor`) | "Really bad", said the player. Asphalt and smooth paths are a real recording now (`src/sound/wheels.js`), grass and gravel have been approved. A good CC0 recording of a bike on cobblestone is still missing |
| Crowd, café, bar, the guitarist, reversing truck, train over leaves | Switched off with the rest, not heard again since |
| `gull-flap`, `gull-snatch`, `gull-gulp`, `gull-brag`, `gull-shoo`, `gull-feet` | Not made yet. Playing as a gull asks for them: a soft wing beat close to the ear (0.3 s), a peck with a rustle of paper (0.3 s), a small funny swallow (0.4 s), a proud laughing call (2 s), a swish of a jacket (0.5 s), two soft pats of webbed feet (0.15 s) |

Playing today without anybody having listened: the breath of an orca (`orca-breath`). Judge the others that play just as strictly.

Still without any sound: crows flying home together on a winter evening, a robin in spring, the wings of pigeons that fly up, geese and ducks.

## Rules

- **A sound that rests goes on resting in your pull request,** also when you made it new. It is woken up, by taking its name out of `RESTING`, only after the maintainer has heard it and written yes. Some that rest are asked for by nothing any more, such as `lap` and `leaves`: search `src/` for the name, and write when and where the sound plays, or it stays silent. A sound that plays today may be improved in place: the maintainer hears both versions before merging.
- **Your person listens before you send anything in.** Make a page with only the sounds you touched, for example `node tools/hear.mjs ../sounds "leaves=Wind in the leaves, when you stand under a tree"`. The words behind the `=` stand on the page. Open `some.html` for them. The thump of landing is no file today (`land` in `src/play/sound.js`): make it a sound in `src/sound/recipes.js` like the others, and it appears on the page too. Until then it is heard only in the game, with `?hear=land` and a jump. Then ask as in [A clear question](../../../AGENTS.md#a-clear-question), with "leave them off for now" first. That also holds when your person is the maintainer: a click without having listened wakes no sound.
- **Made in code is the rule today.** Recorded are the music in the air and the wheels of the bike ([DECISIONS.md](../../../DECISIONS.md)). This task may ask for an exception: where a real recording is clearly better, offer it beside the one made in code, in a pull request of its own. The maintainer picks by ear, and the decision changes only with that yes.
- **A recording must be free for everybody and for any use: public domain or CC0,** said on the original page itself, not only in a collection. Not "non-commercial", not "credit needed", nothing from films, games, videos or streams, and nothing from a sound generator unless its terms say the same. It gets a line in `CREDITS.md`: the file, who recorded it, the link, the words "public domain" or "CC0", the date, and the command that made it smaller.
- Real recordings that a collection lists as CC0, to be checked on their own page and heard: [quiet harbour water](https://freesound.org/people/Falcet/sounds/439365/), [a crow](https://freesound.org/people/UncleSigmund/sounds/138344/), [steps on a street](https://freesound.org/people/hintringer/sounds/249913/), [steps on gravel](https://freesound.org/people/Ryding/sounds/94344/).
- **The project takes a sound file only as `public/sounds/<name>.bin`:** an MP3 with one channel and no names or places inside, at most 60 KB, and 1 MB for all of them. `ffmpeg -i in.wav -ac 1 -ar 24000 -map_metadata -1 -b:a 48k -f mp3 public/sounds/crow-1.bin`. `npm run check` refuses every other sound file. The game must load it only when it is needed, as `src/sound/record.js` does, and stay quiet when it doesn't come.
- WAV files, clips and the page stay on your computer.
- No new audio library, no audio nodes outside the mix.

**A good first step is one family, finished,** in the order players meet them: footsteps, water and waves, gulls and crows, tyres and wind, the street. Then stop, or go on with the next one.

## Done when

- [ ] The pull request has the table of what you heard, before and after, for the sounds you touched.
- [ ] Each of them was heard alone and in its scene, near and far, on a computer and in the scenes that begin with `phone-`.
- [ ] Nothing goes on without a break while you stand still: `node tools/listen.mjs` passes, with your sounds in `--hear`.
- [ ] New and reworked sounds that rested still stand in `RESTING`, or the maintainer has heard them and written which ones may play.
- [ ] The pull request says in one line per sound what it is, when it plays, whether it is on or off, and how to hear it.
- [ ] `npm test` and `npm run check -- --as-on-main --no-rides` pass.
