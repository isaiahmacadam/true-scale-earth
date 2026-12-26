// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The feet of the new people stand on the ground: they don't slide while they stand, and neither heel, ball nor toes go into it, in a walk, in a
// run and in a turn, for adults and for children, at 15 to 120 pictures a second. Measured on the finished pose, the ground on the skin itself.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pose } from '../src/world/person-motion.js';
import { Slides } from './person-feet.js';
import { catalog, close, go, lowest, motions, street } from './person-way.js';

const { max, min, abs, hypot, atan2, sin, cos, PI } = Math, SHOW = process.env.SHOW, RATES = [15, 30, 60, 120], child = (c) => c.build === 'child';
const WAYS = [['walking', 1.35, (c) => !child(c)], ['children walking', 1, child], ['running', 2.65, (c) => c.run], ['children running', 2.65, child]];
const say = (all, limit, what) => { all.sort((a, b) => b[0] - a[0]); const note = `${what}: ${(all[0][0] * 100).toFixed(1)} cm (${all[0][1]}), in the middle ${(all[all.length >> 1][0] * 100).toFixed(1)}`; if (SHOW) console.log(note); else assert.ok(all[0][0] < limit, note); };
const more = (person, v) => ({ height: child(person) ? .7 : 1, child: child(person), ...(v > 2 ? { role: 'jog', clip: 'jog' } : {}) });

// Setting off, going faster and stopping, as [speed, how fast it changes, the speed before]. A child on the beach breaks into a run at half a metre a second, and until then they stand: life/scenes.js
const FROM = .5, to = (v, by, from = 0) => (t) => [t < FROM ? from : v > from ? min(v, from + (t - FROM) * by) : max(v, from - (t - FROM) * by)], runs = { role: 'jog', clips: (v) => v > .5 ? 'jog' : 'walk' }, beach = { role: 'jog', clips: (v) => v > .5 ? 'jog' : 'stand' };
const CHANGES = [['at 1.35 m/s', to(1.35, 9, 1.35)], ['at 2.65 m/s', to(2.65, 9, 2.65), runs], ['at 2.8 m/s', to(2.8, 9, 2.8), runs], ['from standing to a walk', to(1.3, 3)], ['from standing to a run', to(2.65, 6), runs], ['slowly from standing to a run', to(2.65, 3), runs], ['on the beach from standing to a run', to(2.65, 6), beach], ['on the beach from standing to a run, a little slower', to(2.65, 4.5), beach], ['slowly on the beach from standing to a run', to(2.65, 3), beach], ['on the beach from a run to standing', to(0, 9, 2.65), beach], ['from a walk to a run', to(2.65, 6, 1), runs], ['from a run to standing', to(0, 4, 2.65), runs], ['slowly from a run to standing', to(0, 2, 2.65), runs], ['from a walk to standing', to(0, 3, 1.3)]];
const HEIGHTS = { true: [.56, .7, .78], false: [.88, 1.08] };      // the smallest and the largest that life/wardrobe.js makes

for (const HZ of RATES) test(`a foot that stands stays where it is, however small or large they are, also when they set off and when they stop, at ${HZ} pictures a second`, () => {
  for (const [what, way, how] of CHANGES) for (const small of [true, false]) { const all = []; for (const person of catalog.filter((c) => child(c) === small && (small || !how || c.run))) for (const height of HEIGHTS[small]) for (const n of [2, 3]) { const slides = new Slides(); go(person, HZ, 2.6, way, (legs, t, R, s, map, out, p) => slides.see(out, 0, R, p, 1 / HZ), { height, child: small, n, ...how }); all.push([slides.far[0], `${person.name}, ${height} high, n ${n}`]); } say(all, .05, `${small ? 'a child' : 'an adult'} ${what}, ${HZ} pictures a second: a foot slides`); }
});

test('they stay where they are for as long as somebody goes on at one speed', () => {
  for (const HZ of RATES) for (const [what, v, who] of WAYS) { const all = []; for (const person of catalog.filter(who)) { const slides = new Slides(); go(person, HZ, 4, () => [v], (legs, t, R, s, map, out, p) => { if (t > .5) slides.see(out, 0, R, p, 1 / HZ); }, more(person, v)); all.push([slides.far[0], person.name]); } say(all, .05, `${what}, ${HZ} pictures a second: a foot slides`); }
});

// Some movements put a shoe down on its edge, so everybody is compared with their own movement, and those who run with a flat foot with the ground
const FLAT = ['male-adult-01', 'female-adult-12', 'female-child-01', 'female-child-02', 'male-child-02'];
for (const HZ of RATES) test(`a foot that lands is on the ground, and not still on its way down, at ${HZ} pictures a second`, () => {
  for (const [what, way, how] of CHANGES) {
    const all = [], skin = [], flat = how && way(0)[0] === way(9)[0];
    for (const person of catalog.filter((c) => child(c) || c.run)) { let far = 0, up = 0; const height = child(person) ? .7 : 1; go(person, HZ, 2.6, way, (legs, t, R, s, map, out) => s.feet.legs.forEach((g, i) => { if (!g.on || g.since || t < .3) return; far = max(far, (g.up - g.cup) * height); if (flat && FLAT.includes(person.name)) up = max(up, lowest(person, out, height, i)); }), { height, child: child(person), ...how }); all.push([far, person.name]); if (FLAT.includes(person.name)) skin.push([up, person.name]); }
    say(all, .012, `${what}, ${HZ} pictures a second: a foot that lands is higher than in the movement by`); if (flat) say(skin, .012, `${what}, ${HZ} pictures a second: the shoe of a foot that lands is above the ground by`);
  }
});

// The way of one and the same point of a shoe from picture to picture, close to the ground. A foot on its way passes there slowly, or not at all
const SHOES = [['in the street from a walk to a run', to(2.7888, 5, 1), (c) => child(c) || /^female-adult-(03|17)$/.test(c.name), [.6, .93], (height) => ({ clips: street(height) })], ...[6, 4.5].map((by) => [`on the beach from standing to a run at ${by} m/s²`, to(2.65, by), child, [.56, .7], () => beach])];
for (const HZ of [15, 120]) test(`no shoe jumps close to the ground, at ${HZ} pictures a second`, () => {
  for (const [what, way, who, [small, large], how] of SHOES) { const all = []; for (const person of catalog.filter(who)) for (const height of what.includes('beach') ? [small, large] : [child(person) ? small : large]) for (const n of [2, 3]) { let was = null, far = 0; go(person, HZ, 1.6, way, (legs, t, R, s, map, out) => { const at = close(person, out, height, map); if (was) at.forEach((q, i) => { if (q && was[i]) far = max(far, hypot(q[0] - was[i][0], q[1] - was[i][1])); }); was = at; }, { height, child: child(person), n, ...how(height) }); all.push([far, `${person.name}, ${height} high, n ${n}`]); } say(all, .08, `${what}, ${HZ} pictures a second: a point of a shoe moves in one picture by`); }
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
