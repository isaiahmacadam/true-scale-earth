// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Every material goes through haze(). What hides the end of the world from high up must not touch a single dot below 500 m.
import test from 'node:test';
import assert from 'node:assert/strict';
import { COMMON } from '../src/core/shared.js';

const line = COMMON.match(/float end_ = ([^;]+);/)?.[1], smoothstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const end = line && new Function('smoothstep', 'l', 'y', `return ${line.replaceAll('cameraPosition.y', 'y')}`).bind(null, smoothstep);
test('up to 500 m the end of the world stays as it was, at every distance', () => { for (const y of [-3, 1.7, 60, 300, 499, 500]) for (let l = 0; l < 9e4; l += 500) assert.equal(end(l, y), 0, `${l} m away from ${y} m up`); });
test('from 3,500 m the last stretch is gone before the land and the sea end, and near things stay clear', () => {
  assert.equal(end(20000, 3500), 0); assert.equal(end(42000, 3500), 1); let last = 0; for (let y = 500; y <= 3500; y += 20) { const e = end(38000, y); assert.ok(e >= last && e - last < .03, `it comes slowly: ${y} m`); last = e; }
});
test('without it the haze is calculated as before', () => { assert.match(COMMON, /if \(l \* dens < \.002 && end_ <= 0\.\) return c;/); assert.match(COMMON, /uCover \* uCover\)\) \* \(1\. - end_\);/); });
