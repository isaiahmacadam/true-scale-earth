// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import test from 'node:test'; import assert from 'node:assert/strict'; import * as THREE from 'three';
import { UNDO, PAST, Past } from '../src/world/past.js'; import { only } from '../src/core/warm.js'; import { U } from '../src/core/shared.js'; import { waterMaterial } from '../src/world/water.js'; import { poolWater } from '../src/world/pool.js';

// The shader's text, read as numbers: a mat3 lists its columns, as THREE.Matrix3.fromArray does
const mats = (t) => [...t.matchAll(/mat3\(([-\d.,\s]+)\)/g)].map((m) => new THREE.Matrix3().fromArray(m[1].split(',').map(Number))), V = (c, m) => new THREE.Vector3(...c).applyMatrix3(m).toArray();
test('the light of a picture comes back out of it: the film curve and its way back fit together', () => {
const look = THREE.ShaderChunk.tonemapping_pars_fragment.includes('vec3( 1.14 )'); assert.equal(UNDO.includes('1. / 1.14'), look, 'past.js undoes the look of shared.js when it is there, and only then'); assert.equal(UNDO.includes('1. / 1.26'), look);
  const [toWide, OUT, IN, toScreen] = mats(UNDO), curve = new Function('x', `return ${UNDO.match(/y = \((.+?)\), k =/)[1]}`), slope = new Function('x', `return ${UNDO.match(/, k = (.+?);/)[1]}`), clamp = (x, a, b) => Math.min(b, Math.max(a, x)), LUM = [.2627, .678, .0593], dot = (c) => c.reduce((s, x, i) => s + x * LUM[i], 0);
  const film = (rgb) => { let c = V(V(rgb, toWide), IN).map((x) => curve(clamp((Math.log2(Math.max(x, 1e-10)) + 12.47393) / 16.5, 0, 1))).map((x) => Math.max(x, 0) ** (look ? 1.14 : 1)); const l = dot(c); c = V(c.map((x) => l + (x - l) * (look ? 1.26 : 1)), OUT); return V(c.map((x) => Math.max(x, 0) ** 2.2), toScreen).map((x) => clamp(x, 0, 1)); };
  const back = (rgb) => { let c = V(V(rgb, toWide).map((x) => Math.max(x, 0) ** (1 / 2.2)), OUT.clone().invert()); const l = dot(c); c = c.map((x) => Math.min(Math.max(l + (x - l) / (look ? 1.26 : 1), 0) ** (look ? 1 / 1.14 : 1), .97)).map((y) => { let x = .22 + .56 * y; for (let i = 0; i < 5; i++) x = clamp(x - clamp((curve(x) - y) / Math.max(slope(x), .12), -.12, .12), 0, .95); return 2 ** (x * 16.5 - 12.47393); }); return V(V(c, IN.clone().invert()), toScreen); };
  for (const c of [[.18, .18, .18], [.05, .05, .05], [.6, .6, .6], [.3, .12, .08], [.1, .25, .3], [.02, .03, .05], [1.5, 1.3, 1]]) { const b = back(film(c)); c.forEach((x, i) => assert.ok(Math.abs(b[i] - x) < .06 * Math.max(...c) + .004, `${c} came back as ${b.map((v) => v.toFixed(3))}`)); }
});
test('water takes its mirror image from the picture, and never from a picture of itself', () => {
  const f = waterMaterial('sea').fragmentShader; for (const w of ['pictured(', 'picturedAt(', 'mirrored(']) assert.ok(f.split(w).length > 2, `${w} is declared and used`);
  assert.match(PAST, /max\(u\.y, foot \+/, 'the blur ends where the water begins');
  // The two looks that reach sideways go further up than aside, and are blurred no wider than they are above the foot
  assert.match(PAST, /vec2 up = vec2\(r \* \.5, r\) \/ size;/); assert.match(PAST, /high = min\(want, log2\(max\(\(h \+ r\) \/ 2\.8, \.5\)\)\)/); const parts = [...PAST.match(/vec3 drawnOut[^]+?\n}/)[0].matchAll(/\* (\.\d+)(?= \+|;)/g)].map((m) => +m[1]); assert.deepEqual(parts, [.3, .2, .25], 'one, one and two looks'); assert.equal(.3 + .2 + 2 * .25, 1);
});
test('a pool still finds its place in the shader of the water', () => { const m = poolWater([[0, 0], [9, 0], [9, 6], [0, 6]], 1, () => 1.5); assert.match(m.material.fragmentShader, /vec3 bed = [^]+float calm_ = /); });
test('what is small and far away is mirrored faintly, and the horizon is not taken for something that stands there', () => {
  assert.match(PAST, /from\.y \+ \.15 \+ z \* dot_/, 'a dot of the picture covers metres far away'); assert.equal(PAST.match(/\* filled\(from, to, /g).length, 2, 'both ways of meeting something ask how much of the ripples it fills');
  // one dot is 2 of this measure high. Its distance is that of one corner, up to .75 dots off, and the smoothing of edges shifts it by .25 more
  assert.ok(+PAST.match(/dot_ = ([\d.]+) \/ \(length/)[1] >= 2 * (.75 + .25), 'or single rows of far water stand up as thin dark lines');
  let all = 0; for (let i = 0; i < 6; i++) all += (2 * i + 1) / 36; assert.ok(Math.abs(all - 1) < 1e-9, 'something as tall as the ripples lean is mirrored in full');
});
test('the water never mirrors a picture that shows only a few things, drawn alone to get them ready', () => {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(), one = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial()); scene.add(one); let kept = 0;
  const finish = { w: 8, h: 8, reads: '', make: () => ({}), pass: () => { kept++; }, after: null }; new Past({ toneMappingExposure: 1 }, finish);
  finish.after(camera); assert.equal(kept, 1, 'the whole city is kept'); const from = U.uPastFrom.value.clone(); camera.position.x = 5; camera.updateMatrixWorld();
  only([one], scene, camera, () => finish.after(camera)); assert.equal(kept, 1, 'a thing alone is not'); assert.ok(U.uPastFrom.value.equals(from), 'nor from where it was seen');
  finish.after(camera); assert.equal(kept, 2, 'and the next whole picture is kept again'); assert.ok(!U.uPastFrom.value.equals(from));
  // on phones it is copied from the screen
  let copied = 0; const phone = new Past({ toneMappingExposure: 1, domElement: { width: 8, height: 8 }, copyFramebufferToTexture: () => { copied++; }, getContext: () => ({ generateMipmap() {} }), state: { bindTexture() {} }, properties: { get: () => ({}) } }, null);
  only([one], scene, camera, () => phone.copy(camera)); assert.equal(copied, 0); phone.copy(camera); assert.equal(copied, 1);
});
test('a phone copies its screen into a picture of the same kind, or the card copies nothing and the water mirrors black trees', () => {
  const made = (alpha) => { const p = new Past({ toneMappingExposure: 1, domElement: { width: 8, height: 8 }, copyFramebufferToTexture() {}, getContext: () => ({ generateMipmap() {}, getContextAttributes: () => ({ alpha }) }), state: { bindTexture() {} }, properties: { get: () => ({}) } }, null); p.copy(new THREE.PerspectiveCamera()); return p.t; };
  assert.deepEqual([made(false).format, made(false).internalFormat], [THREE.RGBFormat, 'RGB8']); assert.equal(made(true).format, THREE.RGBAFormat);
});

test('different pool lanes share the water textures without uploading them twice', () => {
  const p = [[0, 0], [9, 0], [9, 6], [0, 6]], a = poolWater(p, 1, () => 1), b = poolWater(p, 1, () => 1, { from: p[0], to: p[1], width: 2, n: 3 });
  for (const m of [a, b, a]) {
    m.onBeforeRender();
    assert.equal(m.material.uniformsNeedUpdate, false);
    assert.deepEqual(m.material.uniforms.uLanes.value.toArray(), m === a ? [0, 0, 1] : [2, 3, 9]);
  }
  assert.equal(a.material.uniforms.uPast, b.material.uniforms.uPast);
});
