// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The Ultra level: more of everything, only for what is in the picture, and nothing of it left behind for the other levels.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { Litter } from '../src/world/litter.js';
import { LUSH, Lawn } from '../src/world/lawn.js';
import { Crumbs } from '../src/world/crumbs.js';
import { Pool } from '../src/world/scatter.js';
import { VARIANTS, model } from '../src/world/trees.js';
import { Ultra, pressed } from '../src/world/ultra.js';
import { foot } from '../src/city/foot.js';
import { around } from './world.js';

const X = -1589.2, Y = 296, { T, city } = await around({ x: X, y: Y }, []); city.near = () => city.tiles.values(); city.wallsNear ||= () => []; const litter = new Litter();
const eye = (x, y, up, tx, ty) => { const c = new THREE.PerspectiveCamera(56, 16 / 9, .1, 1000); c.position.set(x, T.ground(x, y) + up, -y); c.lookAt(tx, T.ground(tx, ty), -ty); c.updateMatrixWorld(); return c; };
const blades = (l) => l.rings.reduce((n, r) => n + r.n * r.g.drawRange.count / 3, 0);

test('the grass of Ultra is thicker and goes on further, and on High it is what it was', () => {
  const scene = new THREE.Scene(), l = new Lawn(scene, city, T), c = eye(X, Y, 1.7, X + 7, Y + 34); l.rush = true; l.update(c, 165, 1); const usual = blades(l), rings = l.rings.map((r) => [r.n, r.g.drawRange.count]), things = scene.children.length;
  l.update(c, 165, 1.5); assert.equal(l.how, LUSH); const lush = blades(l); assert.ok(lush > usual * 2 && lush < 2.6e6, `${usual} and ${lush} triangles`); assert.ok(l.rings.every((r) => r.n < r.cap), 'no part of a lawn is left out');
  l.update(c, 165, 1); assert.deepEqual(l.rings.map((r) => [r.n, r.g.drawRange.count]), rings); assert.equal(scene.children.length, things);
  const small = new Lawn(new THREE.Scene(), city, T, true); small.update(c, 165, 1.5); assert.notEqual(small.how, LUSH, 'a phone keeps its lawn');
});
test('the grass lies flat under the gull once it stands there, and gets up again when it flies', () => {
  const z = T.surface(X, Y, 1e3); assert.equal(pressed({ x: X, y: Y, z }, T), 1); assert.equal(pressed({ x: X, y: Y, z: z + .29 }, T), 0); assert.equal(pressed({ x: X, y: Y, z: z + 20 }, T), 0);
});
test('a lawn that comes into view holds nothing up: its far squares follow one by one', () => { const l = new Lawn(new THREE.Scene(), city, T), c = eye(X, Y, 1.7, X + 7, Y + 34); l.update(c, 165, 1.5); const first = l.known.size; for (let i = 0; i < 14; i++) l.update(c, 165, 1.5); assert.ok(first < 4500 && l.known.size > first * 1.5, `${first} squares, then ${l.known.size}`); });
test('a leafy tree has three times as many sprays of leaves, in the same crown', () => {
  for (const [kind, seed] of VARIANTS.filter(([k]) => k === 0 || k === 4)) { const a = model(kind, seed).leaf, b = model(kind, seed, 900).leaf, n = (g) => g.index.count / 6; assert.ok(n(b) > n(a) * 2.2 && n(b) <= 1100, `${n(a)} and ${n(b)}`); a.computeBoundingBox(); b.computeBoundingBox(); assert.ok(Math.abs(a.boundingBox.max.y - b.boundingBox.max.y) < .08); assert.ok(Math.abs(a.boundingBox.max.x - b.boundingBox.max.x) < .25); }
});
test('only what is in the picture is drawn, all of it stays for the shadows, and nothing is left when Ultra ends', () => {
  const scene = new THREE.Scene(), before = Pool.all.length, geo = new THREE.SphereGeometry(1, 24, 16), p = new Pool(scene, geo, new THREE.MeshBasicMaterial(), 400), row = () => [0, 1].map(() => new Pool(scene, new THREE.SphereGeometry(1), new THREE.MeshBasicMaterial(), 10)), near = VARIANTS.map(row), trees = { near, version: 0, litter, every: true }, camera = eye(X, Y, 2, X + 50, Y); camera.matrixWorldInverse.copy(camera.matrixWorld).invert(); const things = scene.children.length, pools = Pool.all.length;
  p.begin(); for (let i = 0; i < 360; i++) p.put(X + Math.cos(i / 57.3) * 60, Y + Math.sin(i / 57.3) * 60, T.ground(X, Y), 0, 1, 1, 1, [i, 0, 0, 1]); p.end(); assert.equal(p.m.count, 360);
  const game = { scene, trees, city, terrain: T, camera, moving: [], sky: { wide: 170, day: 165 }, pace: { name: 'ultra' }, skyline: { sea: 0 } }, u = new Ultra(game); u.on(); u.on(); assert.equal(game.moving.length, 1); game.moving[0](); const { m, g } = u.views.get(p); assert.equal(p.m.count, 0); assert.ok(m.count > 85 && m.count < 160, `${m.count} of 360`);
  const shown = new Set([...Array(m.count).keys()].map((i) => g.attributes.tone.array[i * 4])), wide = Math.atan(Math.tan(28 / 57.3) * 16 / 9) * 57.3; for (let i = 0; i < 360; i++) { const off = Math.min(i, 360 - i); if (off < wide) assert.ok(shown.has(i), `${i} degrees is in the picture`); if (off > 90) assert.ok(!shown.has(i), `${i} degrees lies behind`); }
  p.m.onAfterShadow(); assert.equal(p.m.count, 0); assert.equal(p.n, 360); game.pace.name = 'high'; game.moving[0](); assert.equal(p.m.count, 360); p.m.onAfterShadow(); assert.equal(p.m.count, 360); assert.equal(trees.near, near); assert.equal(game.sky.wide, 170); assert.equal(game.moving.length, 0); assert.equal(scene.children.length, things); assert.equal(Pool.all.length, pools); Pool.all.length = before;
});
test('small things lie on the ground where such things lie, and never in the water', () => {
  const c = new Crumbs(new THREE.Scene(), city, T, { litter, every: true }, .3); c.rush = true; const put = []; c.pools.forEach((p, k) => { const was = p.put.bind(p); p.put = (...a) => { put.push([k, ...a]); return was(...a); }; }); c.update(X, Y, T.ground(X, Y) + 1.7, 299); assert.ok(put.length > 150, `${put.length} things`);
  for (const [k, x, y, z] of put) { const g = T.surface(x, y, T.ground(x, y) + 1.2); assert.ok(Math.abs(z - g) < .06, `${k} is ${(z - g).toFixed(2)} m off the ground`); assert.ok(z > .3); if (k === 3) assert.ok([4, 32].includes(foot(city.tiles, city.man, x, y)), 'shells lie in the sand'); }
  const n = put.length; c.update(X + .5, Y, T.ground(X, Y) + 1.7, 299); assert.equal(put.length, n); assert.ok(c.pools.every((p) => p.n < p.cap));
  const leaves = () => put.filter(([k]) => k === 0);
  assert.ok(leaves().length);
  const r = 50;
  city.addRoofs(Float32Array.of(200, 1, 4, X-r, Y-r, X+r, Y-r, X+r, Y+r, X-r, Y+r, 0), 'canopy');
  try {
    put.length = 0; c.update(X, Y, T.ground(X, Y) + 1.7, 299);
    assert.equal(leaves().length, 0); assert.ok(put.length, 'grit stays');
  } finally { city.dropRoofs('canopy'); }
});
