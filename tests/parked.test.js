// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The comparison of parked cars in two builds sees a neighbourhood that was emptied, and leaves everything else alone.
import test from 'node:test';
import assert from 'node:assert/strict';
import { FALL, lost, parkedIn } from '../tools/check-parked.mjs';

const town = (cars) => parkedIn([0, 1, 2, 3].flatMap((k) => Array.from({ length: cars(k) }, (_, i) => [k * 600 + i, 50])), [0, 1, 2, 3].map((k) => [k * 600 + 300, 50, 1000])), before = town(() => 100);
test('the same cars are fine, and a few less too', () => { const r = lost(before, town((k) => k === 1 ? 70 : 100)); assert.ok(r.fall > 0 && r.fall < FALL); assert.equal(r.emptied.length, 0); });
test('fewer cars everywhere are found', () => assert.ok(lost(before, town(() => 80)).fall > FALL));
test('one emptied neighbourhood is found, also when others got more cars', () => { const r = lost(before, town((k) => k === 2 ? 10 : 130)); assert.ok(r.fall < FALL); assert.deepEqual([r.emptied.length, r.emptied[0].x, r.emptied[0].now], [1, 1500, 10]); });
test('streets that are gone take their cars with them', () => { const now = parkedIn(Array.from({ length: 300 }, (_, i) => [Math.floor(i / 100) * 600 + i % 100, 50]), [0, 1, 2].map((k) => [k * 600 + 300, 50, 1000])); const r = lost(before, now); assert.equal(r.fall, 0); assert.equal(r.emptied.length, 0); });
