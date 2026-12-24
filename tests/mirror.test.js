// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import test from 'node:test'; import assert from 'node:assert/strict'; import { heights } from '../src/world/mirror.js';
const N = 300, up = new Uint8Array(N * N); up[150 * N + 201] = 90; const sky = { e: [0, 0, N * 2, N * 2], w: N, h: N, built: (k) => up[k], man: {}, t: { w: 60, h: 60, cm: new Uint16Array(3600).fill(2100) } };
test('a thin tower is in every size of square, so the mirror cannot stride over it', () => {
  heights(sky).forEach(({ data, width, height }, l) => { const c = 4 << l; assert.equal(data.length, width * height); assert.equal(data[Math.floor(300 / c) * width + Math.floor(402 / c)], 91); assert.equal(data.filter((v) => v).length, 1, 'nothing else stands out'); });
});
test('a boat is mirrored as high as its hull and where it lies, not as a wide block up to the top of its mast', () => {
  const d = heights({ ...sky, built: () => 0, man: { boats: [302, 402, 0, 12, 4, 1] }, t: { w: 60, h: 60, cm: new Uint16Array(3600).fill(2000) } })[0], hit = []; d.data.forEach((v, i) => v && hit.push([v, i % d.width, Math.floor(i / d.width)]));
  assert.ok(hit.length === 3 && hit.every(([v]) => v >= 1 && v <= 3), JSON.stringify(hit));
});
