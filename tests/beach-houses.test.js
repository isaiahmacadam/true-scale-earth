// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The houses at the beaches that are made by hand: Kits Beach, Sunset Beach, Third Beach, Second Beach and English Bay.
import test from 'node:test'; import { readFileSync } from 'node:fs'; import assert from 'node:assert/strict'; import { around } from './world.js'; import { Site } from '../src/world/site.js'; import { whole } from '../src/world/later.js';
const HOUSES = { 'second-beach-pool': 1, 'second-beach-pavilion': 3, 'english-bay-bathhouse': 1, 'kits-beach-restaurant': 1, 'sunset-beach-counter': 1, 'third-beach-counter': 1 }, side = (a, b, c) => Math.sign((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]));
const load = async (name) => { const m = await import(`../cities/vancouver/models/${name}.js`), { T } = await around(m.at, []), s = new Site(T); m.build(s); return s; };
// what stands in the way from a to b for somebody whose feet are at height z: walls stand on the ground, rails have a lower end
const inWay = (s, a, b, z) => { let n = 0; const hit = (c, d) => side(a, b, c) !== side(a, b, d) && side(c, d, a) !== side(c, d, b), { walls: w, rails: r } = s; for (let i = 0; i < w.length; i += 5) if (w[i + 4] > z + .5 && hit([w[i], w[i + 1]], [w[i + 2], w[i + 3]])) n++; for (let i = 0; i < r.length; i += 6) if (r[i + 4] > z + .5 && r[i + 5] < z + 1.5 && hit([r[i], r[i + 1]], [r[i + 2], r[i + 3]])) n++; return n; };
const frame = ([x, y], [a, b]) => (u, v) => [x + u * b + v * a, y - u * a + v * b];

test('the mapped houses that hand-made models at the beaches replace are not drawn a second time', () => {
  const marks = JSON.parse(readFileSync(new URL('../cities/vancouver/landmarks.json', import.meta.url))); for (const [name, n] of Object.entries(HOUSES)) { assert.equal(Object.values(marks).filter((m) => m.model === name).length, n, name); assert.ok(marks._models.files.includes(name), name); }
});
test('at Kits Beach one walks under the terrace up to the glass doors, but not through them', async () => {
  const s = await load('kits-beach-restaurant'), p = frame([-2388, -1145.1], [.3075, .9516]); for (const v of [2.3, 6.6, 10.9, 15.2, 19.5, 23.8]) { assert.equal(inWay(s, p(-3, v), p(2, v), 3.6), 0, `${v}`); assert.ok(inWay(s, p(2, v), p(4, v), 3.6), `${v}`); } assert.ok(inWay(s, p(-4, 32), p(2, 32), 3.6));
});
test('at Sunset Beach the patio is one step above the path, and one comes as far as the counter', async () => {
  const s = await load('sunset-beach-counter'), p = frame([-1225.4, -653], [-.54, .842]); let was = s.height(p(-4.6, 10)); for (let u = -4.6; u < 2; u += .2) { const z = s.land.at(...p(u, 10), was + .3) ?? s.height(p(u, 10)); assert.ok(z - was < .2 && z - was > -.05, `${u.toFixed(1)}: ${was} to ${z}`); assert.equal(inWay(s, p(u, 10), p(u + .2, 10), z), 0, u.toFixed(1)); was = z; } assert.ok(inWay(s, p(2, 10), p(3, 10), 3.9));
});
test('at Third Beach steps lead up to the deck, and its rail holds', async () => {
  const s = await load('third-beach-counter'), p = (u, v) => [-2523.3 + u * .649 - v * .761, 2054.5 + u * .761 + v * .649]; let was = s.height(p(6.8, -3.6)); for (let v = -3.6; v > -5.4; v -= .15) { const z = s.land.at(...p(6.8, v), was + .3) ?? s.height(p(6.8, v)); assert.ok(z - was < .25 && z - was > -.05, `${v.toFixed(1)}: ${was} to ${z}`); assert.equal(inWay(s, p(6.8, v), p(6.8, v - .15), z), 0, v.toFixed(1)); was = z; } assert.ok(Math.abs(was - 11.94) < .02);
  for (const [a, b] of [[[3, -5.2], [3, -4.6]], [[-.6, -8], [-1.2, -8]], [[3, -10.4], [3, -11]], [[7.4, -8], [8, -8]]]) assert.ok(inWay(s, p(...a), p(...b), 11.94), `${a}`); assert.ok(inWay(s, p(4, .5), p(4, 2), 11.3));
});
test('the houses at the beaches weigh little before one comes near', async () => {
  for (const name of ['kits-beach-restaurant', 'sunset-beach-counter', 'third-beach-counter']) { const s = await load(name); let n = 0; s.finish().traverse((o) => { for (const k of [...Object.values(o.geometry?.attributes || {}), o.geometry?.index]) n += k?.array.byteLength || 0; }); assert.ok(n < 4e5, `${name}: ${n}`); const all = await load(name); whole(all); all.finish().traverse((o) => { const p = o.geometry?.attributes.position; for (let i = 0; i < (p?.count || 0); i++) if (!Number.isFinite(p.getX(i) + p.getY(i) + p.getZ(i))) assert.fail(name); }); }
});
