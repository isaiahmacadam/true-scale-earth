// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The new people move on their own feet: whoever hurries takes longer strides and then runs, and a foot that stands stays where it is.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { decode } from '../src/world/person-library.js';
import { BONES, LEGS, borrow, rig } from '../src/world/person-rig.js';
import { pose } from '../src/world/person-motion.js';
import { WEAR } from '../src/world/figures.js';
import { fits } from '../src/world/person-harbour.js';
import { People } from '../src/life/people.js';
import { Manners } from '../src/life/manners.js';
import { Slides, place } from './person-feet.js';

const catalog = JSON.parse(readFileSync('public/characters/catalog.json')), { cos, sin, hypot, max, min, abs } = Math, DT = 1 / 60;
const motions = new Map(catalog.map((c) => { const b = gunzipSync(readFileSync(`public/characters/${c.name}-motion.bin`)); return [c, decode(b.buffer.slice(b.byteOffset, b.byteOffset + b.length), true)]; }));
const runner = (person) => { const r = catalog.find((c) => c.run && c.woman === person.woman && c.build === 'slender'); return rig(motions.get(r), r); };
const runs = People.prototype.runs, clip = (p) => p.v < .12 ? 'stand' : runs(p) ? 'jog' : 'walk';

// somebody on their way. each: seconds, speed to reach, sideways, turn
const WAYS = {
  'off, hurrying, running and back': [[.6, 0], [2.4, 1.35], [2, 1.9], [2.4, 2.6], [2.2, 1.3], [1.4, 0]],
  'running for it': [[.4, 0], [3, 3.6], [1.6, 0]],
  'past somebody': [[1.5, 1.35], [.8, 1.35, .9], [1.2, 1.35], [.8, 1.35, -.9], [1, 1.35]],
  'round a corner': [[1.2, 1.3], [1.6, 1.2, 0, .95], [1.4, 1.3]],
  'aside, back and round on the spot': [[.5, 0], [.8, 0, 1.1], [.8, 0], [.8, -.7], [.8, 0], [1.2, 0, 0, 1.5], [.8, 0]],
};
function go(person, way, see, height = 1) {
  const motion = motions.get(person), p = { n: 3, phase: .3, height, grow: 1, d: 5, clip: 'stand', v: 0, look: 0, pace: 1.35, draw: [[0, 0, 0, 0]] }, s = { person }, out = new Float32Array(428); let x = 0, y = 0, a = .4, v = 0, side = 0, turn = 0, i = 0;
  for (const [secs, to, aside = 0, round = 0] of WAYS[way]) for (let k = 0; k < secs / DT; k++, i++) {
    const near = (a, b, most) => a + max(-most * DT, min(most * DT, b - a)); v = near(v, to, to > v ? 2.2 : 3); side = near(side, aside, 5); turn = near(turn, round, 6); a += turn * DT; x += (cos(a) * v - sin(a) * side) * DT; y += (sin(a) * v + cos(a) * side) * DT;
    p.v = max(0, v); p.clip = clip(p); p.draw[0] = [x, 0, -y, a]; pose(out, 0, s, p, i * DT, motion, 1, { lend: (R) => borrow(R, runner(person)) }); see(out, p, s, i, way);
  }
}

test('nobody slides: a foot stays where it stands, for everybody, whatever they do', () => {
  for (const person of catalog) for (const way in WAYS) {
    const S = new Slides(), R = rig(motions.get(person), person); go(person, way, (out, p, s, i) => S.see(out, 0, R, p, DT, i));
    const what = `${person.name}, ${way}`, [far, at] = S.far; assert.ok(far < .07, `${what}: a standing foot slid ${(far * 100).toFixed(1)} cm, picture ${at}`); assert.ok(S.share < .12, `${what}: ${(S.share * 100).toFixed(0)}% of the time a foot stands, it moves`);
    assert.ok(S.gap < .001, `${what}: the legs come apart by ${(S.gap * 1000).toFixed(1)} mm`); assert.ok(S.time > .6 * WAYS[way].reduce((n, w) => n + w[0], 0), `${what}: the feet never stand`);
  }
});

