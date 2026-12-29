// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Greenery listed by hand (cities/<city>/greenery.json) keeps off roads, walks, houses and the columns of bridges, and says where it comes from.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib';
import { parse } from '../src/city/format.js'; import { cover } from './cover.js'; import { Site } from '../src/world/site.js'; import { landOf } from '../tools/rock.mjs';
import { shrubs, single, grown, planted } from '../src/world/greenery.js'; import { SHAPES } from '../src/world/trees.js'; import { KINDS } from '../src/life/season.js';

const base = new URL('../public/data/vancouver/', import.meta.url), raw = (n) => { const b = gunzipSync(readFileSync(new URL(n, base))); return parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); };
const man = JSON.parse(readFileSync(new URL('city.json', base))), list = JSON.parse(readFileSync(new URL('../cities/vancouver/greenery.json', import.meta.url))), S = man.tile, [X, Y] = man.grid || man.extent;
const inside = (x, y, l) => { let c = false; for (let i = 0, j = l.length - 1; i < l.length; j = i++) if ((l[i][1] > y) !== (l[j][1] > y) && x < (l[j][0] - l[i][0]) * (y - l[i][1]) / (l[j][1] - l[i][1]) + l[i][0]) c = !c; return c; };
const plants = [...list.places.flatMap((p) => (p.beds || []).flatMap(shrubs)), ...single(list), ...list.places.flatMap((p) => (p.trees || []).map(({ at: [x, y] }) => ({ x, y })))];

test('no plant stands on a road, a walk or in a house', () => {
  const tiles = new Map(), bad = []; assert.ok(plants.length > 100, 'the shrubs are there');
  for (const { x, y } of plants) { const i = Math.floor((x - X) / S), j = Math.floor((y - Y) / S), id = `${i}_${j}`; if (!tiles.has(id)) tiles.set(id, cover(raw(`tiles/${id}.bin`), S)); const v = tiles.get(id)(x - X - i * S, y - Y - j * S); if (v) bad.push(`${String.fromCharCode(v)} at ${x.toFixed(1)}, ${y.toFixed(1)}`); }
  assert.deepEqual(bad.slice(0, 8), [], `${bad.length} of ${plants.length} plants`);
});
test('and none stands in a column of the bridge or on the sidewalk of its model', async () => {
  const terrain = landOf(raw('terrain.bin'), man, base), solids = []; class Noted extends Site { solid(line, top, closed = true) { if (closed && line.length > 2) solids.push(line); return super.solid(line, top, closed); } }
  for (const name of ['granville-bridge', 'granville-island-south']) (await import(`../cities/vancouver/models/${name}.js`)).build(new Noted(terrain)); assert.ok(solids.length > 20);
  const { walks } = await import('../cities/vancouver/models/parts/granville-island-entrance.js'), bad = plants.filter(({ x, y }) => [...solids, ...walks].some((l) => inside(x, y, l)));
  assert.deepEqual(bad.slice(0, 8).map(({ x, y }) => [x.toFixed(1), y.toFixed(1)]), [], `${bad.length} of ${plants.length} plants`);
});
test('every tree is of a kind the game can draw, the listed ones take the place of the mapped ones, and every place names its source', () => {
  const trees = planted(list, () => 5); for (const [, , h, r, k] of trees) { assert.ok(SHAPES[k & 7], `shape ${k & 7}`); assert.ok(k >> 8 >= 0 && k >> 8 < KINDS.length, `species ${k >> 8}`); assert.ok(h > .5 && h < 45 && r > .2 && r < 14, `${h} high, ${r} wide`); }
  for (const p of list.places) { assert.ok(p.source.length > 40 && p.guess && p.date, p.name); for (const t of p.trees || []) assert.ok(t.swap > 0 && t.swap < 8 && (t.kind & 16 || t.guess === true), `${p.name}: 16 in kind says that the tree is in the city's list, which tools/check_lists.py looks up. Is it an estimate? Then guess: true`); }
  assert.ok(trees.some((t) => (t[4] & 7) === 7 && t[4] >> 8 === 22), 'the weeping willows'); assert.equal(grown(list).length + single(list).length + trees.length, plants.length, 'every shrub is drawn once'); assert.ok(trees.length < plants.length * .15, `${trees.length} of ${plants.length} plants have a crown of their own, which costs as much as a tree`);
  for (const o of single(list)) assert.ok(o.w > .3 && o.w < 5 && o.h > .2 && o.h < 4, `a shrub ${o.w} wide and ${o.h} high`);
});
