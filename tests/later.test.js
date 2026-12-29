// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import { test } from 'node:test'; import assert from 'node:assert/strict';
import { Site } from '../src/world/site.js'; import { inside, later, passing, together, visited, whole } from '../src/world/later.js'; import { U } from '../src/core/shared.js'; import { apart, giveBack, look, lookCount, slim } from '../src/world/slim.js'; import { put } from '../tools/check-landmarks.mjs'; import { Kit } from '../src/world/kit.js'; import { Festive } from '../src/world/festive.js'; import * as THREE from 'three'; import { stow } from '../src/world/small.js';

const wall = (site, x, n) => { for (let i = 0; i < n; i++) site.panel([x, i, 0], [x + 5, i, 0], [x + 5, i, 3], [x, i, 3], { c: '#884433' }); };
// triangles with a size: those of a simple shape whose building stands there in detail lie in one point
const real = ({ index: { array: a } }) => { let n = 0; for (let i = 0; i < a.length; i += 3) n += a[i] !== a[i + 1] && a[i] !== a[i + 2] && a[i + 1] !== a[i + 2]; return n; };
const street = () => { const s = new Site({ ground: () => 0 }), part = (x) => ({ at: [x, 0, 2], r: 5, far: (q) => wall(q, x, 1), near: (q) => wall(q, x, 20), fine: (q) => wall(q, x, 4) }); later(s, [part(1000), part(1010), part(2000)]); const g = s.finish(); return { s, triangles: () => { let n = 0; g.traverse((o) => { for (let p = o; p; p = p.parent) if (!p.visible) return; if (o.isMesh) n += real(o.geometry); }); return n; } }; };
const go = (s, x, frames) => { for (let i = 0; i < frames; i++) { U.uEye.value.set(x, 2, 0); for (const f of s.moving) f(); } };

