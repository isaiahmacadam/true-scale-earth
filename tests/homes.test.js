// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Apartment towers, walk-ups and warehouses: every record finds its building, and balconies hang where the wall shows them and nowhere else.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib';
import { parse } from '../src/city/format.js'; import { BAYS, Homes, backed, bays, canopies, porches, rail, runs, unblocked, wholeWall } from '../src/city/homes.js'; import { STYLE, TRIM } from '../src/city/styles.js'; import { pitched } from '../src/city/pitched.js'; import { wallsOf, wrong } from '../tools/check-balconies.mjs';

const base = new URL('../public/data/vancouver/', import.meta.url), raw = (n) => { const b = gunzipSync(readFileSync(new URL(n, base))); return parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); };

test('every record finds its building in the tiles', () => {
  const homes = new Homes(raw('homes.bin')); let found = 0;
  for (const [i, j] of JSON.parse(readFileSync(new URL('city.json', base))).tiles) { const d = raw(`tiles/${i}_${j}.bin`), B = Array.from(d.bstyle, () => ({ flags: 0 })); homes.dress(B, d); found += B.filter((b) => b.rgb).length; }
  assert.ok(found >= homes.at.size, `${found} of ${homes.at.size}: run pipeline/13_homes.py after the tiles were rebuilt`);
});
test('the wall shader and the balconies follow the same rule', () => {
  const rule = readFileSync(new URL('../src/core/materials.js', import.meta.url), 'utf8').match(/bool porch\(int k, float c, float n\)\{ return ([^;]*); \}/)[1];
  const glsl = new Function('k', 'c', 'n', 'abs', 'mod', 'floor', `return ${rule};`); for (let k = 0; k < BAYS.length; k++) for (let n = 1; n < 14; n++) for (let c = 0; c < n; c++) assert.equal(!!glsl(k, c, n, Math.abs, (a, b) => a % b, Math.floor), BAYS[k](c, n), `pattern ${k}, bay ${c} of ${n}`);
});
test('balconies stay above the shops, below the roof and on their wall', () => {
  const st = { style: STYLE.condo, flags: 1, fh: 72, front: 10, id: 7 }, L = 20; for (let k = 1; k < BAYS.length; k++) { let n = 0; runs(k, st, L, 10, 70, (t, z, w) => { n++; assert.ok(z >= 14.3 && z + st.fh / 25 <= 70.3, String(z)); assert.ok(t - w / 2 >= 0 && t + w / 2 <= L); }); assert.ok(n > 10, `pattern ${k}`); }
  assert.equal(bays(st.style, L), 6); const corner = [[0, 0], [20, 0], [20, 20], [10, 20], [10, 10], [0, 10]]; for (let id = 0; id < 40; id++) assert.ok([0, 2].includes(porches({ ...st, id }, corner, 3, 10, 60)), 'none in an inner corner');
});
test('walk-ups get balconies that fit their age, from the first floor up', () => {
  const ring = [[0, 0], [30, 0], [30, 14], [0, 14]], st = (era, id) => ({ style: STYLE.stucco, flags: era << 6, fh: 67, front: 10, id, seed: id }), count = (era) => { let n = 0; for (let id = 0; id < 60; id++) for (let i = 0; i < 4; i++) { const w = st(era, id), L = i % 2 ? 14 : 30; runs(porches(w, ring, i, L, 9), w, L, 10, 19, (t, z) => { n++; assert.ok(z > 13 && z < 17); }); } return n; };
  assert.equal(count(0), 0); assert.equal(count(1), 0); assert.ok(count(2) > 300); assert.ok(count(3) > 300); assert.equal(rail(st(2, 0))[0], 1);
});
test('a canopy hangs over the loading dock and on no other wall', () => {
  const ring = [[0, 0], [30, 0], [30, 14], [0, 14]], st = { style: STYLE.brick, flags: 1 << 6, front: 10, dock: [15, -8] }, on = (s, z0) => ring.map((a, i) => { let n = 0; canopies(s, a, ring[(i + 1) % 4], i % 2 ? 14 : 30, z0, (t, z, w) => { n++; assert.ok(z > 14 && t - w / 2 >= 0 && t + w / 2 <= 30); }); return n; });
  assert.deepEqual(on(st, 10), [3, 0, 0, 0]); assert.deepEqual(on(st, 14), [0, 0, 0, 0], 'not on the floors above'); assert.deepEqual(on({ ...st, dock: undefined }, 10), [0, 0, 0, 0]);
});
test('even a black glass front lets the light out at night', () => {      // a recorded colour of pure black once left five office blocks without one lit window
  const [, least] = readFileSync(new URL('../src/core/materials.js', import.meta.url), 'utf8').match(/emi = inside \* mix\(gt, vec3\(max\(dot\(gt, vec3\([^)]*\)\), ([.\d]+)\)\), night \* [.\d]+\)/);
  assert.ok(+least >= .3, least);
});
test('a second colour for the panels between the windows keeps the balconies as they are', () => {
  const styles = readFileSync(new URL('../pipeline/styles.py', import.meta.url), 'utf8'), names = styles.match(/^TRIM = \[([^\]]*)\]/m)[1].split(','), shader = readFileSync(new URL('../src/core/materials.js', import.meta.url), 'utf8');
  assert.equal(names.length, TRIM.length, 'pipeline/styles.py and src/city/styles.js name the same colours'); assert.equal(+shader.match(/const vec3 HUE\[(\d+)\]/)[1], TRIM.length); assert.ok(12 * TRIM.length <= 128, 'pattern and colour share one byte');
  const ring = [[0, 0], [30, 0], [30, 20], [0, 20]], st = { style: STYLE.slab, flags: 1, fh: 70, front: 10, id: 3, seed: 3 }, hung = (code) => { const o = []; runs(code, st, 30, 10, 70, (...a) => o.push(a)); return o; };
  for (let i = 0; i < 4; i++) { const plain = porches(st, ring, i, i % 2 ? 20 : 30, 60), painted = porches({ ...st, trim: 5 }, ring, i, i % 2 ? 20 : 30, 60); assert.equal(painted, plain + 60); assert.deepEqual(hung(painted), hung(plain)); }
});
test('shops, offices and workshops have an age that the wall shader knows, and floors a person fits in', () => {      // age 0 is the plain look, for a building that somebody described without its year
  const d = raw('homes.bin'), rule = readFileSync(new URL('../src/core/materials.js', import.meta.url), 'utf8'), trade = [STYLE.ribbon, STYLE.shed]; for (const s of trade) assert.match(rule, new RegExp(`st == ${s}\\) \\{[^]{0,260}if \\(era > 0\\.\\)`));
  for (let i = 0; i < d.style.length; i++) if (trade.includes(d.style[i])) { assert.ok(d.era[i] <= 3, `age ${d.era[i]}`); assert.ok(d.fh[i] >= 60, `storey of ${d.fh[i] / 25} m`); if (d.era[i]) assert.ok(d.year[i] > 1885, `year ${d.year[i]}`); }
});
test('balconies stay below a sloping roof, and a wall drawn in two pieces keeps its bays', () => {
  const { ring } = pitched([[0, 0], [20, 0], [20, 12], [0, 12]], Math.PI / 2, 8, 20), i = ring.findIndex((v) => v[3]); assert.ok(i > 0, 'the ridge cuts a wall');
  const a = wholeWall(ring, i - 1, 28), b = wholeWall(ring, i, 28); assert.deepEqual([a.ring.length, a.L, a.i, a.from], [4, b.L, b.i, 0]); assert.ok(b.from > 0 && Math.abs(a.high(b.from) - 28) < .01 && Math.abs(a.high(0) - 20) < .01);
  assert.ok(backed(a, a.L / 2, 24, 3), 'below the ridge there is room'); assert.ok(!backed(a, 2, 24, 3), 'near the eaves there is none'); assert.ok(!backed(a, a.L / 2, 26.5, 3), 'the ends count too');
  const flat = [[0, 0], [20, 0], [20, 12], [0, 12]], w = wholeWall(flat, 1, 30); assert.equal(w.ring, flat); assert.deepEqual([w.i, w.from, w.L, w.high(5)], [1, 0, 12, 30]);
});
test('a balcony that would run into another wall is left out', () => {
  const at = (z) => [110, 200, z, 0, 3, 0, 1, 2, 3], wall = (x, z1) => ({ flat: [[x, 95], [x, 105]], nx: -1, ny: 0, z0: 0, z1 }), n = (f, z = 10) => unblocked(at(z), [f], 0, 100).length / 9;      // it looks east from x = 110
  assert.equal(n(wall(111, 20)), 0); assert.equal(n(wall(112, 20)), 1, 'far enough away'); assert.equal(n(wall(110, 20)), 1, 'its own wall'); assert.equal(n(wall(111, 9)), 1, 'above the roof next door'); assert.equal(n({ ...wall(0, 20), flat: [[110.5, 101.7], [120, 101.7]] }), 1, 'beside it');
});
test('the check finds a balcony without a wall and one in another wall', () => {
  const quad = (x, y0, y1, z1) => [[x, 0, -y0], [x, 0, -y1], [x, z1, -y1], [x, z1, -y0]], geo = (...q) => ({ pos: q.flat(2), nor: q.flatMap(() => Array(4).fill([127, 0, 0, 0]).flat()), sty: q.flatMap(() => Array(16).fill(0)), idx: q.flatMap((_, k) => [0, 1, 2, 0, 2, 3].map((v) => v + k * 4)) }), b = [0, 0, 10, 0, 3];
  assert.equal(wrong(wallsOf(geo(quad(0, -5, 5, 20))), b), null); assert.equal(wrong(wallsOf(geo(quad(0, -5, 5, 9))), b), 'air'); assert.equal(wrong(wallsOf(geo(quad(0, 1, 5, 20))), b), 'air'); assert.equal(wrong(wallsOf(geo(quad(0, -5, 5, 20), quad(1, -5, 5, 20))), b), 'wall');
});
