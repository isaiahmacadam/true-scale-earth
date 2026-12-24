// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Music made in code: someone with a guitar in the park, and quiet music now and then while you fly or take in the view.
// The tunes are our own, or folk tunes far older than any copyright, and nobody else's arrangement. In the air there is one real
// recording instead, which everybody may use: see record.js and CREDITS.md.
//
//   const m = sound.musician({ x, y, z })                a guitarist; can be called before the player has tapped
//   m.set(x, y, z)  m.stop()                             if they move, and when they leave
//   m.playing, m.plucks                                  false between two tunes; how many notes so far, to move a hand by
//
// A tune is a list of parts. `chords` has one entry per bar, or two with a space between them. `line` is the melody, note:beats,
// and "-" is a rest. `pickup` is how many beats of the line come before the first bar.
import { dice } from './kitchen.js';

const CHORDS = {
  C: [48, 52, 55, 60, 64], C7: [48, 55, 58, 64], Cmaj7: [48, 55, 59, 64], Cadd9: [48, 55, 62, 64], D: [50, 57, 62, 66], Dm7: [50, 57, 60, 65], E: [40, 47, 52, 56], Em: [40, 47, 52, 55], Em7: [40, 50, 55, 59], F: [41, 48, 53, 57], Fmaj7: [41, 57, 60, 64], G: [43, 50, 55, 59], G7: [43, 53, 55, 59], Am: [45, 52, 57, 60], Am7: [45, 55, 60, 64],
  Bbmaj7: [46, 57, 62, 65], Dmaj9: [50, 57, 64, 66], Bm7: [47, 57, 62, 66], Gmaj7: [43, 54, 59, 62], A: [45, 52, 57, 61], 'F#m7': [42, 52, 57, 61], Asus: [45, 52, 57, 62],
};
export const TUNES = {
  // English, 16th century
  greensleeves: { beats: 6, bpm: 158, form: 'ABA', pickup: 1, A: { chords: 'Am|G Em|Am F|E|Am|G Em|Am E|Am', line: 'A4:1 C5:2 D5:1 E5:1.5 F5:.5 E5:1 D5:2 B4:1 G4:1.5 A4:.5 B4:1 C5:2 A4:1 A4:1.5 G#4:.5 A4:1 B4:2 G#4:1 E4:2 A4:1 C5:2 D5:1 E5:1.5 F5:.5 E5:1 D5:2 B4:1 G4:1.5 A4:.5 B4:1 C5:1.5 B4:.5 A4:1 G#4:1.5 F#4:.5 G#4:1 A4:3 A4:2' }, B: { pickup: 0, chords: 'C|G Em|Am F|E|C|G Em|Am E|Am', line: 'G5:3 G5:1.5 F#5:.5 E5:1 D5:2 B4:1 G4:1.5 A4:.5 B4:1 C5:2 A4:1 A4:1.5 G#4:.5 A4:1 B4:2 G#4:1 E4:3 G5:3 G5:1.5 F#5:.5 E5:1 D5:2 B4:1 G4:1.5 A4:.5 B4:1 C5:1.5 B4:.5 A4:1 G#4:1.5 F#4:.5 G#4:1 A4:5' } },
  // Red River Valley, a folk song of the prairies, sung before 1900
  prairie: { beats: 4, bpm: 138, form: 'AAA', pickup: 2, A: { chords: 'C|C|F|C|C|C|G|G7|C|C7|F|F|G|G7|C|C', line: 'G4:1 C5:1 E5:2 E5:1 D5:1 C5:2 D5:1 C5:1 A4:2 C5:4 G4:1 C5:1 E5:2 C5:1 E5:1 G5:2 F5:1 E5:1 D5:6 G5:1 F5:1 E5:2 E5:1 D5:1 C5:2 D5:1 E5:1 G5:2 F5:4 A4:1 A4:1 G4:2 B4:1 C5:1 D5:2 E5:1 D5:1 C5:6' } },
  // our own
  'low tide': { beats: 4, bpm: 78, form: 'AABA', A: { chords: 'G|Em7|Cadd9|D|G|Em7|Am7|D', line: 'D5:1 B4:1 A4:.5 G4:1.5 B4:1 G4:.5 A4:.5 B4:2 E5:1.5 D5:.5 B4:1 G4:1 A4:3 -:1 D5:1 B4:1 A4:.5 G4:1.5 G4:.5 A4:.5 B4:1 D5:2 C5:1 B4:.5 A4:.5 G4:1 E4:1 A4:4' }, B: { chords: 'Cadd9|G|Am7|Em7|Cadd9|G|D|G', line: 'E5:2 G5:1 E5:1 D5:3 B4:1 C5:1 C5:.5 B4:.5 A4:2 B4:3 -:1 E5:1 D5:1 C5:1 E5:1 D5:1.5 B4:.5 G4:2 A4:1 B4:1 A4:1 F#4:1 G4:4' } },
  'a bench in the sun': { beats: 3, bpm: 104, form: 'AA', A: { chords: 'Cmaj7|Am7|Fmaj7|G|Cmaj7|Am7|Dm7|G|Fmaj7|G|Em7|Am7|Dm7|G7|C|C', line: 'E5:2 G5:1 E5:1.5 D5:.5 C5:1 A4:2 C5:1 B4:3 G4:1 C5:1 E5:1 D5:2 C5:1 F5:1.5 E5:.5 D5:1 D5:3 A4:1 C5:1 F5:1 E5:1 D5:2 G4:1 B4:1 E5:1 D5:1 C5:2 F5:1 D5:1 A4:1 B4:2 D5:1 C5:6' } },
};
// for the piano: few notes and much air
export const SKIES = [
  { beats: 4, bpm: 58, A: { chords: 'Gmaj7|Dmaj9|Em7|Bm7|Gmaj7|Dmaj9|Asus|A', line: '-:1 F#5:1 D5:2 -:2 E5:1 A4:1 G5:3 F#5:1 D5:4 -:1 B4:1 D5:1 F#5:1 E5:3 -:1 A5:2 G5:1 E5:1 E5:4' }, B: { chords: 'Bm7|Gmaj7|Dmaj9|A|Bm7|Gmaj7|Asus|Dmaj9', line: 'D5:2 F#5:2 B5:3 A5:1 F#5:4 E5:2 -:2 -:1 D5:1 F#5:1 A5:1 G5:3 F#5:1 E5:2 D5:2 D5:4' }, form: 'ABA' },
  { beats: 3, bpm: 62, A: { chords: 'Fmaj7|Cmaj7|Bbmaj7|Fmaj7|Dm7|Am7|Bbmaj7|C', line: 'C5:1 A5:2 G5:3 F5:1 D5:2 C5:3 -:1 F5:1 A5:1 G5:2 E5:1 F5:3 -:3' }, B: { chords: 'Dm7|Bbmaj7|Fmaj7|C|Dm7|Bbmaj7|Cmaj7|Fmaj7', line: 'A5:2 F5:1 D5:3 -:1 C5:1 F5:1 G5:3 A5:2 C6:1 A5:1 F5:2 E5:1 G5:2 F5:3' }, form: 'ABAB' },
  { beats: 4, bpm: 52, A: { chords: 'Am7|Fmaj7|Cmaj7|G|Am7|Fmaj7|Dm7|G', line: 'E5:3 C5:1 A4:2 C5:2 G5:3 E5:1 D5:4 -:2 C5:1 E5:1 A5:3 G5:1 F5:2 E5:1 C5:1 D5:4' }, B: { chords: 'Fmaj7|G|Em7|Am7|Fmaj7|G|Cmaj7|Cmaj7', line: '-:1 A4:1 C5:1 E5:1 D5:4 G5:2 E5:2 C5:4 -:1 A4:1 C5:1 F5:1 E5:2 D5:2 C5:4 -:4' }, form: 'AB' },
];

