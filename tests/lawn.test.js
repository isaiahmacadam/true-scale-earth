// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Lawns, park paths and shore stones near the eye, checked at the park behind English Bay beach.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { foot } from '../src/city/foot.js';
import { U } from '../src/core/shared.js';
import { Litter } from '../src/world/litter.js';
import { Lawn, REACH, share } from '../src/world/lawn.js';
import { KINDS } from '../src/world/props.js';
import { Rubble } from '../src/world/rubble.js';
import { STONE } from '../src/world/scatter.js';
import { TURF_AT, dryness } from '../src/world/turf.js';
import { around } from './world.js';

const X = -1589.2, Y = 296, { T, city } = await around({ x: X, y: Y }, []); city.near = () => city.tiles.values(); new Litter(); const kind = (x, y) => foot(city.tiles, city.man, x, y), GRASS = [2, 10], HARD = [0, 1, 3, 5, 6, 7, 11, 17, 24];
const eye = (x, y, up, tx, ty) => { const c = new THREE.PerspectiveCamera(56, 16 / 9, .1, 1000); c.position.set(x, T.ground(x, y) + up, -y); c.lookAt(tx, T.ground(tx, ty), -ty); c.updateMatrixWorld(); return c; };
const squares = (l) => l.rings.flatMap((r) => Array.from({ length: r.n }, (_, i) => [...r.cell.array.subarray(i * 4, i * 4 + 3)]));

