// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import test from 'node:test';
import assert from 'node:assert/strict';
import { EAVES, HIP, pitched, wider } from '../src/city/pitched.js';
import { Shape, build, KINDS } from '../src/world/porches.js';

const area = (at, tri) => { let s = 0; for (let i = 0; i < tri.length; i += 3) { const [a, b, c] = [at[tri[i]], at[tri[i + 1]], at[tri[i + 2]]]; s += Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) / 2; } return s; };
const L = [[0, 0], [12, 0], [12, 8], [7, 8], [7, 11], [0, 11]], turn = (r, a) => r.map(([x, y]) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)]);

test('a pitched roof covers its house, gabled or hipped, whatever the outline', () => {
  for (const [R, m2] of [[[[0, 0], [12, 0], [12, 8], [0, 8]], 96], [L, 96 + 21]]) for (const a of [0, .4, 2]) for (const hip of [0, HIP]) {
    const ring = turn(R, a), { faces, ring: top } = pitched(ring, a + hip, 3, 6), sum = faces.reduce((s, f) => s + area(f.at, f.tri), 0);
    assert.ok(Math.abs(sum - m2) < .05, `${sum} of ${m2} m2`); assert.equal(faces.length, hip ? 4 : 2); for (const f of faces) for (const v of f.at) assert.ok(v[2] > 5.99 && v[2] < 9.01);
    assert.ok(top.length >= ring.length); if (hip && R.length === 4) for (const v of top) assert.ok(Math.abs(v[2] - 6) < 1e-6);
  }
});

test('eaves reach out on all sides, and only where the outline can take it', () => {
  const R = [[0, 0], [12, 0], [12, 8], [0, 8]], { edge, faces } = pitched(R, 0, 3, 6, EAVES); assert.ok(edge.length >= 4); assert.ok(faces.some((f) => f.at.some((v) => v[1] < -EAVES + .01 && v[2] < 6)));
  const narrow = [[0, 0], [10, 0], [10, 5], [6, 5], [6, 1], [5.5, 1], [5.5, 5], [0, 5]]; assert.equal(wider(narrow, .4), null); assert.equal(pitched(narrow, 0, 2, 6, .4).edge.length, 0);
});

test('every kind of porch closes up, stands on the land and stays before its wall', () => {
  for (let kind = 0; kind < KINDS.length; kind++) for (const age of [0, 1, 2, 3]) for (const roof of [0, 1, 2]) for (let seed = 1; seed < 60000; seed += 7919) for (const fine of [false, true]) {
    const h = { x: 100, y: 200, a: 0, kind, age, roof, ends: seed % 4, wide: kind === 1 ? 7 : 3.4, deep: 1.8, up: 1.1, wall: 7.4, shift: .8, front: 10, eave: 6, seed, rgb: [90, 110, 120], mid: [94, 200], ridge: roof === 1 && seed % 2 ? 0 : Math.PI / 2, rise: 3.2, along: 6, run: 4 };
    const s = new Shape(100, 200); build(s, h, (x) => 10 - (x - 100) * .05, fine); const d = s.done(), n = d.pos.length / 3; assert.ok(n > 40 && n < 6000 && d.idx.length % 3 === 0); for (const v of d.pos) assert.ok(Number.isFinite(v)); for (const i of d.idx) assert.ok(i < n);
    for (let i = 0; i < n; i++) { const [x, z] = [d.pos[i * 3], d.pos[i * 3 + 1]]; assert.ok(x < 5 && x > -13, `${x} m out`); assert.ok(z > 8 && z < 22.5, `${z} m high`); }
    if (fine && kind === 1) assert.ok(d.idx.length / 3 < 900, `${d.idx.length / 3} triangles`);
  }
});
