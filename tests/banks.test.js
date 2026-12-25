// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Banks of earth round ponds: one slope from the lawn into the water, without gaps, and the check for corners.
import test from 'node:test'; import assert from 'node:assert/strict';
import { banksOf, bankShape, Banks, slope } from '../src/world/banks.js'; import { sharpBanks } from '../tools/check-ponds.mjs'; import { shore } from '../src/world/marsh.js'; import { lakesOf } from '../src/world/trails.js';

const round = (r, n) => Array.from({ length: n }, (_, i) => [Math.cos(i / n * Math.PI * 2) * r, Math.sin(i / n * Math.PI * 2) * r]).flat(), LAND = 4, Z = 3.6, pond = (bank, p = round(15, 40)) => ({ lakes: [{ z: Z - .22, p, bank }] });
const shape = (man, land = () => LAND) => { const all = banksOf(man), s = bankShape(all.map((w) => ({ w, from: 0, to: w.q.length - 1 })), land, [0, 0]), rows = []; for (let i = 0; i < s.pos.length; i += 3) rows.push([s.pos[i], -s.pos[i + 2], s.pos[i + 1]]); return { all, s, rows }; };

test('a bank starts at the lawn on the edge of the pond, runs down and ends below the water, all inside the outline', () => {
  const man = pond([2, 0, 40]), { s, rows } = shape(man), p = man.lakes[0].p; assert.ok(rows.length > 200 && rows.length % 5 === 0);
  for (let i = 0; i < rows.length; i += 5) { const [z, a, b, c, d] = rows.slice(i, i + 5); assert.ok(shore(p, z[0], z[1]) < -.2 && z[2] < a[2], 'it begins under the lawn'); assert.ok(Math.abs(a[2] - LAND - .15) < 1e-5 && Math.abs(shore(p, a[0], a[1])) < .01, 'its top is the edge of the lawn'); assert.ok(a[2] > b[2] && b[2] > c[2] && Math.abs(c[2] - Z) < 1e-5 && d[2] < Z - .3, 'it goes on under the water'); for (const q of [b, c, d]) assert.ok(shore(p, q[0], q[1]) > .1, 'it lies in the pond, not on the lawn'); }
  for (let i = 0; i < s.idx.length; i += 3) { const [a, b, c] = [0, 1, 2].map((k) => rows[s.idx[i + k]]), n = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); assert.ok(n > -1e-6, 'every piece looks up'); } assert.ok(s.nor.every((v, i) => i % 4 !== 1 || v > 60) && s.mat.every((v, i) => v === (i % 4 ? 0 : 2)));
});
test('where lawn turns into wood the bank goes on, where stone begins it narrows to nothing', () => {
  const all = banksOf(pond([2, 0, 20, 9, 20, 30])), out = (w, i) => slope(w, w.q[i], LAND + .15).out; assert.deepEqual(all.map((w) => w.m), [2, 9]); const [a, b] = all, join = (w, i) => { const s = w.q[i]; return [s[0] + s[2] * out(w, i), s[1] + s[3] * out(w, i)]; };
  join(a, a.q.length - 1).forEach((v, k) => assert.ok(Math.abs(v - join(b, 0)[k]) < 1e-6, 'no gap between the two')); assert.ok(out(a, a.q.length - 1) > .4); assert.ok(out(a, 0) < .1 && out(b, b.q.length - 1) < .1);
});
test('the banks of a brook leave the water between them open', () => { const p = [0, 0, 20, 0, 20, 2, 0, 2], man = pond([2, 0, 1, 2, 2, 3], p), { rows } = shape(man); for (const [x, y] of rows) if (x > 3 && x < 17) assert.ok(shore(p, x, y) >= -.26, `${x} ${y}`); for (const w of banksOf(man)) for (const s of w.q) assert.ok(slope(w, s, 4.15).out < 1); });
test('only what is near is drawn, as one shape, and a city without banks draws nothing', () => {
  const there = new Set(), scene = { add: (m) => there.add(m), remove: (m) => there.delete(m) }, city = { mats: { ground: null }, floors: 0 }, terrain = { ground: () => LAND }, B = new Banks(scene, pond([2, 0, 40]), { city, terrain }); B.update(0, 0, 5); assert.equal(there.size, 1); B.update(900, 0, 5); assert.equal(there.size, 0);
  new Banks({ add() { throw new Error('nothing to add'); } }, { lakes: [{ z: 1, p: round(5, 9) }] }, { city, terrain }).update(0, 0);
});
test('a corner on a bank is counted, a curve is not, nor an outline that runs the other way round', () => {
  assert.equal(sharpBanks(pond([2, 0, 40]).lakes).sharp.length, 0); assert.equal(sharpBanks(pond([2, 0, 4], [0, 0, 30, 0, 30, 30, 0, 30]).lakes).sharp.length, 3);
  const p = round(15, 40), back = []; for (let i = p.length - 2; i >= 0; i -= 2) back.push(p[i], p[i + 1]); for (const q of [p, back]) { const r = lakesOf({ lakes: [{ z: 1, p: q }] })[0].p; let a = 0; for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) a += r[j] * r[i + 1] - r[i] * r[j + 1]; assert.ok(a > 0, 'the water lies on the left'); }
});
