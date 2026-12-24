// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The wind that the trees and the falling leaves see must be the one wind of the city, see src/world/wind.js.
import test from 'node:test'; import assert from 'node:assert/strict';
import { stir, GUST } from '../src/world/drift.js'; import { U } from '../src/core/shared.js'; import { Wind } from '../src/world/wind.js';

test('trees lean the way the wind blows, and its gusts travel along with it', () => {
  const w = new Wind(); w.mean = 5; U.uWind.value.w = 0; stir(w, .5); const v = U.uWind.value;
  assert.ok(Math.abs(v.x - Math.cos(w.toward)) < 1e-9 && Math.abs(v.y + Math.sin(w.toward)) < 1e-9, 'north is minus z in the drawn world'); assert.equal(v.z, 5); assert.equal(v.w, 2.5);
});
test('a tree stands still without wind', () => { assert.match(GUST, /return tall \* v \*/); });
