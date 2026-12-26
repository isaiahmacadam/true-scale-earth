// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync, readdirSync } from 'node:fs';
import { gunzipSync } from 'node:zlib'; import { BufferGeometry, MeshStandardMaterial, Vector3 } from 'three';
import { parse } from '../src/city/format.js'; import { SHAPES, Trees } from '../src/world/trees.js'; import { branches } from '../src/world/branches.js'; import { KINDS } from '../src/life/season.js'; import { patch } from '../src/core/shared.js';

test('every shape of tree has a picture for the distance, also the ones the map adds later', () => {
  const ids = readFileSync(new URL('../pipeline/shore.py', import.meta.url), 'utf8').match(/^TALL\s*=\s*(\d+)/m); assert.ok(SHAPES.length > (ids ? +ids[1] : 5));
  for (const s of SHAPES) assert.ok(s.pic > 1 && s.pic < 2.5 && s.tall > 1, JSON.stringify(s));
});

test('no two trees of the city\'s list stand in each other', () => {
  const dir = new URL('../public/data/vancouver/tiles/', import.meta.url), twice = [];
  for (const f of readdirSync(dir)) {
    const b = gunzipSync(readFileSync(new URL(f, dir))), d = parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)), at = [];
    for (let i = 0; i < d.th.length; i++) if (d.tk[i] & 16) at.push([d.txy[i * 2] / 50, d.txy[i * 2 + 1] / 50]);
    at.sort((p, q) => p[0] - q[0]); for (let i = 0; i < at.length; i++) for (let j = i + 1; j < at.length && at[j][0] - at[i][0] < 1.4; j++) if (Math.hypot(at[j][0] - at[i][0], at[j][1] - at[i][1]) < 1.4) twice.push(at[i].map((v, k) => Math.round(v + (k ? d.meta.y : d.meta.x))).join());
  }
  assert.equal(twice.length, 0, `${twice.length} pairs, the first near ${twice[0]}: pipeline/woods.py singles() keeps one of them`);
});
test('trunks and limbs show their outside, or the sun lights them from the wrong side', () => {
  for (const [kind, S] of SHAPES.entries()) {
    if (S.needles) continue; let seed = 7; const g = branches(kind, S, () => (seed = seed * 16807 % 2147483647) / 2147483647, [0, 0], [0, 0, .1]).wood, P = g.attributes.position.array, N = g.attributes.normal.array, I = g.index.array; let inward = 0;
    for (let i = 0; i < I.length; i += 3) { const [a, b, c] = [I[i] * 3, I[i + 1] * 3, I[i + 2] * 3], u = [0, 1, 2].map((k) => P[b + k] - P[a + k]), v = [0, 1, 2].map((k) => P[c + k] - P[a + k]); if ((u[1] * v[2] - u[2] * v[1]) * N[a] + (u[2] * v[0] - u[0] * v[2]) * N[a + 1] + (u[0] * v[1] - u[1] * v[0]) * N[a + 2] < 0) inward++; }
    assert.ok(I.length > 300 && inward < I.length / 3 * .02, `${inward} of ${I.length / 3} faces of shape ${kind} look inward`);
  }
});

test('the group of far trees you stand in is drawn last, also at its edge, and near groups are put in order first', () => {
  const lot = (x0, x1) => ({ m: { geometry: { attributes: { at_: {}, dim_: {} } } }, n: 2, step: 1, X: 0, Z: 0, at: new Float32Array([x0, 0, 0, 9, x1, 0, 0, 9]), dim: new Uint16Array(8), c: { x: (x0 + x1) / 2, z: 0 }, box: { min: { x: x0, z: -1000 }, max: { x: x1, z: 1000 } }, from: null });
  const here = lot(-2000, 10), next = lot(20, 900), far = lot(3000, 5000), all = Object.assign(Object.create(Trees.prototype), { lots: new Set([far, next, here]) }); for (let k = 0; k < 3; k++) all.arrange(0, 0);      // the middle of the next group is nearer than that of one's own
  assert.ok(here.m.renderOrder > next.m.renderOrder && next.m.renderOrder > far.m.renderOrder); assert.ok([here, next, far].every((l) => l.from)); assert.equal(here.at[0], -2000, 'the furthest tree first'); assert.equal(far.at[0], 5000);
  const sees = lot(20, 900); Object.assign(Object.create(Trees.prototype), { lots: new Set([sees]), counts: true }).arrange(0, 0); assert.equal(sees.at[0], 20, 'where samples are counted, the nearest tree first');
  const own = lot(-3000, 1), beside = lot(1.5, 900); Object.assign(all, { lots: new Set([own, beside]) }).arrange(.9, 0); assert.ok(own.m.renderOrder > beside.m.renderOrder, 'half a metre from the edge it is still your own group');
  const fresh = [lot(20, 100), lot(200, 300), lot(500, 800)]; for (const l of fresh) all.lots.add(l); all.arrange(0, 0); assert.ok(fresh.every((l) => l.from && l.at[0] > l.at[4]), 'groups that arrive together nearby are all in order before the next picture, or black holes show in the trees behind');
});

