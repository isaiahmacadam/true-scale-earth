// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Where the ground of a model meets the mapped ground: Site.ledges closes the side of both, and tools/check-seams.mjs finds what stays open, tools/check-stubs.mjs what runs on into the open
import test from 'node:test'; import assert from 'node:assert/strict';
import { Patches } from '../src/city/patches.js'; import { FINISH, KERB, Site } from '../src/world/site.js'; import { Mesh } from '../tools/check-openings.mjs'; import { footAt, seamAt } from '../tools/check-seams.mjs'; import { strips } from '../tools/check-stubs.mjs';

// a floor of 10 by 10 m at height z in a land of height `land`
const site = (z, land) => { const T = { ground: land, level: land }, s = new Site(T); s.ground([[0, 0, z], [10, 0, z], [10, 10, z], [0, 10, z]], { c: '#888888' }); s.ledges({ c: '#777777' }); return s; };
const mesh = (s, land) => {
  const m = new Mesh(), g = s.kit.build(), a = g.attributes.position.array, ix = g.index.array; for (let k = 0; k < ix.length; k += 3) m.add([0, 1, 2].flatMap((q) => { const v = ix[k + q] * 3; return [a[v], -a[v + 2], a[v + 1]]; }));
  for (const [x0, y0, x1, y1] of [[10, -5, 11, 15], [11, -5, 20, 15]]) { const h = (x) => land(x, 0) + KERB; m.add([x0, y0, h(x0), x1, y0, h(x1), x1, y1, h(x1)]); m.add([x0, y0, h(x0), x1, y1, h(x1), x0, y1, h(x0)]); } return m;
};
const east = (m, z) => seamAt(m, 10, 5, z, 1, 0) || footAt(m, 10, 5, z, 1, 0);

test('a wall reaches the ground a little further out, where the land right beside it is read too high', () => {
  const land = (x) => x <= 10.1 ? 7 : 5.4; assert.equal(east(mesh(site(9, land), () => 5.4), 9), null);
});
test('ground beside a model that stands higher gets a side', () => { const land = () => 8.25; assert.equal(east(mesh(site(8, land), land), 8), null); });
test('the check sees an open side and a wall that stops too high', () => {
  const plate = (m, x0, x1, z) => { m.add([x0, 0, z, x1, 0, z, x1, 10, z]); m.add([x0, 0, z, x1, 10, z, x0, 10, z]); }, face = (m, z0, z1) => { m.add([10, 0, z0, 10, 10, z0, 10, 10, z1]); m.add([10, 0, z0, 10, 10, z1, 10, 0, z1]); };
  const over = new Mesh(); plate(over, 0, 10, 8); plate(over, 10, 20, 8.4); assert.equal(seamAt(over, 10, 5, 8, 1, 0).kind, 'over');
  const short = new Mesh(); plate(short, 0, 10, 8); plate(short, 10, 20, 5); face(short, 5.5, 8); assert.equal(footAt(short, 10, 5, 8, 1, 0).kind, 'foot'); face(short, 5, 5.5); assert.equal(footAt(short, 10, 5, 8, 1, 0), null);
});
test('the front of a concrete step is darker than its top, without the runs of rain', () => {
  const s = new Site({ ground: () => 0, level: () => 0 }), seen = []; const { panel } = s; s.panel = function (a, b, c, d, style, ...o) { seen.push(style); return panel.call(this, a, b, c, d, style, ...o); };
  s.steps([0, 0, 1], [4, 0, 1], [0, 2, 2], [4, 2, 2], { c: '#a0a0a0', r: .9, finish: FINISH.concrete }); assert.ok(seen.length > 3 && seen.every((q) => q.finish === undefined && q.c < '#a0a0a0')); assert.ok(s.steps([0, 0, 1], [4, 0, 1], [0, 2, 2], [4, 2, 2], null));
});

