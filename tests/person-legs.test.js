// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The legs of the new people look like legs, whatever moves the body: nobody does the splits while stepping aside, the knee of a runner goes
// forward and not out to the side, and a knee bends as softly as in the captured movement. Measured in the finished pose at 30 and at 60 pictures
// a second, because a foot that lands between two pictures once stood in another place on a slow device.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { decode } from '../src/world/person-library.js';
import { LEGS, borrow, rig } from '../src/world/person-rig.js';
import { pose } from '../src/world/person-motion.js';
import { place } from './person-feet.js';

const catalog = JSON.parse(readFileSync('public/characters/catalog.json')), { cos, sin, hypot, max, min, abs, atan2, acos, PI } = Math, SHOW = process.env.SHOW;
const motions = new Map(catalog.map((c) => { const b = gunzipSync(readFileSync(`public/characters/${c.name}-motion.bin`)); return [c, decode(b.buffer.slice(b.byteOffset, b.byteOffset + b.length), true)]; }));
const runner = (person) => { const r = catalog.find((c) => c.run && c.woman === person.woman && c.build === 'slender'); return rig(motions.get(r), r); };

// Moves somebody by hand. at(t): speed ahead, to the side, turning, and a hop. From the picture `from` on, see() gets the hips, knees and ankles
function go(person, HZ, secs, at, see, more = {}) {
  const motion = motions.get(person), R = rig(motion, person), p = { n: 3, phase: .3, height: 1, grow: 1, d: 5, clip: 'stand', v: 0, look: 0, pace: 1.35, draw: [[0, 0, 0, 0]], ...more }, s = { person }, out = new Float32Array(428), DT = 1 / HZ; let x = 0, y = 0, a = .4;
  for (let i = 0; i < secs * HZ; i++) {
    const [v, side = 0, turn = 0, leap = null] = at(i * DT); a += turn * DT; x += (cos(a) * v - sin(a) * side) * DT; y += (sin(a) * v + cos(a) * side) * DT;
    p.v = max(0, v); p.leap = leap; p.clip = v < .12 ? 'stand' : v > 2 ? 'jog' : more.clip || 'walk'; p.draw[0] = [x, 0, -y, a]; pose(out, 0, s, p, i * DT, motion, 1, { lend: (Q) => borrow(Q, runner(person)) });
    const [X, , Z, A] = p.draw[0]; see(LEGS.map((g, k) => [g, g + 1, g + 2].map((j) => place(out, 0, j, R.joint[j]))), i * DT, R, s, (q) => [X + cos(A) * q[0] + sin(A) * q[1], -Z + sin(A) * q[0] - cos(A) * q[1], q[2]]);
  }
}
// how far a leg leans out to the side, in degrees, and how far its knee lies beside the line from hip to ankle, in metres
const lean = ([h, , a]) => atan2(abs(a[1] - h[1]), max(.05, h[2] - a[2])) * 180 / PI;
const out = ([h, k, a]) => { const d = a.map((v, i) => v - h[i]), l = hypot(...d), t = d.reduce((n, v, i) => n + v * (k[i] - h[i]), 0) / l / l; return abs(k[1] - h[1] - d[1] * t); };
const flex = ([h, k, a]) => { const u = k.map((v, i) => v - h[i]), l = a.map((v, i) => v - k[i]); return acos(min(1, u.reduce((n, v, i) => n + v * l[i], 0) / hypot(...u) / hypot(...l))) * 180 / PI; };

