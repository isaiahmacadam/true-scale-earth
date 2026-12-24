// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Music made in code: someone with a guitar in the park, and quiet music now and then while you fly or take in the view.
// The tunes are our own, or folk tunes far older than any copyright, and nobody else's arrangement. In the air there is one real
// recording instead, which everybody may use: see record.js and CREDITS.md.
//
//   const m = sound.musician({ x, y, z })                a guitarist; can be called before the player has tapped
//   m.set(x, y, z)  m.stop()                             if they move, and when they leave
//   m.playing, m.plucks                                  false between two tunes; how many notes so far, to move a hand by
import { dice } from './kitchen.js';

// The tunes come over the net when the first one is due; where that fails, it stays quiet.
let tunes = null, asked = null; const score = () => { asked ||= import('./tunes.js').then((m) => { tunes = m; }).catch(() => {}); return tunes; };
export const loaded = () => (score(), asked);

// Hands the notes of one tune to the mix, half a second ahead of time.
export class Player {
  constructor(sound, kind, seed) { this.s = sound; this.kind = kind; this.rnd = dice(seed); this.notes = null; this.i = 0; this.t = 0; this.count = 0; }
  begin(tune) { this.notes = tunes.arrange(tune, this.rnd, this.kind === 'piano'); this.i = 0; this.t = null; }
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
  step(dt) { if (this.playing) { if (!this.p.step(this.v.node?.s)) { this.playing = false; this.rest = 7 + this.p.rnd() * 14; } } else if ((this.rest -= dt) < 0 && this.v.d < 130 && this.s.recipe('guitar') && score()) { this.p.begin(Object.values(tunes.TUNES)[this.k++ % 4]); this.playing = true; } }
}

// Quiet piano music that comes, maybe, after you have looked out over the sea for a while, and after about two minutes in the air. It
// fades in so slowly that you notice it only once it is there, and goes softly when you land. With long silence in between, and no piece
// again before the others were heard. People who play in the city are something else: they are heard where they stand, and `on` does not
// touch them.
const IN = 25, OUT = 7, HEARD = .4, FETCH = 25;                        // seconds from silence to full, and back; how far in its name is told; and how long a flight must be before the recording is loaded
export class Quietly {
  constructor(sound, rnd = Math.random) { this.s = sound; this.on = true; this.rnd = rnd; this.p = new Player(sound, 'piano', Date.now() & 0xffff); this.disc = null; this.now = null; this.k = rnd() * 12 | 0; this.wait = 0; this.level = 0; this.time = 0; this.held = 0; this.lost = 0; this.next = 0; this.early = 300 + rnd() * 240; this.kind = null; }
  get playing() { return !!this.now; }
  // kind: 'sea' while you stand and look out over the water, 'air' from take-off to landing, 'title' on the title screen if somebody asked for music, or null
  step(dt, kind, loud = 1) {
    const s = this.s; this.time += dt; if (kind && kind === this.kind) this.held += dt; else if (kind) { this.kind = kind; this.held = 0; this.patience = kind === 'sea' ? 40 + this.rnd() * 35 : 110 + this.rnd() * 25; } this.lost = kind ? 0 : this.lost + dt; if (this.lost > 2) this.kind = null;
    const enabled = this.on && s.on !== false && s.volume?.all !== 0;
    const want = enabled && (kind || (this.playing && this.lost < 2)) && !s.players.some((m) => m.playing && m.v.d < 150);
    if (!this.playing && (this.disc?.pending || this.disc?.b) && (!want || kind !== 'air')) this.disc.stop();
    if (!enabled && !this.playing) this.disc?.drop?.();
    // A landing beside the sea still ends the flight. Keep the short grace period for a bounce on the water.
    const carry = want && (this.now !== this.disc || !kind || kind === 'air');
    if (this.playing) { this.level = Math.min(1, Math.max(0, this.level + (carry ? dt / (kind === 'title' ? 4 : IN) : -dt / OUT))); if (!carry && !this.level) { this.now.stop?.(); this.rest(); } else if (!this.now.step(s.bus.music)) this.rest(); }
    else if (want && kind === 'air') { if (this.time > this.next && this.held > FETCH) { this.disc ||= this.record(); this.disc.fetch?.(); if (this.held > this.patience && this.disc.ready) this.begin(this.disc); } }
    else if (want && (kind === 'title' ? (this.wait -= dt) < 0 : this.time > Math.max(this.next, this.early) && this.held > this.patience) && score()) { if (kind === 'sea' && this.rnd() < .35) this.next = this.time + 240 + this.rnd() * 240; else this.begin(this.p, tunes.SKIES[this.k++ % tunes.SKIES.length]); }
    if (this.level > HEARD && carry && this.now?.song && !this.told) this.tell(this.now); else if (!carry) this.hush();
    s.to(s.bus.music.gain, this.level ** 2 * loud, .15);
  }
  begin(p, tune) { this.level = 0; this.now = p; this.told = false; p.begin(tune); }
  // its name in the corner of the screen, once it can be heard, and gone as soon as the music goes
  tell(p) { this.told = true; import('../ui/song.js').then((m) => { if (this.now === p) this.line = m.tell(p.song); }).catch(() => {}); }
  hush() { this.line?.(); this.line = null; }
  rest() { this.hush(); this.p.notes = null; this.now = null; this.level = 0; this.wait = 20 + this.rnd() * 20; this.next = this.time + 900 + this.rnd() * 900; }
  // The songs and what plays them come over the net only now. Until then, and where that fails, the air stays silent.
  record() { const d = { ready: false }; import('./record.js').then(({ Recording }) => { this.disc = new Recording(this.s); }).catch(() => {}); return d; }
}
