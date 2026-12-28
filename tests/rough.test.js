// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync, readdirSync } from 'node:fs';
import { INKS, KINDS, TAGS, THROWS, drawings, spray } from '../src/world/graffiti.js'; import { Rough, THINGS, sidesOf } from '../src/world/rough.js'; import { Scene } from 'three'; import { rushed, takes } from './rushed.js'; import { belongings } from '../src/world/worn.js';

// Rough streets and alleys, see docs/OLD-STREETS.md
const city = new URL('../cities/vancouver/', import.meta.url), R = { ...JSON.parse(readFileSync(new URL('rough-walls.json', city))), ...JSON.parse(readFileSync(new URL('rough.json', city))) };
const off = (x, y, line) => Math.min(...line.slice(1).map((b, i) => { const a = line[i], dx = b[0] - a[0], dy = b[1] - a[1], t = Math.min(1, Math.max(0, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy))); return Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t); }));

test('every rough place has its sources and a measure between 0 and 1', () => {
  assert.ok(R.sources.length && R.leftOut); for (const p of [...R.streets, ...R.alleys, ...R.walls]) assert.ok(p.name && p.much > 0 && p.much <= 1 && p.line.length > 1, p.name);
  assert.ok(R.alleys.every((a) => a.half >= 2 && a.half <= 6)); assert.ok(R.walls.every((w) => Math.abs(w.side) === 1));
});

test('paint has a real size, a drawing that exists, and starts above the ground', () => {
  const many = [TAGS, THROWS, Infinity, Infinity, 2], ink = (c) => typeof c === 'number' ? c >= 0 && c < INKS.length : /^[0-9a-f]{6}$/.test(c);
  const bad = R.paint.filter(([x, y, z, a, w, h, kind, n, c, d]) => !KINDS[kind] || !(n >= 0 && n < many[kind]) || !(w > .1 && w < 9 && h > .1 && h < 4) || !ink(c) || !ink(d) || ![x, y, z, a].every(Number.isFinite)); assert.deepEqual(bad.slice(0, 3), []);
  const shops = R.fronts.flatMap((f) => JSON.parse(readFileSync(new URL(`models/${f.model}.json`, city))).buildings.map((b) => ({ line: [...b.o, b.o[0]], half: 0 }))), near = R.paint.filter(([x, y]) => ![...R.alleys, ...R.walls, ...R.streets, ...shops].some((p) => off(x, y, p.line) < (p.half || 12) + 25)); assert.deepEqual(near.slice(0, 3), []);
});

test('all of the paint fits into one drawing', () => { assert.ok(R.paint.length <= 65536 / 4, `${R.paint.length} pieces`); });
test('an alley stays open: 3 m are free beside whatever stands there', () => {
  const tight = []; for (const a of R.alleys) { const inside = R.things.filter(([x, y]) => off(x, y, a.line) < a.half + 1.5).map((t) => ({ t, s: sidesOf([t], () => 0) }));
    for (let i = 1; i < a.line.length; i++) { const [ax, ay] = a.line[i - 1], [bx, by] = a.line[i], L = Math.hypot(bx - ax, by - ay), ux = (bx - ax) / L, uy = (by - ay) / L;
      for (let d = 0; d < L; d += .5) { let left = a.half, right = a.half; for (const { s } of inside) for (let n = 0; n < s.length; n += 5) { const x = s[n] - ax, y = s[n + 1] - ay, u = x * ux + y * uy, v = -x * uy + y * ux; if (Math.abs(u - d) > .7) continue; if (v >= 0) left = Math.min(left, v); else right = Math.min(right, -v); } if (left + right < 3) { tight.push(`${a.name}: ${(left + right).toFixed(1)} m free, ${d} m along`); break; } } } }
  assert.deepEqual(tight, []);
});

test('the things are of a kind that can be drawn, with four sides to bump into', () => { assert.ok(R.things.every((t) => THINGS[t[3]])); const s = sidesOf(R.things, () => 3).length / 20; assert.ok(s === R.things.filter((t) => THINGS[t[3]] !== 'torn bags').length, `${s}`); });

test('a piece of paint takes 32 bytes, and size, kind, drawing and colour come out of them as they went in', () => {
  const list = [[1488.4, -419.84, 9.74, 88.6, .88, .44, 0, 24, 0, 0], [-5.2, 7.9, 3, 271.3, 5.34, 2.88, 1, 15, 3, 11], [12, 13, 4, 0, 3.4, .5, 4, 1, '8c8378', 0]], added = [], g = spray({ add: (m) => added.push(m) }, list).geometry, A = (k) => g.attributes[k].array;
  assert.equal(added.length, 1); assert.equal(g.instanceCount, 3); assert.equal(['at', 'what', 'one', 'two'].reduce((n, k) => n + A(k).byteLength, 0), 3 * 32);
  list.forEach(([x, y, z, a, w, h, kind, k, one], i) => {
    [x, z, -y, a * Math.PI / 180].forEach((v, j) => assert.equal(A('at')[i * 4 + j], Math.fround(v))); assert.deepEqual([...A('what').subarray(i * 4, i * 4 + 4)], [Math.round(w * 1000), Math.round(h * 1000), kind + k * 8, i * 3 + i]);
    assert.equal(Buffer.from(A('one').subarray(i * 4, i * 4 + 3)).toString('hex'), (typeof one === 'number' ? INKS[one] : `#${one}`).slice(1)); const s = g.boundingSphere; assert.ok(Math.hypot(x - s.center.x, z - s.center.y, -y - s.center.z) + Math.hypot(w, h) / 2 < s.radius);
  });
});
test('the letters are lines of ink with empty space around them', () => { const d = drawings(); let ink = 0; for (const v of d) ink += v > 127; assert.ok(ink / d.length > .03 && ink / d.length < .5, `${ink / d.length}`); });

