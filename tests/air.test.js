// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import test from 'node:test'; import assert from 'node:assert/strict';
import { airLight, sunThrough, whiteAt, USED } from '../src/world/air.js';

const D = Math.PI / 180;
test('the sky is blue at noon, the low sun is red, and neither ever breaks', () => {
  const noon = airLight(1, Math.sin(50 * D), 50 * D); assert.ok(noon[2] > noon[0] * 2.5, 'blue straight up');
  const low = sunThrough(1 * D), high = sunThrough(60 * D); assert.ok(low[0] > low[2] * 20, 'red near the horizon'); assert.ok(high[2] > high[0] * .7, 'nearly white high up');
  let last = 0; for (let e = -30; e <= 90; e += .5) { const s = sunThrough(e * D), a = [airLight(1, Math.sin(e * D), e * D), airLight(.06, 0, e * D), airLight(.03, Math.cos(e * D), e * D)]; for (const c of [s, ...a]) for (const v of c) assert.ok(Number.isFinite(v) && v >= 0, `sun at ${e} degrees`); assert.ok(s[1] >= last - 1e-9, 'a higher sun is never weaker'); last = s[1]; }
});
test('the clear sky is blue down to the horizon as soon as the sun stands 4 degrees high, never green, and evening sun is gold', () => {
  for (const e of [4, 8, 20, 60]) for (const up of [.06, .2, .5]) { const w = whiteAt(e), c = airLight(up, 0, e * Math.PI / 180).map((v, i) => v * w[i]); assert.ok(c[2] > c[1] * 1.03, `sun ${e}, ${up} up: ${c}`); }
  assert.deepEqual(whiteAt(-6), [1, 1, 1], 'dusk and night keep their own colours');
  const s = sunThrough(8 * Math.PI / 180), top = Math.max(...s), [r, g, b] = s.map((v) => (v / top) ** USED); assert.ok(r === 1 && g > .62 && g < .8 && b > .25 && b < .5, `${[r, g, b]}`);
});
