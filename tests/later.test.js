// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import { test } from 'node:test'; import assert from 'node:assert/strict';
import { Site } from '../src/world/site.js'; import { later, together, visited, whole } from '../src/world/later.js'; import { U } from '../src/core/shared.js';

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
  const two = [0, 3000].map((d) => { const s = new Site({ ground: () => 0 }), part = (x) => ({ at: [x, 0, 2], r: 5, far: (q) => wall(q, x, 1), near: (q) => wall(q, x, 20), fine: (q) => wall(q, x, 4) }); later(s, [part(1000 + d), part(2000 + d)]); return { s, g: s.finish() }; });
  const at = (x) => { for (const { s } of two) go(s, x, 1); };
  at(1000); const all = together(two.map((q) => q.g)); assert.ok(all.isMesh); assert.equal(real(all.geometry), 6, 'the one in detail is left out already'); const p = all.geometry.attributes.position; let far = 0; for (let i = 0; i < p.count; i++) far = Math.max(far, p.getX(i)); assert.ok(Math.abs(far - 5005) < .05, `${far}`);
  for (const { g } of two) g.traverse((o) => { if (o.isMesh) assert.ok(real(o.geometry) > 2, 'no simple shape of its own is left'); }); at(3500); assert.equal(real(all.geometry), 8); at(5000); assert.equal(real(all.geometry), 6); at(1500); assert.equal(real(all.geometry), 8);
  assert.equal(together([two[0].g]), null, 'one street alone stays as it is');
});
test('on the way there one frame does a small part of the work', () => {
  const { s, triangles } = street(); for (let x = 1500; x > 1200; x -= 20) go(s, x, 1); assert.equal(triangles(), 6); let frames = 0; for (let x = 1200; triangles() === 6 && frames < 60; x -= 3, frames++) go(s, x, 1); assert.ok(frames > 5 && frames < 40, `${frames} frames`); go(s, 1010, 2);
});
test('phones and Low put the detail together later, and give it back', () => {
  const { s, triangles } = street(), was = U.uLevel.value; try { U.uLevel.value = 0; go(s, 880, 1); assert.equal(triangles(), 6, 'simple at 110 metres'); U.uLevel.value = 1; go(s, 881, 60); assert.ok(triangles() > 6); U.uLevel.value = 0; go(s, 870, 2); assert.equal(triangles(), 6); go(s, 950, 1); assert.ok(triangles() > 6); } finally { U.uLevel.value = was; }
});
test('the checks can see all of the detail', () => { const { s } = street(); const n = s.kit.parts.length; whole(s); assert.ok(s.kit.parts.length > n); });
test('small parts round a place come and go with the visitor, their walls and lamps are always there', () => {
  const s = new Site({ ground: () => 0 }), post = (x) => (d) => { wall(d, x, 3); d.wall?.([x, 0], [x + 1, 0], 0, 2); d.lamp?.(x, 0, 3); }; visited(s, [1000, 0], 100, [post(1000), post(1010), post(1020)], { solid: true });
  assert.ok(s.lamps.length === 3 && s.kit.parts.length === 0, 'lamps at once, no shapes yet'); const g = s.finish(), count = () => { let n = 0; g.traverse((o) => { for (let p = o; p; p = p.parent) if (!p.visible) return; if (o.isMesh) n += o.geometry.index.count / 3; }); return n; };
  go(s, 2000, 2); assert.equal(count(), 0); go(s, 1010, 1); assert.equal(count(), 18, 'at once after a jump'); go(s, 1950, 1); assert.equal(count(), 0);
  for (let x = 1130; x > 1090; x -= 10) go(s, x, 1); assert.equal(count(), 0, 'one at a time on the way'); go(s, 1090, 4); assert.equal(count(), 18);
});
