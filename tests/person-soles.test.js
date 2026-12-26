// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The feet of the new people stand on the ground: they don't slide while they stand, and neither heel, ball nor toes go into it, in a walk, in a
// run and in a turn, for adults and for children, at 15 to 120 pictures a second. Measured on the finished pose, the ground on the skin itself.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pose } from '../src/world/person-motion.js';
import { Slides } from './person-feet.js';
import { catalog, go, lowest, motions } from './person-way.js';

const { min, abs, atan2, sin, cos, PI } = Math, SHOW = process.env.SHOW, RATES = [15, 30, 60, 120], child = (c) => c.build === 'child';
const WAYS = [['walking', 1.35, (c) => !child(c)], ['children walking', 1, child], ['running', 2.65, (c) => c.run], ['children running', 2.65, child]];
const say = (all, limit, what) => { all.sort((a, b) => b[0] - a[0]); const note = `${what}: ${(all[0][0] * 100).toFixed(1)} cm (${all[0][1]}), in the middle ${(all[all.length >> 1][0] * 100).toFixed(1)}`; if (SHOW) console.log(note); else assert.ok(all[0][0] < limit, note); };
const more = (person, v) => ({ height: child(person) ? .7 : 1, child: child(person), ...(v > 2 ? { role: 'jog', clip: 'jog' } : {}) });

test('a foot that stands stays where it is, also under a child that runs', () => {
  for (const HZ of RATES) for (const [what, v, who] of WAYS) { const all = []; for (const person of catalog.filter(who)) { const slides = new Slides(); go(person, HZ, 4, () => [v], (legs, t, R, s, map, out, p) => { if (t > .5) slides.see(out, 0, R, p, 1 / HZ); }, more(person, v)); all.push([slides.far[0], person.name]); } say(all, .07, `${what}, ${HZ} pictures a second: a foot slides`); }
});

test('heel, ball and toes stay out of the ground, straight on and in a sharp turn', () => {
  for (const HZ of RATES) for (const [what, v, who] of WAYS) for (const turn of [0, 3.3]) { const all = []; for (const person of catalog.filter(who)) { let low = 9; go(person, HZ, 3.5, (t) => [v, 0, t > 1.5 && t < 2.45 ? turn : 0], (legs, t, R, s, map, out, p) => { if (t > .5) low = min(low, lowest(person, out, p.height)); }, more(person, v)); all.push([-low, person.name]); } say(all, .025, `${what}${turn ? ' round a corner' : ''}, ${HZ} pictures a second: the sole is in the ground by`); }
});

test('whoever moves with the whole body, such as a volleyball player, faces where they are told to', () => {
  for (const HZ of RATES) for (const person of catalog) for (const clip of ['ready', 'sit']) {
    const s = { person }, out = new Float32Array(428), p = { n: 3, phase: .3, old: 0, blend: 0, height: 1, grow: 1, d: 5, clip, was: clip, v: 0, look: 0, pace: 1.35, draw: [[0, 0, 0, 0]] };
    for (let i = 0; i < HZ / 2; i++) { const a = i * 9 / HZ; p.draw[0] = [0, 0, 0, a]; pose(out, 0, s, p, i / HZ, motions.get(person), 1, {}); const off = abs(atan2(sin(p.draw[0][3] - a), cos(p.draw[0][3] - a))) * 180 / PI; assert.ok(off < 1, `${person.name}, ${clip}, ${HZ} pictures a second: turned away by ${off.toFixed(0)} degrees in picture ${i}`); }
  }
});
