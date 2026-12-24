// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Seaforth Armoury: light enough, no broken corner, walls turned to their streets, round towers whose windows are open, a free way to the doors, and a simple shape for phones.
import test from 'node:test'; import assert from 'node:assert/strict';
import { U } from '../src/core/shared.js'; import { Front } from '../src/world/front.js'; import { device } from '../src/world/small.js'; import { Site } from '../src/world/site.js'; import { whole } from '../src/world/later.js';
import * as armoury from '../cities/vancouver/models/seaforth-armoury.js'; import * as P from '../cities/vancouver/models/parts/seaforth-parts.js'; import { HEDGES, MIDDLE, WALL } from '../cities/vancouver/models/parts/seaforth-street.js';
const GROUND = 9.9, site = () => new Site({ height: () => GROUND, level: () => GROUND - .15, ground: () => GROUND }), count = (s) => s.kit.parts.reduce((n, g) => n + (g.index ? g.index.count : g.attributes.position.count) / 3, 0), groups = (s) => s.extra.filter((o) => o.isGroup && o.userData.settle).flatMap((o) => o.children);

test('the armoury is light, far lighter from afar, has no broken corner, and walls all round', () => {
  const s = site(); armoury.build(s); const simple = groups(s).reduce((n, m) => n + m.geometry.index.count / 3, 0); whole(s); const all = count(s);
  assert.ok(all > 20000 && all < 90000, String(all)); assert.ok(simple > 2000 && simple < all / 4, String(simple)); for (const g of s.kit.parts) assert.ok(g.attributes.position.array.every(Number.isFinite)); assert.ok(s.walls.length >= 60, String(s.walls.length));
});
test('all walls read from left to right for someone who stands before them', () => {
  for (const f of [P.north(0), P.west(0), P.east(0), P.south(0)]) { const a = f(2, 12), b = f(6, 12), o = f(2, 12, 1), r = [b[0] - a[0], b[1] - a[1]], n = [o[0] - a[0], o[1] - a[1]]; assert.ok(Math.abs(Math.hypot(...r) - 4) < 1e-3); assert.ok(Math.abs(Math.hypot(...n) - 1) < 1e-3); assert.ok(r[0] * n[1] - r[1] * n[0] < 0, 'the street is on the wrong side'); }
});
test('a stepped gable climbs to its round top and comes down again', () => {
  const l = P.stair(0, 27.51, 11, 11), top = Math.max(...l.map((p) => p[1])); assert.ok(Math.abs(top - 28.99) < .01); assert.ok(Math.abs(l[0][0] + P.reach(11)) < 1e-6 && Math.abs(l.at(-1)[0] - P.reach(11)) < 1e-6); assert.ok(Math.abs(l[0][1] - (27.51 - P.drop(11))) < 1e-6);
  for (let i = 1; i < l.length; i++) { assert.ok(l[i][0] >= l[i - 1][0] - 1e-9, 'it runs from left to right'); if (l[i][0] < -.01) assert.ok(l[i][1] >= l[i - 1][1] - 1e-9); }
});
test('a round wall looks outwards everywhere and leaves its windows open', () => {
  const s = site(), F = new Front(s), r = 2, hole = [1, 1.3, 12, 13]; P.turned(F, [0, 0], [[r, 10], [r, 15]], P.white, { holes: [hole] }); const g = s.kit.parts.at(-1), p = g.attributes.position.array, c = P.pt(0, 0), at = (i) => [p[i * 3] - c[0], -p[i * 3 + 2] - c[1], p[i * 3 + 1]]; let area = 0;
  for (let i = 0; i < g.index.count; i += 3) {
    const [a, b, d] = [0, 1, 2].map((k) => at(g.index.array[i + k])), u = b.map((v, k) => v - a[k]), v = d.map((w, k) => w - a[k]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], m = [0, 1, 2].map((k) => (a[k] + b[k] + d[k]) / 3);
    assert.ok(n[0] * m[0] + n[1] * m[1] > 0, 'a face looks inwards'); area += Math.hypot(...n) / 2; const t = Math.atan2(m[1], m[0]) + 1.32 * Math.PI / 180; assert.ok(!(t > hole[0] + .01 && t < hole[1] - .01 && m[2] > hole[2] + .01 && m[2] < hole[3] - .01), 'something stands in the window');
  }
  assert.ok(Math.abs(area - (2 * Math.PI * r * 5 - r * .3)) < .3, String(area));
});
test('nothing blocks the way under the arch, and the hedges stand beside it', () => {
  for (const [, v0, , v1] of HEDGES) assert.ok(v1 < MIDDLE - 3 || v0 > MIDDLE + 3, 'a hedge stands before the entrance'); const s = site(); armoury.build(s);
  for (const u of [-3, -1, 0, 1.5]) { const [x, y] = P.pt(WALL + u, MIDDLE); for (let i = 0; i < s.walls.length; i += 5) { const [ax, ay, bx, by] = s.walls.slice(i, i + 4), l = (bx - ax) ** 2 + (by - ay) ** 2 || 1, t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / l)); assert.ok(Math.hypot(x - ax - t * (bx - ax), y - ay - t * (by - ay)) > 1, `something stands ${u} metres from the arch`); } }
});
test('a phone further away keeps the simple shape and takes the shadow of plain blocks', () => {
  const s = site(), level = U.uLevel.value, eye = U.uEye.value.clone(); device.small = true; U.uLevel.value = 0;
  try {
    armoury.build(s); const [x, y] = P.pt(-130, 10); U.uEye.value.set(x, GROUND + 1.6, -y); for (const move of s.moving) move(.1, { x, y, z: GROUND + 1.6, hour: 12 }); assert.equal(groups(s).filter((o) => o.isGroup).length, 0, 'no details from there');
    const shadow = s.extra.find((o) => o.name === 'shadow'); assert.ok(shadow.visible && shadow.castShadow && shadow.geometry.index.count / 3 < 120);
  } finally { U.uLevel.value = level; U.uEye.value.copy(eye); device.small = false; }
});
