// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import test from 'node:test';
import assert from 'node:assert/strict';
import { oneColour } from '../tools/one-colour.mjs';

test('a picture on which nothing was drawn is noticed, and a dark night is not taken for one', async (t) => {
  let paint; Object.assign(globalThis, { Image: class { width = 120; height = 63; async decode() {} }, OffscreenCanvas: class { constructor(w, h) { this.n = w * h * 4; } getContext() { return { drawImage() {}, getImageData: () => ({ data: Uint8ClampedArray.from({ length: this.n }, (_, i) => i % 4 === 3 ? 255 : paint(i >> 2, i & 3)) }) }; } } }); t.after(() => { delete globalThis.Image; delete globalThis.OffscreenCanvas; });
  const one = (f) => { paint = f; return oneColour(''); };      // in a real browser, under the website's rules: tools/check-one-colour.mjs
  assert.equal(await one(() => 0), true, 'black'); assert.equal(await one((i, k) => [200, 120, 40][k]), true, 'orange');
  assert.equal(await one((i) => i === 700 ? 1 : 0), false, 'one dim lamp at night'); assert.equal(await one((i, k) => k === 2 ? i % 90 : 100), false, 'only one of the three colors changes');
});
