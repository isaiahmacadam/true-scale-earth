// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import test from 'node:test'; import assert from 'node:assert/strict';
import { airLight, sunThrough } from '../src/world/air.js';

const D = Math.PI / 180;
test('the sky is blue at noon, the low sun is red, and neither ever breaks', () => {
  const noon = airLight(1, Math.sin(50 * D), 50 * D); assert.ok(noon[2] > noon[0] * 2.5, 'blue straight up');
  const low = sunThrough(1 * D), high = sunThrough(60 * D); assert.ok(low[0] > low[2] * 20, 'red near the horizon'); assert.ok(high[2] > high[0] * .7, 'nearly white high up');
  let last = 0; for (let e = -30; e <= 90; e += .5) { const s = sunThrough(e * D), a = [airLight(1, Math.sin(e * D), e * D), airLight(.06, 0, e * D), airLight(.03, Math.cos(e * D), e * D)]; for (const c of [s, ...a]) for (const v of c) assert.ok(Number.isFinite(v) && v >= 0, `sun at ${e} degrees`); assert.ok(s[1] >= last - 1e-9, 'a higher sun is never weaker'); last = s[1]; }
});
