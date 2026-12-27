// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Lawns, park paths and shore stones near the eye, checked at the park behind English Bay beach.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib';
import { foot } from '../src/city/foot.js'; import { parse } from '../src/city/format.js';
import { U } from '../src/core/shared.js';
import { BANDS } from '../src/world/grime.js';
import { Litter } from '../src/world/litter.js';
import { Lawn, REACH, share } from '../src/world/lawn.js';
import { KINDS } from '../src/world/props.js';
import { Rubble } from '../src/world/rubble.js';
import { STONE } from '../src/world/scatter.js';
import { TURF, TURF_AT, dryness } from '../src/world/turf.js';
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
test('blades and flowers know where the trail map lies', () => {
  const lawn = new Lawn(new THREE.Scene(), city, T);
  for (const layer of [lawn, lawn.flowers]) {
    const shader = { ...THREE.ShaderLib.standard, uniforms: {} };
    layer.rings[0].m.material.onBeforeCompile(shader);
    assert.match(shader.vertexShader, /uniform\s+vec4\s+uLitterAt\s*;/);
    assert.equal(shader.uniforms.uLitterAt, U.uLitterAt);
  }
});
test('a blade or a flower that is not there goes before anything is worked out for it, and with all its corners', () => {
  const L = new Lawn(new THREE.Scene(), city, T), same = (g, corners) => { const { position: p, of } = g.attributes; for (let v = 0; v < p.count; v++) { const b = v - v % corners; if (p.getX(v) !== p.getX(b) || p.getZ(v) !== p.getZ(b) || of.getW(v) !== of.getW(b)) return false; } return true; };
  assert.ok(same(L.rings[0].g, 5), 'one root for a whole blade'); assert.ok(same(L.flowers.rings[0].g, 4), 'one middle for a whole flower');
  for (const [m, costly] of [[L.rings[0].m.material, ['paths(p_)', 'turfHue(vec3']], [L.flowers.rings[0].m.material, ['paths(p_)', 'cross(n_']]]) {
    const s = { uniforms: {}, vertexShader: '#include <begin_vertex>', fragmentShader: '' }; m.onBeforeCompile(s); let from = 0; for (const c of costly) { const at = s.vertexShader.indexOf(c), out = s.vertexShader.indexOf('return;', from); assert.ok(at > 0 && out > 0 && out < at, `${c} comes after a way out`); from = at; }
  }
});
test('the map of worn lawns is drawn again when something in it changed, not for a tile that came somewhere else', () => {
  const w = new Lawn(new THREE.Scene(), city, T).wear, was = [city.version, city.near], wait = () => { let n = 0; for (let i = 0; i < 90; i++) n += w.update(X, Y); return n; }, here = [...city.tiles.values()]; city.near = () => here; assert.equal(w.update(X, Y), true);
  assert.equal(wait(), 0); city.version = (was[0] || 0) + 1; assert.equal(wait(), 0, 'a tile far away'); const t = here[0], trees = t.trees; t.trees = trees.slice(); city.version++; assert.equal(wait(), 1, 'new trees'); t.trees = trees; [city.version, city.near] = was;
  // after a ride of 40 m, in small steps: until it is done the last map stays where it was, and then it is the same as one made at once
  const N = U.uLitter.value.image.width, map = () => U.uLitter.value.image.data.slice(N * N * 12), at = () => TURF_AT.uTurfAt.value.toArray().join(), before = map(), place = at(); let n = 1; while (!w.update(X + 40, Y)) { n++; assert.equal(at(), place); assert.ok(n < 100); } assert.ok(n > 5, `${n} steps`); assert.notEqual(at(), place); const steps = map(); assert.notDeepEqual(steps, before);
  const one = new Lawn(new THREE.Scene(), city, T).wear; assert.equal(one.update(X + 40, Y), true, 'the first one, and one after a jump, at once'); assert.deepEqual(map(), steps);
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
test('blades stand on the lawn as it is drawn, and a curb counts as paving', async () => {      // beside Stanley Park Causeway, where a player saw grass on the curb and bare patches (25 December 2026)
  const base = new URL('../public/data/vancouver/', import.meta.url), send = globalThis.postMessage, get = globalThis.fetch; let d; globalThis.postMessage = (o) => { d = o; }; globalThis.fetch = async (u) => new Response(readFileSync(new URL(u))); await import('../src/city/tile.worker.js'); const raw = gunzipSync(readFileSync(new URL('terrain.bin', base)));
  await globalThis.onmessage({ data: { init: { terrain: parse(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength)), extent: city.man.extent, sea: city.man.seaLevel } } }); await globalThis.onmessage({ data: { id: '3_8', url: new URL('tiles/3_8.bin', base).href } }); globalThis.postMessage = send; globalThis.fetch = get; assert.equal(d.error, undefined);
  const l = new Lawn(new THREE.Scene(), { man: city.man, tiles: new Map([['3_8', d]]) }, T), { pos, nor, mat, idx } = d.ground, rim = new Map(Array.from(d.rim, (r) => [r >>> 5, r & 31])); let n = 0, off = 0, curbs = 0, known = 0;
  for (let q = 0; q < idx.length; q += 3) { const v = [idx[q], idx[q + 1], idx[q + 2]], m = mat[v[0] * 4]; if (nor[v[0] * 4 + 1] < 20) continue; const [x, h, z] = [0, 1, 2].map((e) => v.reduce((s, k) => s + pos[k * 3 + e], 0) / 3), y = -z, i = Math.floor(x), j = Math.floor(y); if (i < 2 || j < 2 || i > 397 || j > 397) continue;
    if (m === 12) { const c = rim.get(j * 400 + i); if (c !== undefined) { curbs++; known += c > 0; } } else if (m === 2) { const s = l.square(i + d.x, j + d.y); if (s) { const e = (k) => [pos[k * 3], pos[k * 3 + 2]], [A, B, C] = v.map(e), area = Math.abs((B[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (B[1] - A[1])) / 2; n += area; if (Math.abs(s[0] + s[1] * (x - i - .5) + s[2] * (y - j - .5) - h) > .025) off += area; } } }
  // the groove that a player saw there: no long edge of the lawn runs too low
  for (let q = 0; q < idx.length; q += 3) for (const [a, b] of [[0, 1], [1, 2], [2, 0]]) { const [i, j] = [idx[q + a], idx[q + b]], [ax, ay, bx, by] = [pos[i * 3] + d.x, d.y - pos[i * 3 + 2], pos[j * 3] + d.x, d.y - pos[j * 3 + 2]], L = Math.hypot(bx - ax, by - ay), mx = (ax + bx) / 2, my = (ay + by) / 2; if (mat[i * 4] !== 2 || L < 3 || Math.hypot(mx + 1086.5, my - 1296.5) > 12) continue;
    for (const t of [.25, .5, .75]) { const sag = T.level(ax + (bx - ax) * t, ay + (by - ay) * t) - T.level(ax, ay) * (1 - t) - T.level(bx, by) * t; assert.ok(sag < Math.max(.025, .28 / L), `a groove ${(sag * 100).toFixed(1)} cm deep and ${L.toFixed(1)} m long at ${mx.toFixed(1)}, ${my.toFixed(1)}`); } }
  assert.ok(n > 5000 && off / n < .03, `on ${off.toFixed(0)} of ${n.toFixed(0)} m² blades stand more than 2.5 cm too deep or too high`); assert.ok(curbs > 300 && known / curbs > .98, `${known} of ${curbs} pieces of curb are known: grass would grow on the others`);
});
test('the map of the paths is drawn again when the exact ground comes after its tile', () => {
  const l = new Lawn(new THREE.Scene(), city, T), feet = [...city.tiles.values()].map((t) => [t, t.foot]), was = city.floors, paved = () => l.wear.hard.reduce((n, v) => n + (v > .5), 0); for (const [t] of feet) t.foot = undefined; l.wear.update(X, Y); assert.equal(paved(), 0);
  for (const [t, f] of feet) t.foot = f; city.floors = (was || 0) + 1; for (let n = 0; n < 60; n++) l.wear.update(X, Y); assert.ok(paved() > 500, `${paved()} square metres are known to be paved: grass would grow on the paths`); city.floors = was;
});
test('what lies on a bridge does not ask the lawn below it: the bike lane of the Dunsmuir Viaduct was drawn as grass', () => {
  const l = new Lawn(new THREE.Scene(), city, T); assert.ok(l.wear.above(826, -592)); assert.ok(!l.wear.above(X, Y), 'open ground'); l.wear.above = (x) => x < X; l.wear.update(X, Y); for (let n = 0; n < 900 && l.wear.work; n++) l.wear.go();
  const { data, width: w, height: h } = U.uLitter.value.image, N = Math.sqrt(l.wear.hard.length), at = (i) => data[((h / BANDS * 3 + N / 2) * w + i) * 4 + 3]; assert.deepEqual([at(4), at(N - 4)], [0, 255]); assert.match(TURF, /t\.a < \.5\) return vec3\(-1\.5/);
});
test('lawns are dry in August and green in winter', () => { assert.ok(dryness(226) > .5); assert.ok(dryness(196) < .15, 'still green in the middle of July, when most visitors begin'); assert.equal(dryness(20), 0); assert.equal(dryness(358), 0); });
test('small stones lie between the boulders of the shore, on the ground and never on paving or lawn', () => {
  const r = new Rubble(new THREE.Scene(), city, T), x = -1645, y = 440, put = []; for (const p of r.pools) { const was = p.put.bind(p); p.put = (...a) => { put.push(a); return was(...a); }; } r.update(x, y, 3); assert.ok(put.length > 60, `${put.length} stones`);
  for (const [u, v, z, , s] of put) { const g = city.shore(u, v) ?? T.ground(u, v); assert.ok(!HARD.includes(kind(u, v)) && !GRASS.includes(kind(u, v)), `a stone on ${kind(u, v)}`); assert.ok(z - g < s * .4 && z > g - .01, `a stone ${(z - g).toFixed(2)} m up at ${u}, ${v}`); }
  assert.deepEqual(Rubble.around(1, 2, .9), Rubble.around(1, 2, .9));
});
test('no boulder of the shore hangs in the air', () => {
  let n = 0; for (const t of city.tiles.values()) for (let i = 0, o = t.objs; i < o.length; i += 5) { if (!STONE.has(KINDS[o[i + 4]]?.[0])) continue; n++; for (const [a, b] of [[.8, 0], [-.8, 0], [0, .8], [0, -.8]]) { const g = city.shore(o[i] + a, o[i + 1] + b); if (g !== null) assert.ok(o[i + 2] - g < .3, `${o[i].toFixed(0)}, ${o[i + 1].toFixed(0)}: ${(o[i + 2] - g).toFixed(2)} m`); } } assert.ok(n > 50, `${n}`);
});

test('paving keeps its measured edge as the lawn map moves past it', async () => {
  const { groundMaterial } = await import('../src/core/materials.js'), shader = { ...THREE.ShaderLib.standard, uniforms: {} };
  groundMaterial().onBeforeCompile(shader);
  // Halfway through the fade, mixing even solid paving (+.9 m) with unknown ground (-1.5 m) would put it .3 m onto the lawn.
  assert.match(shader.fragmentShader, /edge = vec2\(\(t\.r - \.5\) \* 1\.8, on_\)/);
  assert.match(shader.fragmentShader, /paths\(p, edge_\)/);
  assert.match(shader.fragmentShader, /mix\(col, overgrown\(p, dist, vec3\(edge_\.x,.*\), edge_\.y\)/);
});
test('a lawn that has come along with the eye is the same as a new one, also when the ground of a tile comes later, and only that ground is asked again', () => {
  const all = (l) => l.rings.map((r) => [r.n, ...r.cell.array.slice(0, r.n * 4), ...r.lie.array.slice(0, r.n * 2)]), l = new Lawn(new THREE.Scene(), city, T), floors = city.floors, late = [...city.tiles.values()].map((t) => [t, t.foot]).sort(([a], [b]) => Math.hypot(a.x + 200 - X, a.y + 200 - Y) - Math.hypot(b.x + 200 - X, b.y + 200 - Y))[0];
  try {
    late[0].foot = undefined; city.floors = 1; l.update(eye(X, Y, 1.7, X + 7, Y + 34), 165); const none = l.here.length; late[0].foot = late[1]; city.floors = 2; for (let i = 0; i < 40; i++) l.update(eye(X + i * .37, Y + i * .21, 1.7, X + 7 + i * .37, Y + 34), 165); assert.ok(l.here.length > none, `${none} squares, then ${l.here.length}`);
    const one = new Lawn(new THREE.Scene(), city, T); one.update(eye(X + 39 * .37, Y + 39 * .21, 1.7, X + 7 + 39 * .37, Y + 34), 165); assert.deepEqual(all(l), all(one));
    let asked = 0; const square = T.ground; T.ground = function (...a) { asked++; return square.apply(this, a); }; try { city.floors = 3; l.update(eye(X + 39 * .37, Y + 39 * .21, 1.7, X + 7 + 39 * .37, Y + 34), 165); } finally { T.ground = square; } assert.ok(asked < 10, `nothing has come, and yet the land was asked ${asked} times`);
  } finally { late[0].foot = late[1]; city.floors = floors; }
});
test('no blade is left under the paving of a landmark that comes after the lawn, and only that ground is asked again', () => {
  const all = (l) => l.rings.map((r) => [r.n, ...r.cell.array.slice(0, r.n * 4), ...r.lie.array.slice(0, r.n * 2)]), l = new Lawn(new THREE.Scene(), city, T), look = eye(X, Y, 1.7, X + 7, Y + 34), { built, land } = T, { floors } = city; city.floors = 1; l.update(look, 165); const [x, y] = l.here.find(([i, j]) => Math.hypot(i - X, j - Y) > 5 && l.square(i + 3, j + 3)), p = (a, b) => [x + a, y + b, T.ground(x + a, y + b) + .1], before = l.here.length;
  try {
    T.built = [...built]; T.land = null; T.addLand([[p(0, 0), p(5, 0), p(5, 5), null], [p(0, 0), p(5, 5), p(0, 5), null]]); let asked = 0; const { ground } = T; T.ground = function (...a) { asked++; return ground.apply(this, a); }; try { l.update(look, 165); } finally { delete T.ground; }
    assert.ok(l.here.length < before, `${before} squares, then ${l.here.length}`); assert.ok(asked < 100, `the land was asked ${asked} times`); const one = new Lawn(new THREE.Scene(), city, T); one.update(look, 165); assert.deepEqual(all(l), all(one));
  } finally { T.built = built; T.land = land; city.floors = floors; }
});