const NONE = new Float32Array(0), plate = (x0, y0, x1, y1, z) => [x0, y0, z, x1, y0, z, x1, y1, z, x0, y0, z, x1, y1, z, x0, y1, z], floorsOf = (s) => s.tiles.flatMap(([a, b, c]) => [...a, ...b, ...c]);
const facesOf = (s) => s.seen ||= (() => { const g = s.kit.build(), a = g.attributes.position.array, out = []; for (const v of g.index.array) out.push(a[v * 3], -a[v * 3 + 2], a[v * 3 + 1]); return out; })();
const sticking = (s, land) => strips([['the map', Float32Array.from(land), Float32Array.from(land), NONE], ['a model', Float32Array.from(facesOf(s)), Float32Array.from(floorsOf(s)), NONE]]);
const terrace = (end, ...how) => { const T = { ground: () => 8.25, level: () => 8.25 }, s = new Site(T), box = (x0, y0, x1, y1) => s.ground([[x0, y0, 8], [x1, y0, 8], [x1, y1, 8], [x0, y1, 8]], { c: '#888888' }); box(0, 0, 10, 10); box(10, end, 20, 10); s.ledges({ c: '#777777' }, -2, ...how); return s; };

test('the side of a higher lawn ends where the lawn ends, not with the two metres that were begun', () => {
  for (const end of [4.3, 4.9, 5.4, 5.97]) { const s = terrace(end), found = sticking(s, plate(10, -5, 20, end, 8.4)); assert.deepEqual(found.map((o) => o.y), [], `a lawn that ends at ${end}`); assert.ok(facesOf(s).some((v, k, l) => k % 3 === 2 && v > 8.39 && Math.abs(l[k - 2] - 10) < .01 && Math.abs(l[k - 1] - end) < .03), 'and it reaches that end'); }
});
test('no side rises to ground that another model lays at the same height', () => {
  const next = plate(10, -5, 20, 5.4, 8); assert.ok(sticking(terrace(5.4), next).length > 50); assert.equal(sticking(terrace(5.4, () => -Infinity), next).length, 0);
});
test('the check sees a board that stands in the open, and leaves a curb, a wall and a step alone', () => {
  const land = plate(0, 0, 10, 10, 1), up = (x, z0, z1, y0 = 3, y1 = 6) => [x, y0, z0, x, y1, z0, x, y1, z1, x, y0, z0, x, y1, z1, x, y0, z1], see = (t, ground = land) => strips([['the map', Float32Array.from([...ground, ...t]), Float32Array.from(ground), NONE]]).length;
  assert.ok(see(up(5, 1, 1.15)) > 50); assert.equal(see([...up(5, 1, 1.15), ...up(5.12, 1, 1.15), ...plate(5, 3, 5.12, 6, 1.15)]), 0);      // a curb has a top
  assert.equal(see(up(5, 1, 3)), 0); assert.equal(see(up(5, 1, 1.02)), 0); assert.equal(see(up(5, 1, 1.15), [...plate(0, 0, 5, 10, 1), ...plate(5, 0, 10, 10, 1.15)]), 0);
});
test('the ground along a line is the same as asked for point by point', () => {
  const L = new Patches(); let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, p = (x, y) => [x + rnd() * 14, y + rnd() * 14, rnd() * 3]; for (let i = 0; i < 300; i++) { const x = rnd() * 60 - 30, y = rnd() * 60 - 30; L.add(p(x, y), p(x, y), p(x, y), i % 3 === 0); }
  let n = 0; for (let i = 0; i < 400; i++) {
    const a = [rnd() * 80 - 40, rnd() * 80 - 40], b = i % 4 ? [rnd() * 80 - 40, rnd() * 80 - 40] : i % 8 ? [a[0], a[1] + 9] : [a[0] - 9, a[1]], l = L.along(...a, ...b);
    for (let k = 0; k <= 40; k++) { const t = k / 40, z = rnd() * 3; let best = null, any = null; for (const o of l) if (t >= o.from && t <= o.to) { const h = o.h + o.d * t; if (h <= z && (best === null || h > best)) best = h; if (!o.over && (any === null || h > any)) any = h; } const is = best ?? any, was = L.at(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, z, 0); if (was !== null) n++; if (is === null || was === null) assert.equal(is, was); else assert.ok(Math.abs(is - was) < 1e-6, `${is} ${was}`); }
  }
  assert.ok(n > 5000, `${n} places with ground`);
});
