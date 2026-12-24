// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The hotel of 1927 at 801 West Georgia Street: light enough for a phone, no broken corner, its fronts turned to their streets, windows on every storey, and nobody rides through the walls.
import test from 'node:test'; import assert from 'node:assert/strict';
import { U } from '../src/core/shared.js'; import { device } from '../src/world/small.js'; import { Site } from '../src/world/site.js'; import { whole } from '../src/world/later.js';
import * as hotel from '../cities/vancouver/models/hotel-1927.js'; import * as P from '../cities/vancouver/models/parts/georgia-parts.js';
const GROUND = 29.5, site = () => new Site({ height: () => GROUND, level: () => GROUND - .1, ground: () => GROUND }), count = (s) => s.kit.parts.reduce((n, g) => n + (g.index ? g.index.count : g.attributes.position.count) / 3, 0);

test('the hotel is light, far lighter from afar, has no broken corner, walls all round and lamps above the ground', () => {
  const s = site(); hotel.build(s); const far = count(s); whole(s); const all = count(s); assert.ok(all > 60000 && all < 160000, String(all)); assert.ok(far < all / 6, String(far)); for (const g of s.kit.parts) assert.ok(g.attributes.position.array.every(Number.isFinite));
  assert.ok(s.walls.length >= 6 * 5, String(s.walls.length)); for (const l of s.lamps) assert.ok(l.z > GROUND && l.h > .5, JSON.stringify(l));
  for (const m of s.extra) for (const a of Object.values(m.geometry?.attributes || {})) assert.ok(a.array.every(Number.isFinite));
});
test('both fronts read from left to right for someone who stands before them, and meet at the corner', () => {
  for (const f of [P.georgia, P.howe]) { const a = f(2, 40), b = f(6, 40), o = f(2, 40, 1), r = [b[0] - a[0], b[1] - a[1]], n = [o[0] - a[0], o[1] - a[1]]; assert.ok(Math.abs(Math.hypot(...r) - 4) < 1e-3); assert.ok(Math.abs(Math.hypot(...n) - 1) < 1e-3); assert.ok(r[0] * n[1] - r[1] * n[0] < 0, 'the street is on the wrong side'); }
  const [a, b] = [P.georgia(P.W, 40), P.howe(0, 40)]; assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1]) < 1e-6);
});
test('ten columns of windows look at Georgia Street and twelve at Howe Street, evenly spaced, none cut by a corner', () => {
  assert.equal(P.COLS.georgia.length, 10); assert.equal(P.COLS.howe.length, 12); assert.equal(P.ROWS.length, 8);
  for (const [k, l] of [['georgia', P.W], ['howe', P.H]]) { const c = P.COLS[k]; assert.ok(c[0] - P.WIDE > 1 && c.at(-1) + P.WIDE < l - 1); c.slice(1).forEach((m, i) => assert.ok(m - c[i] > 3.2 && m - c[i] < 3.7, `${k} ${i}`)); }
});
test('a phone keeps the simple storeys even right in front of the hotel, gets the street level there, and throws the shadow of plain blocks', () => {
  const s = site(), level = U.uLevel.value, eye = U.uEye.value.clone(); device.small = true; U.uLevel.value = 0;
  try {
    hotel.build(s); const [x, y] = P.georgia(18, 0, 9), triangles = (o) => { let n = 0; o.traverse((m) => { if (m.isMesh && m.parent !== o) n += m.geometry.index.count / 3; }); return n; }; U.uEye.value.set(x, GROUND + 1.6, -y); for (const move of s.moving) move(.1, { x, y, z: GROUND + 1.6 });
    const [storeys, street] = s.extra.filter((o) => o.isGroup && o.userData.settle); assert.equal(triangles(storeys), 0, 'no detailed storeys on a phone'); assert.ok(triangles(street) > 2000 && triangles(street) < 9000, String(triangles(street))); street.traverse((m) => assert.ok(!m.isMesh || !m.castShadow, 'the details cast no shadow'));
    const shadow = s.extra.find((o) => o.name === 'shadow'); assert.ok(shadow.visible && shadow.castShadow && shadow.geometry.index.count / 3 < 60);
    U.uLevel.value = 2; for (const move of s.moving) move(.1, { x, y, z: GROUND + 1.6 }); assert.equal(shadow.visible, false, 'larger screens have the real shadow');
  } finally { U.uLevel.value = level; U.uEye.value.copy(eye); device.small = false; }
});
