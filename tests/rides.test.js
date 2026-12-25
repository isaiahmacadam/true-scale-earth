// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dealt, share } from '../tools/rides.mjs';

test('every ride belongs to exactly one part, whatever the number of parts', () => {
  const all = Array.from({ length: 17 }, (_, i) => i); for (const n of [1, 2, 6, 20]) assert.deepEqual(Array.from({ length: n }, (_, k) => share(all, `${k + 1}/${n}`)).flat().sort((a, b) => a - b), all);
  for (const bad of ['0/6', '7/6', 'x']) assert.throws(() => share(all, bad), /--part/);
});
test('a second city leaves the rides of the first one in their part', () => {
  const jobs = ['a', 'b', 'c', 'd', 'e', 'f', 'g']; for (const part of ['1/3', '2/3', '3/3']) assert.deepEqual(dealt(['new', 'old'], jobs, part).filter(([, city]) => city === 'old'), dealt(['old'], jobs, part));
});
test('the workflows ask for all parts', () => {
  for (const f of ['checks', 'publish']) { const parts = readFileSync(`.github/workflows/${f}.yml`, 'utf8').match(/part: \[(.*)\]/)[1].match(/\d+\/\d+/g), n = parts.length; assert.deepEqual(parts, Array.from({ length: n }, (_, k) => `${k + 1}/${n}`)); }
});
