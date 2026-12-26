// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Courts, fields and playgrounds: each can be built, stands free of streets and houses, and can be entered.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib';
import { parse } from '../src/city/format.js'; import * as THREE from 'three'; import { KINDS, place, Bit, Parks, bounds } from '../src/world/parks.js'; import { distance, priority } from '../src/world/approach.js'; import { U } from '../src/core/shared.js'; import { cover } from './cover.js'; import { rushed, takes } from './rushed.js';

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
// Isaiah's rule: whatever one can run into stands there before one comes, also when a lot is waiting to be built and somebody comes fast
const off = (p, x, y) => Math.hypot(Math.max(0, Math.abs(p.x - x) - p.rx), Math.max(0, Math.abs(p.y - y) - p.ry));      // m from its outline
test('no wall of a park lies outside the outline that says how far the park reaches', () => {
  for (const o of fields) { const b = bounds(o), { solid } = place(o, hill); for (let i = 0; i < solid.length; i += 5) for (const k of [0, 2]) assert.ok(off(b, solid[i + k], solid[i + k + 1]) < 1, `${o.k} at ${b.x}, ${b.y}`); }
});
test('the walls of a park are there before somebody is, however much is waiting and however fast they come', () => {
  const play = fields.find((o) => o.k === 'play' && !o.t && place(o, hill).solid.length > 10), beside = (n) => ({ ...play, o: play.o.map((v, i) => v + (i % 2 ? 70 + n % 5 * 25 : 60 * (n % 4))) });
  for (const kind of ['courts', 'ball', 'play', 'soccer']) for (const pace of [.1, .5, 2]) {
    const o = fields.find((q) => q.k === kind), to = o.k === 'courts' ? o.c[0].slice(1, 3) : o.o || [o.x, o.y], move = [to[0] - play.o[0], to[1] - play.o[1]], crowd = Array.from({ length: 16 }, (_, n) => { const q = beside(n); q.o = q.o.map((v, i) => v + move[i % 2]); return q; });      // sixteen playgrounds beside the way, all of them earlier in the list
    const p = new Parks(new THREE.Scene(), { city: { addWalls: () => [], dropWalls() {} }, terrain: { ground: (a, b) => { takes(2); return hill(a, b); } } }).take({ fields: [...crowd, o] }), me = p.list.at(-1), { x, y, rx: r } = me; const begun = new Map(), { make } = p; p.make = (q, i) => { begun.set(q, (begun.get(q) || 0) + 1); return make.call(p, q, i); }; p.update(9e5, 0, 0);
    rushed(x - r - Math.min(250, 30 + pace * 100), pace, 12, (at) => p.update(at, y, hill(at, y) + 2), (at) => { if (at > x - r - 5) assert.ok(me.made, `${kind}, ${pace} m a picture, ${(x - at).toFixed()} m away`); return at < x; }); for (const n of begun.values()) assert.equal(n, 1, 'work that has begun is finished, not begun again');
  }
});
test('no park is made twice on a ride, nothing that was just made goes again, and nobody waits for places further off', () => {
  for (const pace of [.5, 1.85, 7.9]) for (const reach of [.42, 1]) for (const [, from] of fields.entries().filter(([i]) => i % 13 === 0)) {
    const [x, y] = from.k === 'courts' ? from.c[0].slice(1, 3) : from.o || [from.x, from.y], made = new Map(); let i = 0, now = [], p = null; const city = { addWalls: (a, id) => { assert.ok(!made.has(id), `${id} is made twice, ${pace} m a picture`); made.set(id, i); now.push(p.list[id.slice(1)]); return id; }, dropWalls: (k, id) => assert.ok(i - made.get(id) > 5, `${id} goes at once, ${pace} m a picture`) };
    p = new Parks(new THREE.Scene(), { city, terrain: { ground: hill } }).take({ fields }); const far = (q, at) => off(q, at, y);
    rushed(x - 60, pace, 3, (at) => { i++; now = []; p.update(at, y, hill(at, y) + 2, reach); }, (at) => { const early = now.filter((q) => far(q, at) > 45).length; assert.ok(early <= 1, `${early} places that are not near yet in one picture`); for (const q of p.list) if (far(q, at) < 5) assert.ok(q.made?.flat.visible, 'there and to be seen'); return i < 14; });
  }
});
test('whoever stands still sees the nearest places first, and of two that are about as near the larger one', () => {
  const all = new Parks(new THREE.Scene(), { city: {}, terrain: { ground: hill } }).take({ fields }).list, round = (o) => all.filter((q) => Math.hypot(q.x - o.x, q.y - o.y) < 200).length, { x, y } = all.toSorted((a, b) => round(b) - round(a))[0], up = hill(x, y) + 2, made = []; let p = null, turns = 0; const city = { addWalls: (a, id) => { made.push(p.list[id.slice(1)]); return id; }, dropWalls() {} }; p = new Parks(new THREE.Scene(), { city, terrain: { ground: hill } }).take({ fields });
  rushed(x, 0, 2, () => p.update(x, y, up), () => ++turns < 60); const far = made.filter((q) => off(q, x, y) > 20).map((q) => { const d = distance(q, x, y, up); return priority(d, d, q.rx + q.ry); }); assert.ok(far.length > 2, `${far.length} places`); assert.deepEqual(far, far.toSorted((a, b) => a - b));
});
test('whoever rides past a large park at the rim of what is near, faster and slower in turns, does not make it come and go', () => {
  const all = new Parks(new THREE.Scene(), { city: {}, terrain: { ground: hill } }).take({ fields }).list.filter((q) => q.rx > 50); assert.ok(all.length > 3);
  for (const { o } of all) for (const away of [18, 20, 24, 30, 36]) for (const paces of [[1.85, 1.85, 1.85, 1.85, 1.39], [7.9, 4, 4.1]]) {
    let n = 0, gone = 0; const p = new Parks(new THREE.Scene(), { city: { addWalls: () => { n++; return []; }, dropWalls: () => { gone++; } }, terrain: { ground: hill } }).take({ fields: [o] }), [q] = p.list; let y = q.y - 30, i = 0;
    while (i < 40) { const pace = paces[i++ % paces.length]; y += pace; rushed(0, pace, 0, () => p.update(q.x - q.rx - away, y, hill(q.x, q.y) + 2, .42), () => false); if (q.made && off(q, q.x - q.rx - away, y) < 55) assert.ok(q.made.flat.visible, `${away} m beside it, not to be seen`); } assert.ok(n <= 1 && gone <= n, `${away} m beside it: made ${n} times, given back ${gone} times`);
  }
});
test('a park whose work has begun is finished when somebody comes near, and stands there once', () => {
  const o = fields.find((q) => q.k === 'courts'), scene = new THREE.Scene(), p = new Parks(scene, { city: { addWalls: () => [], dropWalls() {} }, terrain: { ground: (a, b) => { takes(2); return hill(a, b); } } }).take({ fields: [o] }), [q] = p.list, { make } = p; let begun = 0, busy = 0; p.make = (...a) => { begun++; return make.apply(p, a); };
  rushed(q.x - q.rx - 60, 4, 12, (at) => p.update(at, q.y, hill(at, q.y) + 2), (at) => { if (!q.made) busy++; return at < q.x; }); assert.ok(busy > 1, 'it had begun before'); assert.equal(begun, 1); assert.equal(scene.children.length, 1 + !!q.made.kit);
});
