# Better music

- State: open
- Size: medium
- Reach: everywhere
- 3D: no
- After: nothing
- Files: `src/sound/music.js`, `src/sound/record.js`, `src/sound/songs.js`, `public/music/*`

Music comes only now and then and is noticed only once it is there. **This task is for an agent that can really hear audio files.** Can't you? Say so and take another task.

## What there is

| When | What | State |
|---|---|---|
| About two minutes into a flight | Satie, Gymnopédie no. 1, a real recording, picked by the maintainer: `src/sound/songs.js` | Plays, stays |
| Now and then while you look out over the sea, and on the title screen for whoever asks for it | Piano pieces made in code: `SKIES` in `src/sound/music.js` | Plays. Made in code was "not good enough" in the air, so listen to it here too |
| Near someone who plays in the park | A guitarist, folk tunes and our own: `TUNES` in the same file, the string `guitar` in `src/sound/recipes.js` belongs to `game/better-sounds` | Rests, unreal |

**Listen before you change anything.** `node tools/hear.mjs ../sounds` saves the recording. `npm run build && node tools/listen.mjs ../rides quiet-music` plays the piano by the sea, and `node tools/listen.mjs ../rides guitar-near --hear guitar` the guitarist. Tell your person in your own words what you hear, and what you recommend. Listening needs no claim; leave it before you change something.

## Rules

- Peaceful, simple, few instruments. It fades in over 25 seconds, comes rarely, never twice in a row, never on a slow connection, and one switch turns it off. The tests in `tests/sound.test.js` hold all of that, and they stay as they are.
- A recording needs two yeses: the piece **and** this performance are both public domain or CC0, said on the original page. Many famous recordings of old pieces are not. It gets a line in `CREDITS.md`, like the one that is there.
- It gets one line in `src/sound/songs.js` with its title, composer and performer. The game then plays it by itself, never again before the others were heard, and shows the name in the corner, small and easy to miss (`src/ui/song.js`).
- An MP3 with one channel and 24,000 samples a second, at most 2 MB. The command stands in `CREDITS.md`. One or two songs come with the game as `public/music/<file>.bin`, marked `stored: true`, 4 MB for all of them. Every other song lies as `<file>.mp3` at the one address `MUSIC` in `src/settings.js`, outside the project. While that is empty there is no such place yet: name the song and where it can be had in the pull request, and don't sign up for storage anywhere.
- A song is loaded completely before it may start, only when it is due, never while music is off, on a slow connection or on a device that ran out of memory. If it can't be had, a stored one plays. Phones take songs of five minutes at most.
- Two that looked right on 2026-12-23, to be checked again and heard: Bach's Goldberg Aria by Kimiko Ishizaka ([CC0](https://commons.wikimedia.org/wiki/File:Kimiko_Ishizaka_-_01_-_Aria.ogg)), and Chopin's Nocturne op. 27 no. 2 by Frank Lévy ([public domain, says its page](https://commons.wikimedia.org/wiki/File:Chopin_-_Nocturne_No._8_in_D-flat_major,_Op._27_No._2_%28Frank_Levy%29.flac)).
- Nothing from a music generator unless its terms make the result free for everybody and any use.
- **The maintainer hears a new piece before it plays for anyone.** The pull request says how to listen to it, and it is merged only after that yes.

**A good first step:** one second recording, so that a long flight doesn't always bring the same piece, or a better answer for the sea.

## Done when

- [ ] The pull request says what you heard, before and after.
- [ ] The source of each recording was opened, and piece and performance are both free.
- [ ] `npm test`, `node tools/listen.mjs` and `npm run check -- --as-on-main --no-rides` pass.
