// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Values that a shader takes from one corner only: the browser is asked for the first corner, and what it finds there is what the last one said before.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync, readdirSync } from 'node:fs'; import { read, readShops } from './shops-read.js';
import { firstCorner, turned } from '../src/core/corner.js'; import '../src/city/terrain.js';

test('a turned triangle begins with its last corner and is seen from the same side', () => assert.deepEqual([...turned(new Uint16Array([1, 2, 3, 7, 8, 9]))], [3, 1, 2, 9, 7, 8]));
test('the browser is asked for the first corner where it can, and left alone where it can not', () => {
  const said = [], gl = { getExtension: (n) => n === 'WEBGL_provoking_vertex' ? { provokingVertexWEBGL: (k) => said.push(k) } : null }; assert.equal(firstCorner(gl), true); assert.deepEqual(said, [0x8E4D]);
  assert.equal(firstCorner({ getExtension: () => null }), false); assert.equal(firstCorner(undefined), false);
});
test('ground, walls and shops say the same as before', async () => {
  const base = new URL('../public/data/vancouver/', import.meta.url), man = JSON.parse(readFileSync(new URL('city.json', base))), send = globalThis.postMessage, get = globalThis.fetch, { tiles } = readShops(base); let got;
  globalThis.postMessage = (o) => { got = o; }; globalThis.fetch = async (u) => new Response(readFileSync(new URL(u))); await import('../src/city/tile.worker.js');
  const ask = async (id, first) => { await globalThis.onmessage({ data: { init: { terrain: read(new URL('terrain.bin', base)), extent: man.extent, sea: man.seaLevel, shops: read(new URL('shops.bin', base)), rooms: [], tuck: true, first } } }); await globalThis.onmessage({ data: { id, url: new URL(`tiles/${id}.bin`, base).href } }); assert.ok(!got.error, got.error); return got; };
  const said = (a, v) => a.slice(v * 4, v * 4 + 4).join(); let seen = 0;
  try {
    for (const id of [tiles[0], tiles[tiles.length >> 1], tiles.at(-1)]) {
      const was = await ask(id, false), now = await ask(id, true);
      for (const [g, h] of [[was.ground, now.ground], [was.light, now.light]]) for (const k of ['idx', 'mid']) for (let q = 0; q < (g[k]?.length || 0); q += 3) { seen++; if (said(g.mat, g[k][q + 2]) !== said(h.mat, h[k][q]) || g[k][q] !== h[k][q + 1]) assert.fail(`${id}: ground ${q}`); }
      for (const [what, g, k] of [...now.build.map((p) => ['wall', p, 'sty']), ['shop', now.shells, 'kind']]) for (let q = 0; q < (g?.idx.length || 0); q += 3) { seen++; const a = said(g[k], g.idx[q]); if (a !== said(g[k], g.idx[q + 1]) || a !== said(g[k], g.idx[q + 2])) assert.fail(`${id}: ${what} ${q}`); }
      assert.ok(now.shells?.idx.length, 'a tile with shops'); assert.ok(now.build.some((p) => p.idx.length), 'a tile with walls');
    }
  } finally { globalThis.postMessage = send; globalThis.fetch = get; } assert.ok(seen > 1e4);
});
test('whoever takes a value from one corner is known here', () => {
  // a new one gives all three corners of a triangle the same value, or turns its triangles as the ground does; then it may join this list
  const root = new URL('../src/', import.meta.url), known = ['core/materials.js', 'world/blooms.js', 'world/lens.js', 'world/past.js', 'world/shops.js', 'world/trees.js'];
  assert.deepEqual(readdirSync(root, { recursive: true }).map((f) => f.replaceAll('\\', '/')).filter((f) => f.endsWith('.js') && /\bflat (varying|in|out)\b/.test(readFileSync(new URL(f, root), 'utf8'))).sort(), known);
});