test('hurrying is longer strides and then a run, never a walk on fast forward', () => {
  for (const person of catalog) for (const height of [.93, 1.05]) go(person, 'off, hurrying, running and back', (out, p, s) => {
    if (s.mix < 1 || !s.often) return; const steps = s.often * 120, what = `${person.name} at ${p.v.toFixed(2)} m/s: ${steps.toFixed(0)} steps a minute`;
    if (s.run === 0 && p.clip === 'walk') { assert.ok(steps < 150, what); if (p.v > 1.85) assert.ok(steps > 112, what); if (abs(p.v - 1.35) < .02) assert.ok(steps > 88 && steps < 128, what); }
    if (s.run === 1 && p.v > 2) assert.ok(steps > 128 && steps < 185, what);
  }, height);
});

test('no part of the body jumps from one picture to the next', () => {
  const parts = { hips: [0, 45], head: [5, 60], 'left knee': [LEGS[0] + 1, 200], 'right knee': [LEGS[1] + 1, 200], 'left foot': [LEGS[0] + 2, 200], 'right foot': [LEGS[1] + 2, 200] };
  for (const person of catalog.filter((c, i) => c.run || i % 4 === 0)) for (const way in WAYS) {
    const R = rig(motions.get(person), person), was = [];
    go(person, way, (out, p, s, i) => { const [x, , z, a] = p.draw[0]; Object.entries(parts).forEach(([name, [bone, most]], k) => { const [f, r, u] = place(out, 0, bone, R.joint[bone]), at = [x + cos(a) * f + sin(a) * r, -z + sin(a) * f - cos(a) * r, u], w = was[k] ||= []; if (i > 5 && w.length > 1) { const jolt = hypot(...at.map((v, c) => v - 2 * w[1][c] + w[0][c])) * 1000; assert.ok(jolt < most, `${person.name}, ${way}, picture ${i}: ${name} jolts by ${jolt.toFixed(0)} mm`); } w.push(at); if (w.length > 2) w.shift(); }); });
  }
});

test('the run of a runner fits somebody else, with the hips where their own legs carry them', () => {
  for (const person of catalog.filter((c) => !c.run)) { const R = rig(motions.get(person), person), from = runner(person), t = borrow(R, from); assert.ok(t && t === R.run && t.q.length === from.run.frames * BONES * 4); const h = t.at[1] / R.joint[0][1], g = from.run.at[1] / from.joint[0][1]; assert.ok(abs(h - g) < .03, `${person.name}: ${h.toFixed(3)} against ${g.toFixed(3)}`); }
});

test('people hurry as much as they have to: some walk quicker, some jog a few steps, nobody with a cup, a phone, a shopping bag or a dog runs', () => {
  const M = new Manners({ list: [] }), at = (p, need, left) => p.pace * M.haste(p, need, left, p.pace); let jogs = 0, walks = 0;
  for (let k = 0; k < 60; k++) { const p = { pace: 1.05 + k % 6 * .09, height: 1, clip: 'walk' }, v = at(p, .3 + k % 10 * .12, .6 + k % 7 * .3); assert.ok(v > p.pace * 1.1 && v < 2.75); if (runs({ ...p, v })) jogs++; else walks++; for (const q of [{ holds: 'cup' }, { holds: 'phone' }, { wear: WEAR.tote }, { role: 'dog' }]) assert.ok(!runs({ ...p, ...q, v: at({ ...p, ...q }, 1.5, .5) })); }
  assert.ok(jogs > 8 && walks > 8, `${jogs} jog, ${walks} walk`);
  // whoever is one of the new people stays one, whatever their pace, and so does everybody else
  for (const wear of [0, WEAR.tote, WEAR.pack]) for (const holds of ['', 'pockets', 'cup', 'umbrella']) { const p = { role: 'walk', build: 'average', pace: 1.35, height: 1, n: 3, wear, holds }, kinds = [0, 1.35, 1.9, 2.6].map((v) => { p.v = v; p.clip = v ? People.prototype.moving.call(People.prototype, p) : People.prototype.standing(p); return fits(p); }); assert.equal(new Set(kinds).size, 1, `${holds} ${wear}: ${kinds}`); }
  // and nobody flickers between a walk and a run
  const p = { pace: 1.3, height: 1, clip: 'walk' }; let turns = 0; for (let i = 0; i < 300; i++) { p.v = 1.9 + .12 * sin(i / 5); const c = clip(p); if (c !== p.clip) turns++; p.clip = c; } assert.ok(turns < 2);
});