test('far away a street is only its simple shape, near it is there in detail, and it goes again', () => {
  const { s, triangles } = street(); go(s, 1500, 5); assert.equal(triangles(), 6);
  go(s, 1005, 1); assert.equal(triangles(), 2 * 48 + 2, 'at once after a jump, and the third building stays simple');
  go(s, 1500, 2); assert.equal(triangles(), 6);
});
test('the simple shapes of many streets become one object, and still give way to the detail', () => {
  const two = [0, 700].map((d) => { const s = new Site({ ground: () => 0 }), part = (x) => ({ at: [x, 0, 2], r: 5, far: (q) => wall(q, x, 1), near: (q) => wall(q, x, 20), fine: (q) => wall(q, x, 4) }); later(s, [part(1000 + d), part(1500 + d)]); return { s, g: s.finish() }; });
  const at = (x) => { for (const { s } of two) go(s, x, 1); };
  at(1000); const [all, ...more] = together(two.map((q) => q.g)); assert.ok(all.isMesh && !more.length); assert.equal(real(all.geometry), 6, 'the one in detail is left out already'); const p = all.geometry.attributes.position; let far = 0; for (let i = 0; i < p.count; i++) far = Math.max(far, p.getX(i) * all.scale.x + all.position.x); assert.ok(Math.abs(far - 2205) < .05, `${far}`);
  for (const { g } of two) g.traverse((o) => { if (o.isMesh) assert.ok(real(o.geometry) > 2, 'no simple shape of its own is left'); }); at(1250); assert.equal(real(all.geometry), 8); at(2200); assert.equal(real(all.geometry), 6); at(1250); assert.equal(real(all.geometry), 8);
  assert.deepEqual(together([two[0].g]), [], 'one street alone stays as it is');
});
test('on the way there one frame does a small part of the work', () => {
  const { s, triangles } = street(); for (let x = 1500; x > 1200; x -= 20) go(s, x, 1); assert.equal(triangles(), 6); let frames = 0; for (let x = 1200; triangles() === 6 && frames < 60; x -= 3, frames++) go(s, x, 1); assert.ok(frames > 5 && frames < 40, `${frames} frames`); go(s, 1010, 2);
});
test('the one object of a whole town takes 8 bytes for a place and is at most 2 cm off', () => {
  const two = [0, 1000].map((d) => { const s = new Site({ ground: () => 0 }), part = (x) => ({ at: [x, 0, 2], r: 5, far: (q) => wall(q, x, 1), near: (q) => wall(q, x, 2), fine: (q) => wall(q, x, 1) }); later(s, [part(d + 100.37)]); return s.finish(); });
  const [all] = together(two), p = all.geometry.attributes.position, X = []; assert.equal(p.array.BYTES_PER_ELEMENT * p.itemSize, 8); for (let i = 0; i < p.count; i++) X.push(p.getX(i) * all.scale.x + all.position.x);
  assert.ok(Math.abs(Math.min(...X) - 100.37) < .02 && Math.abs(Math.max(...X) - 1105.37) < .02, `${Math.min(...X)} ${Math.max(...X)}`);
});
test('streets far apart are not joined: the harbour halls and the old town are two objects', () => {
  const four = [0, 5000, 300, 5300].map((d) => { const s = new Site({ ground: () => 0 }), part = (x) => ({ at: [x, 0, 2], r: 5, far: (q) => wall(q, x, 1), near: (q) => wall(q, x, 2), fine: (q) => wall(q, x, 1) }); later(s, [part(d)]); return s.finish(); });
  const all = together(four); assert.equal(all.length, 2); for (const m of all) assert.equal(m.geometry.attributes.position.array.BYTES_PER_ELEMENT, 2);
});
test('phones and Low put the detail together later, and give it back', () => {
  const { s, triangles } = street(), was = U.uLevel.value; try { U.uLevel.value = 0; go(s, 880, 1); assert.equal(triangles(), 6, 'simple at 110 metres'); U.uLevel.value = 1; go(s, 881, 60); assert.ok(triangles() > 6); U.uLevel.value = 0; go(s, 870, 2); assert.equal(triangles(), 6); go(s, 950, 1); assert.ok(triangles() > 6); } finally { U.uLevel.value = was; }
});
test('the checks can see all of the detail', () => { const { s } = street(); const n = s.kit.parts.length; whole(s); assert.ok(s.kit.parts.length > n); });
test('small parts round a place come and go with the visitor, their walls and lamps are always there', () => {
  const s = new Site({ ground: () => 0 }), post = (x) => (d) => { wall(d, x, 3); d.wall?.([x, 0], [x + 1, 0], 0, 2); d.lamp?.(x, 0, 3); }; visited(s, [1000, 0], 100, [post(1000), post(1010), post(1020)], { solid: true });
  assert.ok(s.lamps.length === 3 && s.kit.parts.length === 0, 'lamps at once, no shapes yet'); const g = s.finish(), count = () => { let n = 0; g.traverse((o) => { for (let p = o; p; p = p.parent) if (!p.visible) return; if (o.isMesh) n += o.geometry.index.count / 3; }); return n; };
  go(s, 2000, 2); assert.equal(count(), 0); go(s, 1010, 1); assert.equal(count(), 18, 'at once after a jump'); go(s, 1950, 1); assert.equal(count(), 0);
  for (let x = 1130; x > 1090; x -= 10) go(s, x, 1); assert.equal(count(), 0, 'a little at a time on the way'); go(s, 1090, 40); assert.equal(count(), 18);
});
test('phones draw no shadows of the small parts, and get them back with a better picture', () => {
  const { s } = street(), was = U.uLevel.value, small = () => { let on = 0, off = 0; s.extra[0].traverse((o) => { if (o.isMesh && o.receiveShadow && o !== s.extra[0].userData.simple.mesh) o.castShadow ? on++ : off++; }); return [on, off]; };
  try { U.uLevel.value = 0; go(s, 1005, 1); assert.deepEqual(small(), [1, 1]); U.uLevel.value = 1; go(s, 1006, 1); assert.deepEqual(small(), [2, 0]); U.uLevel.value = 0; go(s, 1005, 1); assert.deepEqual(small(), [1, 1]); } finally { U.uLevel.value = was; }
});
test('what stands in the shops of one building loads as one, and at once inside something that is loading already', () => {
  const s = new Site({ ground: () => 0 }), far = new Site({ ground: () => 0 }); for (const x of [1000, 1020, 1035, 1100]) inside(s, [x, 0], 100, (d) => wall(d, x, 2)); assert.equal(s.extra.length, 2, 'three shops side by side and one further off'); assert.equal(s.kit.parts.length, 0);
  const g = s.finish(), count = () => { let n = 0; g.traverse((o) => { for (let p = o; p; p = p.parent) if (!p.visible) return; if (o.isMesh) n += o.geometry.index.count / 3; }); return n; }; go(s, 950, 1); assert.equal(count(), 12); go(s, 1090, 4); assert.equal(count(), 16);
  const d = passing(far.terrain); inside(d, [0, 0], 100, (q) => wall(q, 0, 2)); assert.equal(d.extra.length, 0); assert.equal(d.kit.parts.length, 2);
});
test('a street that somebody left, or passed too fast to see it in detail, holds no places in the list of colours', () => {
  const s = new Site({ ground: () => 0 }), many = (x) => (d) => { for (let i = 0; i < 40; i++) d.panel([x, i, 0], [x + 5, i, 0], [x + 5, i, 3], [x, i, 3], { c: `#7${(i % 16).toString(16)}31${(i + 16).toString(16)}` }); }; later(s, [{ at: [1000, 0, 2], r: 5, far: (q) => wall(q, 1000, 1), near: many(1000), fine: many(1010) }]); visited(s, [3000, 0], 100, [many(3000)]); s.finish(); go(s, 2000, 2); const n = lookCount();
  for (const x of [1000, 3000]) { go(s, x, 1); assert.ok(lookCount() >= n + 40, `${lookCount()} after ${n}`); go(s, 2000, 2); assert.equal(lookCount(), n); }
  for (let x = 1200; x > 1100; x -= 10) go(s, x, 1); go(s, 1145, 2); for (let x = 1150; x < 1300; x += 20) go(s, x, 1); assert.equal(lookCount(), n, 'given up halfway');
});
// Every look at the clock moves it on, so one picture always makes exactly one step, however fast the computer is
const slowly = (f) => { const { now } = performance; let t = 0; performance.now = () => t += 10; try { return f(); } finally { performance.now = now; } };
const shades = (d, x, from) => { for (let i = 0; i < 40; i++) d.panel([x, i, 0], [x + 5, i, 0], [x + 5, i, 3], [x, i, 3], { c: `#${(from + i * 263).toString(16)}` }); };
test('a street that somebody leaves while it is half ready gives back what it had borrowed until then, wherever it was', () => {
  for (const kind of ['later', 'visited']) {
    const s = new Site({ ground: () => 0 }), a = (d) => shades(d, 1000, 0x712345), b = (d) => { d.instances(new Kit().box(1, 1, 1, { c: '#123987', r: .31 }).build(), [{ x: 1000, y: 0, z: 0 }]); shades(d, 1010, 0x523456); }; if (kind === 'later') later(s, [{ at: [1000, 0, 2], r: 5, far: (q) => wall(q, 1000, 1), near: a, fine: b }]); else visited(s, [1000, 0], 100, [a, b]); s.finish(); go(s, 2000, 2); const n = lookCount(); let halfway = 0, done = false;
    slowly(() => { for (let steps = 1; !done; steps++) { for (let x = 1200; x > 1090; x -= 10) go(s, x, 0); go(s, 1190, 1); go(s, 1150, 1); go(s, 1095, steps); let made = 0; s.extra[0].traverse((o) => { made += !!o.userData.lent; }); done = made > 0; if (!done && lookCount() > n) halfway++; go(s, 1150, 1); go(s, 1205, 1); go(s, 1260, 1); go(s, 1315, 1); assert.equal(lookCount(), n, `${kind}, left after ${steps} steps`); assert.ok(steps < 60); } });
    assert.ok(halfway > 2, `${kind}: only ${halfway} times in the middle`);
  }
});
test('copies, moving parts and simpler shapes are borrowed too, and nothing is left of them', () => {
  const s = new Site({ ground: () => 0 }), box = (c) => new Kit().box(1, 1, 1, { c, r: .33 }).build(); visited(s, [1000, 0], 100, [(d) => { d.instances(box('#13a987'), [{ x: 1000, y: 0, z: 0 }]).simpler(box('#23a987'), [1000, 0]); d.part((k) => k.box(1, 1, 1, { c: '#33a987', r: .33 })); d.part((k) => k.box(1, 1, 1, { c: '#43a987', r: .33 }), { glass: true }); }], { solid: true }); const n = lookCount(); s.finish(); go(s, 2000, 2); assert.equal(lookCount(), n);
  for (let i = 0; i < 3; i++) { go(s, 1000, 1); assert.equal(lookCount(), n + 4); go(s, 2000, 2); assert.equal(lookCount(), n); }
});
test('a shape that a model keeps and uses on every visit has its own colour each time, whoever took its place meanwhile', () => {
  for (const solid of [false, true]) {
    const box = (c) => new Kit().box(1, 1, 1, { c, r: .35 }).build(), others = [], crowd = (from) => { const d = passing({ ground: () => 0 }); for (let i = 0; i < 5; i++) d.part((k) => k.box(1, 1, 1, { c: `#0${from}${i}0ff`, r: .35 })); others.push(d.lent); };
    const s = new Site({ ground: () => 0 }), red = box('#f01020'), low = box('#e01020'), size = [...low.attributes.position.array], all = visited(s, [1000, 0], 100, [(d) => d.instances(red, [{ x: 1000, y: 0, z: 0 }]).simpler(low, [1000, 0])], { solid }); s.finish(); go(s, 2000, 2); const n = lookCount();
    for (let visit = 0; visit < 3; visit++) {
      go(s, 1000, 1); assert.equal(lookCount(), n + 2 + others.length * 5, 'both places are held'); crowd(visit); const shades = []; all.traverse((o) => { if (o.isInstancedMesh) shades.push(look(apart(...o.geometry.attributes.look.array)[0]).color); });
      assert.ok(shades.length > 0); for (const [r, , b] of shades) assert.ok(r > .7 && b < .1, `visit ${visit + 1}: red became ${r}, ${b}`); go(s, 2000, 2); crowd(visit + 3); assert.equal(lookCount(), n + others.length * 5);
    }
    assert.deepEqual([...low.attributes.position.array], size, 'it does not shrink either'); others.forEach(giveBack); assert.equal(lookCount(), n);
  }
});
test('copies give back the list of their places when somebody leaves', () => {
  const s = new Site({ ground: () => 0 }), all = visited(s, [1000, 0], 100, [(d) => d.instances(new Kit().box(1, 1, 1, { c: '#63b987', r: .34 }).build(), [{ x: 1000, y: 0, z: 0 }])]); s.finish(); go(s, 1000, 1); let there = 0, gone = 0; all.traverse((o) => { if (o.isInstancedMesh) { there++; o.addEventListener('dispose', () => gone++); } }); go(s, 2000, 2); assert.ok(there > 0); assert.equal(gone, there);
});
test('walls that stand from the start leave no colours of the parts that come later', () => {
  const n = lookCount(), s = new Site({ ground: () => 0 }); visited(s, [1000, 0], 100, [(d) => { d.part((k) => k.box(1, 1, 1, { c: '#53b987', r: .34 })); d.walls.push(0, 0, 1, 0, 2, 0); }], { solid: true }); assert.equal(s.walls.length > 0, true); assert.equal(lookCount(), n);
});
test('what stands only for a while is put together once', () => { const d = passing({ ground: () => 0 }); wall(d, 0, 1); d.finish(); assert.throws(() => d.finish(), /put together once/); });
test('a holiday tree leaves no colours behind when it goes', () => {
  const n = lookCount(), up = { terrain: { ground: () => 0 }, city: { addWalls: () => ['w'], dropWalls() {} }, lamps: { add() {}, remove() {}, drop() {} } }, f = new Festive(new THREE.Scene(), up, { id: 'try', colours: { a: [[1, .5, 0]] }, tree: { at: [0, 0], height: 20, star: 1.5, wide: 8, lights: 'a', star_light: 'a', garland: 'a' } }); assert.ok(lookCount() > n + 5); f.remove(); assert.equal(lookCount(), n);
});
test('the check of a landmark counts every colour it asks for, also those from while it is built, and as many the second time', async () => {
  const c = (i) => ({ c: `#${(0x301020 + i * 4099).toString(16)}`, r: .27 }), box = (i) => new Kit().box(1, 1, 1, c(i)).build(), at = [{ x: 0, y: 0, z: 0 }], build = (s) => { for (let i = 0; i < 200; i++) s.part((k) => k.box(1, 1, 1, c(i))); for (let i = 200; i < 300; i++) s.instances(box(i), at); for (let i = 300; i < 350; i++) s.panel([i, 0, 0], [i + 1, 0, 0], [i + 1, 0, 1], [i, 0, 1], c(i)); visited(s, [0, 0], 40, [(d) => { for (let i = 350; i < 390; i++) d.part((k) => k.box(1, 1, 1, c(i))); }]); later(s, [{ at: [0, 0, 0], r: 5, far: (q) => { for (let i = 390; i < 396; i++) q.panel([i, 0, 0], [i + 1, 0, 0], [i + 1, 0, 1], [i, 0, 1], c(i)); }, near: (q) => q.panel([0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1], c(396)), fine: (q) => q.panel([0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1], c(397)) }]); };
  for (let i = 0; i < 2; i++) assert.equal((await put(async () => { slim(box(398)); slim(box(399)); slim(box(400)); return build; }, { ground: () => 0 })).colours, 401);
  const far = (r) => async () => (s) => later(s, [{ at: [0, 0, 0], r: 1, far: (d) => d.kit.box(1, 1, 1, { c: '#121212', r }), near: () => {}, fine: () => {} }]), n = lookCount(); for (const r of [.21, .22, .23]) await put(far(r), { ground: () => 0 }); assert.equal(lookCount(), n, 'and none stays in the list');
  const kit = new Kit(); for (let i = 0; i < 30; i++) kit.box(1, 1, 1, { c: '#b20', r: .1 + i / 1000 }, i); const shared = kit.build(), names = Object.keys(shared.attributes).join(); for (let i = 0; i < 2; i++) assert.equal((await put(async () => (s) => s.instances(shared, at), { ground: () => 0 })).colours, 30, 'a shape that two models use counts for both'); assert.equal(Object.keys(shared.attributes).join(), names); assert.equal(lookCount(), n);
  const card = (render) => stow({ getRenderTarget() {}, setRenderTarget() {}, shadowMap: {}, render }, Infinity); card(() => {});      // what other tests left
  const own = async () => (s) => { const d = new Site(s.terrain); for (let i = 0; i < 8; i++) d.kit.box(1, 1, 1, { c: `#3${i}5${i}7${i}`, r: .24 }); s.extra.push(d.finish()); }; assert.equal((await put(own, { ground: () => 0 })).colours, 8); assert.equal(lookCount(), n, 'also not from a site of its own'); card(() => assert.fail('a shape still waits for the graphics card'));
});
