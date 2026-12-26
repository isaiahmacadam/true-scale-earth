// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { parse } from '../src/city/format.js';
import { paved } from '../src/city/foot.js';
import { rims } from '../src/city/seams.js';
import '../src/city/terrain.js';
import '../src/city/tile.worker.js';

test('the edge of the lawn leaves the gravel beside it bare', async (t) => {
  const base = new URL('../public/data/vancouver/', import.meta.url), man = JSON.parse(readFileSync(new URL('city.json', base)));
  const raw = gunzipSync(readFileSync(new URL('terrain.bin', base))), terrain = parse(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength));
  let tile;
  t.mock.method(globalThis, 'fetch', async (url) => new Response(readFileSync(new URL(url))));
  const previous = globalThis.postMessage;
  try {
    globalThis.postMessage = (o) => { if (o.ground) tile = o; };
    await globalThis.onmessage({ data: { init: { terrain, extent: man.extent, sea: man.seaLevel } } });
    await globalThis.onmessage({ data: { id: '10_14', url: new URL('tiles/10_14.bin', base).href, near: true } });
  } finally { globalThis.postMessage = previous; }
  const k = (3634 - tile.y) * man.tile + 1560 - tile.x, edge = new Map(Array.from(tile.rim, (r) => [r >>> 5, r & 31]));
  assert.equal(tile.foot[k], 8); assert.equal(tile.foot[k + man.tile], 2);
  assert.equal(edge.get(k), 16, 'the whole square metre is gravel');
  assert.equal(edge.get(k + man.tile), 12, 'four of the sixteen parts of the next metre are lawn');
});

test('shore sand still keeps grass off where it meets the lawn', () => {
  assert.equal(paved(32), false, 'whole metres of shore sand stay soft');
  const foot = new Uint8Array(400 * 400).fill(2); foot[0] = 32;
  const P = { a: [0, 0, 0, 1, 0, 0, 1, 0, -1, 0, 0, -1] }, A = { a: [32, 0, 0, 0] }, I = { a: [0, 1, 2, 0, 2, 3], n: 6 };
  assert.equal(rims(foot, P, A, I).find((r) => r >>> 5 === 0), 16);
});
