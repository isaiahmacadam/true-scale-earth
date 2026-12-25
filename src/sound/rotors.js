// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The drone, heard from the drone itself: four small motors, each with a propeller of two blades, and the wind once it is fast. No two of them turn
// equally fast, and it is this small difference that makes the restless hum. The harder they work, the higher and brighter they get: up, fast, and against the wind.
// As it brakes, the front ones pull harder than those behind; once it stands level again, all of them ease off for a moment. It loads with the drone.
// 3D made with: Claude Opus 5.6
const { abs, exp, hypot, max, min, PI, round, sin } = Math, clamp = (v, a, b) => min(b, max(a, v)), TAU = PI * 2;
const HOVER = 200, LONG = 3, NAMES = ['rotor-1', 'rotor-2', 'rotor-3', 'rotor-4'], AIR = 'rotor-wind', LOUD = 1;      // hertz at which the blades pass while it hovers, seconds of a loop, and LOUD moves all of it together
export const SOUNDS = [...NAMES, AIR];

// One motor, laid down as it sounds while it hovers. Whole turns fit into the loop, so it closes by itself: the last quarter of a second is the first one again
const motor = (off) => (k) => {
  const d = k.empty(LONG + .25), n = d.length, turn = round(HOVER / 2 * LONG) / LONG, slow = [1, 2, 5].map((c) => [TAU * c / LONG, k.rnd() * TAU, k.span(.5, 1)]);
  // the note of the blades and its overtones; one blade is never quite like the other, which adds a faint tone an octave lower, and the magnets of the motor whistle on top
  const parts = [[1, .16]]; for (let h = 1; h <= 28; h++) parts.push([h * 2, h ** -1.05 * k.span(.6, 1.15)]); parts.push([14, .09], [28, .05], [42, .03]); const at = parts.map(([h, g]) => [h, g, k.rnd() * TAU]);
  const hiss = k.filter(k.filter(k.noise(LONG + .25), 'high', 900, .6), 'low', 5200, .6);
  for (let i = 0; i < n; i++) {
    const t = i / k.rate; let bend = 0; for (const [w, p, g] of slow) bend += sin(w * t + p) * g; const a = TAU * turn * t + bend * .55 + off, puff = .5 + .5 * sin(a * 2); let y = 0; for (const [h, g, p] of at) y += g * sin(a * h + p); d[i] = y + hiss[i] * (.35 + 1.1 * puff * puff);
  }
  return d;
};
const RECIPES = Object.fromEntries(NAMES.map((n, i) => [n, { bus: 'ride', loop: true, tone: true, level: -35, make: motor(i * 1.7) }]));
RECIPES[AIR] = { bus: 'ride', loop: true, level: -31, make: (k) => k.swell(k.filter(k.filter(k.noise(5), 'band', 420, .4), 'low', 1700), .55, .6) };

// How fast the motors turn, against hovering at 1. up: m/s it climbs, v: m/s it goes through the air, push: m/s² with which it gathers speed or brakes
export const effort = (up, v, push) => clamp(1 + .028 * clamp(up, -6, 14) + .0075 * min(v, 36) + .012 * min(push, 14), .84, 1.62);

const OWN = [[.011, .7, 1], [-.012, .43, -1], [.004, .91, -1], [-.005, .57, 1]];      // each motor's own pace, how its own wandering goes, and which way it helps to turn
export class Rotors {
  constructor(sound) { this.s = sound; this.n = .3; this.t = 0; this.was = [0, 0]; this.push = this.brake = this.flare = this.gust = 0; for (const n of SOUNDS) sound.learn(n, RECIPES[n]); }
  // v: m/s towards east, north and up, turn: radians a second, air: m/s of the wind towards east and north, gust: m/s with which one pushes just now
  update(dt, v, turn = 0, air = [0, 0], gust = 0) {
    const s = this.s, to = hypot(v[0], v[1]), was = this.was, slows = hypot(...was) - to, felt = dt > 0 ? hypot(v[0] - was[0], v[1] - was[1]) / dt : 0; this.was = [v[0], v[1]]; if (s.asleep()) return; this.t += dt; const soft = (at, want, time) => at + (want - at) * (1 - exp(-dt / time)), through = hypot(v[0] - air[0], v[1] - air[1]);
    this.push = soft(this.push, felt, .25); this.gust = soft(this.gust, gust, .2); this.brake = soft(this.brake, dt > 0 ? clamp(slows / dt / 25, 0, 1) : 0, .2); this.flare = this.brake > this.flare ? this.brake : soft(this.flare, 0, 1.3);
    const rests = clamp(1 - to / 5, 0, 1) * max(0, this.flare - this.brake), want = effort(v[2], through, this.push + this.gust * 2.5) - .3 * rests; this.n = soft(this.n, want, want > this.n ? .22 : .38);
    const n = this.n, work = clamp((n - .9) / .6, 0, 1), sink = clamp(-v[2] / 5, 0, 1), rough = min(1, sink + this.brake * .8 + this.gust * .2), g = LOUD * min(1, n * 1.2 - .2) * (.34 + .62 * work), bright = 1700 + 5200 * work;      // through its own wash and in gusts it flutters a little
    NAMES.forEach((name, i) => { const [own, w, side] = OWN[i], wander = .0035 * sin(this.t * TAU * w * .5 + i * 2) + (.003 + .012 * rough) * sin(this.t * TAU * w * 2.3 + i); s.bed(name, g, { rate: n * (1 + own + wander + side * clamp(turn, -2, 2) * .02 + (i < 2 ? .035 : -.035) * this.brake), slow: .09, cut: bright, pan: [-.35, .35, -.2, .2][i] }); });
    s.bed(AIR, LOUD * .8 * clamp((through - 5) / 28, 0, 1) ** 1.3, { rate: .8 + through * .013, slow: .3, cut: 700 + 72 * through });
  }
  end() { const off = () => { for (const n of SOUNDS) if (this.s.beds.has(n)) this.s.bed(n, 0, { slow: .2 }); }; off(); this.last = setTimeout(off, 3000); }      // the second time takes them away
  // it takes off again before they are gone
  begin() { clearTimeout(this.last); this.n = .3; }
}
