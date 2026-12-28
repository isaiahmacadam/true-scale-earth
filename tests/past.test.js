// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import test from 'node:test'; import assert from 'node:assert/strict'; import * as THREE from 'three';
import { Aloft, COPY, UNDO, PAST, Past, WITHOUT, span } from '../src/world/past.js'; import { View } from '../src/world/gullview.js'; import { SeaLife } from '../src/world/sealife.js'; import { Birds } from '../src/world/birds.js'; import { Diver } from '../src/world/diver.js'; import { FOWL, HERON, fowl, heron } from '../src/world/animals.js'; import { corners, rule } from './glsl.js'; import { only } from '../src/core/warm.js'; import { U } from '../src/core/shared.js'; import { waterMaterial } from '../src/world/water.js'; import { poolWater } from '../src/world/pool.js';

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
// what stands in the list of boxes when the city's picture is copied for the water
const boxes = (lists, camera = new THREE.PerspectiveCamera()) => {
  const all = Aloft.all.splice(0); Aloft.all.push(...lists); let seen = null; const scene = new THREE.Scene(), finish = { w: 1920, h: 1080, reads: '', scene, make: (text) => ({ text }), pass: () => { const m = scene.children[0]; seen = { shown: m.visible, n: m.geometry.instanceCount, at: [...m.geometry.attributes.at_.array], box: [...m.geometry.attributes.box_.array], low: [...m.geometry.attributes.low_?.array ?? []], text: m.material.text, from: U.uPastFrom.value.clone() }; } }, p = new Past({ toneMappingExposure: 1 }, finish);
  try { p.keep(camera); const start = seen; p.keep(camera); return { ...seen, start, after: scene.children[0].visible }; } finally { Aloft.all.splice(0, Aloft.all.length, ...all); }
};
test('the copy for the water leaves out birds that fly, in a box around each and nowhere else', () => {
  assert.doesNotMatch(COPY, /vAt|bird/, 'the copy itself knows nothing of birds'); const none = boxes([new Aloft()]); assert.ok(none.start.shown, 'the shader is ready before the first bird comes'); assert.equal(none.start.n, 0); assert.ok(!none.shown, 'without a bird nothing is drawn');
  const up = new Aloft(), more = new Aloft(), c = new THREE.PerspectiveCamera(64, 1.7, .3, 9000); up.put(70, 215, 5, .8); more.put(60, 240, 9, .5); c.position.set(90, 3, -180); c.rotation.set(-.1, .4, .02); c.updateMatrixWorld(); c.updateProjectionMatrix();
  const two = boxes([up, more], c); assert.ok(two.shown); assert.equal(two.n, 2); assert.deepEqual(two.at.slice(0, 8).map((v) => +v.toFixed(3)), [70, 5, -215, .8, 60, 9, -240, .5]); assert.ok(!two.after, 'nor do the boxes get into any other pass of finish.js'); assert.equal(two.text, WITHOUT);
  assert.ok(two.from.equals(new THREE.Matrix4().multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse)), 'the boxes lie where the birds are in this picture, not in the last');
  const many = new Aloft(); for (let i = 0; i < 700; i++) many.put(i / 100, 900, 5, .1); assert.equal(boxes([many]).n, 512, 'never more than there is room for');
  // the shaders' way from a place to a dot and back again, with the lens as finish.js hands it over
  const P = c.projectionMatrix.elements, p = new THREE.Vector4(70, 5, -215, 1).applyMatrix4(two.from), turn = new THREE.Matrix3().setFromMatrix4(c.matrixWorld), spot = new THREE.Vector3(p.x / p.w / P[0] * p.w, p.y / p.w / P[5] * p.w, -p.w).applyMatrix3(turn).add(c.position); assert.ok(spot.distanceTo(new THREE.Vector3(70, 5, -215)) < 1e-3); assert.ok(Math.abs(new THREE.Vector3().setFromMatrixColumn(c.matrixWorld, 2).dot(c.position.clone().sub(spot)) - p.w) < 1e-3, 'how far ahead it is');
  assert.match(WITHOUT, /cameraPosition \+ mat3\(uTurn\) \* spot\(/); assert.match(WITHOUT, /distance\(p, vAt\.xyz\) < vAt\.w && p\.y > uSeaY \+ \.25/, 'only what lies within reach of the bird, and never the water');
  assert.deepEqual(WITHOUT.match(/\bo = [^;]+;/g), ['o = vec4(uHorizon, 6e4);'], 'far sky and nothing else'); assert.doesNotMatch(WITHOUT, /tColour/, 'no other dot of the picture stands in for a bird: it may be another bird');
});
test('the box holds all of the bird, on every lens and up to the edge, and no bird costs much', () => {
  const dot = [6 / 1920, 6 / 1080], sum = (b, n) => { let all = 0; for (let k = 0; k < n; k++) { const [l, r, d, u] = b.slice(k * 4, k * 4 + 4); all += (Math.min(r, 1) - Math.max(l, -1)) * (Math.min(u, 1) - Math.max(d, -1)) / 4; } return all; }, v = new THREE.Vector3();
  let seen = 0; for (const fov of [6, 64, 81, 100]) for (const far of [5, 9, 30, 200]) for (const x of [-1.02, -.97, -.6, 0, .8, .99]) for (const y of [-.9, 0, .97]) {
    const c = new THREE.PerspectiveCamera(fov, 16 / 9, .06, 9e4); c.position.set(7, 3, -9); c.rotation.set(.1, 2, 0); c.updateMatrixWorld(); const t = Math.tan(fov * Math.PI / 360), at = new THREE.Vector3(x * t * 16 / 9 * far, y * t * far, -far), r = .86, one = new Aloft(); v.copy(at).applyMatrix4(c.matrixWorld); one.put(v.x, -v.z, v.y, r);
    const got = boxes([one], c); if (!got.n) continue; seen++; const [l, right, d, u] = got.box; assert.ok(sum(got.box, 1) <= 1 / 16 + 1e-6);
    for (let i = 0; i < 24; i++) for (let j = 0; j < 12; j++) { const a = i / 24 * 2 * Math.PI, b = j / 11 * Math.PI, p = v.set(Math.cos(a) * Math.sin(b), Math.cos(b), Math.sin(a) * Math.sin(b)).multiplyScalar(r).add(at); if (p.z > -.06) continue; p.applyMatrix4(c.projectionMatrix); if (Math.abs(p.x) > 1 || Math.abs(p.y) > 1) continue; assert.ok(p.x > l && p.x < right && p.y > d && p.y < u, `${fov} degrees, ${far} m, at ${x},${y}`); }
    const mid = (l + right) / 2; assert.ok(right - l < 9 * r / far / t + 4 * dot[0], `not much larger than the bird: ${right - l}, ${mid}`);
  } assert.ok(seen > 150, `${seen}`);
  // right before the eye, around it, behind it and beside the picture: no box, and no number that is none
  const c = new THREE.PerspectiveCamera(64, 16 / 9, .06, 9e4), put = (...l) => { const a = new Aloft(); for (const [x, y, z] of l) a.put(x, -z, y, .86); return boxes([a], c); }; for (const p of [[0, 0, -1.2], [0, 0, 0], [0, 0, 30], [90, 0, -30], [.5, .2, -.5], [0, 0, -2.5]]) assert.equal(put(p).n, 0, p.join()); assert.equal(put([0, 0, -6]).n, 1);
  const flock = put(...Array.from({ length: 60 }, (_, i) => [i % 6 - 3, i % 3 - 1, -6 - i % 4])); assert.ok(flock.n > 2 && sum(flock.box, flock.n) <= 1 / 8 + 1e-6, 'a whole flock close by covers an eighth of the picture at most');
  assert.deepEqual(span(0, 10, 1, 1).map((n) => +n.toFixed(4)), [-.1005, .1005]); assert.deepEqual(span(1, .2, 2, 1), [-9, 9]);
});
const waterBird = (sp, flap) => ({ x: 9, y: 0, z: flap === null ? .1 : 5, a: 0, v: 0, sp, size: 1, neck: 0, yaw: 0, step: 0, pitch: 0, deep: 0, flap, state: flap === null ? 'swim' : 'fly', on: 'sea' });
const seaLife = (up, a, b = a) => Object.assign(Object.create(SeaLife.prototype), { reach: 1, boats: [], up, fowl: a, heron: b, divers: [a, b], trails: { begin() {}, end() {}, arrow() {}, mark() {} }, hop() {}, life: { all: [], birds: { list: [] }, geese: { list: [] }, herons: { list: [] }, waters: { sea: 0, sky: { lake: () => null } } } });
test('each kind of bird is left out up to the tips of its wings, over the whole wingbeat, and not much further', () => {
  // the birds are drawn as in the game, and the text of their shaders says where each corner goes. The furthest one of a wingbeat, for each metre of the reach that was given
  const scene = new THREE.Scene(), eye = { x: 0, y: 0, z: 2 }, c = new THREE.Vector3(), beat = Array.from({ length: 32 }, (_, i) => i / 32), known = new Map(), all = {};
  const far = (up, pool) => { assert.equal(up.at.length, 4); assert.equal(pool.n, 1); if (!known.has(pool)) known.set(pool, corners(pool)); const at = known.get(pool); let r = 0; for (let v = 0; v < pool.g.attributes.position.count; v++) r = Math.max(r, at(0, v).distanceTo(c.fromArray(up.at))); return r / up.at[3]; };
  const sea = seaLife(new Aloft(), new Diver(scene, fowl(), FOWL), new Diver(scene, heron(), HERON)); for (let sp = 0; sp < 8; sp++) all[sp < 7 ? `duck or goose ${sp}` : 'heron'] = Math.max(...beat.map((b) => { const one = [waterBird(sp % 7, b * 2 * Math.PI)]; sea.life.birds.list = sp < 7 ? one : []; sea.life.herons.list = sp < 7 ? [] : one; sea.update(0, null, eye, {}); return far(sea.up, sp < 7 ? sea.fowl.top : sea.heron.top); }));
  const land = new Birds(scene, { sea: 0 }, {}, {}); land.life = { flocks: [], sky: [{ list: [] }] }; for (let sp = 0; sp < 6; sp++) for (const [name, x] of [['near', 9], ['far', 30], ['sky', 60]]) all[`${name} bird ${sp}`] = Math.max(...beat.map((b) => { land.life.sky[0].list = [{ x, y: 0, z: 5, a: 1, sp, look: 0, size: 1.1, bank: .4, pitch: .2, flap: b * 2 * Math.PI }]; land.update(0, null, eye, {}); return far(land.up, land[name]); }));
  const v = new View(scene, { terrain: { surface: () => 0 }, city: {}, sky: {} }, true), gull = (b, power, x) => ({ x, y: 0, z: 4, a: 0, v: 8, vz: 0, bank: .5, beat: b, power, state: 'glide', size: 1.1, tone: .5, open: 1, legs: 0, act() {} }), show = (g) => { v.flock.list = [g]; v.update(0, null, eye, {}); };
  all.gull = Math.max(...[0, .5, 1].flatMap((p) => beat.map((b) => { show(gull(b, p, 60)); return far(v.up, v.air); })));
  const near = Math.max(...[0, .5, 1].flatMap((p) => beat.map((b) => { show(gull(b, p, 5)); const { body } = v.near[0], m = body.m, q = body.pos; assert.ok(v.near[0].g); m.updateMatrixWorld(); let r = 0; for (let i = 0; i < q.length; i += 3) r = Math.max(r, new THREE.Vector3(q[i], q[i + 1], q[i + 2]).applyMatrix4(m.matrixWorld).distanceTo(c.fromArray(v.up.at))); return r / v.up.at[3]; })));
  assert.ok(near > .85 && near < 1, `near gull: ${near}`); for (const [who, r] of Object.entries(all)) assert.ok(r > .96 && r < 1, `${who}: its wings reach ${r.toFixed(3)} times as far as said`);
});
test('a gull that lands on a quay or a railing, or takes off, takes nothing of it out of the copy', () => {
  // whether the shader leaves out a dot, in its own words
  const out = rule(`return ${WITHOUT.match(/if \((distance\(.+?)\) \{ o =/)[1]};`, 'p', 'vAt', 'uSeaY', 'vLow'), scene = new THREE.Scene(), quay = (x) => (x > 10 ? 2 : -3), v = new View(scene, { terrain: { surface: quay }, city: {}, sky: {} }, true);
  for (const from of [5, 60]) for (const [what, g, top] of [['comes in over the edge', { state: 'land', x: 9.8, spot: [10.3, 0, 2, 'land'] }, 2], ['lands behind the edge', { state: 'land', x: 10.2, spot: [10.2, 0, 2, 'land'] }, 2], ['flies over it', { state: 'glide', x: 10.4, spot: null }, 2], ['lands on a railing', { state: 'land', x: 9.9, spot: [10, 0, 3.1, 'perch'] }, 3.1], ['leaves a railing', { state: 'rise', x: 9.9, spot: null, left: 3.1 }, 3.1]]) {
    v.flock.list = [{ y: 0, z: top + .25, a: 0, v: 1, vz: 0, bank: 0, beat: 0, power: 1, size: 1, tone: .5, open: 1, legs: 1, act() {}, ...g }]; v.update(0, null, { x: 10 - from, y: 0, z: 2 }, {}); assert.equal(v.up.at.length, 4, what); const c = new THREE.PerspectiveCamera(); c.position.set(0, 2, 0); c.lookAt(10, 2, 0); c.updateMatrixWorld(); const b = boxes([v.up], c), at = b.at.slice(0, 4), low = b.low[0], dot = (x, y, z) => out([x, z, -y], at, 0, low);
    for (let y = -.7; y <= .7; y += .1) { for (let z = .3; z <= 2; z += .1) assert.ok(!dot(10, y, z), `${what}, ${from} m: the wall, ${z.toFixed(1)} m up`); for (let x = 10; x < 11; x += .1) assert.ok(!dot(x, y, 2), `${what}: the top of the quay`); if (top > 2) assert.ok(!dot(10, y, top), `${what}: the railing`); }
    for (const side of [-.6, 0, .6]) assert.ok(dot(g.x, side, top + .35), `${what}: the gull itself is still left out`);
  }
  const far = { state: 'land', x: 0, y: 0, z: 1, spot: [10, 0, 3.1, 'perch'], to: [10, 0, 3.1] }; assert.ok(v.low(far) < 0, 'on its way to something higher up nothing of the gull itself stays');
  const any = new Aloft(); any.put(0, 90, 5, .5); assert.ok(any.low[0] < -1e8, 'whoever names no floor leaves out all within reach');
});
test('the lowered wings of a gull at a railing are left out too: far away as well it beats less far down with its legs out', () => {
  const out = rule(`return ${WITHOUT.match(/if \((distance\(.+?)\) \{ o =/)[1]};`, 'p', 'vAt', 'uSeaY', 'vLow'), v = new View(new THREE.Scene(), { terrain: { surface: () => -3 }, city: {}, sky: {} }, true), wings = v.air.g.attributes.position; let at, lowest = 9, n = 0;
  for (const size of [.92, 1.08]) for (const state of ['land', 'rise']) for (const pitch of [0, .55]) for (const power of [0, .5, 1]) for (let beat = 0; beat < 1; beat += 1 / 16) {
    v.flock.list = [{ x: 60, y: 0, z: 3.1 + .18 * size, a: 0, v: 1, vz: 0, bank: 0, beat, power, size, tone: .5, open: 1, legs: 1, pitch, state, spot: state === 'land' ? [60, 0, 3.1, 'perch'] : null, left: 3.1, act() {} }]; v.update(0, null, { x: 0, y: 0, z: 2 }, {}); assert.equal(v.air.n, 1); at ||= corners(v.air);
    for (let i = 0; i < wings.count; i++) if (Math.abs(wings.getZ(i)) > .1) { const p = at(0, i); n++; lowest = Math.min(lowest, p.y); assert.ok(out(p.toArray(), v.up.at, 0, v.up.low[0]), `${state}, beat ${beat}, power ${power}: a wing ${(p.y - 3.1).toFixed(2)} m above the railing stays on the water`); }
  }
  assert.ok(n > 1000 && lowest < 3.1 + .18 * .92 - .05, 'the wings do go down');
});
test('only birds in the air are left out: whatever swims, stands on a railing or walks keeps its mirror image', () => {
  const scene = new THREE.Scene(), eye = { x: 0, y: 0, z: 2 }, v = new View(scene, { terrain: { surface: () => 0 }, city: {}, sky: {} }, true), gull = (state, open, far) => ({ x: far, y: 0, z: 4, a: 0, v: 0, vz: 0, bank: 0, beat: 0, power: 0, state, size: 1, tone: .5, open, legs: 0, act() {} });
  const n = (...l) => { v.flock.list = l; v.update(0, null, eye, {}); return v.up.at.length / 4; }; for (const far of [5, 60]) { assert.equal(n(gull('glide', 1, far)), 1, `in the air, ${far} m`); assert.equal(n(gull('stand', 1, far)), 0, `just landed, its wings still open, ${far} m`); assert.equal(n(gull('swim', 0, far)), 0); } assert.ok(v.up.at.length === 0);
  const life = seaLife(new Aloft(), { put() {}, begin() {}, end() {} }), bird = (flap) => waterBird(0, flap); life.life.birds.list = [bird(null), bird(1)]; life.life.geese.list = [{ ...bird(3), z: 1, on: 'land', state: 'idle' }]; life.life.herons.list = [{ ...bird(null), h: 1 }, bird(2)];
  life.update(0, null, eye, {}); assert.equal(life.up.at.length / 4, 2, 'one duck and one heron fly, and a goose that stands and spreads its wings does not'); assert.deepEqual([life.up.at[1], life.up.at[5]], [5, 4.5]);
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
