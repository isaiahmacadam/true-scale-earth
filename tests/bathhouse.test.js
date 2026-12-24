// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import test from 'node:test'; import { readFileSync } from 'node:fs'; import assert from 'node:assert/strict'; import { around } from './world.js'; import { Site } from '../src/world/site.js';
import { at, build } from '../cities/vancouver/models/english-bay-bathhouse.js';
const { T } = await around(at, []), s = new Site(T); build(s);
const p = (u, v) => [-1594.5 + u * .9906 + v * .1367, 117.6 - u * .1367 + v * .9906], side = (a, b, c) => Math.sign((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]));
// what stands in the way from a to b for somebody whose feet are at height z: walls stand on the ground, rails have a lower end
const inWay = (a, b, z) => { let n = 0; const hit = (c, d) => side(a, b, c) !== side(a, b, d) && side(c, d, a) !== side(c, d, b); for (let i = 0; i < s.walls.length; i += 5) { const w = s.walls; if (w[i + 4] > z + .5 && hit([w[i], w[i + 1]], [w[i + 2], w[i + 3]])) n++; } for (let i = 0; i < s.rails.length; i += 6) { const w = s.rails; if (w[i + 4] > z + .5 && w[i + 5] < z + 1.5 && hit([w[i], w[i + 1]], [w[i + 2], w[i + 3]])) n++; } return n; };
test('the roof of the bathhouse is a terrace level with the sidewalk, and one can walk all along it', () => {
  for (let v = 3; v < 90; v += 3) { const [x, y] = p(2.5, v), z = s.land.at(x, y, 9); assert.ok(Math.abs(z - 7.76) < .02, `${v}: ${z}`); assert.equal(inWay(p(2.5, v), p(2.5, v + 1.5), 7.76), 0, `blocked at ${v}`); }
  for (const v of [2, 44.7, 90]) { const [x, y] = p(9.6, v); assert.ok(Math.abs(s.land.at(x, y, 9) - 7.76) < .1); assert.equal(inWay(p(8, v), p(11, v), 7.76), 0, `the way in at ${v}`); }
});
test('both stairs lead from the sidewalk under the terrace down to the beach', () => {
  for (const [v, ends] of [[10.2, [5.2, 14.7]], [79.9, [75.4, 85.4]]]) {
    let last = 7.9, was = null; for (let u = 9.4; u > -1.6; u -= .3) { const q = p(u, v), z = s.land.at(...q, last + .3); assert.ok(z !== null && z <= last + .01 && last - z < .4, `${v}, ${u.toFixed(1)}: ${last} to ${z}`); if (was) assert.equal(inWay(was, q, z), 0, `blocked at ${v}, ${u.toFixed(1)}`); last = z; was = q; }
    assert.ok(Math.abs(last - 5.2) < .05); for (const e of ends) { const z = s.land.at(...p(-1.6, e), 5.4); assert.ok(z < 4.05 && z > 3.6, `foot at ${e}: ${z}`); }
  }
});
test('nobody falls off the edge of the terrace or walks through the front', () => { for (const v of [20, 33, 50, 70]) { assert.ok(inWay(p(1, v), p(-1, v), 7.76)); assert.ok(inWay(p(-1, v), p(1, v), 3.66)); } });
test('the mapped houses that the models at Second Beach and English Bay replace are not drawn a second time', () => {
  const marks = JSON.parse(readFileSync(new URL('../cities/vancouver/landmarks.json', import.meta.url))), n = (name) => Object.values(marks).filter((m) => m.model === name).length; assert.deepEqual(['second-beach-pool', 'second-beach-pavilion', 'english-bay-bathhouse'].map(n), [1, 3, 1]); for (const name of ['second-beach-pool', 'second-beach-pavilion', 'english-bay-bathhouse']) assert.ok(marks._models.files.includes(name));
});
