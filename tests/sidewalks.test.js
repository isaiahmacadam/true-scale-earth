// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib';
import { parse } from '../src/city/format.js'; import { trimmed } from '../src/city/ledges.js'; import { STYLE } from '../src/city/styles.js';
import '../src/city/terrain.js';      // so that the tile worker can read the land from the file

const SIDEWALK = [1, 11], PIT = 4;                  // materials of the ground, and a kind of paint
const base = new URL('../public/data/vancouver/', import.meta.url), raw = (n) => { const b = gunzipSync(readFileSync(new URL(n, base))); return parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); }, man = JSON.parse(readFileSync(new URL('city.json', base)));
// Which way slabs lie at a place, in degrees, from what a tile says (pipeline/21_slabs.py): a direction, or the centre of a bend, which starts again every 2048 m
const lies = (v, x, y) => { if (v < 256) return v / 255 * 180; const from = (p, n) => { const e = p - n / 2; return e - Math.round(e / 2048) * 2048; }; return 90 + 180 / Math.PI * Math.atan2(from(y, v >> 16 & 255 | (v >> 4 & 15) << 8), from(x, v >> 8 & 255 | (v & 15) << 8)); };
const askew = (a, b) => Math.abs(((a - b) % 90 + 135) % 90 - 45);      // square slabs look the same after a right angle

test('slabs lie the same way from square to square on the whole map, also round a slow bend', () => {
  const all = new Map(), W = Math.round(man.tile / 8), found = { slab: [0, 0], slabp: [0, 0] }; let bends = 0; for (const [i, j] of man.tiles) all.set(`${i}_${j}`, raw(`tiles/${i}_${j}.bin`));
  for (const [i, j] of man.tiles) for (const name of ['slab', 'slabp']) {
    const tile = (a, b) => all.get(`${a}_${b}`)?.[name], own = tile(i, j); assert.equal(own?.length, W * W, `tile ${i}_${j} has no ${name}: run pipeline/21_slabs.py`);
    for (let k = 0; k < own.length; k++) for (const [a, b] of [[1, 0], [0, 1]]) {
      const u = k % W + a, v = Math.floor(k / W) + b, next = (u < W && v < W ? own : tile(i + (u === W), j + (v === W)))?.[v % W * W + u % W]; if (own[k] > 255 && a) bends++; if (!own[k] || !next) continue;
      const x = man.grid[0] + i * man.tile + (k % W) * 8 + 4 + a * 4, y = man.grid[1] + j * man.tile + Math.floor(k / W) * 8 + 4 + b * 4; found[name][0]++; if (askew(lies(own[k], x, y), lies(next, x, y)) > 4) found[name][1]++;
    }
  }
  assert.ok(bends > 1000, 'no slabs lie round a bend'); for (const [name, [n, bad]] of Object.entries(found)) assert.ok(bad < n * .02, `${name}: ${bad} of ${n} neighbouring squares meet at an odd angle`);
});

test('the panels of a sidewalk follow its streets: a few directions in a tile, not one for every corner of a lot', async () => {
  let got; const send = globalThis.postMessage, get = globalThis.fetch; globalThis.postMessage = (o) => { got = o; }; globalThis.fetch = async (u) => new Response(readFileSync(new URL(u))); await import('../src/city/tile.worker.js'); await globalThis.onmessage({ data: { init: { terrain: raw('terrain.bin'), extent: man.extent, sea: man.seaLevel } } });
  let pits = 0;
  for (const [x, y] of [[300, 300], [700, -100], [100, -400], [-874, -889]]) {      // downtown, Robson Street, the north end of Burrard Bridge
    const [i, j] = [x - man.grid[0], y - man.grid[1]].map((v) => Math.floor(v / man.tile)); await globalThis.onmessage({ data: { id: `${i}_${j}`, near: true, body: true, url: new URL(`tiles/${i}_${j}.bin`, base).href } }); assert.ok(!got.error, got.error);
    const ox = man.grid[0] + i * man.tile, oy = man.grid[1] + j * man.tile, { pos: P, mat, idx } = got.ground, edges = new Map(), at = (v) => `${Math.round(P[v * 3] * 20)},${Math.round(P[v * 3 + 2] * 20)}`; let seam = 0, all = 0;
    for (let q = 0; q < idx.length; q += 3) {
      const m = mat[idx[q] * 4], c = idx[q] * 4, way = mat[c + 1] | mat[c + 2] << 8 | mat[c + 3] << 16; if (!SIDEWALK.includes(m)) continue;
      for (let k = 0; k < 3; k++) {
        const a = idx[q + k], b = idx[q + (k + 1) % 3], key = [at(a), at(b)].sort().join(' '), other = edges.get(key); if (other === undefined) { edges.set(key, way); continue; }
        const L = Math.hypot(P[a * 3] - P[b * 3], P[a * 3 + 2] - P[b * 3 + 2]), x = ox + (P[a * 3] + P[b * 3]) / 2, y = oy - (P[a * 3 + 2] + P[b * 3 + 2]) / 2; all += L; if (askew(lies(other, x, y), lies(way, x, y)) > 1.5) seam += L;
      }
    }
    for (const q of got.paint.idx) if (got.paint.mat[q * 4] === PIT) pits += 1 / 3;
    assert.ok(seam < all * .03, `tile ${i}_${j}: ${seam.toFixed(0)} m of seams where panels meet at an odd angle`);
  }
  globalThis.postMessage = send; globalThis.fetch = get; assert.ok(pits > 40, 'street trees stand in the bare concrete');
});

test('ledges stand out from old fronts, on the sides that look at a street and nowhere else', () => {
  const ring = [[0, 0], [20, 0], [20, 12], [0, 12]], st = { style: STYLE.brick, front: 5, seed: 5, fh: 85, flags: 0, rgb: [120, 60, 50] }, make = (o, street) => { const p = []; trimmed(STYLE, { ...st, ...o }, ring, 5, 19, street, (look, n, c) => p.push(...c)); return p; };
  const p = make({}, (x, y) => y < 1); assert.ok(p.length > 0); assert.ok(p.some(([, y]) => y < -.3), 'the cornice stands out'); assert.ok(p.every(([, y]) => y > -.6 && y < .1), 'a wall away from the street has a ledge'); assert.ok(p.every(([, , z]) => z > 5.3 && z < 19.2), 'a ledge floats or lies on the ground');
  assert.equal(make({}, () => false).length, 0); assert.equal(make({ style: STYLE.glass }, () => true).length, 0);
});
test('a ledge over the ground floor stops beside a lobby and goes on behind it', () => {
  const ring = [[0, 0], [20, 0], [20, 12], [0, 12]], st = { style: STYLE.brick, front: 5, seed: 5, fh: 85, flags: 0, rgb: [120, 60, 50] }, faces = []; trimmed(STYLE, st, ring, 5, 19, (x, y) => y < 1, (look, n, c) => faces.push(c), [{ a: [6, 0], t: [1, 0], W: 7, top: 11.5 }]);
  const low = faces.filter((c) => c.every(([, , z]) => z < 11)), spans = low.map((c) => [Math.min(...c.map(([x]) => x)), Math.max(...c.map(([x]) => x))]); assert.ok(spans.some(([, b]) => Math.abs(b - 6) < .01) && spans.some(([a]) => Math.abs(a - 13) < .01)); assert.ok(spans.every(([a, b]) => b < 6.01 || a > 12.99), 'a ledge runs across the lobby');
  assert.ok(faces.some((c) => c.every(([, , z]) => z > 17) && c.some(([x]) => x < 1) && c.some(([x]) => x > 19)), 'the cornice stays whole');
});
