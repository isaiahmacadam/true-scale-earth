import test from 'node:test'; import assert from 'node:assert/strict'; import * as THREE from 'three';
import { covered, hide, lookOut } from '../src/world/behind.js'; import { LOW, Skyline } from '../src/world/skyline.js'; import { Solid } from '../src/world/solid.js';

// a flat city 400 m wide; houses: [x0, y0, x1, y1, height]
const town = (...houses) => { const roofAt = (x, y) => Math.max(0, ...houses.filter(([a, b, c, d]) => x >= a && x < c && y >= b && y < d).map((q) => q[4])); return { roofAt, roofed: (x, y) => roofAt(x, y) > 2, inCity: (x, y) => Math.abs(x) < 200 && Math.abs(y) < 200, t: { ground: () => 0 }, e: [-200, -200, 200, 200], lid: () => 1e9 }; };
// and its walls; open: a roof on thin posts
const walls = (...houses) => { const s = new Solid({}); s.addWalls(new Float32Array(houses.flatMap(([a, b, c, d, h]) => [[a, b, c, b, h], [c, b, c, d, h], [c, d, a, d, h], [a, d, a, b, h]].flat())), 'house', 0); return s; };
const hidden = (b, e, ...houses) => covered(b, e, town(...houses), walls(...houses));
const box = (x0, y0, x1, y1, h) => new THREE.Box3(new THREE.Vector3(x0, 0, -y1), new THREE.Vector3(x1, h, -y0)), eye = new THREE.Vector3(0, 1.6, 0), far = box(100, -10, 120, 10, 10), house = [30, -40, 45, 40, 12];

test('a building behind a higher and wider house is hidden', () => { assert.equal(hidden(far, eye, house), true); });
test('it is seen where the house ends too early, has a gap or is too low', () => {
  assert.equal(hidden(far, eye, [30, -40, 45, 2, 12]), false); assert.equal(hidden(far, eye, [30, -40, 45, -1, 12], [30, 3, 45, 40, 12]), false);
  assert.equal(hidden(box(100, -10, 120, 10, 45), eye, house), false); assert.equal(hidden(far, eye, [30, -40, 45, 40, 2]), false); assert.equal(hidden(far, eye, [30, -40, 32, 40, 12]), false);
});
test('one can see through below a roof without walls, and over a wall that is too low', () => { assert.equal(covered(far, eye, town(house), walls()), false); assert.equal(covered(far, eye, town(house), walls([30, -40, 45, 40, 2])), false); });
test('what is known from the time before makes the answer quick, never wrong', () => {
  let looks = 0; const T = town(house), W = walls(house), roofAt = T.roofAt, last = { i: 0 }; T.roofAt = (x, y) => { looks++; return roofAt(x, y); }; const ask = (e, how) => { looks = 0; const v = covered(far, e, T, W, how); return [v, looks]; };
  const [first, all] = ask(eye, last), [again, few] = ask(new THREE.Vector3(1.2, 1.6, .5), last); assert.ok(first && again && few < all / 2, `${few} looks instead of ${all}`);
  for (let k = 0; k < 40; k++) { const e = new THREE.Vector3(k * .7, 1.6, k * 2 - 40); assert.equal(ask(e, last)[0], ask(e, null)[0], `${k}`); }
});
test('a line goes on at once behind a square where no roof is as high, and finds the same', () => {
  const roofs = new Uint8Array(200 * 200), high = [[30, -40, 45, 40, 12], [-90, -90, -60, -20, 30], [70, 60, 74, 64, 60]]; for (const [a, b, c, d, h] of high) for (let y = b; y < d; y += 2) for (let x = a; x < c; x += 2) roofs[(y + 200) / 2 * 200 + ((x + 200) >> 1)] = h;
  const real = new Skyline({ ground: () => 0 }, { roof: roofs, tree: new Uint8Array(200 * 200), meta: { w: 200, h: 200 } }, { extent: [-200, -200, 200, 200] }), plain = Object.assign(Object.create(real), { lid: () => 1e9 }), W = walls(...high); let hid = 0;
  assert.equal(real.lid(100, -150), LOW); assert.equal(real.lid(35, 0), 14); for (let k = 0; k < 400; k++) { const e = new THREE.Vector3(k * 37 % 360 - 180, 1.6 + k % 7 * 3, k * 53 % 360 - 180), b = box(k * 71 % 330 - 180, k * 29 % 330 - 180, k * 71 % 330 - 170, k * 29 % 330 - 165, 4 + k % 5 * 4), v = covered(b, e, real, W); assert.equal(v, covered(b, e, plain, W), `${k}`); hid += v; } assert.ok(hid > 20, `${hid} of 400 hidden`);
});
test('close by, in the open and beyond the edge of the map everything is drawn', () => { assert.equal(hidden(box(46, -10, 60, 10, 8), new THREE.Vector3(28, 1.6, 0), house), false); assert.equal(hidden(far, eye), false); assert.equal(hidden(box(300, -10, 320, 10, 10), eye), false); });
test('from above one looks over the roofs', () => { assert.equal(hidden(far, new THREE.Vector3(0, 60, 0), house), false); });
test('a hidden shape draws nothing for the eye, and everything for its shadow', () => {
  const camera = new THREE.PerspectiveCamera(), other = new THREE.PerspectiveCamera(), m = new THREE.Mesh(new THREE.BoxGeometry(20, 10, 20)); m.position.set(110, 5, 0); m.updateMatrixWorld(); hide(m); camera.position.copy(eye); const g = m.geometry, drawn = (c) => { m.onBeforeRender(null, null, c, g, m.material, null); const n = g.drawRange.count; m.onAfterRender(null, null, c, g, m.material, null); return n >= 0; };
  lookOut(camera, town(house), walls(house)); assert.equal(drawn(camera), false); assert.equal(g.drawRange.count, Infinity); assert.equal(drawn(other), true);
  camera.position.x = 60; lookOut(camera, town(house), walls(house)); assert.equal(drawn(camera), true);      // past the house, in one jump
  lookOut(camera, null); assert.equal(drawn(camera), true);
});