// Out of the way of somebody who comes from behind, as people do it in the city (life/manners.js): a hop of a third of a second while they walk, a
// second at the pace of a quick side step, and back again. Before, both feet stayed where they were for the length of a slow stride.
const near = (v, w, t, by) => v + max(-by * t, min(by * t, w - v));
const HOP = (t) => { const v = max(near(1.2, 0, max(0, t - 1.6), 3), 0); if (t < 1.6) return [1.2]; if (t < 1.9) return [v, -3, 0, { t: t - 1.6, long: .3, vx: 0, vy: 0 }]; if (t < 2.5) return [v, -1.1]; if (t < 3.3) return [v, 0]; return [min(1.2, (t - 3.3) * 2.2), t < 4.6 ? .42 : 0]; };
const SIDE = (t) => t < 1.5 ? [1.25] : t < 2.6 ? [max(.15, 1.25 - (t - 1.5) * 3), max(-1.1, -(t - 1.5) * 5)] : t < 3.4 ? [max(0, .15 - (t - 2.6))] : [min(1.25, (t - 3.4) * 2.2)];
// the hardest push there is: a scooter from behind, a hop at 6 m/s, and they drift on until they have braked. Legs can't look calm at that, but they are back under the body in a moment
const PUSH = (t) => t < 1.5 ? [1.05] : t < 1.7 ? [2.6, 5.7, 0, { t: t - 1.5, long: .2, vx: 0, vy: 0 }] : [max(1.05, 2.6 - (t - 1.7) * 2), max(0, 5.7 - (t - 1.7) * 4.6)];
test('nobody does the splits: whoever is pushed or steps aside sets one foot after the other', () => {
  for (const HZ of [30, 60]) for (const [what, way, secs] of [['a hop aside', HOP, 6], ['stopping and stepping aside', SIDE, 5], ['thrown aside', PUSH, 4]]) for (const height of [.62, 1]) { const all = []; for (const person of catalog.filter((c) => (c.build === 'child') === (height < .7))) { let worst = 0, at = 0, wide = 0, long = 0; go(person, HZ, secs, way, (legs, t) => { const l = max(...legs.map(lean)); if (l > worst) { worst = l; at = t; } if (l > 40) long += 1 / HZ; wide = max(wide, abs(legs[0][2][1] - legs[1][2][1]) * height); }, { height: height + (all.length % 2) * .08 }); all.push([worst, `${person.name} at ${at.toFixed(2)} s`, wide, long]); } all.sort((a, b) => b[0] - a[0]); const [worst, who, wide] = all[0], note = `${what}, height ${height}, ${HZ} pictures a second: a leg leans out by ${worst.toFixed(0)} degrees (${who}), feet ${max(...all.map((v) => v[2])).toFixed(2)} m apart, in the middle ${all[all.length >> 1][0].toFixed(0)} degrees, more than 40 for ${max(...all.map((v) => v[3])).toFixed(2)} s`; if (SHOW) console.log(note); else assert.ok(way === PUSH ? all.every((v) => v[3] < (height < .7 ? .7 : .4)) : worst < (height < .7 ? 42 : 36), note); }
});

test('the knee of a runner goes forward, as in the captured run', () => {
  for (const HZ of [30, 60]) for (const person of catalog.filter((c) => c.run)) for (const v of [2.4, 2.75, 3.3]) { let most = 0; go(person, HZ, 4, (t) => [min(v, t * 3)], (legs, t) => { if (t > 2) most = max(most, ...legs.map(out)); }, { role: 'jog', clip: 'jog' }); const note = `${person.name} at ${v} m/s, ${HZ} pictures a second: the knee is ${(most * 100).toFixed(0)} cm out to the side`; if (SHOW) console.log(note); else assert.ok(most < .07, note); }
});

test('a knee bends softly in every walk, and the hips go up and down no more than in the captured one', () => {
  for (const HZ of [30, 60]) { const all = []; for (const person of catalog) for (const [v, clip] of person.build === 'child' ? [[.9], [1.05]] : [[.8, 'slow'], [1.1, 'walkCup'], [1.35, 'walkCarry'], [1.5, 'brisk']]) { let was = null, before = null, most = 0, low = 9, high = 0, fast = 0, bent = null; go(person, HZ, 4, (t) => [min(v, t * 2)], (legs, t, R, s, map) => { const at = legs.map((l) => map(l[1])), b = legs.map(flex); if (t > 1.8) { if (before) at.forEach((q, k) => { most = max(most, hypot(...q.map((e, i) => e - 2 * was[k][i] + before[k][i])) * HZ * HZ); }); if (bent) b.forEach((e, k) => { fast = max(fast, abs(e - bent[k]) * HZ); }); low = min(low, legs[0][0][2], legs[1][0][2]); high = max(high, legs[0][0][2], legs[1][0][2]); } before = was; was = at; bent = b; }, person.build === 'child' ? { height: .75, child: true } : { clip }); all.push([fast, `${person.name} at ${v} m/s, ${clip}`, most, high - low]); }
    all.sort((a, b) => b[0] - a[0]); const note = `${HZ} pictures a second: a knee turns by ${all[0][0].toFixed(0)} degrees a second (${all[0][1]}), in the middle ${all[all.length >> 1][0].toFixed(0)}; it is pulled by ${max(...all.map((v) => v[2])).toFixed(0)} m/s², in the middle ${all.map((v) => v[2]).sort((a, b) => a - b)[all.length >> 1].toFixed(0)}; hips up and down ${(max(...all.map((v) => v[3])) * 100).toFixed(1)} cm`; if (SHOW) console.log(note); else assert.ok(all[0][0] < 1000 && all[all.length >> 1][0] < 700 && all.every((v) => v[3] < .095), note); }
});

