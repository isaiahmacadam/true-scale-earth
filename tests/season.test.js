// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { KINDS, look, table } from '../src/life/season.js';

test('the kinds of trees are the same ones the map uses, in the same order', () => {
  const names = readFileSync(new URL('../pipeline/species.py', import.meta.url), 'utf8').match(/^YEARS = \(([^)]*)\)/m)[1].split(',').map((s) => s.trim().replaceAll('"', '')); assert.deepEqual(KINDS.map((k) => k.name), names);
});
test('evergreens never change, all others are bare in January and green in July', () => {
  KINDS.forEach((k, i) => { const jan = look(i, 15), jul = look(i, 196); assert.equal(jul.leaf, 1, k.name); assert.equal(jul.turned, 0, k.name); assert.equal(jan.leaf, i ? 0 : 1, k.name); assert.equal(jan.bloom, 0, k.name); });
});
test('the cherries bloom one after the other, and October has the most colour', () => {
  assert.equal(look(7, 92).bloom, 1); assert.ok(look(8, 92).bloom < .05); assert.equal(look(8, 115).bloom, 1); assert.equal(look(7, 115).bloom, 0); assert.ok(look(3, 299).turned > .9 && look(3, 299).leaf > .9);
});
test('nothing jumps from one day to the next, not even at new year', () => {
  KINDS.forEach((k, i) => { for (let d = 1; d <= 365; d++) { const a = look(i, d), b = look(i, d % 365 + 1); for (const q of ['leaf', 'turned', 'bloom', 'petals', 'leaves']) assert.ok(Math.abs((q === 'turned' ? a.turned * a.leaf - b.turned * b.leaf : a[q] - b[q])) < .2, `${k.name} ${q} day ${d}`); } });
});
test('the table holds only sound numbers', () => { for (let d = 1; d <= 366; d += 5) for (const v of table(d)) assert.ok(v >= 0 && v <= 1.1); });
