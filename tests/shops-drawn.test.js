// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Every shop front in the city data is really built, whole, in the wall that the pipeline chose for it: also under a gable, below a low roof and where the street climbs.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs'; import { read, readShops } from './shops-read.js';
import '../src/city/terrain.js';      // so that the tile worker can read the land from the file

const base = new URL('../public/data/vancouver/', import.meta.url);
test('no shop front goes missing between the city data and the street', async () => {
  const man = JSON.parse(readFileSync(new URL('city.json', base))), { tiles, all } = readShops(base), send = globalThis.postMessage, get = globalThis.fetch, lost = []; let got;
  globalThis.postMessage = (o) => { got = o; }; globalThis.fetch = async (u) => new Response(readFileSync(new URL(u)));
  try {
    await import('../src/city/tile.worker.js'); await globalThis.onmessage({ data: { init: { terrain: read(new URL('terrain.bin', base)), extent: man.extent, sea: man.seaLevel, shops: read(new URL('shops.bin', base)), rooms: [] } } });
    for (const id of tiles) { await globalThis.onmessage({ data: { id, near: false, url: new URL(`tiles/${id}.bin`, base).href } }); assert.ok(!got.error, got.error); for (const s of all) if (s.id === id && !got.shops.some((g) => Math.hypot(g.x - s.x, g.y - s.y) < .6)) lost.push(`${s.name || s.type} ${s.no} at ${s.x.toFixed(0)}, ${s.y.toFixed(0)}`); }
  } finally { globalThis.postMessage = send; globalThis.fetch = get; }
  assert.deepEqual(lost, []);
});