// Seen at normal speed it is the whole that counts: a stride that goes on through a turn, with a calm chest and knees that give. Once both knees of
// everybody were locked for a fifth of the time, twice as long as in the captured movement and more, and the chest was jolted with every step.
test('people flow round a corner: a calm chest, soft knees, and the knee over the foot', () => {
  for (const running of [false, true]) for (const [what, way] of [['straight on', () => 0], ['round a corner', (t) => t > 2 && t < 2.35 ? 2.6 : t > 3.2 && t < 3.6 ? -2.6 : 0]]) { const all = []; for (const person of catalog.filter((c) => running ? c.run : c.build !== 'child')) { const jolts = []; let stiff = 0, n = 0, wide = 0, was = null, before = null; go(person, 30, 5, (t) => [running ? 2.9 : 1.35, 0, way(t)], (legs, t, R, s, map) => { const q = map([0, 1].map((k) => (legs[0][0][k] + legs[1][0][k]) / 2).concat((legs[0][0][2] + legs[1][0][2]) / 2)); if (t > 1.5) { for (const l of legs) { stiff += flex(l) < 11.5; n++; wide = max(wide, out(l)); } if (before) jolts.push(hypot(...q.map((e, i) => e - 2 * was[i] + before[i]))); } before = was; was = q; }, running ? { role: 'jog', clip: 'jog' } : {}); jolts.sort((a, b) => a - b); all.push([person.name, jolts[jolts.length * .95 | 0] * 1000, stiff / n * 100, wide * 100]); }
    const [jolt, stiff, wide] = [1, 2, 3].map((k) => all.map((v) => v[k]).sort((a, b) => a - b)), half = all.length >> 1, note = `${running ? 'running' : 'walking'} ${what}: the hips are jolted by ${jolt[half].toFixed(0)} mm, ${jolt.at(-1).toFixed(0)} at most; knees locked for ${stiff[half].toFixed(0)}% of the time, ${stiff.at(-1).toFixed(0)} at most; a knee ${wide[half].toFixed(0)} cm out to the side, ${wide.at(-1).toFixed(0)} at most`; if (SHOW) console.log(note); else assert.ok(jolt[half] < (running ? 26 : 16) && stiff[half] < 14 && wide.at(-1) < 11, note); }
});

test('whoever was out of sight for a while is there again, whole, however long the picture took', () => {
  for (const person of catalog) for (const clip of ['stand', 'walk', 'jog']) for (const [gap, DT] of [[.3, .033], [.7, .033], [20, .016], [20, .3], [0, .001]]) {
    const motion = motions.get(person), s = { person }, out = new Float32Array(428), p = { n: 3, phase: .3, height: 1, grow: 1, d: 5, clip, v: { stand: 0, walk: 1.3, jog: 2.8 }[clip], look: 0, pace: 1.35, draw: [[0, 0, 0, 0]] }; let t = 7;
    for (let i = 0; i < 40; i++) { t += i % 13 === 12 ? gap : DT; p.draw[0] = [p.v * t, 0, 0, 0]; pose(out, 0, s, p, t, motion, 1, { lend: (Q) => borrow(Q, runner(person)) }); assert.ok(out.every(Number.isFinite), `${person.name}, ${clip}, ${gap} s out of sight, ${DT} s a picture: nothing is left of them in picture ${i}`); }
  }
});

test('whoever sits, lies or waits for a ball when you first see them can get up and go', () => {
  for (const person of catalog) for (const from of ['sit', 'picnic', 'sunbathe', 'ready']) for (const to of ['stand', 'walk', 'jog']) {
    const motion = motions.get(person), s = { person }, out = new Float32Array(428), p = { n: 3, phase: .3, old: 0, blend: 0, height: 1, grow: 1, d: 5, clip: from, was: from, v: 0, look: 0, pace: 1.35, draw: [[0, 0, 0, 0]] }, v = { stand: 0, walk: 1.3, jog: 2.8 }[to];
    for (let i = 0; i < 60; i++) { if (i === 12) Object.assign(p, { was: from, clip: to, blend: 1, v }); p.blend = max(0, p.blend - 3.2 / 60); if (i >= 12) p.draw[0][0] += v / 60; pose(out, 0, s, p, i / 60, motion, 1, { lend: (Q) => borrow(Q, runner(person)) }); assert.ok(out.every(Number.isFinite), `${person.name}, from ${from} to ${to}: nothing is left of them in picture ${i}`); }
  }
});
