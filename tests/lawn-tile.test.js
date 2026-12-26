// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { Group } from 'three';
import { parse } from '../src/city/format.js';
import { lawn, paved } from '../src/city/foot.js';
import { U } from '../src/core/shared.js';
import { Wear } from '../src/world/lawn.js';
import { BANDS } from '../src/world/grime.js';
import { allowsRoot, panels, topmost } from '../tools/check-paths.mjs';
import '../src/city/tile.worker.js';

// Run the actual worker in this thread. No graphics card is needed for the city's copy of the ground.
const hook = registerHooks({ resolve: (s, c, next) => s.endsWith('?worker') ? { url: 'data:text/javascript,export default class {}', shortCircuit: true } : next(s, c) });
const { City } = await import('../src/world/city.js'); hook.deregister();
const base = new URL('../public/data/vancouver/', import.meta.url), man = JSON.parse(readFileSync(new URL('city.json', base))), id = '-2_17';
const raw = gunzipSync(readFileSync(new URL('terrain.bin', base))), terrain = parse(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength));
const send = globalThis.postMessage, get = globalThis.fetch;
async function load(fineGrass, masksOnly = false) {
  let tile;
  try {
    globalThis.postMessage = (o) => { if (o.id === id) tile = o; };
    globalThis.fetch = async (u) => new Response(readFileSync(new URL(u)));
    await globalThis.onmessage({ data: { id, url: new URL(`tiles/${id}.bin`, base).href, body: false, near: true, fineGrass, masksOnly } });
  } finally { globalThis.postMessage = send; globalThis.fetch = get; }
  assert.ok(tile && !tile.error, tile?.error);
  return tile;
}
await globalThis.onmessage({ data: { init: { terrain, extent: man.extent, sea: man.seaLevel } } });
const d = await load(true), t = { ref: {}, group: new Group(), trees: [], objs: [] };
const city = Object.assign(Object.create(City.prototype), { man, tiles: new Map([[id, t]]), floors: 0, near: () => [t], floor() {}, detail() {}, mats: {} });
city.lawns(true); city.exact(t, d);

test('the exact ground brings lawn edges to the city, including after a change from Low', async () => {
  assert.ok(d.masks instanceof Uint32Array && d.masks.length > 100);
  assert.equal(t.masks, d.masks);
  const low = await load(false); assert.ok(!low.masks); assert.deepEqual(low.rim, d.rim);
  const later = await load(true, true); assert.ok(!later.ground); assert.deepEqual(later.masks, d.masks);
});

test('roots on the west strip and its tile stop at paving, curbs and paths over the lawn', () => {
  const size = man.tile, n = size * 2, ground = topmost(d.ground, size, 2, true), over = panels(d.paint, size);
  const data = new Uint8Array(256 * 256 * 4 * BANDS), old = U.uLitter.value;
  let roots = 0, strip = 0, curbs = 0, paths = 0;
  try {
    U.uLitter.value = { image: { data } };
    for (const u of [0, size]) for (const v of [0, size]) {
      const wear = new Wear(city); wear.update(d.x + (u + size / 2) / 2, d.y + (v + size / 2) / 2);
      for (let j = v; j < v + size; j++) for (let i = u; i < u + size; i++) {
        const k = j * n + i, m = ground[k], x = d.x + (i + .5) / 2, y = d.y + (j + .5) / 2;
        if (m === 12) curbs++;
        if (over[k] && lawn(m)) paths++;
        if (!allowsRoot(data, wear, x, y)) continue;
        if (over[k] || paved(m)) assert.fail(`root at ${x}, ${y} on material ${m}, path panel ${over[k]}`);
        roots++;
        if (x > -3050 && x < -3046 && y > 4762 && y < 4765) strip++;
      }
    }
  } finally { U.uLitter.value = old; }
  assert.ok(roots > 1000 && strip && curbs && paths, JSON.stringify({ roots, strip, curbs, paths }));
});
