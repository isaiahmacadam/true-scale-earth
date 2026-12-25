// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// What makes the building of a tile fast must not change what is built.
import { test } from 'node:test'; import assert from 'node:assert/strict';
import { fill } from '../src/city/fill.js'; import { Blocks, gather } from '../src/city/blocks.js';

let seed = 7; const random = () => { seed = Math.imul(seed ^ (seed >>> 15), 0x2c1b3c6d) + 0x9e3779b9 | 0; return ((seed ^ (seed >>> 13)) >>> 0) / 4294967296; };

test('a triangle marks the half metres whose middle lies in it, in every map it is given, also across the border of the tile', () => {
  for (let k = 0; k < 40; k++) {
    const r = k % 4 ? 12 : 60, x = random() * 420 - 10, y = random() * 420 - 10, P = new Float32Array(9), a = new Uint8Array(80000), b = new Uint8Array(80000); for (let i = 0; i < 9; i += 3) { P[i] = x + (random() - .5) * r; P[i + 2] = -y + (random() - .5) * r; }
    fill([a, b], P, 0, 3, 6); assert.deepEqual(a, b); let n = 0; const side = (i, j, u, v) => (P[j] - P[i]) * (-v - P[i + 2]) - (P[j + 2] - P[i + 2]) * (u - P[i]);
    for (let j = 0; j < 800; j++) for (let i = 0; i < 800; i++) { const u = (i + .5) / 2, v = (j + .5) / 2, s = [side(0, 3, u, v), side(3, 6, u, v), side(6, 0, u, v)], near = Math.min(...s.map(Math.abs)) < 1e-3, on = !!(a[(j * 800 + i) >> 3] & 1 << ((j * 800 + i) & 7)); n += on; if (!near) assert.equal(on, s.every((q) => q > 0) || s.every((q) => q < 0), `${u}, ${v}`); }
    if (x > 40 && y > 40 && x < 360 && y < 360 && r === 60) assert.ok(n > 0);
  }
});
test('a triangle without any width marks nothing', () => { const a = new Uint8Array(80000); fill([a], new Float32Array([1, 0, -1, 5, 0, -5, 9, 0, -9]), 0, 3, 6); assert.ok(a.every((v) => !v)); });
test('where the map of bridges says that there is nothing, there is nothing', () => {
  const w = 200, h = 130, a = new Uint16Array(w * h); for (const [i, j] of [[5, 5], [64, 31], [199, 129], [120, 96]]) a[j * w + i] = 9; const b = new Blocks({ ...gather(a, w, h), w, h }); let bare = 0;
  for (let j = -3; j < h + 2; j++) for (let i = -3; i < w + 2; i++) { let any = false; for (let y = j; y < j + 4; y++) for (let x = i; x < i + 4; x++) any ||= x >= 0 && y >= 0 && x < w && y < h && a[y * w + x] > 0; const says = b.bare(i, j, i + 3, j + 3); bare += says; if (says) assert.ok(!any, `${i}, ${j}`); }
  assert.ok(bare > w * h * .5, 'most of it is known to be empty');
});
