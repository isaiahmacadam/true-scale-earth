// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Near the viewer the ground is drawn by squares of 100 m, each in its exact or in its simpler version (see detail() in world/city.js). Whatever
// mixture is drawn, nothing may stay open between two squares: one would see the sea below the city through the slit.
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib';
import { parse } from '../src/city/format.js'; import '../src/city/terrain.js';

const S = .5, N = 800;      // looked at every half metre of a tile
function covered(pos, idx, set = new Uint8Array(N * N)) {
  for (let q = 0; q < idx.length; q += 3) {
    const [a, b, c] = [idx[q] * 3, idx[q + 1] * 3, idx[q + 2] * 3], X = [pos[a], pos[b], pos[c]], Y = [-pos[a + 2], -pos[b + 2], -pos[c + 2]], w = (X[1] - X[0]) * (Y[2] - Y[0]) - (X[2] - X[0]) * (Y[1] - Y[0]); if (Math.abs(w) < 1e-6) continue;
    const from = (v) => Math.max(0, Math.floor(Math.min(...v) / S)), to = (v) => Math.min(N - 1, Math.ceil(Math.max(...v) / S));
    for (let j = from(Y); j <= to(Y); j++) for (let i = from(X); i <= to(X); i++) { const x = (i + .5) * S, y = (j + .5) * S, u = ((X[1] - x) * (Y[2] - y) - (X[2] - x) * (Y[1] - y)) / w, v = ((X[2] - x) * (Y[0] - y) - (X[0] - x) * (Y[2] - y)) / w; if (u >= -1e-6 && v >= -1e-6 && u + v <= 1 + 1e-6) set[j * N + i] = 1; }
  }
  return set;
}

test('no slit stays open between a square of exact ground and a simpler one', async () => {
  const base = new URL('../public/data/vancouver/', import.meta.url), raw = (n) => { const b = gunzipSync(readFileSync(new URL(n, base))); return parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); }, man = JSON.parse(readFileSync(new URL('city.json', base)));
  let got; const send = globalThis.postMessage, get = globalThis.fetch; globalThis.postMessage = (o) => { got = o; }; globalThis.fetch = async (u) => new Response(readFileSync(new URL(u))); await import('../src/city/tile.worker.js'); await globalThis.onmessage({ data: { init: { terrain: raw('terrain.bin'), extent: man.extent, sea: man.seaLevel } } });
  for (const [x, y] of [[1300, -1190], [900, -300], [-1460, 2950]]) {      // Science World, downtown, a steep wood
    const [i, j] = [x - man.grid[0], y - man.grid[1]].map((v) => Math.floor(v / man.tile)); await globalThis.onmessage({ data: { id: `${i}_${j}`, near: true, body: false, url: new URL(`tiles/${i}_${j}.bin`, base).href } }); assert.ok(!got.error, got.error);
    const { pos, idx, mid, part } = got.ground, whole = covered(pos, idx), simple = covered(pos, mid), all = new Uint32Array(idx.length + mid.length); all.set(idx); all.set(mid, idx.length);
    for (const odd of [0, 1]) {      // like a chessboard: every border has an exact and a simpler side
      const set = new Uint8Array(N * N); for (let k = 0; k < 16; k++) { const l = ((k & 3) + (k >> 2) & 1) === odd ? 0 : 2; covered(pos, all.subarray(part[k * 4 + l], part[k * 4 + l + 1]), set); }
      let open = 0; for (let q = 0; q < N * N; q++) if (whole[q] && simple[q] && !set[q]) open++; assert.ok(open * S * S < 3, `${open * S * S} m² of slits in the tile at ${x}, ${y}`);
    }
  }
  globalThis.postMessage = send; globalThis.fetch = get;
});
