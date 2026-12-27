// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The shore across the harbour: it takes the place of the coarse land without a gap, and a pilot meets there what is drawn.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs'; import { readFile } from 'node:fs/promises'; import { gunzipSync } from 'node:zlib';
import * as THREE from 'three'; import { ShaderLib } from 'three';
import { cut, chart, houseMaterial, queue, roofs, sums, unpack, woods, NAMES } from '../src/world/across.js';
import { Trees } from '../src/world/trees.js'; import { tight } from '../tools/tight.mjs';
import { farScene } from '../src/world/far.js';
import { parse } from '../src/city/format.js';

const flat = () => { const n = 41, z = Int16Array.from({ length: n * n }, (_, k) => k % n ? 0 : 3120), spots = [[-3000, 0], [2600, 600], [2700, 700], [3000, -3000]]; return farScene({ z, meta: { n, step: 200, half: 4000 }, h: new Uint8Array([5, 9, 7, 6]), xy: new Int16Array(spots.flat()), size: new Uint16Array(8).fill(10), a: new Uint8Array(4), g: new Uint16Array(4).fill(120) }, { extent: [-1000, -700, 1400, 1300] }); };
test('the coarse land, its houses and its lamps leave exactly the area that is drawn in full', () => {
  const far = flat(), area = [1600, 0, 3200, 1600], pieces = () => [far.land, ...far.land.children.filter((o) => o.isMesh)].map((m) => m.geometry), covers = (x, y) => { for (const { attributes: { position: p }, index: i } of pieces()) for (let t = 0; t < i.count; t += 3) { const [a, b, c] = [0, 1, 2].map((e) => [p.getX(i.getX(t + e)), -p.getZ(i.getX(t + e))]), s = (q, r) => (r[0] - q[0]) * (y - q[1]) - (r[1] - q[1]) * (x - q[0]); if (s(a, b) >= 0 && s(b, c) >= 0 && s(c, a) >= 0) return true; } return false; };
  assert.ok(covers(1650, 50)); cut(far, area); for (const [x, y] of [[1601, 1], [3199, 1599], [2400, 800]]) assert.ok(!covers(x, y)); for (const [x, y] of [[1599, 50], [3201, 50], [2400, -1], [2400, 1601]]) assert.ok(covers(x, y), `${x}, ${y}`);
  assert.equal(far.blocks.children.reduce((s, m) => s + m.geometry.attributes.fa.count, 0), 2); far.most(1); assert.ok(far.blocks.children.every((m) => m.userData.ranks.length === m.geometry.attributes.fa.count));
  const l = far.land.children.find((o) => o.isPoints).geometry.attributes.position; for (let i = 0; i < l.count; i++) assert.ok(!(l.getX(i) > 1600 && l.getX(i) < 3200 && -l.getZ(i) > 0 && -l.getZ(i) < 1600));
});
test('a pilot meets the ground, the houses, the piers and the open water that are drawn', () => {
  const d = { meta: { area: [0, 0, 800, 800] }, px: Int16Array.of(0, 400, 400, 0), py: Int16Array.of(0, 0, 800, 800), pz: Int16Array.of(20, 20, 220, 220), tri: Int32Array.of(0, 1, 2, 0, 2, 3) }, sky = { farGround: () => -7, farBlock: () => 3 };
  chart(d, sky, [[200, 400, 30, 40, 20, 0, true], [500, 100, 3, 100, 8, 0, false]]);
  assert.ok(Math.abs(sky.farGround(200, 400) - 12) < .3); assert.equal(sky.farGround(600, 600), -10); assert.equal(sky.farGround(500, 100), 3); assert.equal(sky.farGround(900, 100), -7);
  assert.equal(sky.farBlock(205, 405), 30); assert.equal(sky.farBlock(300, 400), 0); assert.equal(sky.farBlock(900, 1), 3);
});
const file = new URL('../public/data/vancouver/across.bin', import.meta.url);
test('the file: land above the sea, nothing inside the city, and every house on land or a pier', { skip: !existsSync(file) && 'run pipeline/19_across.py first' }, async () => {
  const b = gunzipSync(await readFile(file)), d = parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)), [x0, y0, x1, y1] = d.meta.area; for (const k of ['px', 'py', 'pz', 'tri', 'side']) sums(d[k]); assert.equal(d.use.length, d.meta.w * d.meta.h);
  assert.ok(d.tri.every((i) => i >= 0 && i < d.px.length)); assert.ok(d.pz.every((z) => z >= 5 && z < 12000)); const man = JSON.parse(await readFile(new URL('../public/data/vancouver/city.json', import.meta.url))), e = man.extent;
  const sky = { farGround: () => 0, farBlock: () => 0 }; chart(d, sky, []); let wet = 0; for (let i = 0; i < d.ba.length; i++) { const x = d.bxy[i * 2] / 10, y = d.bxy[i * 2 + 1] / 10; assert.ok(x > x0 - 80 && x < x1 + 80 && y > y0 - 80 && y < y1 + 80); assert.ok(!(x > e[0] + 60 && x < e[2] - 60 && y > e[1] + 60 && y < e[3] - 60), `${x}, ${y} stands inside the city`); if (sky.farGround(x, y) < 0) wet++; }
  assert.ok(wet < d.ba.length * .006, `${wet} houses in the water`);
});