test('whoever reads the leaf map cuts it into the same number of parts', () => {
  const src = new URL('../src/', import.meta.url), wrong = []; for (const f of readdirSync(new URL('world/', src)).filter((f) => f.endsWith('.js'))) { const s = readFileSync(new URL(`world/${f}`, src), 'utf8'); if (/uLitter\b/.test(s) && /\)\s*\/\s*4\.[^\d]/.test(s)) wrong.push(f); } assert.deepEqual(wrong, []);
});

test('belongings are the same on every call, keep off the doors and leave a place beside them', () => {
  const b = JSON.parse(readFileSync(new URL('models/hastings-street-main.json', city))).buildings.find((o) => belongings(o, 'a').length); assert.ok(b); assert.deepEqual(belongings(b, 'a'), belongings(b, 'a'));
});

test('tents stand only on East Hastings from Abbott to Gore, and few of them', () => {
  const dir = new URL('models/', city), far = []; let n = 0; for (const f of readdirSync(dir).filter((f) => f.endsWith('.json'))) { const { buildings } = JSON.parse(readFileSync(new URL(f, dir), 'utf8')); if (!Array.isArray(buildings)) continue;
    for (const [i, b] of buildings.entries()) if (Array.isArray(b.walk) && b.walk.length) for (const o of belongings(b, i)) if (o.what === 'tent') { n++; if (o.y < -425 || o.y > -240 || o.x < 960 || o.x > 1735) far.push(`${f} ${Math.round(o.x)}, ${Math.round(o.y)}`); } }
  assert.deepEqual(far, []); assert.ok(n > 2 && n <= 20, `${n} tents`);
});
test('the bins of an alley stand there before somebody rides through them, however much is waiting', async () => {
  for (const pace of [.1, .5, 2]) {
    const walls = [], row = (x, n) => Array.from({ length: n }, (_, i) => [x + i % 40, 20, 0, 0, i]), things = [...[-3, -2, -1, 1, 2].flatMap((k) => row(500 + k * 48, 60)), ...row(500, 12)], city = { walls: new Map(), addWalls: (a) => { walls.push(...a); return ['w']; }, dropWalls() {} }, terrain = { ground: () => 0, surface: () => { takes(3); return 0; } }, d = { streets: [], alleys: [{ name: 'try', line: [[300, 20], [700, 20]], half: 3, much: .5 }] };
    const r = new Rough(new Scene(), { city, terrain, trees: { litter: {} }, phone: true }, d, () => Promise.resolve(`data:application/json,${JSON.stringify({ things })}`)); r.update(200, 20, 2); await r.filled; const last = [...r.pieces.values()].at(-1), x0 = last.box[0]; const begun = new Map(), { build } = r; r.build = (p) => { begun.set(p, (begun.get(p) || 0) + 1); return build.call(r, p); };
    rushed(x0 - 60 - pace * 30, pace, 12, (at) => r.update(at, 20, 2), (at) => { if (at > x0 - 5) assert.ok(last.mesh && last.keys, `${pace} m a picture, ${(x0 - at).toFixed(1)} m away`); return at < x0 + 2; }); assert.ok(walls.length > 0); assert.ok(begun.size > 1); for (const n of begun.values()) assert.equal(n, 1, 'work that has begun is finished, not begun again');
  }
});
test('pieces of an alley further off come one at a time, the nearest first, and none is made twice', async () => {
  const city = { walls: new Map(), n: [], addWalls(a, id) { assert.ok(!this.n.includes(id), `${id} twice`); this.n.push(id); return [id]; }, dropWalls() {} }, terrain = { ground: () => 0, surface: () => 0 }, all = JSON.parse(readFileSync(new URL('../cities/vancouver/rough-walls.json', import.meta.url))).things;
  for (const pace of [1.85, 7.9]) {
    city.n = []; const r = new Rough(new Scene(), { city, terrain, trees: { litter: {} }, phone: true }, R, () => Promise.resolve(`data:application/json,${JSON.stringify({ things: all })}`)); await r.fill(); const busy = [...r.pieces.values()].sort((a, b) => b.things.length - a.things.length)[0], [x, y] = busy.box; let was = 0;
    rushed(x - pace * 4, pace, 3, (at) => { was = city.n.length; r.update(at, y, 2); }, (at) => { const early = city.n.slice(was).filter((id) => r.away([...r.pieces.values()].find((p) => p.id === id), at, y) > 45).length; assert.ok(early <= 1, `${early} pieces at once`); return at < x + pace * 8; }); assert.ok(city.n.length > 1);
    const still = new Rough(new Scene(), { city, terrain, trees: { litter: {} }, phone: true }, R, () => Promise.resolve(`data:application/json,${JSON.stringify({ things: all })}`)); await still.fill(); city.n = []; let turns = 0; rushed(x, 0, 2, () => still.update(x, y, 2), () => ++turns < 60); const order = city.n.map((id) => still.away([...still.pieces.values()].find((p) => p.id === id), x, y)).filter((d) => d > 20); assert.ok(order.length > 1, `${order.length} pieces`); assert.deepEqual(order, order.toSorted((a, b) => a - b), 'the nearest first');
  }
});
