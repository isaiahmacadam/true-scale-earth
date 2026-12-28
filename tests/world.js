// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The published data and models around a point, put together the way the game does it, for tests that need the real city.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib';
import { parse } from '../src/city/format.js'; import { landOf } from '../tools/rock.mjs'; import { Solid } from '../src/world/solid.js'; import { Site } from '../src/world/site.js'; import { Skyline } from '../src/world/skyline.js'; import { Streets } from '../src/play/streets.js';

const root = new URL('../', import.meta.url), base = new URL('public/data/vancouver/', root);
export const man = JSON.parse(readFileSync(new URL('city.json', base)));
// at: a point, or a function that says which tiles are wanted from their south-west corner and size
export async function around(at, models, reach = 250) {
  const raw = (n) => { const b = gunzipSync(readFileSync(new URL(n, base))); return parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); }, terr = raw('terrain.bin'), T = landOf(terr, man, base), city = new Solid(man), S = man.tile, sky = new Skyline(T, raw('maps.bin'), man, raw('far.bin')), streets = new Streets(raw('streets.bin'));
  T.step = (x, y) => city.step(x, y); T.pier = (x, y) => city.pier(x, y); T.shore = (x, y) => city.shore(x, y); city.terrain = T; city.near = () => []; let berth, berths = [], planes = [], spare;
  for (const name of models) { if (!man.models.includes(name)) continue; const s = new Site(T); city.addPanels(s.exterior((await import(new URL(`cities/vancouver/models/${name}.js`, root))).build)); if (s.tiles.length) T.addLand(s.tiles); s.floors.forEach((f) => T.addFloor(f)); s.afloat.forEach((f) => sky.stamp(...f)); city.addWalls(new Float32Array(s.walls), 'model', 0); city.addWalls(new Float32Array(s.rails), 'model', 2); city.addRoofs(new Float32Array(s.roofs), 'model'); city.insides.push(...s.insides); berth ||= s.berth; berths.push(...s.berths); planes.push(...s.planes); spare ||= s.spare; }
  let got; const send = globalThis.postMessage, get = globalThis.fetch; globalThis.postMessage = (o) => { got = o; }; globalThis.fetch = async (u) => new Response(readFileSync(new URL(u))); await import('../src/city/tile.worker.js'); await globalThis.onmessage({ data: { init: { terrain: terr, extent: man.extent, sea: man.seaLevel, shops: raw('shops.bin') } } });
  for (const [i, j] of man.tiles) { const x = man.grid[0] + i * S, y = man.grid[1] + j * S, id = `${i}_${j}`; if (typeof at === 'function' ? !at(x, y, S) : at.x < x - reach || at.x > x + S + reach || at.y < y - reach || at.y > y + S + reach) continue; await globalThis.onmessage({ data: { id, url: new URL(`tiles/${id}.bin`, base).href } }); assert.ok(!got.error, got.error); city.tiles.set(id, got); city.addWalls(got.walls, id, 0); city.addWalls(got.rails, id, 2); city.addWalls(got.raised, id, 4); city.addRoofs(got.roofs, id); }
  globalThis.postMessage = send; globalThis.fetch = get; return { T, city, berth, berths, planes, spare, sky, streets };
}
