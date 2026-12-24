// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The motorboat's outboard: a four-stroke with four cylinders that breathes out under water, and the water along the hull.
// Three loops, laid down at 900, 2400 and 4800 turns a minute, are played faster or slower and blended, so that the note climbs
// the way an engine does. It loads with the boat.

const { abs, log2, max, min, PI, sin } = Math, clamp = (v, a, b) => min(b, max(a, v)), smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const RATE = 24000, TURNS = [900, 2400, 4800], NAMES = ['outboard', 'outboard-mid', 'outboard-fast'], WASH = 'hull-wash', LOUD = 1;     // LOUD moves the engine and the water together, 1 is about 5 dB below the seaplane
export const SOUNDS = [...NAMES, WASH];

// Every cylinder pushes a little differently and never twice the same, which is what tells an engine from an organ pipe.
// A cycle is two turns and four pushes. Loop and blend are whole cycles, so the end meets the start in step.
const cycles = (turns, s) => Math.round(s * turns / 120), PUSH = [[1, .0018], [.66, .0027], [.88, .0014], [.58, .0022]];      // how hard, and how long it rings on
const engine = (turns, rough, puff, dark) => (k) => {
  const S = 120 / turns * RATE, all = cycles(turns, 3) + cycles(turns, .25), x = k.empty(all * S / RATE), air = k.noise(all * S / RATE), rise = .0005 * RATE; let e = 0; const open = new Float32Array(x.length);
  for (let c = 0; c < all; c++) for (let j = 0; j < 4; j++) { const at = Math.round((c + j / 4) * S + k.span(-1, 1) * rough * .012 * S), [much, ring] = PUSH[j], g = much * (1 + k.span(-1, 1) * rough * .2), long = ring * RATE * k.span(.85, 1.15); for (let i = 0; i < long * 6; i++) { const q = at + i; if (q < 0 || q >= x.length) continue; const u = min(1, i / rise) * Math.exp(-i / long) * g; x[q] += u; open[q] = max(open[q], u); } }
  const fade = Math.exp(-1 / (.011 * RATE)); for (let i = 0; i < air.length; i++) { e = max(e * fade, open[i]); air[i] *= e; }                 // the puff of gas that bubbles out behind each push
  const d = k.empty(x.length / RATE); for (const [f, q, g] of [[110, .7, 1], [215, 1.6, .8], [390, 2, .75], [640, 2.4, .6], [980, 2.6, .42], [1450, 2.5, .22]]) k.add(d, k.filter(x.slice(), 'band', f, q), 0, g); k.add(d, k.filter(k.filter(air, 'band', 520, .45), 'low', 2200), 0, puff); return k.filter(d, 'low', dark, .6);
};
const loop = (turns, level, ...how) => ({ bus: 'ride', loop: true, tone: true, blend: cycles(turns, .25) * 120 / turns, level, make: engine(turns, ...how) });
const RECIPES = {
  outboard: loop(900, -31, 1, 1.6, 1700), 'outboard-mid': loop(2400, -31, 1.2, 2.4, 2300), 'outboard-fast': loop(4800, -31, 1.6, 1.9, 2800),
  [WASH]: { bus: 'ride', loop: true, level: -30, make: (k) => k.add(k.swell(k.filter(k.filter(k.noise(5), 'band', 520, .5), 'low', 2100), .5, .35), k.swell(k.grains(k.empty(5), 150, { f: [260, 900], len: [.004, .014], noise: .25 }), .15, .5), 0, .5) },
};

// turns a minute that go with the lever and the speed: the propeller slips a little more the harder it pushes
export const turns = (gas, v) => 780 + 1500 * smooth(0, 1, abs(gas)) + 165 * min(abs(v), 22) + 15 * max(abs(v) - 22, 0);
// how strong each loop is at so many turns; together they are always equally loud
export function blend(n) { const at = clamp(n <= TURNS[1] ? log2(n / TURNS[0]) / log2(TURNS[1] / TURNS[0]) : 1 + log2(n / TURNS[1]), 0, 2); return TURNS.map((_, i) => { const w = max(0, 1 - abs(at - i)); return w ? sin(w * PI / 2) : 0; }); }

export class Outboard {
  constructor(sound) { this.s = sound; this.n = 0; this.t = 0; this.still = 0; this.on = false; for (const n of SOUNDS) sound.learn(n, RECIPES[n]); }
  // p: whoever drives, with p.fl from play/boating.js, or null; inside: at the helm rather than behind the boat
  update(dt, p, inside) {
    const s = this.s, f = p?.fl; if (s.asleep()) return; if (!f) { if (this.on) { this.on = SOUNDS.some((n) => s.beds.has(n)); for (const n of SOUNDS) if (s.beds.has(n)) s.bed(n, 0, { slow: .25 }); } this.n = 0; return; }
    const v = abs(p.v), load = abs(f.gas), want = turns(f.gas, v); this.on = true; this.t += dt; this.n ||= want; this.n += (want - this.n) * min(1, dt * (want > this.n ? 1.9 : 1.3)); this.still = v < .5 && load < .03 ? this.still + dt : 0;
    const n = this.n * (1 + .006 * sin(this.t * 1.7) + .005 * sin(this.t * 4.3 + 1)), g = LOUD * (.42 + .30 * smooth(900, 4800, n) + .16 * load) * (1 - .6 * smooth(5, 16, this.still)), w = blend(n), cut = (inside ? 1500 : 2100) + 1500 * load + n * .25;     // waiting at a dock it soon steps back
    NAMES.forEach((name, i) => s.bed(name, w[i] * g, { rate: n / TURNS[i], slow: .08, cut })); s.bed(WASH, LOUD * (.62 * smooth(.8, 13, v) + .35 * f.slam * smooth(3, 7, v)), { rate: .85 + min(.45, v * .022), slow: .16, cut: 1500 + 190 * v });
  }
}
