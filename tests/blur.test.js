// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs'; import * as THREE from 'three';
import { BLUR, Blur, SOFT, moved } from '../src/world/blur.js'; import { only } from '../src/core/warm.js';

// finish.js without a graphics card: what the blur asks of it, and how often it draws
const setUp = (mine = () => null) => {
  const camera = new THREE.PerspectiveCamera(64, 16 / 9, .06, 90000), lens = new THREE.Vector4(), drawn = []; camera.updateProjectionMatrix(); camera.updateMatrixWorld(); const P = camera.projectionMatrix.elements; lens.set(1 / P[0], 1 / P[5], P[10], P[14]);
  const finish = { w: 1920, h: 1080, reads: '', u: { uLens: { value: lens } }, make: () => ({ uniforms: {} }), pass: (m, to) => drawn.push(to), quad: {}, r: { getRenderTarget: () => null, setRenderTarget() {}, compile() {} } }, blur = new Blur(finish, mine); blur.on = true;
  return { blur, camera, drawn, go: (turn = 0, x = 0) => { camera.rotation.y += turn; camera.position.x += x; camera.updateMatrixWorld(); return blur.moves(camera); } };
};

test('a picture that rests is never blurred, and a turn is', () => {
  const { go } = setUp(); assert.equal(go(), false, 'the first picture has nothing before it'); assert.equal(go(), false, 'standing still'); assert.equal(go(.035), true, 'a turn of 60 degrees a second at 30 pictures'); assert.equal(go(), false, 'and sharp again as soon as it ends');
});
test('a jump to another place is no movement', () => {
  const { go } = setUp(); go(); assert.equal(go(0, 400), false); assert.equal(go(2), false); assert.equal(go(.035), true, 'the next turn is blurred again');
});
test('switched off it draws nothing, and does not remember where the camera was', () => {
  const { go, blur } = setUp(); go(); blur.on = false; assert.equal(go(.035), false); go(.3); blur.on = true; assert.equal(go(.035), false, 'the picture before is too old'); assert.equal(go(.035), true);
});
test('things that are drawn alone to get them ready are no picture', () => {
  const { go, blur, camera } = setUp(), one = new THREE.Mesh(), scene = new THREE.Scene(); scene.add(one); go(); camera.rotation.y += .035; camera.updateMatrixWorld(); let was; only([one], scene, camera, () => { was = blur.moves(camera); }); assert.equal(was, false); assert.equal(blur.moves(camera), true, 'the city after it still knows the picture before');
});
test('how far the picture moved comes out as it is on the screen', () => {
  // worked out by hand: the way of the corner of the picture in a turn of the head, in heights of the picture
  const { go, blur, camera } = setUp(); go(); go(.035); const t = Math.tan(32 * Math.PI / 180), wide = t * camera.aspect, a = .035, z = Math.cos(a) - wide * Math.sin(a), x = (wide * Math.cos(a) + Math.sin(a)) / z, y = t / z, by = Math.hypot(x - wide, y - t) / (2 * t);
  const is = moved(blur.u.uSince.value, blur.f.u.uLens.value, camera.aspect, 2); assert.ok(Math.abs(is - by) < 1e-4, `${is} and by hand ${by}`);
});
test('slight: a quick turn blurs some ten dots of 1080 lines, a late picture no more than that', () => {
  assert.ok(BLUR.most * 1080 < 11, 'dots at most'); assert.ok(BLUR.share <= .3, 'part of the way'); assert.match(SOFT, /if \(far > top\) \{ go \*= top \/ far;/);
});
test('the own vehicle stays sharp and never bleeds into the street beside it', () => {
  const { go, blur, camera } = setUp(() => ({ x: 0, y: 2, z: -21, r: 8 })); go(); go(.035); const at = blur.u.uMine.value, p = new THREE.Vector3(0, 2, -21).applyMatrix4(camera.matrixWorldInverse.copy(camera.matrixWorld).invert()); assert.ok(p.distanceTo(new THREE.Vector3(at.x, at.y, at.z)) < 1e-6); assert.equal(at.w, 8);
  assert.match(SOFT, /float c = city\(at \/ uSize, away\(ivec2\(at\)\)\)/, 'each dot that is mixed in is asked whether it belongs to the viewer');
});
test('it is off until somebody switches it on, only then is it loaded, and never on phones or in films', () => {
  const read = (f) => readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8'), main = read('main.js'); assert.match(main, /if \(finish && !FILM\) \{ soften = \(\) => \{ if \(finish\.blur\) finish\.blur\.on = state\.blur; else if \(state\.blur\) blur_ \?\?= loaded\.then\(\(\) => import\('\.\/world\/blur\.js'\)\)/); assert.match(main, /if \(k === 'blur'\) soften\(\);/); assert.match(main, /const finish = phone \? null/); assert.match(main, /!phone && \{ blur: false \}/); assert.match(read('ui/sheets.js'), /s\.blur !== undefined\) turn\(/);
});