// What stands in front hides the most: these are drawn first, without a colour. Trees close by are models, and those far off hardly hide anything
test('the nearest trees of all groups cover the others first, the nearest of them before the rest', () => {
  const list = (k) => ({ array: new Float32Array(1500 * k), itemSize: k, clearUpdateRanges() {}, addUpdateRange(from, n) { this.sent = n; } }), lot = (...xs) => { const o = { n: xs.length, step: .5, X: 10, Z: 0, at: new Float32Array(xs.flatMap((x) => [(x - 10) * 2, 0, 0, 9])), dim: new Uint16Array(xs.flatMap((x) => [1, 2, x + 300, 0])), from: null, c: { x: 0, z: 0 }, box: { min: { x: Math.min(...xs), z: 0 }, max: { x: Math.max(...xs), z: 0 } } }; o.m = { geometry: { attributes: { at_: {}, dim_: {} } } }; return o; };
  const a = lot(20, 70, 90, 150, 400), b = lot(-60, -80, -199, -260), all = Object.assign(Object.create(Trees.prototype), { lots: new Set([a, b]), middle: new Vector3(), first: { attributes: { at_: list(4), dim_: list(4) }, instanceCount: 0 } }), got = () => Array.from({ length: all.first.instanceCount }, (_, i) => all.first.attributes.at_.array[i * 4] * .5 + all.middle.x);
  all.nearest(0, 0, 0, 62); assert.equal(got().length, 0, 'not before a group is in order'); for (let i = 0; i < 3; i++) all.arrange(0, 0);
  all.nearest(0, 0, 0, 62); assert.deepEqual(got(), [-60, 70, -80, 90, 150, -199]); assert.equal(all.first.attributes.dim_.array[6], 370, 'each with its own shape'); assert.equal(all.first.attributes.at_.sent, 24);
  all.nearest(100, 0, 0, 62); assert.deepEqual(got(), [150, 20, -60, -80], 'also some way on, before the groups are put in order again'); all.nearest(0, 0, 190, 62); assert.deepEqual(got(), [20, -60], 'from the air it is the way through the air that counts');
  const many = lot(...Array.from({ length: 1600 }, (_, i) => 60 + i / 20)); all.lots = new Set([many]); for (let i = 0; i < 3; i++) all.arrange(0, 0); all.nearest(0, 0, 0, 62); assert.equal(got().length, 1500);
});

// 16 bytes a tree instead of 28, so what comes out of them has to be what went in
test('the picture of a tree stands where the map has the tree, as tall, wide and of the same kind', () => {
  const all = Object.assign(Object.create(Trees.prototype), { lots: new Set(), every: true, card: new BufferGeometry(), first: {} }), trees = new Float32Array(Array.from({ length: 400 }, (_, i) => [2000 + i * 5 % 1990 + .37, -900 + i * 37 % 1990 + .11, i % 160 - 3.3, 3 + i % 70 / 1.3, 1 + i % 11 / 1.7, (i % 8) + (i % 3 ? 0 : 8) + (i % KINDS.length) * 256]).flat());
  all.farMat = patch(new MeshStandardMaterial(), { key: 'treecard' }); const m = all.tileMesh(trees), [{ at, dim, step, X, Z, c }] = all.lots; assert.equal(m.geometry.attributes.at_.array.byteLength + m.geometry.attributes.dim_.array.byteLength, 400 * 16);
  for (let i = 0; i < 400; i++) {
    const p = [], d = [], near = (a, b, by, what) => assert.ok(Math.abs(a - b) <= by, `tree ${i}: ${what} ${a} instead of ${b}`); all.entry(trees, i * 6, p, d, 0); [X, 0, Z, 0].forEach((o, k) => near(o + at[i * 4 + k] * step, p[k], .0201, 'place or height'));
    near(dim[i * 4] * .005, d[0], .0026, 'width'); assert.equal(dim[i * 4 + 1] % 16, d[1]); near(dim[i * 4 + 2] / 65535 + Math.floor(dim[i * 4 + 1] / 16) * 2, d[2], 1e-5, 'kind, colour and own number');
  }
  const s = m.geometry.boundingSphere.center; assert.deepEqual([m.position.x + s.x, s.y, m.position.z + s.z].map((q) => +q.toFixed(3)), [c.x, c.y, c.z].map((q) => +q.toFixed(3))); m.geometry.dispose(); assert.equal(all.lots.size, 0);
});

test('bark runs along every branch, and no limb sticks out of the other side of its trunk', () => {
  for (const [kind, S] of SHAPES.entries()) {
    if (S.needles || S.dense) continue; let seed = 7; const { position: { array: P }, grain: { array: G } } = branches(kind, S, () => (seed = seed * 16807 % 2147483647) / 2147483647, [0, 0], [0, 0, .1]).wood.attributes;
    const ring = (at, sides) => { const c = [0, 1, 2].map((k) => { let s = 0; for (let j = 0; j < sides; j++) s += P[(at + j) * 3 + k] / sides; return s; }); return [...c, Math.hypot(P[at * 3] - c[0], P[at * 3 + 1] - c[1], P[at * 3 + 2] - c[2])]; };
    const trunk = Array.from({ length: 10 }, (_, i) => ring(i * 12, 12));      // ten rings of twelve corners, then every limb has six rings of five
    for (let v = 120; v < P.length / 3; v += 30) {
      for (let j = 0; j < 5; j++) { const [x, y, z] = P.subarray((v + j) * 3), i = trunk.findIndex((r) => r[1] > y), [a, b] = [trunk[i - 1], trunk[i]], t = (y - a[1]) / (b[1] - a[1]), m = (k) => a[k] + (b[k] - a[k]) * t; assert.ok(Math.hypot(x - m(0), z - m(2)) < m(3), `shape ${kind}: the end of a limb shows`); }
      const long = Math.hypot(...[0, 1, 2].map((k) => ring(v, 5)[k] - ring(v + 5, 5)[k]));
      for (let j = 0; j < 5; j++) { const g = (v + j) * 4, h = g + 20; assert.ok(Math.abs(G[g] - G[h]) + Math.abs(G[g + 1] - G[h + 1]) < 1e-6 && Math.abs(G[h + 2] - G[g + 2] - long) < 1e-4 && G[g + 3] === G[h + 3], `shape ${kind}: the bark doesn't follow the limb`); }
    }
  }
});
