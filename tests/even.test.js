// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// A plaza between a sloping street and a level deck is one even surface: no long thin triangles that look like waves.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib'; import * as THREE from 'three'; import { even } from '../src/world/even.js'; import { Site } from '../src/world/site.js'; import { Terrain } from '../src/city/terrain.js'; import { parse } from '../src/city/format.js';

const area = ([a, b, c]) => ((b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])) / 2, lay = (p) => even(p, THREE.ShapeUtils.triangulateShape(p.map(([x, y]) => new THREE.Vector2(x, y)), []));
const kerb = Array.from({ length: 31 }, (_, i) => [i * 3, 0, 15.2 + Math.sin(i / 30 * Math.PI) * .9]), wavy = [...kerb.map(([x, y, z]) => [x, y, z * 2.2 - 18.2]), [90, 24, 15.6], [40, 30, 15.6], [0, 26, 15.6]], plaza = [...kerb, [90, 24, 16.4], [40, 30, 16.4], [0, 26, 16.4]];
// folds that the eye takes for waves: between two long thin triangles, more than 9 m long and .8 to 9 degrees deep
function folds(tiles) {
  const key = (p) => p.map((v) => v.toFixed(2)).join(), side = new Map(), found = [], T = tiles.map((t) => { const [a, b, c] = t.map((p) => new THREE.Vector3(...p)), n = b.clone().sub(a).cross(c.clone().sub(a)), A = n.length(); n.multiplyScalar(Math.sign(n.z) / A); return { n, high: A / Math.max(a.distanceTo(b), b.distanceTo(c), c.distanceTo(a)) }; });
  tiles.forEach((t, i) => t.forEach((a, e) => { const b = t[(e + 1) % 3], k = [key(a), key(b)].sort().join(' '); (side.get(k) || side.set(k, []).get(k)).push([i, a, b]); }));
  for (const l of side.values()) { if (l.length !== 2) continue; const [i, a, b] = l[0], [p, q] = [T[i], T[l[1][0]]], long = Math.hypot(a[0] - b[0], a[1] - b[1]), turn = p.n.angleTo(q.n) * 57.3; if (long > 9 && turn > .8 && turn < 9 && Math.min(p.n.z, q.n.z) > .99 && Math.min(p.high, q.high) < long * .3) found.push(a.slice(0, 2).map(Math.round)); }
  return found;
}
const tiles = ({ p, tri }) => tri.map((t) => t.map((v) => p[v]));

test('no long folds are left', () => {
  const raw = THREE.ShapeUtils.triangulateShape(wavy.map(([x, y]) => new THREE.Vector2(x, y)), []).map((t) => t.map((v) => wavy[v])); assert.ok(folds(raw).length > 2, `the example has folds to begin with: ${folds(raw).length}`);
  assert.deepEqual(folds(tiles(lay(wavy))), []);
});
test('a piece with only four corners folds along its middle too', () => {
  const p = [[0, 0, 0], [14, 0, .05], [14, 4, .16], [0, 4, .04]], raw = [[0, 1, 2], [0, 2, 3]]; assert.ok(folds(raw.map((t) => t.map((v) => p[v]))).length); assert.deepEqual(folds(tiles(even(p, raw))), []);
});
test('none of the hand-made places has paving that looks like waves', async () => {
  const data = new URL('../public/data/vancouver/', import.meta.url), b = gunzipSync(readFileSync(new URL('terrain.bin', data))), man = JSON.parse(readFileSync(new URL('city.json', data))), terrain = new Terrain(parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)), man.extent), bad = {};
  for (const name of man.models) { const s = new Site(terrain); (await import(`../cities/vancouver/models/${name}.js`)).build(s); const f = folds(s.tiles.map((t) => t.slice(0, 3).map((p) => p.slice(0, 3)))); if (f.length) bad[name] = `${f.length} near ${f[0]}`; }
  const many = Object.entries(bad).filter(([, v]) => parseInt(v) > 1); assert.deepEqual(many, [], `lay these with s.ground() or s.run(), not triangle by triangle: ${JSON.stringify(bad)}`); if (process.env.SHOW) console.log(bad);
});
test('it covers the same ground, once', () => { const { p, tri } = lay(plaza), all = tri.map((t) => area(t.map((v) => p[v]))), want = plaza.reduce((s, a, i) => { const b = plaza[(i + 1) % plaza.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0) / 2; assert.ok(all.every((a) => a > 0)); assert.ok(Math.abs(all.reduce((s, a) => s + a, 0) - want) < 1e-6); });
test('the outline stays where it was, and nothing rises above or sinks below it', () => { const { p } = lay(plaza); plaza.forEach((q, i) => assert.deepEqual(p[i], q)); for (const q of p) assert.ok(q[2] >= 15.2 - 1e-9 && q[2] <= 16.4 + 1e-9); });
test('level and evenly sloped ground is left alone', () => { const p = [[0, 0, 1], [30, 0, 2], [30, 20, 2], [0, 20, 1]]; assert.equal(lay(p).p, p); });
test('an outline with a corner that points inwards', () => { const p = [[0, 0, 0], [40, 0, .4], [40, 30, 0], [20, 12, .8], [0, 30, .3]], { p: q, tri } = lay(p); assert.ok(Math.abs(tri.reduce((s, t) => s + area(t.map((v) => q[v])), 0) - (1200 - 360)) < 1e-6); });
