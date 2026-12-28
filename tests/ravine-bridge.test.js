// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The bridge as it is drawn and as one bumps into it, against numbers read from the laser scan and not from the model
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { parse } from '../src/city/format.js';
import { Terrain } from '../src/city/terrain.js';
import { Site } from '../src/world/site.js';
import { build } from '../cities/vancouver/models/ravine-bridge.js';

const read = (file) => readFileSync(new URL('../' + file, import.meta.url)), root = 'public/data/vancouver/';
const terrain = () => new Terrain(parse(Uint8Array.from(gunzipSync(read(root + 'terrain.bin'))).buffer), JSON.parse(read(root + 'city.json')).extent);
// u along the road towards Pipeline Road, v across it towards the sea. The scan's own turn back, not the model's
const uv = (x, y) => [.54 * (x + 1070) - .842 * (y - 2493), .842 * (x + 1070) + .54 * (y - 2493)], xy = (u, v) => [-1070 + (.54 * u + .842 * v) / 1.000564, 2493 + (-.842 * u + .54 * v) / 1.000564];
const T = terrain(), s = new Site(T); build(s);
const walked = terrain(); walked.addFloors(s.floors);
const tris = [], rails = [];
for (const { attributes: { position: { array: P }, kit: { array: K } }, index: { array: I } } of s.kit.parts) for (let i = 0; i < I.length; i += 3) tris.push({ finish: Math.floor(K[I[i] * 4 + 3]), p: [0, 1, 2].map((k) => { const q = I[i + k] * 3; return [...uv(P[q], -P[q + 2]), P[q + 1]]; }) });
for (let i = 0; i < s.rails.length; i += 6) { const [x, y, X, Y, top, foot] = s.rails.slice(i, i + 6); rails.push({ a: uv(x, y), b: uv(X, Y), top, foot }); }
// where a straight line along one axis meets the drawn triangles: the places on that axis
const hits = (axis, at, list = tris) => {
  const [i, j] = [0, 1, 2].filter((k) => k !== axis), out = [];
  for (const { p: [a, b, c] } of list) {
    const d = (b[i] - a[i]) * (c[j] - a[j]) - (c[i] - a[i]) * (b[j] - a[j]); if (Math.abs(d) < 1e-7) continue;
    const m = ((at[0] - a[i]) * (c[j] - a[j]) - (c[i] - a[i]) * (at[1] - a[j])) / d, n = ((b[i] - a[i]) * (at[1] - a[j]) - (at[0] - a[i]) * (b[j] - a[j])) / d;
    if (m >= 0 && n >= 0 && m + n <= 1) out.push(a[axis] + m * (b[axis] - a[axis]) + n * (c[axis] - a[axis]));
  }
  return out.sort((a, b) => a - b).filter((v, k, all) => !k || v - all[k - 1] > 1e-4);
};
const top = (u) => 7.31 - .011 * u;      // measured
const ground = (u, v) => T.ground(...xy(u, v));

test('both parapets stand on the lines of the scan, at the fitted width and measured height', () => {
  // the middle of the top returns: u, v. Towards the forest the trees leave only these
  const sea = [[-10, 3.54], [-9, 3.54], [-7, 3.45], [-5, 3.25], [-3, 3.21], [0, 3.01], [2, 2.95], [5, 2.86], [8, 2.81], [10, 2.67], [12, 2.6], [15, 2.68], [17, 2.68]], forest = [[-12, -8.3], [3, -8.11]];
  for (const [u, v] of [...sea, ...forest]) {
    const near = (q) => Math.abs(q - v) < 1.2, faces = hits(1, [u + .013, top(u) - .4]).filter(near); assert.equal(faces.length, 2, `two faces at ${u}, not ${faces}`);
    assert.ok(Math.abs((faces[0] + faces[1]) / 2 - v) < .15, `the wall at ${u} is at ${(faces[0] + faces[1]) / 2}, measured ${v}`);
    assert.ok(faces[1] - faces[0] > .58 && faces[1] - faces[0] < .72);
    const lid = hits(2, [u + .013, v]).at(-1); assert.ok(Math.abs(lid - top(u)) < .03, `top at ${u}: ${lid}`);
    // one is stopped where the wall is seen
    const stop = rails.filter(({ a, b, top: z }) => z > top(u) - .1 && Math.min(a[0], b[0]) <= u && Math.max(a[0], b[0]) > u && Math.abs(a[0] - b[0]) > .1).map(({ a, b }) => a[1] + (b[1] - a[1]) * (u - a[0]) / (b[0] - a[0])).filter(near);
    assert.ok(stop.length && stop.every((q) => faces.some((f) => Math.abs(f - q) < .02)));
  }
});

