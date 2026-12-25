// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// A monument that takes away the mapped ground lays all of it again, and its terrace has walls down into the slope: otherwise one sees the sea behind it.
import test from 'node:test'; import assert from 'node:assert/strict'; import * as THREE from 'three';
import { Site } from '../src/world/site.js'; import { footing } from '../src/world/plinth.js';

// the hillside falls towards (x, y), as it does behind both monuments
const hill = (x, y) => { const h = (a, b) => 20 - .12 * (a * x + b * y); return { ground: h, level: h }; };
const grid = (t, x, y) => { for (const [a, b, c] of t) { const d = (p, q) => (q[0] - p[0]) * (y - p[1]) - (x - p[0]) * (q[1] - p[1]), k = [d(a, b), d(b, c), d(c, a)]; if (Math.min(...k) > -1e-6) { const s = k[0] + k[1] + k[2]; return (c[2] * k[0] + a[2] * k[1] + b[2] * k[2]) / s; } } return null; };

for (const [name, x, y] of [['harding-memorial', 1, 0], ['queen-victoria-fountain', -.384, .923]]) test(`${name} is closed on every side`, async () => {
  const T = hill(x, y), s = new Site(T); (await import(`../cities/vancouver/models/${name}.js`)).build(s); assert.equal(s.cut.length, 1); const cut = s.cut[0], way = Math.sign(THREE.ShapeUtils.area(cut.map(([a, b]) => new THREE.Vector2(a, b)))), g = s.finish(); g.updateMatrixWorld(true); const ray = new THREE.Raycaster(); let seen = 0;
  cut.forEach((a, i) => { const b = cut[(i + 1) % cut.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]), o = [(b[1] - a[1]) / l * way, (a[0] - b[0]) / l * way];
    for (let t = .1; t < l - .05; t += .2) { const p = [a[0] + (b[0] - a[0]) * t / l, a[1] + (b[1] - a[1]) * t / l], at = (d) => [p[0] + o[0] * d, p[1] + o[1] * d], z = grid(s.tiles, ...at(-.03)); assert.notEqual(z, null, `no ground at ${at(-.03).map((v) => v.toFixed(2))}`);
      const low = s.height(at(.05)); if (z < low + .2) continue; for (const h of [low - .05, (low + z) / 2, z - .04]) { const [px, py] = at(1); ray.set(new THREE.Vector3(px, h, -py), new THREE.Vector3(-o[0], 0, o[1])); ray.far = 1.2; assert.ok(ray.intersectObject(g, true).length, `open below ${p.map((v) => v.toFixed(2))} at ${h.toFixed(2)}`); seen++; } } });
  assert.ok(seen > 100, 'the terrace stands above the slope');
});

test('a side wall reaches below the ground outside and stops whoever comes from there', () => {
  const s = new Site(hill(1, 0)); footing(s, [[0, 0, 21], [0, 6, 21]], { c: '#888' }, { lip: .05 }); assert.deepEqual(s.walls, [0, 0, 0, 6, 21]); const box = new THREE.Box3().setFromObject(s.finish()); assert.ok(box.min.y < 20 - .3); assert.ok(Math.abs(box.max.y - 21) < 1e-3 && Math.abs(box.max.x - .05) < 1e-3, 'the lip lies outside, on the right');
});
