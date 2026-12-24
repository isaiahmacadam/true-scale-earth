// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The restaurants in town that are made by hand: on the plaza beside Bentall 5, on Broadway at Ash Street and at Granville Street, in
// Yaletown. The one at English Bay is in beach-houses.test.js.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs'; import { around } from './world.js'; import { Site } from '../src/world/site.js'; import { whole } from '../src/world/later.js';
const json = (f) => JSON.parse(readFileSync(new URL(`../cities/vancouver/${f}.json`, import.meta.url))), side = (a, b, c) => Math.sign((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]));
// corner and direction of each house as in its model, and the shops of the City's list that it draws itself
const HOUSES = {
  'bentall-restaurant': { o: [145.1, 94.3], e: [.88, .475], shops: [['Burrard Street', 588]] }, 'ash-street-restaurant': { o: [261.7, -2356.4], e: [.99966, -.026], shops: [['West Broadway', 575], ['West Broadway', 561]] },
  'yaletown-warehouse-restaurant': { o: [-126.2, -1063.4], e: [.709, .705], shops: [['Davie Street', 357], ['Homer Street', 1198]] }, 'broadway-podium-restaurant': { o: [-1363.1, -2347.4], e: [.99967, -.0257], shops: [['West Broadway', 1530], ['West Broadway', 1518], ['Granville Street', 2505], ['Granville Street', 2555]] },
};
const made = {}; const load = async (name) => { if (made[name]) return made[name]; const m = await import(`../cities/vancouver/models/${name}.js`), { T } = await around(m.at, []), s = new Site(T), { o, e } = HOUSES[name]; m.build(s); return made[name] = { s, p: (u, v) => [o[0] + u * e[0] - v * e[1], o[1] + u * e[1] + v * e[0]] }; };
const inWay = (s, a, b, z) => { let n = 0; const hit = (c, d) => side(a, b, c) !== side(a, b, d) && side(c, d, a) !== side(c, d, b), { walls: w, rails: r } = s; for (let i = 0; i < w.length; i += 5) if (w[i + 4] > z + .5 && hit([w[i], w[i + 1]], [w[i + 2], w[i + 3]])) n++; for (let i = 0; i < r.length; i += 6) if (r[i + 4] > z + .5 && r[i + 5] < z + 1.5 && hit([r[i], r[i + 1]], [r[i + 2], r[i + 3]])) n++; return n; };

test('the mapped houses are not drawn a second time, and no shop front of the map carries a name that the model has', () => {
  const marks = json('landmarks'), shops = json('shops'); for (const [name, { shops: own }] of Object.entries(HOUSES)) { assert.equal(Object.values(marks).filter((m) => m.model === name).length, 1, name); assert.ok(marks._models.files.includes(name), name); for (const [street, no] of own) assert.ok(!shops.some((s) => s.at.some((a) => a[0] === street && a[1] === no)), `${street} ${no}`); }
});
// free: ways one can take, shut: what holds; places [along, out] in the frame of the model, height of the feet
const WAYS = {
  'bentall-restaurant': { z: 22.1, free: [[[2, 9], [42, 9]], [[10, 8], [10, .4]]], shut: [[[10, .6], [10, -2]], [[20, 6], [20, 2]], [[24, 2], [24, -2]], [[33, -3], [33, -16]]] },
  'ash-street-restaurant': { z: 25.4, free: [[[-3, -3], [30, -3]], [[-1.6, 1], [-1.6, 18]], [[13.8, -2], [13.8, .4]]], shut: [[[2, -1], [2, 1]], [[7, -1.5], [7, 1]], [[20, -1.5], [20, 1]], [[-1, 8], [1, 8]], [[27, -1], [27, 1]], [[17, 2], [17, 4]]] },
  'yaletown-warehouse-restaurant': { z: 11.5, free: [[[22.2, -8.5], [22.2, -.6]], [[-1.6, 1], [-1.6, 34]]], shut: [[[10, -8], [10, -6]], [[22, -4], [20, -4]], [[-1, -4], [2, -4]], [[-1, 7], [1, 7]], [[10, -1], [10, 1]]] },
  'broadway-podium-restaurant': { z: 41, free: [[[-2, 3.6], [62, 3.6]], [[19, 3], [19, -3]]], shut: [[[5, 3], [5, 1]], [[23, 3], [23, 1]], [[19, -2.6], [19, -4]], [[45, -2.6], [45, -4]]] },
};
test('one gets along the sidewalk and up to the doors, while railings, tables and walls hold', async () => {
  for (const [name, { z, free, shut }] of Object.entries(WAYS)) { const { s, p } = await load(name); for (const [a, b] of free) assert.equal(inWay(s, p(...a), p(...b), z), 0, `${name}: ${a} to ${b}`); for (const [a, b] of shut) assert.ok(inWay(s, p(...a), p(...b), z), `${name}: ${a} to ${b}`); }
});
test('they weigh little before one comes near', async () => {
  for (const name of Object.keys(HOUSES)) for (const [near, most] of [[false, 15000], [true, 30000]]) { const m = await import(`../cities/vancouver/models/${name}.js`), { T } = await around(m.at, []), s = new Site(T); m.build(s); if (near) whole(s); let n = 0, calls = 0; s.finish().traverse((o) => { if (!o.isMesh) return; calls++; const g = o.geometry; n += (g.index?.count ?? g.attributes.position.count) / 3; for (const v of g.attributes.position.array) if (!Number.isFinite(v)) assert.fail(name); }); assert.ok(n < most, `${name}: ${n}`); assert.ok(calls <= 4, `${name}: ${calls}`); }
});
