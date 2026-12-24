// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Heritage Hall: light enough, no broken corner, its fronts turned to their streets, four dials that show the time, a door one can reach, and a simple shape for phones.
import test from 'node:test'; import assert from 'node:assert/strict';
import { U } from '../src/core/shared.js'; import { device } from '../src/world/small.js'; import { Site } from '../src/world/site.js'; import { whole } from '../src/world/later.js';
import * as hall from '../cities/vancouver/models/heritage-hall.js'; import * as P from '../cities/vancouver/models/parts/hall-parts.js'; import { DOOR } from '../cities/vancouver/models/parts/hall-walls.js'; import { BEDS } from '../cities/vancouver/models/parts/hall-street.js';
const GROUND = 50.4, site = () => new Site({ height: () => GROUND, level: () => GROUND - .1, ground: () => GROUND }), count = (s) => s.kit.parts.reduce((n, g) => n + (g.index ? g.index.count : g.attributes.position.count) / 3, 0);

test('the hall is light, far lighter from afar, has no broken corner, and walls all round', () => {
  const s = site(); hall.build(s); const simple = s.extra.filter((o) => o.isGroup && o.userData.settle).flatMap((o) => o.children).reduce((n, m) => n + m.geometry.index.count / 3, 0); whole(s); const all = count(s);
  assert.ok(all > 50000 && all < 160000, String(all)); assert.ok(simple > 2000 && simple < all / 8, String(simple)); for (const g of s.kit.parts) assert.ok(g.attributes.position.array.every(Number.isFinite)); assert.ok(s.walls.length >= 30, String(s.walls.length));
});
test('all walls read from left to right for someone who stands before them', () => {
  for (const f of [P.north(0), P.west(0), P.east(0), P.south(0)]) { const a = f(2, 60), b = f(6, 60), o = f(2, 60, 1), r = [b[0] - a[0], b[1] - a[1]], n = [o[0] - a[0], o[1] - a[1]]; assert.ok(Math.abs(Math.hypot(...r) - 4) < 1e-3); assert.ok(Math.abs(Math.hypot(...n) - 1) < 1e-3); assert.ok(r[0] * n[1] - r[1] * n[0] < 0, 'the street is on the wrong side'); assert.ok(Math.abs(Math.atan2(r[1], r[0]) - Math.atan2(Math.sin(f.a), Math.cos(f.a))) < 1e-6 || Math.abs(Math.abs(Math.atan2(r[1], r[0]) - Math.atan2(Math.sin(f.a), Math.cos(f.a))) - Math.PI * 2) < 1e-6, 'the hands of the clock would turn away from the wall'); }
});
test('four dials show the same time: hands on every side of the tower that turn with the hour', () => {
  const s = site(); hall.build(s); const all = s.extra.find((o) => o.isGroup && o.children.length === 8 && o.children[0].rotation.y !== o.children[2].rotation.y); assert.ok(all, 'eight hands'); const at = P.pt(P.TOWER.u, P.TOWER.v);
  for (const move of s.moving) move(.1, { x: at[0], y: at[1] + 40, z: GROUND, hour: 3 }); const turns = all.children.map((g) => g.children[0].rotation.z); for (let i = 0; i < 8; i += 2) { assert.ok(Math.abs(turns[i] + Math.PI / 2) < 1e-6, 'three o\'clock'); assert.ok(Math.abs(turns[i + 1] % (Math.PI * 2)) < 1e-6, 'full hour'); }
});
test('nothing blocks the way to the door, and the planted beds lie on both sides of it', () => {
  const v = -DOOR; for (const [, v0, , v1] of BEDS) assert.ok(v < v0 - 1.7 || v > v1 + 1.7, 'a bed lies before the door'); const s = site(); hall.build(s);
  const [x, y] = P.pt(P.BACK - 1.6, v); for (const w of s.walls) { const [a, b] = [w.a || w.slice?.(0, 2), w.b || w.slice?.(2, 4)]; if (!a || !b || !Array.isArray(a)) continue; const t = Math.max(0, Math.min(1, ((x - a[0]) * (b[0] - a[0]) + (y - a[1]) * (b[1] - a[1])) / ((b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2 || 1))); assert.ok(Math.hypot(x - a[0] - t * (b[0] - a[0]), y - a[1] - t * (b[1] - a[1])) > .6); }
});
test('a phone across the street keeps the simple shape and takes the shadow of plain blocks', () => {
  const s = site(), level = U.uLevel.value, eye = U.uEye.value.clone(); device.small = true; U.uLevel.value = 0;
  try {
    hall.build(s); const [x, y] = P.pt(-62, -1); U.uEye.value.set(x, GROUND + 1.6, -y); for (const move of s.moving) move(.1, { x, y, z: GROUND + 1.6, hour: 12 }); const made = s.extra.filter((o) => o.isGroup && o.userData.settle).flatMap((o) => o.children).filter((o) => o.isGroup); assert.equal(made.length, 0, 'no details from across the street');
    const shadow = s.extra.find((o) => o.name === 'shadow'); assert.ok(shadow.visible && shadow.castShadow && shadow.geometry.index.count / 3 < 80);
  } finally { U.uLevel.value = level; U.uEye.value.copy(eye); device.small = false; }
});
