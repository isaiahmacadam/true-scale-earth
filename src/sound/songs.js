// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Every song the game can play in the background, one line each. To add, swap or drop one, change its line here and in CREDITS.md.
//
// file     its name without an ending, small letters and hyphens
// stored   true for the one or two that come with the game, as public/music/<file>.bin. They also step in when another can't be had.
//          All others lie at the address MUSIC in src/settings.js, as <file>.mp3. While that is empty they are left out.
// minutes  how long it lasts, rounded up: a phone takes only the short ones, see LONGEST in record.js
// title, by, played    what the corner of the screen says when it comes on. `played` may be left out
//
// All are MP3 files with one channel and 24,000 samples a second. The piece and the recording must both be free for everybody.
export const SONGS = [
  { file: 'gymnopedie-1', stored: true, minutes: 4, title: 'Gymnopédie no. 1', by: 'Erik Satie', played: 'Robin Alciatore' },
];
