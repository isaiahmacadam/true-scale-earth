// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync, readdirSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { parse } from '../src/city/format.js'; import { SHAPES, Trees } from '../src/world/trees.js'; import { branches } from '../src/world/branches.js';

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
  const lot = (x0, x1) => ({ m: { geometry: { attributes: { at: {}, dim: {} } } }, n: 2, at: new Float32Array([x0, 0, 0, 9, x1, 0, 0, 9]), dim: new Float32Array(6), c: { x: (x0 + x1) / 2, z: 0 }, box: { min: { x: x0, z: -1000 }, max: { x: x1, z: 1000 } }, from: null });
  const here = lot(-2000, 10), next = lot(20, 900), far = lot(3000, 5000), all = { lots: new Set([far, next, here]) }; for (let k = 0; k < 3; k++) Trees.prototype.arrange.call(all, 0, 0);      // the middle of the next group is nearer than that of one's own
  assert.ok(here.m.renderOrder > next.m.renderOrder && next.m.renderOrder > far.m.renderOrder); assert.ok([here, next, far].every((l) => l.from)); assert.equal(here.at[0], -2000, 'the furthest tree first'); assert.equal(far.at[0], 5000);
});
