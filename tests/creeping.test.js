// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// A seaplane that creeps over the ground stays outside every house, whichever side of it comes near: a low garage once ended up
// between its nose and its tail. And on the water far outside the city its floats find no sea bed.
import test from 'node:test'; import assert from 'node:assert/strict'; import { plane, fly, block, SHORE } from './bay.js';
block(-1500, -1100, -1494, -1094, 3); block(-1460, -1100, -1458, -1098, 3); block(-1520, -1140, -1420, -1134, 9);      // garages of 6 and 2 m, and a long house
const parts = [[0, 0, 1.1], [2, 0, 1.1], [-2, 0, 1.1], [-4, 0, 2], [3.2, 1.42, .5], [3.2, -1.42, .5], [0, 1.42, .5], [0, -1.42, .5], [-3.2, 1.42, .5], [-3.2, -1.42, .5]];

test('creeping past, against and round houses for hours, no part of it gets into one', () => {
  let seed = 3, met = 0, far = 0; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let k = 0; k < 60; k++) {
    let r; do { r = plane(-1530 + rnd() * 120, -1130 + rnd() * 50, rnd() * 6.28); } while ([-9, -6, -3, 0, 3, 6, 9].some((p) => [-9, -6, -3, 0, 3, 6, 9].some((o) => r.sky.up(r.x + p, r.y + o) > 0))); Object.assign(r.fl, { ground: true, up: false }); r.z = r.t.surface(r.x, r.y, 6) + .42; const at = [r.x, r.y]; let keys = {}, next = 0;
    fly(r, 60, (t) => { if (t >= next) { next = t + 1 + rnd() * 6; keys = { go: rnd() < .4 ? -1 : 1, turn: [-1, 0, 1][rnd() * 3 | 0], fast: rnd() < .2 }; } return keys; }, () => {
      const c = Math.cos(r.a), s = Math.sin(r.a); for (const [p, o, b] of parts) { const x = r.x + c * p + s * o, y = r.y + s * p - c * o; assert.ok(!(r.sky.hard(x, y) && r.sky.top(x, y) > r.z + b + .5), `run ${k}: ${p}, ${o} is in a house at ${x.toFixed(1)}, ${y.toFixed(1)}`); if (r.sky.up(r.x + c * (p + 1) + s * o * 3, r.y + s * (p + 1) - c * o * 3) > 0) met++; } });
    far += Math.hypot(r.x - at[0], r.y - at[1]);
  } assert.ok(met > 500, `came close to houses ${met} times`); assert.ok(far / 60 > 12, `and still got ${(far / 60).toFixed(0)} m on`);
});
test('backwards against a house it stops, and forwards it gets away again', () => { const r = plane(-1470, -1126, Math.PI / 2); Object.assign(r.fl, { ground: true, up: false }); r.z = 5.42; fly(r, 20, { go: -1 }); assert.ok(r.y > -1134 + 3, `${r.y}`); const y = r.y; fly(r, 20, { go: 1 }); assert.ok(r.y > y + 8, `${r.y - y} m`); });
test('far outside the city, open water is nothing but water', () => { const r = plane(2600, 0, 0); r.sky.sea = .35; r.sky.farGround = () => 0; r.z = .8; assert.equal(r.sky.water(r.x, r.y), .35); r.v = 20; fly(r, 25, { go: 1, turn: .2 }, () => { r.x = Math.max(r.x, 2300); }); assert.equal(r.fl.hits, 0); });
