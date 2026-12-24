// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The voices of the gulls: real ones, recorded, in the public domain, see CREDITS.md. Each file holds a few takes with silence between
// them; they are handed to the mix as variants of one sound, which never plays the same one twice in a row. Fetched when somebody
// becomes the gull, once.
import { EXT, bytes } from '../city/format.js';
import { RATE, even } from '../sound/kitchen.js';

// how loud, in dB, and in metres: full strength up to `near`, silent from `reach` on. takes: where each begins in the file, and how long it is, s
export const LEVELS = {
  'gull-call': { bus: 'ride', level: -29, near: 4, reach: 160, keep: 1, takes: [[.2, 1.38], [1.88, 1.42], [3.6, 1.1], [5, 1.22]] },
  'gull-answer': { bus: 'nature', level: -29, near: 9, reach: 220, takes: [[.2, 1.12], [1.62, 1.02], [2.94, 1.15], [4.39, 1.3]] },
  'gull-laugh': { bus: 'ride', level: -31, near: 4, reach: 200, keep: 1, takes: [[.2, 3.55], [4.05, 2.95]] },
};
const EARLY = .04, LATE = .1, SOFT = .04;      // s: some browsers leave a moment of silence before the first sound of an MP3; and no call starts abruptly

// one take out of the decoded file, at its level, beginning and ending in silence
export function take(d, [from, long], level, rate = RATE) {
  const a = Math.max(0, Math.round((from - EARLY) * rate)), o = even(d.slice(a, Math.min(d.length, Math.round((from + long + LATE) * rate)))), g = 10 ** (level / 20), e = Math.round(.006 * rate); let peak = 0; for (let i = 0; i < o.length; i++) peak = Math.max(peak, Math.abs(o[i] *= g)); const k = peak > .8 ? .8 / peak : 1; let on = 0; while (on < o.length && Math.abs(o[on]) < peak * .06) on++;
  for (let i = 0; i < o.length; i++) o[i] *= k * Math.min(1, Math.max(0, i - on) / (SOFT * rate), (o.length - 1 - i) / e); return o;
}

export class Calls {
  constructor(sound, load = (name) => bytes(`sounds/${name}.${EXT}`).then((b) => new OfflineAudioContext(1, 1, RATE).decodeAudioData(b)).then((b) => b.getChannelData(0))) { this.s = sound; this.load = load; this.takes = {}; }
  fetch() { if (this.asked) return this.asked; return this.asked = Promise.all(Object.entries(LEVELS).map(async ([name, r]) => { const d = await this.load(name); this.takes[name] = r.takes.map((t) => take(d, t, r.level)); this.s.learn(name, { ...r, make: () => new Float32Array(64) }); })).catch(() => { /* a gull without a voice */ }); }
  // the mix forgets its samples when the browser gives it a new way out
  serve(name) { const l = this.takes[name], s = this.s; if (!l || !s.c) return false; for (let i = 0; i < 4; i++) { const k = `${name}/${i}`; if (!s.buffers.has(k)) { s.asked.add(k); s.keep(k, l[i % l.length]); } } return true; }
  play(name, at) { if (LEVELS[name] ? this.serve(name) : true) this.s.play?.(name, { x: at.x, y: at.y, z: at.z, rate: LEVELS[name] ? .97 + Math.random() * .06 : 1 }); }
}
