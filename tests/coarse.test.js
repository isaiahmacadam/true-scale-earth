// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib';
import { parse } from '../src/city/format.js'; import { coarse, flatter, single } from '../src/city/coarse.js';
import '../src/city/terrain.js';      // so that the tile worker can read the land from the file

const flat = ({ pos: P, idx }) => { let s = 0; for (let q = 0; q < idx.length; q += 3) { const [a, b, c] = [idx[q] * 3, idx[q + 1] * 3, idx[q + 2] * 3]; s += Math.abs((P[b] - P[a]) * (P[c + 2] - P[a + 2]) - (P[b + 2] - P[a + 2]) * (P[c] - P[a])) / 2; } return s; };

test('the light ground for far away covers the land once: no kerb spreads over a street, no meadow closes over a road', async () => {
  const base = new URL('../public/data/vancouver/', import.meta.url), raw = (n) => { const b = gunzipSync(readFileSync(new URL(n, base))); return parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); }, man = JSON.parse(readFileSync(new URL('city.json', base)));
  let got; const send = globalThis.postMessage, get = globalThis.fetch; globalThis.postMessage = (o) => { got = o; }; globalThis.fetch = async (u) => new Response(readFileSync(new URL(u))); await import('../src/city/tile.worker.js'); await globalThis.onmessage({ data: { init: { terrain: raw('terrain.bin'), extent: man.extent, sea: man.seaLevel } } });
  let shown = 0, all = 0, most = 0, corners = 0;
  for (const [x, y] of [[-1460, 2950], [-1500, 2500], [-300, -900], [300, 300], [900, -300]]) {      // steep woods with a road through them, the causeway, bridges, downtown
    const [i, j] = [x - man.grid[0], y - man.grid[1]].map((v) => Math.floor(v / man.tile)); await globalThis.onmessage({ data: { id: `${i}_${j}`, near: true, body: true, url: new URL(`tiles/${i}_${j}.bin`, base).href } }); assert.ok(!got.error, got.error);
    const full = flat({ ...got.ground, idx: single(got.ground.mid, got.ground.pos.length / 3) }), light = flat(got.light); shown += light; all += full; most = Math.max(most, light / full); corners += got.light.pos.length / 3 / (got.ground.pos.length / 3); assert.ok(!got.light.mat.some((m, k) => k % 4 === 0 && m === 12), 'a kerb is drawn');
  }
  globalThis.postMessage = send; globalThis.fetch = get; assert.ok(most < 1.03, `drawn ${most.toFixed(2)} times over`); assert.ok(shown > all * .97, `only ${(shown / all).toFixed(2)} of the land`); assert.ok(corners / 5 < .5, 'not light');
});

test('a narrow path keeps its width, and land on both sides of a road stays apart', () => {
  const pos = [], nor = [], mat = [], idx = [], strip = (z0, z1, m, n) => { const b = pos.length / 3; for (let i = 0; i <= n; i++) for (const z of [z0, z1]) { pos.push(i * 100 / n, 0, z); nor.push(0, 127, 0, 0); mat.push(m, 0, 0, 0); } for (let i = 0; i < n; i++) idx.push(b + i * 2, b + i * 2 + 1, b + i * 2 + 2, b + i * 2 + 2, b + i * 2 + 1, b + i * 2 + 3); };
  strip(0, 10, 9, 50); strip(10, 12, 3, 50); strip(12, 22, 9, 50); const g = { pos: new Float32Array(pos), nor: new Int8Array(nor), mat: new Uint8Array(mat), idx: new Uint32Array(idx) }, o = coarse(g);
  assert.ok(o.idx.length < g.idx.length * .4); const path = { pos: o.pos, idx: [...o.idx].filter((v, k, a) => o.mat[a[k - k % 3] * 4] === 3) }; assert.ok(Math.abs(flat(path) - 200) < 12, `${flat(path)} m² of path`); assert.ok(Math.abs(flat(o) - 2200) < 60);
});

test('the ground kilometres away needs far less, from the same corners, and still covers the land', async () => {
  const base = new URL('../public/data/vancouver/', import.meta.url), raw = (n) => { const b = gunzipSync(readFileSync(new URL(n, base))); return parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); }, man = JSON.parse(readFileSync(new URL('city.json', base))); let got; const send = globalThis.postMessage, get = globalThis.fetch; globalThis.postMessage = (o) => { got = o; }; globalThis.fetch = async (u) => new Response(readFileSync(new URL(u))); await import('../src/city/tile.worker.js'); await globalThis.onmessage({ data: { init: { terrain: raw('terrain.bin'), extent: man.extent, sea: man.seaLevel } } }); let few = 0, all = 0;
  for (const [x, y] of [[-1460, 2950], [-300, -900], [300, 300], [900, -300]]) {
    const [i, j] = [x - man.grid[0], y - man.grid[1]].map((v) => Math.floor(v / man.tile)); await globalThis.onmessage({ data: { id: `${i}_${j}`, near: false, body: true, url: new URL(`tiles/${i}_${j}.bin`, base).href } }); assert.ok(!got.error, got.error); const { light: d } = got; few += d.mid.length; all += d.idx.length; const s = flat({ ...d, idx: d.mid }) / flat(d); assert.ok(s > .93 && s < 1.07, `${s} of the land`); assert.ok(d.mid.every((k) => k * 3 < d.pos.length)); assert.equal(d.nor.length / 4, d.pos.length / 3); assert.equal(d.mat.length / 4, d.pos.length / 3);
  }
  globalThis.postMessage = send; globalThis.fetch = get; assert.ok(few < all * .6, `${few} of ${all}`);
});
test('a shape without anything to leave out stays as it is', () => { const d = { pos: new Float32Array([0, 0, 0, 200, 0, 0, 0, 0, 200]), nor: new Int8Array(12), mat: new Uint8Array(12), idx: new Uint32Array([0, 1, 2]) }, o = flatter(d); assert.deepEqual([...o.mid], [0, 1, 2]); assert.equal(o.pos.length, 9); });
