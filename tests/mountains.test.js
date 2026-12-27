// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The mountains behind the city: snow and lamps by date, summits where they belong, no gap at the edge and no extra drawing.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs'; import { readFile } from 'node:fs/promises'; import { gunzipSync } from 'node:zlib';
import * as THREE from 'three';
import { U } from '../src/core/shared.js';
import { Around, lampsOn, mountains, relief, Shadows, snowOn } from '../src/world/mountains.js';
import { farScene } from '../src/world/far.js';
import { cut } from '../src/world/across.js';
import { parse } from '../src/city/format.js';

const read = async (name) => { const b = gunzipSync(await readFile(new URL(`../public/data/vancouver/${name}.bin`, import.meta.url))); return parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); };
const set = JSON.parse(await readFile(new URL('../cities/vancouver/mountains.json', import.meta.url))), there = existsSync(new URL('../public/data/vancouver/mountains.bin', import.meta.url)), skip = !there && 'run pipeline/20_mountains.py first';

test('the snow line follows the list, runs on over New Year and lies higher in the woods', () => {
  const l = set.snow.lines; for (const [day, open, wood] of l) { const s = snowOn(l, day); assert.ok(Math.abs(s[0] - open) < 1 && Math.abs(s[1] - wood) < 1, `day ${day}: ${s}`); }
  for (let day = 0; day < 365; day++) { const a = snowOn(l, day), b = snowOn(l, day + 1); assert.ok(a[1] > a[0], `day ${day}`); assert.ok(Math.abs(a[0] - b[0]) < 90, `it jumps on day ${day}`); }
  assert.ok(snowOn(l, 15)[0] < 900); assert.ok(snowOn(l, 230)[0] > 1700, 'no snow in August');
});
test('the runs are lit on winter evenings only, until the last lift', () => {
  const l = { days: [340, 104], until: 22 }; for (const [day, hour, on] of [[357, 19, true], [20, 21.9, true], [20, 22.1, false], [357, 3, false], [200, 21, false], [357, 11, false]]) assert.equal(lampsOn(l, day, hour), on, `${day} ${hour}`); assert.equal(lampsOn(undefined, 10, 19), false);
});
test('a mountain throws its shadow away from a low sun, and none at noon', () => {
  const w = 101, h = 41, H = Int16Array.from({ length: w * h }, (_, k) => k === 50 ? 1600 : k === 51 ? -1600 : 0), r = relief({ z: H, meta: { w, h, step: 20, area: [0, 0] } }); assert.equal(r.at(1000, 400), 800); assert.equal(r.at(500, 400), 0);
  const pos = Float32Array.of(700, 1, -400, 1300, 1, -400), marks = { array: new Uint8Array(8) }, s = new Shadows(r, [0, 0, 2000, 800], pos, marks, 0, 2);
  s.update(new THREE.Vector3(1, .3, 0).normalize()); assert.ok(marks.array[1] < 20 && marks.array[5] > 235, `sun in the east: ${marks.array}`); s.update(new THREE.Vector3(.1, 1, 0).normalize()); assert.ok(marks.array[1] > 235 && marks.array[5] > 235);
});
test('only the stretch of land in view is drawn, and nothing in view is left out', () => {
  const pos = [], idx = []; for (let k = 0; k < 4000; k++) { const a = k * 2.399, r = 2500 + k * 8, x = Math.sin(a) * r, z = Math.cos(a) * r; pos.push(x, 50, z, x + 90, 50, z, x, 90, z + 90); idx.push(k * 3, k * 3 + 1, k * 3 + 2); }
  const o = new Around(Uint32Array.from(idx), Float32Array.from(pos)), c = new THREE.PerspectiveCamera(62, 1.8, .5, 60000), v = new THREE.Vector3(); let most = 0;
  for (const [x, y] of [[0, 0], [3000, -2000], [-2500, 4000]]) for (let t = 0; t < 12; t++) {
    c.position.set(x, 30, -y); c.lookAt(x + Math.sin(t * Math.PI / 6) * 100, 30, -y + Math.cos(t * Math.PI / 6) * 100); c.updateMatrixWorld(); const [from, n] = o.seen(c), drawn = new Set(o.index.subarray(from, from + n)); most = Math.max(most, x || y ? 0 : n / idx.length); assert.equal(n % 3, 0); assert.equal(drawn.size, n, 'drawn twice');
    for (let i = 0; i < pos.length; i += 3) { v.fromArray(pos, i).project(c); if (Math.abs(v.x) < 1 && Math.abs(v.y) < 1 && Math.abs(v.z) < 1) assert.ok(drawn.has(i / 3), `corner ${i / 3} is missing at ${x}, ${y}, turn ${t}`); }
  }
  assert.ok(most < .55, `${most} of everything is drawn from the middle`);
});
test('the file: summits as high as they are and where they are, The Lions as two peaks', { skip }, async () => {
  const d = await read('mountains'), { at } = relief(d), top = (x, y, r = 160) => { let m = 0; for (let a = -r; a <= r; a += 10) for (let b = -r; b <= r; b += 10) m = Math.max(m, at(x + a, y + b)); return m; };
  const west = top(-4720, 19240), east = top(-4340, 19080); assert.ok(Math.abs(west - 1654) < 25, `West Lion ${west}`); assert.ok(Math.abs(east - 1606) < 25, `East Lion ${east}`);
  let saddle = 1e4; for (let t = .2; t < .8; t += .02) saddle = Math.min(saddle, at(-4720 + 380 * t, 19240 - 160 * t)); assert.ok(east - saddle > 80, `only ${east - saddle} m between the two`);
  assert.equal(d.z.length, d.meta.w * d.meta.h); assert.deepEqual(d.meta.snow, set.snow.lines); for (const k of ['a']) for (let i = 1; i < d[k].length; i++) d[k][i] += d[k][i - 1]; assert.ok(d.a.every((a, i) => [a, a + d.b[i], a + d.b[i] + d.c[i]].every((k) => k >= 0 && k < d.px.length)));
});
test('they take the place of the coarse land in the same piece, meet its edge, and a pilot meets them', { skip }, async () => {
  globalThis.requestAnimationFrame ??= setTimeout; const d = await read('mountains'), man = JSON.parse(await readFile(new URL('../public/data/vancouver/city.json', import.meta.url))), pack = await read('far'), far = farScene(pack, man), count = () => { let n = 0; far.land.traverse(() => n++); return n; }, shore = JSON.parse(await readFile(new URL('../cities/vancouver/across.json', import.meta.url))), before = count(), sky = { farGround: () => -7 }, light = { day: 15, hour: 12 };
  const [x0, y0, x1, y1] = d.meta.area, P0 = far.land.geometry.attributes.position, edge = new Map(); for (let i = 0; i < P0.count; i++) { const x = P0.getX(i), y = -P0.getZ(i); if (((x === x0 || x === x1) && y >= y0 && y <= y1) || (y === y1 && x >= x0 && x <= x1)) edge.set(`${x},${y}`, P0.getY(i)); }
  const [px, py, pz] = [d.px, d.py, d.pz].map((l) => l.slice()), step = d.meta.step, mine = new Map(); for (let i = 0, x = 0, y = 0, z = 0; i < px.length; i++) { x += px[i]; y += py[i]; z += pz[i]; mine.set(`${x0 + x * step},${y0 + y * step}`, z / 2); }
  cut(far, shore.area);      // the shore comes first and parts the coarse land into several pieces
  const m = await mountains(d, { far, sky, light, phone: false }); m.ready(); assert.equal(count(), before, 'one more thing to draw'); assert.equal(far.land.material, m.material);
  // Extra wall below a house must never raise its roof when this land replaces the coarse slope.
  for (const b of far.blocks.children) {
    const { fa, fs } = b.geometry.attributes;
    for (let i = 0; i < fa.count; i++) {
      const x = fa.getX(i), y = -fa.getZ(i);
      if (x <= x0 || x >= x1 || y <= y0 || y >= y1) continue;
      const row = pack.h.findIndex((_, k) => pack.xy[2 * k] === x && pack.xy[2 * k + 1] === y);
      assert.equal(fa.getY(i) + fs.getY(i) * 10, Math.round(sky.farGround(x, y) * 10) + pack.h[row] * 10);
    }
  }
  const g = far.land.geometry, P = g.attributes.position, rest = new Set(); assert.ok(g.index.count / 3 < 160000, `${g.index.count / 3} triangles`);
  for (let t = 0; t < g.index.count; t += 3) { const c = [0, 1, 2].map((e) => g.index.getX(t + e)), x = c.reduce((s, i) => s + P.getX(i), 0) / 3, y = -c.reduce((s, i) => s + P.getZ(i), 0) / 3; if (!(x > x0 && x < x1 && y > y0 && y < y1)) c.forEach((i) => rest.add(i)); }
  let met = 0; for (const i of rest) { const k = `${P.getX(i)},${-P.getZ(i)}`; if (!edge.has(k) || edge.get(k) <= 1) continue; assert.ok(mine.has(k), `no corner at ${k}`); assert.ok(Math.abs(mine.get(k) - P.getY(i)) < 4, `a gap at ${k}`); met++; } assert.ok(met > 50, `${met} corners meet`);
  assert.ok(sky.farGround(-4720, 19240) > 1600); assert.equal(sky.farGround(0, 0), -7);
  U.uSun.value.set(.3, .5, .4).normalize(); far.land.onBeforeRender({ getDrawingBufferSize: (v) => v.set(900, 600) }, null, new THREE.PerspectiveCamera()); assert.ok(m.material.userData.uSnow.value.x < 900); light.day = 220; far.land.onBeforeRender({ getDrawingBufferSize: (v) => v.set(900, 600) }, null, new THREE.PerspectiveCamera()); assert.ok(m.material.userData.uSnow.value.x > 1700);
});
test('a house that moves up on to a mountain is still drawn while it is in view', { skip }, async () => {
  globalThis.requestAnimationFrame ??= setTimeout; const man = JSON.parse(await readFile(new URL('../public/data/vancouver/city.json', import.meta.url))), far = farScene(await read('far'), man), { area } = JSON.parse(await readFile(new URL('../cities/vancouver/across.json', import.meta.url))); cut(far, area); (await mountains(await read('mountains'), { far, sky: { farGround: () => -7 }, light: { day: 15, hour: 12 }, phone: false })).ready(); far.most(17000);
  const c = new THREE.PerspectiveCamera(62, 16 / 9, .1, 1e5), up = 32 * Math.PI / 180, v = new THREE.Vector3(); c.position.set(-989, 85, -1100); c.lookAt(-989, 85 + Math.sin(up), -1100 - Math.cos(up)); c.updateMatrixWorld(); const cone = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse)); let found = false;
  for (const m of far.blocks.children) { const g = m.geometry, { fa, fs } = g.attributes; for (let i = 0; i < fa.count; i++) {
    v.set(fa.getX(i), fa.getY(i) / 10 + fs.getY(i) / 2, fa.getZ(i)); assert.ok(g.boundingBox.containsPoint(v) && g.boundingSphere.containsPoint(v) && m.userData.squares.some((q) => q.containsPoint(v)), `the house at ${v.x}, ${-v.z} lies outside of its group`);
    if (v.x !== -989 || v.z !== -8045) continue; found = true; assert.ok(v.y > 300 && cone.containsPoint(v), 'it stands on the slope and in view'); assert.ok(m.visible && cone.intersectsSphere(g.boundingSphere)); m.onBeforeRender({ tall: 1080 }, null, c, g); assert.ok(g.instanceCount > i, 'it is not drawn');
  } } assert.ok(found, 'the house is there');
});
