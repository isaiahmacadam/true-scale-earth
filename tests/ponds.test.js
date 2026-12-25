// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// What holds the water of ponds in: stone edges and the falls between two pools.
import test from 'node:test'; import assert from 'node:assert/strict';
import { openWater } from '../tools/check-ponds.mjs'; import { Ponds, Shape, edgeShape, fallShape, held, stops, IN, OUT } from '../src/world/ponds.js';

// a square pool of 10 m, its water on the left of the edge that runs round it
const RING = [[0, 0], [10, 0], [10, 10], [0, 10], [0, 0]], faces = (g) => { const p = g.attributes.position, n = g.attributes.normal, o = []; for (let i = 0; i < p.count; i += 4) { const at = [0, 1, 2, 3].map((k) => [p.getX(i + k), -p.getZ(i + k), p.getY(i + k)]); o.push({ at, x: at.reduce((s, q) => s + q[0], 0) / 4, y: at.reduce((s, q) => s + q[1], 0) / 4, lo: Math.min(...at.map((q) => q[2])), hi: Math.max(...at.map((q) => q[2])), n: [n.getX(i), -n.getZ(i), n.getY(i)] }); } return o; };

test('the stone round a pool is closed, faces outwards on every side and reaches below the water and below the land', () => {
  const z = 4, F = faces(edgeShape(new Shape([0, 0]), { h: 4.12, p: RING }, z, () => 3.4).build()); let up = 0, water = 0, land = 0; assert.ok(F.length > 60);
  for (const f of F) {
    if (f.n[2] > .9) { up++; assert.ok(Math.abs(f.hi - 4.12) < 1e-6); continue; } assert.ok(f.n[2] > -.05, 'nothing looks down'); if (Math.abs(f.n[2]) > .1) continue;
    const out = (f.x - 5) * f.n[0] + (f.y - 5) * f.n[1]; if (out < 0) { water++; assert.ok(f.lo <= z - .4, `the stone ends at ${f.lo} in the water`); } else { land++; assert.ok(f.lo <= 3.4 - .4 && f.hi > 4, `the stone ends at ${f.lo} on the land`); }
  }
  assert.ok(up >= 20 && water >= 20 && land >= 20, `${up} ${water} ${land}`);
  const far = Math.max(...F.flatMap((f) => f.at.map((q) => q[0]))), near = Math.min(...F.flatMap((f) => f.at.filter((q) => q[1] > 3 && q[1] < 7).map((q) => q[0]))); assert.ok(Math.abs(far - 10 - OUT) < .01 && Math.abs(near + OUT) < .01 && IN < OUT);
});
test('water falls from the upper pool into the lower one without a gap', () => {
  const F = faces(fallShape(new Shape([0, 0]), { h: 3.2, p: [[0, 0], [6, 0]] }, 4).build()); assert.ok(F.length === 5); let lo = 9, hi = 0;
  for (const f of F) { lo = Math.min(lo, f.lo); hi = Math.max(hi, f.hi); assert.ok(f.n[2] > 0 || f.n[1] < 0, 'every piece can be seen from below the fall'); assert.ok(f.y < .05, 'the water falls away from its pool'); } assert.ok(hi >= 4 && lo <= 3.2);
});
test('ponds without an edge cost nothing, the others come and go with you', () => {
  const none = new Ponds({ add() { throw new Error('nothing to add'); } }, { lakes: [{ z: 1, p: [0, 0, 1, 0, 1, 1] }] }, { terrain: { ground: () => 0 } }); none.update(0, 0); assert.equal(none.list.length, 0);
  const man = { lakes: [{ z: 3.78, p: RING.slice(0, 4).flat(), edge: [[4.12, 0, 0, 10, 0, 10, 10]], fall: [[3.2, 10, 10, 0, 10]] }] }, there = new Set(), walls = [], P = new Ponds({ add: (m) => there.add(m), remove: (m) => there.delete(m) }, man, { terrain: { ground: () => 3.4 }, city: { addWalls: (a, id, kind) => walls.push(a, kind) } });
  P.update(0, 0); assert.equal(there.size, 2); P.update(2000, 0); assert.equal(there.size, 0); assert.equal(walls[0].length, 12); assert.equal(walls[1], 2); assert.ok(Math.abs(walls[0][4] - 4.12) < 1e-6 && walls[0][5] < 3.4); assert.equal(held(man)[0].z.toFixed(2), '4.00'); assert.equal(stops([], () => 0).length, 0);
});
test('the check finds water that stands above what is beside it, and is content with an edge, a fall or a neighbour as high', () => {
  const pool = (more = {}) => ({ z: 3.78, p: RING.slice(0, 4).flat(), ...more }), low = (x) => (x > 10 ? 3.5 : 4.2), sum = (r) => Math.round(r.open.reduce((n, o) => n + o.long, 0));
  assert.equal(sum(openWater([pool()], () => 4.2)), 0); const bad = openWater([pool()], low); assert.equal(sum(bad), 10); assert.ok(Math.abs(bad.open[0].deep - .37) < .01 && Math.abs(bad.metres - 40) < .01); assert.equal(bad.open[0].lake, 0); assert.equal(bad.open[0].at.length, 10, 'pipeline/ponds.py sets its stone at these places');
  assert.equal(sum(openWater([pool({ edge: [[4.12, 10, 0, 10, 10]] })], low)), 0); assert.equal(sum(openWater([pool({ edge: [[3.9, 10, 0, 10, 10]] })], low)), 10, 'an edge below the water holds nothing'); assert.equal(sum(openWater([pool({ fall: [[3, 10, 0, 10, 10]] })], low)), 0);
  assert.equal(sum(openWater([pool(), { z: 3.78, p: [10, 0, 14, 0, 14, 10, 10, 10] }], (x, y) => (x > 10 && x < 14 && y > 0 && y < 10 ? 3.5 : 4.2))), 0); assert.equal(sum(openWater([{ ...pool(), z: 0 }], () => -1)), 0, 'the tide runs in and out');
});
