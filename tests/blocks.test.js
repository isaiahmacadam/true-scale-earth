// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The ground in memory: decks and rideable places kept in squares say exactly what the file says, in this thread and in the next.
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib';
import { Blocks, gather } from '../src/city/blocks.js'; import { Terrain } from '../src/city/terrain.js'; import { parse } from '../src/city/format.js';
test('squares give back every number of a grid, also at its edges', () => {
  const w = 70, h = 45, a = new Uint16Array(w * h); for (const [i, j, v] of [[0, 0, 7], [69, 44, 9], [31, 31, 1], [32, 32, 65535], [64, 3, 5]]) a[j * w + i] = v; const b = new Blocks(gather(a, w, h)); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) assert.equal(b.get(i, j), a[j * w + i]); const c = new Blocks({ ...b }); assert.equal(c.get(69, 44), 9);
});
test('the whole city: every deck cell and every rideable metre as in the file, in under a quarter of the room, and the same in a worker', () => {
  const dir = new URL('../public/data/vancouver/', import.meta.url), b = gunzipSync(readFileSync(new URL('terrain.bin', dir))), d = parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)), { extent } = JSON.parse(readFileSync(new URL('city.json', dir))), T = new Terrain(d, extent), { dw, dh, rw, rh } = d.meta; assert.equal(rw % 8, 0);
  let bad = 0; for (let j = 0, k = 0; j < dh; j++) for (let i = 0; i < dw; i++, k++) if (T.decks.get(i, j) !== d.deck[k]) bad++; for (let j = 0, k = 0; j < rh; j++) for (let i = 0; i < rw / 8; i++, k++) if (T.ride.get(i, j) !== d.rideable[k]) bad++; assert.equal(bad, 0);
  const size = T.decks.data.byteLength + T.ride.data.byteLength; assert.ok(size < (d.deck.byteLength + d.rideable.byteLength) / 4, `${(size / 1e6).toFixed(1)} MB`);
  const S = new Terrain(structuredClone(T.parts()), extent); for (let n = 0; n < 40000; n++) { const x = extent[0] + (extent[2] - extent[0]) * ((n * .61803) % 1), y = extent[1] + (extent[3] - extent[1]) * ((n * .7548) % 1); assert.equal(S.surface(x, y, 60), T.surface(x, y, 60)); }
});