export const midi = (s) => { const [, n, a, o] = s.match(/^([A-G])(#?)(\d)$/); return 'C D EF G A B'.indexOf(n) + (a ? 1 : 0) + 12 * (+o + 1); };
export const line = (s) => s.split(' ').map((t) => { const [n, l] = t.split(':'); return [n === '-' ? 0 : midi(n), +l]; });
const HAND = { 3: [0, null, 2, 3, 1, 3], 4: [0, null, 2, 3, 1, 2, 3, null], 6: [0, 2, 3, 1, 3, 2] };     // which string of the chord the thumb and fingers take, in halves of a beat, or whole beats when there are six

// Turns a tune into notes [seconds, midi, seconds held, strength 0 to 1, instrument if it is another one]. No two times are the same: timing and strength breathe,
// long notes are now and then answered from the chord, and the last bars slow down.
export function arrange(tune, rnd, piano = false) {
  const { beats, bpm } = tune, beat = 60 / bpm * (.97 + rnd() * .06), out = [], put = (b, m, len, g) => out.push([b, m, len, g]); let bar = piano ? 1 : 2;
  const chord = (list, b) => { const two = list[Math.min(list.length - 1, Math.max(0, Math.floor(b / beats)))].split(' '); return CHORDS[two[two.length > 1 && (b % beats) >= beats / 2 ? 1 : 0]]; };
  const under = (c, at, k, soft) => {
    if (piano) { const o = c[0] > 47 ? -12 : 0; put(at, c[0] + o, beats * 1.15, .5 * soft); put(at + .5, c[1], beats, .34 * soft); put(at + 1 + (rnd() < .4 ? .5 : 0), c[2 + (rnd() * (c.length - 2) | 0)], beats - 1, .3 * soft); if (rnd() < .3) put(at + beats - 1, c[c.length - 1], 1.4, .22 * soft); return; }
    HAND[beats].forEach((s, i, h) => { if (s === null || (k > 0 && i && rnd() < .1)) return; const step = beats / h.length; put(at + i * step, c[Math.min(s, c.length - 1)], Math.max(step, beats - i * step), (i ? .36 : .6) * soft); });
  };
  const first = tune[tune.form[0]].chords.split('|'); if (!piano) for (let i = 0; i < 2; i++) under(chord(first, 0), i * beats, 0, .85);         // two bars to find the way in
  [...tune.form].forEach((name, k) => {
    const p = tune[name], list = p.chords.split('|'), from = bar * beats; for (let i = 0; i < list.length; i++) { const two = list[i].includes(' '); if (two && !piano) { HAND[beats].forEach((s, j, h) => { const c = chord(list, i * beats + j * beats / h.length), half = h.length / 2; put(from + i * beats + j * beats / h.length, c[j % half ? Math.min(s ?? 2, c.length - 1) : 0], beats / 2, j % half ? .34 : .56); }); } else under(chord(list, i * beats), from + i * beats, k, 1); }
    if (piano) for (let i = 0; i < list.length; i++) { const c = chord(list, i * beats); for (const m of [c[1], c[2]]) if (rnd() < .8) out.push([from + i * beats, m, beats, .5, 'cloud']); }
    let b = -(p.pickup ?? tune.pickup ?? 0); for (const [m, l] of line(p.line)) { if (m && !(piano && k && rnd() < .12)) { const c = chord(list, b), g = (b % beats === 0 ? .95 : .78) * (piano ? .62 : 1); put(from + b, m, l + .3, g); if (l >= 2 && k + rnd() > .8) { const near = c.filter((n) => n < m - 2 && n > m - 14), n = near.length ? near[rnd() * near.length | 0] : 0; if (n) put(from + b + l / 2, n + (piano && rnd() < .5 ? 12 : 0), l / 2, .4); } if (piano && l >= 3 && rnd() < .3) put(from + b + 1.5, m + 12, 2, .16); } b += l; } bar += list.length;
  });
  const last = tune[tune.form.at(-1)].chords.split('|').at(-1).split(' ').at(-1), end = bar * beats; CHORDS[last].forEach((m, i) => put(end + i * .11 * bpm / 60, m, beats * 2, .55 - i * .04));
  // beats become seconds: a slow swaying, and the last two bars get slower
  const time = (b) => { const late = Math.max(0, b - end + beats * 2) / (beats * 2); return beat * (b + Math.sin(b * .19) * .25 + late * late * 1.1); };
  return out.map(([b, m, l, g, kind]) => [Math.max(0, time(b) + (rnd() - .4) * .022), m, l * beat, g * (.86 + rnd() * .28), kind]).sort((a, b) => a[0] - b[0]);
}

// Hands the notes of one tune to the mix, half a second ahead of time.
export class Player {
  constructor(sound, kind, seed) { this.s = sound; this.kind = kind; this.rnd = dice(seed); this.notes = null; this.i = 0; this.t = 0; this.count = 0; }
  begin(tune) { this.notes = arrange(tune, this.rnd, this.kind === 'piano'); this.i = 0; this.t = null; }
  // out: where the notes go, or null while nobody can hear them; returns false once the tune is over
  step(out) {
    if (!this.notes) return false; const now = this.s.c.currentTime; if (this.t === null) { let ready = true; for (const n of this.notes) if (!this.s.sample(n[4] || this.kind, n[1])) ready = false; if (!ready) return true; this.t = now + .3; }
    if (this.i < this.notes.length && this.t + this.notes[this.i][0] < now - .4) this.t = now - this.notes[this.i][0];                       // after a pause it carries on instead of catching up
    while (this.i < this.notes.length && this.t + this.notes[this.i][0] < now + .5) { const [t, m, l, g, kind] = this.notes[this.i++]; if (out) this.s.note(kind || this.kind, m, Math.max(now, this.t + t), l, g, out); this.count++; }
    if (this.i < this.notes.length || now < this.t + this.notes.at(-1)[0] + 3) return true; this.notes = null; return false;
  }
}

export class Musician {
  constructor(sound, { x, y, z = 0, seed = Math.round(x * 7 + y * 13) }) { this.s = sound; this.v = sound.voice('guitar', { x, y, z: z + .9 }); this.p = new Player(sound, 'pluck', seed); this.k = Math.abs(seed) % 4; this.rest = 1; this.playing = false; }
  get plucks() { return this.p.count; }
  set(x, y, z) { this.v.set(x, y, z === undefined ? undefined : z + .9); return this; }
  stop() { this.v.stop(); this.s.players = this.s.players.filter((m) => m !== this); this.playing = false; }
  step(dt) { if (this.playing) { if (!this.p.step(this.v.node?.s)) { this.playing = false; this.rest = 7 + this.p.rnd() * 14; } } else if ((this.rest -= dt) < 0 && this.v.d < 130 && this.s.recipe('guitar')) { this.p.begin(Object.values(TUNES)[this.k++ % 4]); this.playing = true; } }
}

// Quiet piano music that comes, maybe, after you have looked out over the sea for a while, and after about two minutes in the air. It
// fades in so slowly that you notice it only once it is there, and goes softly when you land. With long silence in between, and no piece
// again before the others were heard. People who play in the city are something else: they are heard where they stand, and `on` does not
// touch them.
const IN = 25, OUT = 7, FETCH = 25;                        // seconds from silence to full, and back; and how long a flight must be before the recording is loaded
export class Quietly {
  constructor(sound, rnd = Math.random) { this.s = sound; this.on = true; this.rnd = rnd; this.p = new Player(sound, 'piano', Date.now() & 0xffff); this.disc = null; this.now = null; this.k = rnd() * SKIES.length | 0; this.wait = 0; this.level = 0; this.time = 0; this.held = 0; this.lost = 0; this.next = 0; this.early = 300 + rnd() * 240; this.kind = null; }
  get playing() { return !!this.now; }
  // kind: 'sea' while you stand and look out over the water, 'air' from take-off to landing, 'title' on the title screen if somebody asked for music, or null
  step(dt, kind, loud = 1) {
    const s = this.s; this.time += dt; if (kind && kind === this.kind) this.held += dt; else if (kind) { this.kind = kind; this.held = 0; this.patience = kind === 'sea' ? 40 + this.rnd() * 35 : 110 + this.rnd() * 25; } this.lost = kind ? 0 : this.lost + dt; if (this.lost > 2) this.kind = null;
    const want = this.on && (kind || (this.playing && this.lost < 2)) && !s.players.some((m) => m.playing && m.v.d < 150);
    if (this.playing) { this.level = Math.min(1, Math.max(0, this.level + (want ? dt / (kind === 'title' ? 4 : IN) : -dt / OUT))); if (!want && !this.level) { this.now.stop?.(); this.rest(); } else if (!this.now.step(s.bus.music)) this.rest(); }
    else if (want && kind === 'air') { if (this.time > this.next && this.held > FETCH) { this.disc ||= this.record(); if (this.held > this.patience && this.disc.ready) this.begin(this.disc); } }
    else if (want && (kind === 'title' ? (this.wait -= dt) < 0 : this.time > Math.max(this.next, this.early) && this.held > this.patience)) { if (kind === 'sea' && this.rnd() < .35) this.next = this.time + 240 + this.rnd() * 240; else this.begin(this.p, SKIES[this.k++ % SKIES.length]); }
    s.to(s.bus.music.gain, this.level ** 2 * loud, .15);
  }
  begin(p, tune) { this.level = 0; this.now = p; p.begin(tune); }
  rest() { this.p.notes = null; this.now = null; this.level = 0; this.wait = 20 + this.rnd() * 20; this.next = this.time + 900 + this.rnd() * 900; }
  // The recording and what plays it come over the net only now. Until then, and where that fails, the air stays silent.
  record() { const d = { ready: false }; import('./record.js').then(({ Recording }) => { this.disc = new Recording(this.s); }).catch(() => {}); return d; }
}
