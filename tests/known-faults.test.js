// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { knownFaults, noWorse, readFault } from '../tools/known-faults.mjs';
import { FIRST, limitsOf, measured, tighten, write } from '../tools/limits.mjs';

test('a fault that main has already is let through, and a worse or a new one is not', () => {
  const known = { 'vancouver ground, gap': 6585, 'vancouver robot rider on # km, drop': 17 };
  assert.deepEqual(readFault('WRONG vancouver ground, gap: 6585, limit 2906'), ['vancouver ground, gap', 6585]);
  assert.ok(noWorse('vancouver ground, gap: 6585, limit 2906', known)); assert.ok(noWorse('vancouver robot rider on 1702 km, drop: 12, limit 8', known));
  assert.ok(!noWorse('vancouver ground, gap: 6586, limit 2906', known)); assert.ok(!noWorse('vancouver ground, crack: 1, limit 0', known));
});
test('a broken rule is never a known fault', () => { for (const l of ['private: access key in a.js:1', 'roam vancouver stopped with an error', '3 files to remove']) assert.ok(!noWorse(l, knownFaults())); });
test('limits go down to what was reached, with a little room, and never up', () => {
  const limits = { cityMB: 500, startMB: 6, paths: 426, ponds: 0, bent: 25900, paving: { hole: 108, step: 544 }, names: ['three'], speed: { phone: { pressed: { 'the pond': [2.4, 300] } } } };
  const log = ['ok    vancouver total size: 26.2 MB, limit 500 MB [cityMB=26.2]', 'ok    vancouver holes: 50, limit 108 [paving/hole=50]', 'WRONG vancouver steps: 600, limit 544 [paving/step=600]', 'ok    vancouver holes: 40, limit 108 [paving/hole=40]',
    'ok    vancouver ponds: 0, limit 0 [ponds=0]', 'ok    vancouver paths: 425, limit 426 [paths=425]', 'ok    phone: 2.00 million triangles and 250 draw calls at the pond, limits 2.4 and 300 [speed/phone/pressed/the pond/0=2] [speed/phone/pressed/the pond/1=250]', 'ok    something else [nowhere=1]'].join('\n');
  const { limits: now, lower } = tighten(limits, log); assert.equal(lower.length, 4); assert.equal(now.cityMB, 28.82); assert.equal(now.paving.hole, 51); assert.equal(now.paving.step, 544); assert.equal(now.paths, 426); assert.equal(now.ponds, 0); assert.deepEqual(now.speed.phone.pressed['the pond'], [2.2, 275]); assert.equal(limits.paving.hole, 108);
  assert.deepEqual(tighten(now, log).lower, [], 'a second run changes nothing');
});
test('limits.json keeps its shape when numbers change, and every limit in it knows its own name', () => {
  const text = readFileSync(new URL('../tools/limits.json', import.meta.url), 'utf8'), limits = JSON.parse(text); assert.equal(write(text, limits), text); limits.paving.hole = 7; assert.deepEqual(JSON.parse(write(text, limits)), limits); assert.equal(write(text, limits).split('\n').length, text.split('\n').length);
  const l = limitsOf(FIRST); assert.equal(measured(l.paving.hole, 97), ' [paving/hole=97]'); assert.equal(measured(0, 3), ''); assert.ok(97 <= l.paving.hole); assert.equal(`${l.startKB}`, '450'); assert.equal(l.libraries.length, 4);
  assert.deepEqual(readFault('WRONG vancouver ground, gap: 6585, limit 2906 [ground/gap=6585]'), ['vancouver ground, gap', 6585]);
});
