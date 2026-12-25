// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Courts, fields and playgrounds: each can be built, stands free of streets and houses, and can be entered.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib';
import { parse } from '../src/city/format.js'; import * as THREE from 'three'; import { KINDS, place, Bit, Parks } from '../src/world/parks.js'; import { U } from '../src/core/shared.js'; import { cover } from './cover.js';

const base = new URL('../public/data/vancouver/', import.meta.url), raw = (n) => { const b = gunzipSync(readFileSync(new URL(n, base))); return parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); };
const man = JSON.parse(readFileSync(new URL('city.json', base))), { fields } = JSON.parse(readFileSync(new URL('parks.json', base))), S = man.tile, hill = (x, y) => 5 + x * .02 - y * .015;
const middle = (o) => { const p = o.k === 'courts' ? o.c.map((c) => [c[1], c[2]]) : o.o ? Array.from({ length: o.o.length / 2 }, (_, i) => [o.o[i * 2], o.o[i * 2 + 1]]) : [[o.x, o.y]]; return p; };

test('every place is of a known kind, and the parks are there', () => { for (const o of fields) assert.ok(KINDS.includes(o.k), o.k); assert.ok(fields.length > 200); assert.ok(fields.filter((o) => o.k === 'play').length > 80); });
test('every place can be built on a slope, and none costs more than 9,000 triangles', () => {
  for (const o of fields) { const g = place(o, hill), w = `${o.k} at ${middle(o)[0]}`; let n = 0; for (const q of [g.sheet, g.kit]) if (q) { n += q.index.count / 3; const p = q.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) + g.x, y = g.y - p.getZ(i), up = p.getY(i) + g.z - hill(x, y); assert.ok(up > -1.2 && up < 10.5, `${w}: ${up} m above the ground`); } } assert.ok(n < 9000, `${w}: ${n} triangles`); assert.equal(g.solid.length % 5, 0); }
});
test('no court, field or playground lies in a street or a house', () => {
  const tiles = new Map(), at = (x, y) => { const i = Math.floor((x - man.grid[0]) / S), j = Math.floor((y - man.grid[1]) / S), k = `${i}_${j}`; if (!tiles.has(k)) tiles.set(k, man.tiles.some((t) => t[0] === i && t[1] === j) ? cover(raw(`tiles/${k}.bin`), S) : () => 0); return String.fromCharCode(tiles.get(k)(x - man.grid[0] - i * S, y - man.grid[1] - j * S)); };
  const wrong = []; for (const o of fields) for (const [x, y] of middle(o)) if ('sh'.includes(at(x, y))) wrong.push(`${o.k} ${x},${y} ${at(x, y)}`); assert.ok(wrong.length <= 4, wrong.join('  '));      // corners of an outline may touch
});
test('a fence around courts always has a gate', () => {
  const o = { k: 'courts', c: [['t', 0, 0, 0, 23.77, 10.97]], f: [-15.5, -7.4, 15.5, -7.4, 15.5, 7.4, -15.5, 7.4] }, s = place(o, () => 5).solid; let long = 0; for (let i = 0; i < s.length; i += 5) if (s[i + 4] > 7.5) long += Math.hypot(s[i + 2] - s[i], s[i + 3] - s[i + 1]);
  assert.ok(Math.abs(long - (2 * (31 + 14.8) - 2 * 1.6)) < .01, `${long} m of fence`);
});

test('where a landmark model has its own swings, a playground gets no others', () => {
  const o = { k: 'play', s: 'sand', o: [-5, -4, 5, -4, 5, 4, -5, 4] }, bare = place({ ...o, t: [0, 0, 7] }, () => 5), full = place(o, () => 5); assert.ok(full.solid.length > 0 && full.kit.index.count > bare.kit.index.count * 1.5); assert.equal(bare.solid.length, 0);
});
test('a playground is made over several pictures when it takes long, and at once where the start waits for it', () => {
  let clock = 0; const job = new Bit((function* () { for (let i = 0; i < 9; i++) { clock += 2; yield; } })()); let n = 1; while (!job.go(false, () => clock)) { n++; U.uTime.value++; } assert.equal(n, 5, 'two steps of 2 ms fill a picture'); assert.ok(new Bit((function* () { yield; yield; })()).go(true, () => clock));
  const city = { addWalls: () => [], dropWalls() {} }, play = fields.find((o) => o.k === 'play' && !o.n), make = () => new Parks(new THREE.Scene(), { city, terrain: { ground: () => 5 } }).take({ fields: [play] }), at = [play.o[0], play.o[1]], count = (p) => p.scene.children.map((m) => m.geometry.attributes.position.count).join();
  const one = make(); one.rush = true; one.update(...at); const bits = make(); for (let i = 0; i < 200 && !bits.list[0].made; i++) bits.update(...at); assert.ok(one.list[0].made); assert.equal(count(bits), count(one)); bits.update(9e5, 0); assert.equal(bits.scene.children.length, 0);
});
