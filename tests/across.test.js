// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The shore across the harbour: it takes the place of the coarse land without a gap, and a pilot meets there what is drawn.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs'; import { readFile } from 'node:fs/promises'; import { gunzipSync } from 'node:zlib';
import { ShaderLib } from 'three';
import { cut, chart, houseMaterial, roofs, sums, unpack, NAMES } from '../src/world/across.js';
import { tight } from '../tools/tight.mjs';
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
test('the shared materials still hold the words that the compact houses and trees of the far shore replace', async () => {
  const text = await readFile(new URL('../src/world/trees.js', import.meta.url), 'utf8'); for (const t of [text, tight(text)]) assert.match(t, NAMES.tree);
  const h = { uniforms: {}, vertexShader: ShaderLib.standard.vertexShader, fragmentShader: ShaderLib.standard.fragmentShader }; houseMaterial().onBeforeCompile(h); assert.match(h.vertexShader, /#define at vec4\(at_/); assert.match(h.vertexShader, /transformed -= modelMatrix\[3\]\.xyz;/);
  const s = unpack('attribute vec4 at, dim, lid, sty, tint;\nvec4 wp_ = vec4(transformed, 1.);', NAMES.house, 'NEW'); assert.match(s, /^NEW\ntransformed -= modelMatrix\[3\]\.xyz;/);
});
