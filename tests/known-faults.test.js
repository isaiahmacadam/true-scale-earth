// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import test from 'node:test';
import assert from 'node:assert/strict';
import { knownFaults, noWorse, readFault } from '../tools/known-faults.mjs';

test('a fault that main has already is let through, and a worse or a new one is not', () => {
  const known = { 'vancouver ground, gap': 6585, 'vancouver robot rider on # km, drop': 17 };
  assert.deepEqual(readFault('WRONG vancouver ground, gap: 6585, limit 2906'), ['vancouver ground, gap', 6585]);
  assert.ok(noWorse('vancouver ground, gap: 6585, limit 2906', known)); assert.ok(noWorse('vancouver robot rider on 1702 km, drop: 12, limit 8', known));
  assert.ok(!noWorse('vancouver ground, gap: 6586, limit 2906', known)); assert.ok(!noWorse('vancouver ground, crack: 1, limit 0', known));
});
test('a broken rule is never a known fault', () => { for (const l of ['private: access key in a.js:1', 'roam vancouver stopped with an error', '3 files to remove']) assert.ok(!noWorse(l, knownFaults())); });
