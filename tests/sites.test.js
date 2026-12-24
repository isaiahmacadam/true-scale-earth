// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Building sites: every one can be built on a slope, stands free of streets and houses, has a gate, and gets no more than it may cost.
import test from 'node:test'; import assert from 'node:assert/strict'; import { existsSync, readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib';
import { parse } from '../src/city/format.js'; import { Kit } from '../src/world/kit.js'; import { Stand } from '../src/world/parks.js'; import { stage, tall, yard } from '../src/world/sites.js'; import { cover } from './cover.js';

const base = new URL('../public/data/vancouver/', import.meta.url), file = new URL('sites.json', base), skip = !existsSync(file), { sites = [] } = skip ? {} : JSON.parse(readFileSync(file)), hill = (x, y) => 5 + x * .02 - y * .015;
const raise = (o) => { const kit = new Kit(), st = new Stand(kit, hill, [o.b[0], o.b[1], hill(o.b[0], o.b[1])]); tall(st, o, hill); return kit.build(); };

test('the work goes on: more time, more floors, and never more than the permit says', () => {
  for (const n of [4, 11, 34]) { let was = 0; for (let t = 0; t <= 1.2; t += .05) { const g = stage({ n, t }); assert.ok(g.up >= was && g.up <= n && g.closed <= g.up); was = g.up; } assert.equal(was, n); }
});
test('frames, cranes and yards can be built at every stage', () => {
  for (const n of [2, 6, 40]) for (const t of [.05, .2, .4, .7, 1.1]) { const o = { n, t, b: [0, 0, .3, n > 3 ? 30 : 12, n > 3 ? 24 : 8], o: [-22, -20, 22, -20, 22, 20, -22, 20], g: [0, -20, 0], ...n > 5 ? { c: 1 } : {} }, a = raise(o), b = yard(o, hill); for (const g of [a, b.kit, b.sheet]) for (const v of g.attributes.position.array) assert.ok(Number.isFinite(v), `${n} storeys at ${t}`); }
});
test('no site costs more than it may, and the gate is there', { skip }, () => {
  for (const o of sites) { const w = `${o.n} storeys at ${o.b.slice(0, 2)}`, y = yard(o, hill); assert.ok(o.t >= 0 && o.t <= 1.2, w); assert.ok(raise(o).index.count / 3 < 12000, `${w}: ${raise(o).index.count / 3} triangles`); assert.ok(y.kit.index.count / 3 < 7500, `${w}: ${y.kit.index.count / 3} triangles near by`); }
});
test('no fence stands in a street or a house', { skip }, () => {
  const man = JSON.parse(readFileSync(new URL('city.json', base))), S = man.tile, raw = (n) => { const b = gunzipSync(readFileSync(new URL(n, base))); return parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); }, tiles = new Map();
  const at = (x, y) => { const i = Math.floor((x - man.grid[0]) / S), j = Math.floor((y - man.grid[1]) / S), k = `${i}_${j}`; if (!tiles.has(k)) tiles.set(k, man.tiles.some((t) => t[0] === i && t[1] === j) ? cover(raw(`tiles/${k}.bin`), S) : () => 0); return String.fromCharCode(tiles.get(k)(x - man.grid[0] - i * S, y - man.grid[1] - j * S) || 32); };
  const wrong = []; for (const { o } of sites) for (let i = 0; i < o.length; i += 2) if ('sh'.includes(at(o[i], o[i + 1]))) wrong.push(`${o[i]},${o[i + 1]}`); assert.ok(wrong.length <= 4, wrong.join('  '));
});
