// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// A building that gets real shop fronts keeps the plain shop windows on its other sides, such as the side street.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib'; import { parse } from '../src/city/format.js';
import '../src/city/terrain.js';      // so that the tile worker can read the land from the file

const base = new URL('../public/data/vancouver/', import.meta.url), raw = (n) => { const b = gunzipSync(readFileSync(new URL(n, base))); return parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); };
// the walls of a tile by their size and direction, and how many of each kind have shop windows
const walls = ({ pos: P, nor: N, fac, sty: S }) => {      // the measures come in whole centimetres
  const F = Float32Array.from(fac, (v) => v / 100), out = new Map(); for (let i = 0; i + 3 < P.length / 3; i++) { if (N[i * 4 + 1] || F[i * 4] !== 0 || F[(i + 1) * 4] !== F[i * 4 + 2] || F[i * 4 + 2] < 4.6) continue; const k = [...F.subarray(i * 4, i * 4 + 16)].map((v) => v.toFixed(2)).join() + [N[i * 4], N[i * 4 + 2], S[i * 4], S[i * 4 + 2]], w = out.get(k) || { n: 0, shop: 0 }; w.n++; w.shop += (S[i * 4 + 1] & 33) === 1; out.set(k, w); i += 3; }
  return out;
};
test('walls without a real front look the same whether their building has shops or not', async () => {
  const man = JSON.parse(readFileSync(new URL('city.json', base))), shops = raw('shops.bin'), send = globalThis.postMessage, get = globalThis.fetch; let got, same = 0;
  globalThis.postMessage = (o) => { got = o; }; globalThis.fetch = async (u) => new Response(readFileSync(new URL(u))); await import('../src/city/tile.worker.js');
  const tile = async (at, list) => { const [i, j] = at.map((v, k) => Math.floor((v - man.grid[k]) / man.tile)); await globalThis.onmessage({ data: { init: { terrain: raw('terrain.bin'), extent: man.extent, sea: man.seaLevel, shops: list } } }); await globalThis.onmessage({ data: { id: `${i}_${j}`, near: false, url: new URL(`tiles/${i}_${j}.bin`, base).href } }); assert.ok(!got.error, got.error); return got; };
  for (const at of [[-1420, 409], [-60, -40]]) {     // Denman at Davie, Robson at Granville
    const plain = walls((await tile(at)).build), t = await tile(at, shops), real = walls(t.build); for (let i = 0, { nor: N, col: C } = t.build; i < C.length; i += 4) assert.ok(N[i + 1] || C[i + 3] < 128, 'an upright wall is drawn as a roof'); assert.ok(t.shops.length > 5, 'shops in the tile');
    for (const [k, w] of plain) { const r = real.get(k); if (!w.shop || r?.n !== w.n) continue; same++; assert.equal(r.shop, w.shop, `a wall of ${k.split(',')[2]} m lost its shop windows`); }
  }
  globalThis.postMessage = send; globalThis.fetch = get; assert.ok(same > 40, `only ${same} walls compared`);
});