test('blades stand on every lawn in view, at its height, and only near the eye', () => {
  const l = new Lawn(new THREE.Scene(), city, T); l.update(eye(X, Y, 1.7, X + 7, Y + 34), 165); const all = squares(l); assert.ok(all.length > 200, `${all.length} squares`); assert.equal(l.rings.length, 3);
  for (const [x, y, z] of all) { assert.ok(Math.hypot(x - X, y - Y) <= REACH + 1); assert.ok(Math.abs(z - T.ground(x, y) - .15) < .12, `blades at ${x}, ${y} ${(z - T.ground(x, y)).toFixed(2)} m up`); assert.ok([[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => GRASS.includes(kind(x + a, y + b))), `${x}, ${y} is ${kind(x, y)}`); }
  l.update(eye(X, Y, 60, X, Y + 30), 165); assert.ok(l.rings.every((r) => !r.m.visible), 'blades seen from the air');
});
test('fewer blades are left further away, so that a lawn costs little', () => { assert.equal(share(1), 1); assert.ok(share(6.5) < .4 && share(14) < .13); });
test('a phone draws half as many blades', () => { const n = (low) => new Lawn(new THREE.Scene(), city, T, low).rings[0].g.drawRange.count; assert.ok(n(true) < n(false) * .55); });
test('the map of worn lawns is drawn again when something in it changed, not for a tile that came somewhere else', () => {
  const w = new Lawn(new THREE.Scene(), city, T).wear, was = [city.version, city.near], wait = () => { let n = 0; for (let i = 0; i < 90; i++) n += w.update(X, Y); return n; }, here = [...city.tiles.values()]; city.near = () => here; assert.equal(w.update(X, Y), true);
  assert.equal(wait(), 0); city.version = (was[0] || 0) + 1; assert.equal(wait(), 0, 'a tile far away'); const t = here[0], trees = t.trees; t.trees = trees.slice(); city.version++; assert.equal(wait(), 1, 'new trees'); t.trees = trees; [city.version, city.near] = was; assert.equal(w.update(X + 40, Y), true, 'after a ride of 40 m');
});
test('the edge of the paving is known to a quarter of a metre', () => {
  // what the map says about the square metre around a point: how much of it is paved
  const l = new Lawn(new THREE.Scene(), city, T); l.wear.update(X, Y); const N = U.uLitter.value.image.width, d = U.uLitter.value.image.data, at = (x, y) => d[(N * N * 3 + Math.floor(y - TURF_AT.uTurfAt.value.y + N / 2) * N + Math.floor(x - TURF_AT.uTurfAt.value.x + N / 2)) * 4] / 255;
  let lawn = 0, paved = 0, between = 0; for (let x = X - 60; x < X + 60; x++) for (let y = Y - 60; y < Y + 60; y++) { const ks = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]].map(([a, b]) => kind(x + a, y + b)), v = at(x, y); if (ks.every((k) => GRASS.includes(k))) { lawn++; assert.ok(v < .2, `lawn at ${x}, ${y} counts as paved: ${v}`); } else if (ks.every((k) => HARD.includes(k))) { paved++; assert.ok(v > .8, `paving at ${x}, ${y}: ${v}`); } else if (v > .2 && v < .8) between++; }
  assert.ok(lawn > 1000 && paved > 500 && between > 200, `${lawn} ${paved} ${between}`);
  for (const t of city.tiles.values()) for (const r of t.rim || []) assert.ok((r & 31) <= 16);
});
test('a lawn ends at water and at a house as it does at paving', () => {
  const n = (i, j, k) => [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].filter(([a, b]) => k.includes(kind(i + a, j + b))).length, l = new Lawn(new THREE.Scene(), city, T); l.wear.update(X, Y); const hard = l.wear.hard, N = Math.sqrt(hard.length), u = TURF_AT.uTurfAt.value; let over = 0, sum = 0;
  for (let i = X - 90; i < X + 90; i++) for (let j = Y - 90; j < Y + 90; j++) if (kind(i, j) === 255 && n(i, j, GRASS) && n(i, j, [255]) + n(i, j, GRASS) === 5) { const v = hard[Math.floor(j - u.y + N / 2) * N + Math.floor(i - u.x + N / 2)]; over++; sum += v; assert.ok(v > .2, `grass grows on nothing at ${i}, ${j}: ${v}`); }
  assert.ok(over > 20 && sum / over > .7, `${over} ${sum / over}`);
});
test('the map of the paths is drawn again when the exact ground comes after its tile', () => {
  const l = new Lawn(new THREE.Scene(), city, T), feet = [...city.tiles.values()].map((t) => [t, t.foot]), was = city.floors, paved = () => l.wear.hard.reduce((n, v) => n + (v > .5), 0); for (const [t] of feet) t.foot = undefined; l.wear.update(X, Y); assert.equal(paved(), 0);
  for (const [t, f] of feet) t.foot = f; city.floors = (was || 0) + 1; for (let n = 0; n < 12; n++) l.wear.update(X, Y); assert.ok(paved() > 500, `${paved()} square metres are known to be paved: grass would grow on the paths`); city.floors = was;
});
test('lawns are dry in August and green in winter', () => { assert.ok(dryness(226) > .5); assert.equal(dryness(20), 0); assert.equal(dryness(358), 0); });
test('small stones lie between the boulders of the shore, on the ground and never on paving or lawn', () => {
  const r = new Rubble(new THREE.Scene(), city, T), x = -1645, y = 440, put = []; for (const p of r.pools) { const was = p.put.bind(p); p.put = (...a) => { put.push(a); return was(...a); }; } r.update(x, y, 3); assert.ok(put.length > 60, `${put.length} stones`);
  for (const [u, v, z, , s] of put) { const g = city.shore(u, v) ?? T.ground(u, v); assert.ok(!HARD.includes(kind(u, v)) && !GRASS.includes(kind(u, v)), `a stone on ${kind(u, v)}`); assert.ok(z - g < s * .4 && z > g - .01, `a stone ${(z - g).toFixed(2)} m up at ${u}, ${v}`); }
  assert.deepEqual(Rubble.around(1, 2, .9), Rubble.around(1, 2, .9));
});
test('no boulder of the shore hangs in the air', () => {
  let n = 0; for (const t of city.tiles.values()) for (let i = 0, o = t.objs; i < o.length; i += 5) { if (!STONE.has(KINDS[o[i + 4]]?.[0])) continue; n++; for (const [a, b] of [[.8, 0], [-.8, 0], [0, .8], [0, -.8]]) { const g = city.shore(o[i] + a, o[i + 1] + b); if (g !== null) assert.ok(o[i + 2] - g < .3, `${o[i].toFixed(0)}, ${o[i + 1].toFixed(0)}: ${(o[i + 2] - g).toFixed(2)} m`); } } assert.ok(n > 50, `${n}`);
});
