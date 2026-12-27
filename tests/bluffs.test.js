// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Overgrown bluffs (cities/<city>/bluffs.json) cover what the map draws below them, keep off what people ride and walk on, and say where they come from.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib';
import { parse } from '../src/city/format.js'; import { landOf } from '../tools/rock.mjs'; import { cover } from './cover.js'; import { bluffs, skin, shrubs, unpack } from '../src/world/bluffs.js';
import { Terrain } from '../src/city/terrain.js';
const base = new URL('../public/data/vancouver/', import.meta.url), raw = (n) => { const b = gunzipSync(readFileSync(new URL(n, base))); return parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); };
const man = JSON.parse(readFileSync(new URL('city.json', base))), list = unpack(JSON.parse(readFileSync(new URL('../cities/vancouver/bluffs.json', import.meta.url)))), T = landOf(raw('terrain.bin'), man, base), all = skin(list, T), tris = all.pieces.flatMap((p) => all.tris(p));

test('bluffs say where they come from and what is a guess', () => {
  assert.match(list.source, /https:\/\/\S+.*20\d\d/); assert.ok(list.guess.length > 20); assert.ok(list.areas.every((a) => a.name && a.box.length === 4 && a.box[0] < a.box[2] && a.box[1] < a.box[3]));
  assert.ok(list.skin.length > 100 && list.shrubs.length > 100); assert.ok(list.shrubs.every(([, , h]) => h > .5 && h <= 6));
});

test('the skin of a bluff looks up everywhere, lies on the land and has no spikes', () => {
  const turned = tris.filter(([a, b, c]) => (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]) <= 0); assert.equal(turned.length, 0);
  const spikes = [], jumps = [], hung = []; let n = 0;
  for (const [y, x0, ...h] of list.skin) h.forEach((_, i) => {
    const x = x0 + i, z = all.height(x, y); if (z === null) return; n++; const over = (x, y) => all.height(x, y) - T.level(x + .5, y + .5), near = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => [x + a, y + b]).filter(([a, b]) => all.height(a, b) !== null);
    if (near.length > 2 && z > Math.max(...near.map(([a, b]) => all.height(a, b))) + .8) spikes.push([x, y]); if (over(x, y) > 2.4 || near.some(([a, b]) => over(x, y) > over(a, b) + 1.4)) jumps.push([x, y]);
    const d = T.deck(x + .5, y + .5); if (d !== null && Math.abs(d - z) > 2.6) hung.push([x, y]);
  });
  assert.ok(n > 1000, `${n} m²`); for (const [what, l] of Object.entries({ 'stands alone above its neighbours': spikes, 'stands up from the land like a hedge': jumps, 'hangs on a wall': hung })) assert.deepEqual([l.length, ...l.slice(0, 5)], [0], what);
});

test('nothing grows on a roadway, and every shrub stands on its bank', () => {
  const S = man.tile, [X, Y] = man.grid || man.extent, tiles = new Map(), on = {}; let n = 0;
  for (const [y, x, ...h] of list.skin) h.forEach((_, k) => { const i = Math.floor((x + k - X) / S), j = Math.floor((y - Y) / S), id = `${i}_${j}`; if (!tiles.has(id)) tiles.set(id, cover(raw(`tiles/${id}.bin`), S)); const v = tiles.get(id)(x + k + .5 - X - i * S, y + .5 - Y - j * S); n++; if (v) (on[String.fromCharCode(v)] ??= []).push([x + k, y]); });
  assert.deepEqual(Object.fromEntries(Object.entries(on).map(([k, l]) => [k, [l.length, ...l.slice(0, 6)]])), {}, `of ${n} m²`);
  const s = shrubs(list, all), now = (x, y) => T.level(x, y) + .15; assert.ok(s.length > 100); for (const [x, y, tall, , , foot] of s) { const beside = [[0, 0], [1, 0], [2, 0], [0, 1], [0, 2], [-1, 0], [-2, 0], [0, -1], [0, -2], [2, 2], [-2, 2], [2, -2], [-2, -2]].map(([a, b]) => all.height(x + a, y + b) ?? now(x + a, y + b)); assert.ok(foot < Math.max(...beside) && foot + tall > Math.min(...beside), `shrub at ${x}, ${y}`); }
});

test('bluffs wait for the detailed ground, also where two tiles share the thicket', async () => {
  const terrain = new Terrain(raw('terrain.bin'), man.extent), plants = [], drawn = [], file = JSON.parse(readFileSync(new URL('../cities/vancouver/bluffs.json', import.meta.url)));
  const city = { tiles: new Map(), scene: { add: () => assert.fail('a bluff outlived its tile') }, plant: (rows) => plants.push(rows), redrawTrees() {} };
  const ready = bluffs({ city, terrain, man: { ...man, own: () => async () => ({ default: file }) } });
  await new Promise((ok) => setImmediate(ok));
  assert.ok(city.onRock, 'the plants arrived before the banks');
  const [X, Y] = man.grid, tile = (x, y) => [Math.floor((x - X) / man.tile), Math.floor((y - Y) / man.tile)].join('_');
  const need = new Set(list.skin.flatMap(([y, x, ...row]) => row.map((_, i) => tile(x + i, y))));
  const load = (id) => city.tiles.set(id, { group: { add: (g) => drawn.push([id, g]) } });
  for (const id of [...need].reverse()) {
    load(id);
    const d = raw(`tiles/${id}.bin`); terrain.crags.add(d.meta.x, d.meta.y, d.crag); city.onRock?.(id);
  }
  await ready; await city.onRock();
  assert.ok(drawn.length); assert.equal(plants.length, need.size);
  for (const rows of plants) assert.equal(new Set(rows.map(([x, y]) => tile(x, y))).size, 1);
  const order = ([x, y], [u, v]) => x - u || y - v;
  const packed = (rows) => new Float32Array(rows.sort(order).flat());      // the arrays City gives to the trees
  assert.deepEqual(packed(plants.flat()), packed(shrubs(list, all)));
  const [id] = drawn[0], count = () => drawn.filter(([k]) => k === id).length, before = count();
  city.tiles.delete(id); await city.onRock(id); assert.equal(count(), before);
  load(id); await city.onRock(id); assert.equal(count(), before * 2);
  assert.equal(plants.length, need.size, 'the shrubs already belong to the tile');
});