test('roofs rise in the shader as it is written, and as the finished build shortens it', () => {
  const s = { uniforms: {}, vertexShader: ShaderLib.standard.vertexShader, fragmentShader: ShaderLib.standard.fragmentShader }; houseMaterial().onBeforeCompile(s); assert.match(s.vertexShader, /attribute vec3 slope;[^]*rise_[^]*vec4 wp_/);
  const spot = 'vec3 a;\n#include <common>\nvec4 wp_ = vec4(transformed, 1.); vec3 b;'; for (const text of [spot, tight(spot)]) assert.match(roofs(text), /slope[^]*rise_[^]*vec4 wp_/);
});
test('the shared material still holds the words that the compact houses of the far shore replace', () => {
  const h = { uniforms: {}, vertexShader: ShaderLib.standard.vertexShader, fragmentShader: ShaderLib.standard.fragmentShader }; houseMaterial().onBeforeCompile(h); assert.match(h.vertexShader, /#define at vec4\(at_/); assert.match(h.vertexShader, /transformed -= modelMatrix\[3\]\.xyz;/);
  const s = unpack('attribute vec4 at, dim, lid, sty, tint;\nvec4 wp_ = vec4(transformed, 1.);', NAMES.house, 'NEW'); assert.match(s, /^NEW\ntransformed -= modelMatrix\[3\]\.xyz;/);
});
test('no tree across the water is missing for a picture when fewer of them are to be drawn', () => {
  // 1,000 trees over 3 km, drawn twice in each picture as the game does: first only how far away they are (core/cover.js), then in colour. The graphics card gets a new order only with the next picture
  const N = 1000, at = new Int16Array(N * 4), dim = new Int16Array(N * 4); for (let i = 0; i < N; i++) { at.set([(i * 7919 % 3000 - 1500) * 10, 0, (i * 104729 % 3000 - 1500) * 10, 250 - i * .2], i * 4); dim[i * 4] = i; }      // the largest first
  const g = new THREE.BufferGeometry(); for (const [k, a] of [['at_', at], ['dim_', dim]]) g.setAttribute(k, new THREE.InstancedBufferAttribute(a.slice(), 4)); g.boundingBox = new THREE.Box3(new THREE.Vector3(-1500, 0, -1500), new THREE.Vector3(1500, 25, 1500));
  const look = Array.from({ length: N }, (_, i) => at[i * 4 + 3] * .1), m = queue(new THREE.Mesh(g), { at, dim, look }, { value: 5, most: 1e6 }, { frame: -1 }), camera = new THREE.PerspectiveCamera(64, 16 / 9, 1, 9e4), r = { tall: 720, info: { render: { frame: 0 } } }, seen = [];
  const picture = (z, fov) => { r.info.render.frame++; camera.position.set(0, 5, z); camera.fov = fov; camera.updateProjectionMatrix(); camera.updateMatrixWorld(); const card = g.attributes.dim_.array.slice(), n = []; for (let k = 0; k < 2; k++) { m.onBeforeRender(r, null, camera); n.push(g.instanceCount); } const drawn = new Set(); for (let k = 0; k < n[1]; k++) drawn.add(card[k * 4]); seen.push(n[1]); return { n, drawn }; };
  const first = (z) => Array.from({ length: N }, (_, i) => i).filter((i) => look[i] > 24).sort((a, b) => Math.abs(at[a * 4 + 2] / 10 - z) - Math.abs(at[b * 4 + 2] / 10 - z)).slice(0, 40);
  for (const [z, fov] of [[3200, 64], [3200, 64], [3200, 64], [3200, 72], [3200, 72], [3200, 80], [3200, 80], [3500, 80], [3500, 80], [3200, 64], [3200, 64]]) { const { n, drawn } = picture(z, fov); assert.equal(n[0], n[1], `the same trees in both looks, picture ${seen.length}`); for (const i of first(z)) assert.ok(drawn.has(i), `tree ${i} near the water is missing in picture ${seen.length}`); }
  assert.ok(Math.min(...seen) < Math.max(...seen) * .8, `fewer were drawn from further away: ${seen}`);
});
test('the woods across the water show the same trees wherever the game was when they arrived', () => {
  const shown = (eye) => {
    const trees = Object.assign(Object.create(Trees.prototype), { lots: new Set(), every: true, card: new THREE.BufferGeometry(), first: {}, farMat: new THREE.MeshStandardMaterial(), eye }), d = { txy: Int16Array.of(0, 1700, 0, 1900, 0, 2000), tz: Int16Array.of(20, 20, 20), th: Uint8Array.of(100, 24, 20), tr: Uint8Array.of(40, 20, 20), tk: Uint8Array.of(0, 0, 0) };
    const [m] = woods(d, trees, new THREE.MeshStandardMaterial(), { value: 5, most: 1e6 }), camera = new THREE.PerspectiveCamera(64, 16 / 9, 1, 9e4); m.updateMatrixWorld(); camera.updateMatrixWorld(); m.onBeforeRender({ tall: 720, info: { render: { frame: 1 } } }, null, camera);
    const { at_, dim_ } = m.geometry.attributes; return { n: m.geometry.instanceCount, trees: Array.from({ length: m.geometry.instanceCount }, (_, i) => [at_.array[i * 4 + 3] / 10, dim_.array[i * 4]]) };
  };
  const fresh = shown(null); assert.equal(fresh.n, 1); assert.ok(Math.abs(fresh.trees[0][0] - 25) < 6, 'the tall one'); for (const eye of [[0, 0], [0, 9000]]) assert.deepEqual(shown(eye), fresh, `as seen from ${eye}`);
});