test('two passages lead through below the road, and stone closes the rest', () => {
  // free from u to u, over a floor at this height
  for (const [from, to, floor, room] of [[-2.8, 6.3, 2.6, 2.7], [8.2, 11.8, 2.5, 2.7]]) for (let u = from; u <= to; u += .3) {
    for (let z = floor + .1; z < floor + room; z += .3) assert.deepEqual(hits(1, [u, z]).filter((v) => v > -10 && v < 5), [], `something stands in the way at ${u}, ${z}`);
    assert.ok(!rails.some(({ a, b, top: z, foot }) => foot < floor + room && z > floor && Math.min(a[0], b[0]) <= u && Math.max(a[0], b[0]) >= u && Math.abs(a[0] - b[0]) > .1), `an unseen wall at ${u}`);
  }
  for (const u of [-9, -5, -3.4, 6.9, 7.3, 7.7, 12.3, 15]) assert.equal(hits(1, [u, 4]).length, 2, `the wall has a hole at ${u}`);
  // stone on the sides too, over the whole width
  for (const v of [-8, -4, 0, 2.6]) { const sides = hits(0, [v, 3.6], tris.filter((t) => t.finish === 36)); for (const u of [-3.1, 6.6, 8, 12]) assert.ok(sides.some((q) => Math.abs(q - u) < .02)); }
});

test('between the asphalt and the forest the ground rises gently, without a step, a square end or grass coming through', () => {
  const strip = tris.filter((t) => t.finish === 32), at = (u, v) => hits(2, [u, v], strip).at(-1);
  assert.ok(strip.every(({ p: [a, b, c] }) => Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])) > 1e-3), 'no upright face');
  for (let u = -11; u <= 20; u += .5) {
    let last = T.deck(...xy(u, -4.8)) + .02, n = 0; const first = last;
    for (let v = -4.82; v > -8.1; v -= .1) {
      const z = at(u, v); if (z === undefined) break; n++;
      assert.ok(Math.abs(z - last) < .06, `a step of ${(z - last).toFixed(3)} at ${u}, ${v.toFixed(1)}`); assert.ok(v > -5 || z > ground(u, v) + .14, `the ground comes through at ${u}, ${v.toFixed(1)}`);
      assert.ok(Math.abs(walked.surface(...xy(u, v), z + .3) - z) < .03, `one walks above or below it at ${u}, ${v.toFixed(1)}`); last = z;
    }
    assert.ok(n > 1 && last - first > -.01 && last - first < .27);
    if (u > -9 && u < 16) { assert.ok(n > 28, `it ends before the wall at ${u}`); assert.ok(last - first > .08 && last - first < .2); }
  }
  // it narrows to nothing at both ends
  const wide = (u) => { let n = 0; while (at(u, -4.82 - n * .1) !== undefined) n++; return n * .1; };
  assert.ok(wide(-11.4) < 1.1 && wide(20.3) < 1.1);
});

test('all four ends of the parapets go down into the ground', () => {
  for (const [side, v] of [['sea', 3], ['forest', -8.4]]) {
    const wall = tris.filter((t) => t.finish === 36 && t.p.every((q) => Math.abs(q[1] - v) < 1.3)), U = wall.flatMap((t) => t.p.map((q) => q[0]));
    for (const u of [Math.min(...U), Math.max(...U)]) {
      const end = wall.filter((t) => t.p.every((q) => Math.abs(q[0] - u) < .02)).flatMap((t) => t.p), foot = Math.min(...end.map((q) => q[2])), w = end.map((q) => q[1]);
      assert.ok(end.length, `the ${side} end at ${u} is open`); assert.ok(Math.max(...w) - Math.min(...w) > .6); for (const q of w) assert.ok(foot < ground(u, q) - .5);
    }
  }
});

test('the bridge is on the list of models and stays light', () => {
  assert.ok(JSON.parse(read('cities/vancouver/landmarks.json'))._models.files.includes('ravine-bridge'));
  assert.ok(tris.length <= 860, `${tris.length} triangles`);
});

test('the ceiling meets the forest wall on both sides of each bend', () => {
  for (const u of [2.95, 3, 3.05, 9.95, 10, 10.05]) {
    const back = hits(1, [u, 6.8]).filter((v) => v < -7).at(-1);
    for (const d of [-.003, .003, .03]) {
      const ceiling = hits(2, [u, back + d])[0];
      assert.ok(ceiling < 5.9, `daylight at ${u}, ${back + d} up to ${ceiling}`);
    }
  }
});

test('away from the bridge one box skips every shoulder plane and leaves the next floor in reach', () => {
  const t = terrain();
  t.addFloors(s.floors);
  assert.ok(t.floors.length > 1);
  Object.defineProperty(t.floors[1], 'x0', { get() { assert.fail('tested an individual slope'); } });
  t.addFloor({ poly: [[0, 0], [0, 2], [2, 2], [2, 0]], z: 100 });
  assert.equal(t.surface(1, 1, 100), 100);
});
