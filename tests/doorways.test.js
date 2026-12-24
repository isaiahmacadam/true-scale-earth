// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// No lawn grows in a shop's doorway or along its wall. Looked at in the finished tiles, as the game draws them, because two sources can each
// bring grass there: the map's lawn that ends at the wall (paved by pipeline/22_paths.py), and ground behind the wall that stands higher than
// the floor of a door set back into it (f.back in src/city/tile.worker.js). On its own: node --test tests/doorways.test.js
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs'; import { read, readShops } from './shops-read.js';
import { isShop } from '../src/city/shopfronts.js';
import '../src/city/terrain.js';      // so that the tile worker can read the land from the file

const base = new URL('../public/data/vancouver/', import.meta.url), LAWN = new Set([2, 9, 10]);      // grass, forest, turf: numbers of M in tile.worker.js
const BESIDE = [.1, .25, .4], INSIDE = [-.3, -.6], CELL = 2;                                       // m before the wall, and behind it

// the triangles of the ground near shops, by squares of 2 m, to ask what lies on top at a place. What is painted `over` it (paving, bands, curbs) is drawn in front of ground at the same height, and is never lawn
function ground(meshes) {
  const cells = new Map(), key = (x, y) => Math.floor(x / CELL) * 4096 + Math.floor(y / CELL);
  for (const { pos, mat, idx, over } of meshes) { const P = (i) => [pos[i * 3], -pos[i * 3 + 2], pos[i * 3 + 1]];
  for (let k = 0; k < idx.length; k += 3) { const t = [P(idx[k]), P(idx[k + 1]), P(idx[k + 2])], [x0, x1, y0, y1] = [0, 1].flatMap((d) => [Math.min(...t.map((p) => p[d])), Math.max(...t.map((p) => p[d]))]); t.m = over ? 0 : mat[idx[k] * 4]; t.up = over ? .05 : 0; for (let x = Math.floor(x0 / CELL); x <= x1 / CELL; x++) for (let y = Math.floor(y0 / CELL); y <= y1 / CELL; y++) { const c = x * 4096 + y; if (!cells.has(c)) cells.set(c, []); cells.get(c).push(t); } } }
  return (x, y) => {
    let top = null; for (const t of cells.get(key(x, y)) || []) {
      const [a, b, c] = t, d = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]); if (Math.abs(d) < 1e-9) continue;
      const u = ((x - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (y - a[1])) / d, v = ((b[0] - a[0]) * (y - a[1]) - (x - a[0]) * (b[1] - a[1])) / d; if (u < 0 || v < 0 || u + v > 1) continue;
      const z = a[2] + (b[2] - a[2]) * u + (c[2] - a[2]) * v + t.up; if (!top || z > top.z) top = { z, m: t.m };
    } return top;
  };
}

test('no lawn in a shop doorway or along a shop\'s wall', async () => {
  const man = JSON.parse(readFileSync(new URL('city.json', base))), { tiles } = readShops(base), send = globalThis.postMessage, get = globalThis.fetch, bad = []; let got, n = 0;
  globalThis.postMessage = (o) => { got = o; }; globalThis.fetch = async (u) => new Response(readFileSync(new URL(u)));
  try {
    await import('../src/city/tile.worker.js'); await globalThis.onmessage({ data: { init: { terrain: read(new URL('terrain.bin', base)), extent: man.extent, sea: man.seaLevel, shops: read(new URL('shops.bin', base)), rooms: [] } } });
    for (const id of tiles) {
      await globalThis.onmessage({ data: { id, near: true, url: new URL(`tiles/${id}.bin`, base).href } }); assert.ok(!got.error, got.error); const at = ground([got.ground, { ...got.paint, over: true }]);
      for (const f of got.shops) {
        if (!isShop(f.type)) continue; n++; const ends = f.W / 2 - .4; let where = null;
        for (let k = -ends; k <= ends && !where; k += Math.min(.6, Math.max(ends, .3))) for (const d of f.back ? BESIDE : [...BESIDE, ...INSIDE]) {
          const g = at(f.x - got.x + f.t[0] * k + f.o[0] * d, f.y - got.y + f.t[1] * k + f.o[1] * d); if (g && LAWN.has(g.m) && (d > 0 || g.z > f.z)) { where = d > 0 ? 'along its wall' : 'inside its door'; break; }
        }
        if (where) bad.push(`${f.x.toFixed(0)}, ${f.y.toFixed(0)}: ${where}`);
      }
    }
  } finally { globalThis.postMessage = send; globalThis.fetch = get; }
  assert.ok(n > 1000, `only ${n} shops`); assert.deepEqual(bad, [], `${bad.length} of ${n} shops have lawn at the wall. Run pipeline/22_paths.py again, and see the head of this file`);
});
