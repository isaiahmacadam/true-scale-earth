// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Part of a picture is sent to the graphics card as a small picture of its own, never as the whole of a large one.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { onto, piece } from '../src/core/piece.js';

// a graphics card that keeps what it is given, row by row
const card = (w, h) => { const has = new Uint8Array(w * h * 4), sent = []; return { has, sent, copyTextureToTexture(from, to, region, at) { const { data, width, height } = from.image; assert.equal(region, null); assert.equal(data.length, width * height * 4); sent.push(data.byteLength); for (let j = 0; j < height; j++) has.set(data.subarray(j * width * 4, (j + 1) * width * 4), ((at.y + j) * w + at.x) * 4); } }; };

test('a part arrives where it belongs, and nothing else is sent', () => {
  const map = new THREE.DataTexture(new Uint8Array(32 * 32 * 4), 32, 32), c = card(32, 32); map.needsUpdate = true; const was = map.version; onto(c); piece(map, new Uint8Array(5 * 3 * 4).fill(7), 5, 3, 20, 10); onto(null);
  assert.deepEqual(c.sent, [60]); for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) assert.equal(c.has[(y * 32 + x) * 4], x >= 20 && x < 25 && y >= 10 && y < 13 ? 7 : 0); assert.equal(map.version, was, 'the whole picture does not go out again');
});
test('a picture that was never sent goes out as a whole first', () => { const map = new THREE.DataTexture(new Uint8Array(16), 2, 2), c = card(2, 2); onto(c); piece(map, new Uint8Array(4), 1, 1, 0, 0); assert.deepEqual([c.sent.length, map.version], [0, 1]); piece(map, new Uint8Array(4), 1, 1, 0, 0); onto(null); assert.deepEqual([c.sent.length, map.version], [1, 1]); });
test('nothing happens without a graphics card or without rows', () => { const map = new THREE.DataTexture(new Uint8Array(16), 2, 2), c = card(2, 2); piece(map, new Uint8Array(4), 1, 1, 0, 0); onto(c); piece(map, new Uint8Array(0), 2, 0, 0, 0); onto(null); assert.equal(c.sent.length, 0); });
