// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Every shop front in the city data is really built, whole, in the wall that the pipeline chose for it: also under a gable, below a low roof and where the street climbs.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs'; import { read, readShops } from './shops-read.js';
import { isShop } from '../src/city/shopfronts.js'; import '../src/city/terrain.js';      // so that the tile worker can read the land from the file

const base = new URL('../public/data/vancouver/', import.meta.url);
// The upright walls of a tile that cross the glass of a shop, where one looks in: .9 to 2.4 m above its floor, away from its ends. At the corner of
// a building the wall behind one window once stuck out through the window round the corner.
function inGlass({ build, shops }, id, man) {
  const { pos: P, idx: I } = build, [i, j] = id.split('_').map(Number), ox = man.grid[0] + i * man.tile, oy = man.grid[1] + j * man.tile, near = new Map(), found = [], key = (x, y) => Math.floor(x / 20) + '_' + Math.floor(y / 20);
  for (const s of shops) if (isShop(s.type)) for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const k = key(s.x + a * 20, s.y + b * 20); near.has(k) ? near.get(k).push(s) : near.set(k, [s]); }
  for (let q = 0; q < I.length; q += 3) {
    const T = [0, 1, 2].map((k) => { const v = I[q + k] * 3; return [P[v] + ox, oy - P[v + 2], P[v + 1]]; }), low = Math.min(...T.map((p) => p[2])), high = Math.max(...T.map((p) => p[2]));
    for (const s of near.get(key(T[0][0], T[0][1])) || []) {
      if (low > s.z + 2.4 || high < s.z + .9) continue; const L = T.map(([x, y]) => [(x - s.x) * s.t[0] + (y - s.y) * s.t[1], (x - s.x) * s.o[0] + (y - s.y) * s.o[1]]), at = [];
      for (const [a, b] of [[0, 1], [1, 2], [2, 0]]) { const [p, q] = [L[a], L[b]], e = p[1] + .08, f = q[1] + .08; if (e * f < 0) at.push(p[0] + (q[0] - p[0]) * e / (e - f)); }      // where it passes 8 cm behind the wall's line, just in front of the glass
      if (at.length && at.some((u) => Math.abs(u) < s.W / 2 - .45)) found.push(`${s.x.toFixed(0)}, ${s.y.toFixed(0)}`);
    }
  }
  return [...new Set(found)];
}
test('no shop front goes missing between the city data and the street', async () => {
  const man = JSON.parse(readFileSync(new URL('city.json', base))), { tiles, all } = readShops(base), send = globalThis.postMessage, get = globalThis.fetch, lost = [], poked = []; let got;
  globalThis.postMessage = (o) => { got = o; }; globalThis.fetch = async (u) => new Response(readFileSync(new URL(u)));
  try {
    await import('../src/city/tile.worker.js'); await globalThis.onmessage({ data: { init: { terrain: read(new URL('terrain.bin', base)), extent: man.extent, sea: man.seaLevel, shops: read(new URL('shops.bin', base)), rooms: [] } } });
    for (const id of tiles) { await globalThis.onmessage({ data: { id, near: false, url: new URL(`tiles/${id}.bin`, base).href } }); assert.ok(!got.error, got.error); for (const s of all) if (s.id === id && !got.shops.some((g) => Math.hypot(g.x - s.x, g.y - s.y) < .6)) lost.push(`${s.name || s.type} ${s.no} at ${s.x.toFixed(0)}, ${s.y.toFixed(0)}`); poked.push(...inGlass(got, id, man)); }
  } finally { globalThis.postMessage = send; globalThis.fetch = get; }
  assert.deepEqual(lost, []);
  // five places are known: on the map two buildings overlap there, or the corner is very sharp. Take a place out when it is repaired, add none
  const known = ['1552, -956', '-458, -1169', '369, -3194', '372, -3189', '424, -177']; assert.deepEqual(poked.filter((p) => !known.includes(p)), [], 'a wall of the building stands in the window of a shop');
});
