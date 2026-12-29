// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The court with the piano under the tower with two scoops: one walks and rides in from Alberni Street, stands on what is drawn, and stops at the piano.
import test from 'node:test'; import assert from 'node:assert/strict'; import * as THREE from 'three'; import { around } from './world.js';
import { Rider } from '../src/play/rider.js'; import { Head } from '../src/play/camera.js'; import { VEHICLES } from '../src/play/vehicles.js'; import { Site } from '../src/world/site.js'; import { whole } from '../src/world/later.js'; import { inside } from '../src/city/terrain.js'; import { build } from '../cities/vancouver/models/scooped-tower.js';

const { T, city } = await around({ x: -721, y: 575 }, ['scooped-tower'], 10); city.near = () => [...city.tiles.values()];
const at = (a, b) => [-743.6 - .7057 * a + .7114 * b, 601.6 - .7085 * a - .7028 * b], local = (x, y) => { const u = x + 743.6, v = y - 601.6, d = .7057 * .7028 + .7085 * .7114; return [(-u * .7028 - v * .7114) / d, (u * .7085 - v * .7057) / d]; }, STONE = 14.018, PIANO = [[2, 33.45], [3.5, 33.45], [3.5, 34.6], [2.95, 35.3], [2.4, 35.55], [2, 35.4]].map((p) => at(...p));
const site = new Site(T); build(site); whole(site);
const faces = site.kit.parts.flatMap((g) => { const p = g.attributes.position, x = g.index, out = []; for (let i = 0; i < x.count; i += 3) { const t = [0, 1, 2].map((j) => { const v = x.getX(i + j); return [p.getX(v), -p.getZ(v), p.getY(v)]; }), q = local(t[0][0], t[0][1]); if (q[0] > -6 && q[0] < 9 && q[1] > 22 && q[1] < 40 && t.every((v) => v[2] < STONE + .2) && g.attributes.color.getX(x.getX(i)) > .05) out.push(t); } return out; });
// the highest face of stone or moss, not the dark mat at the door, that is drawn at a point
const height = (list, x, y) => { let top = -Infinity; for (const [a, b, c] of list) { const w = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]); if (Math.abs(w) < 1e-6) continue; const u = ((x - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (y - a[1])) / w, v = ((b[0] - a[0]) * (y - a[1]) - (x - a[0]) * (b[1] - a[1])) / w; if (u >= 0 && v >= 0 && u + v <= 1) top = Math.max(top, a[2] + u * (b[2] - a[2]) + v * (c[2] - a[2])); } return top; };
const drawn = (x, y) => height(faces, x, y);
const rider = (on, [a, b], z) => { const r = new Rider(city, T); if (on === 'foot') r.walk = true; else r.spec = VEHICLES[on]; r.place(...at(a, b), null, z); return r; };
// goes through the places of a list; returns the heights under it on the way
const go = (r, way, each) => { for (const [i, p] of way.entries()) { const [x, y] = at(...p); let n = 0; while (Math.hypot(x - r.x, y - r.y) > .4) { if (n++ > 3000) assert.fail(`place ${i} is never reached, stuck at ${local(r.x, r.y).map((v) => v.toFixed(2))}, height ${r.z.toFixed(2)}`); r.a = Math.atan2(y - r.y, x - r.x); r.update(1 / 60, { go: r.walk ? 1 : .5, turn: 0 }); each?.(r); } } };

test('from Alberni Street one walks and rides into the court where the step is low, and out again', () => {
  for (const b of [33.5, 34.5, 35.4]) for (const on of ['foot', 'bike', 'scooter']) { const r = rider(on, [-4, b]); go(r, [[.9, b]]); for (let i = 0; i < 30; i++) r.update(1 / 60, { go: 0, turn: 0 }); assert.ok(r.z > STONE - .06, `${on} at ${b}: ends at ${r.z.toFixed(2)}`); for (let i = 0; i < 300; i++) r.update(1 / 60, { go: -1, turn: 0 }); assert.ok(local(r.x, r.y)[0] < -3, `${on} at ${b}: backs out only to ${local(r.x, r.y)[0].toFixed(2)}`); }
});
test('with half throttle a bike and a scooter climb the grass in front of the court, also close to the tower', () => {
  for (const [from, to] of [[[-.8, 23], [-.8, 33]], [[-.5, 23], [-.5, 33]], [[-.35, 22.8], [-.35, 33]], [[-.35, 24], [-.35, 33]], [[0, 22.8], [-.35, 33]], [[-.35, 24.4], [-1, 34]], [[-.6, 26.5], [-1, 34]]]) for (const on of ['bike', 'scooter']) { let n = 0; go(rider(on, from), [to], () => { n++; }); assert.ok(n < 900, `${on} from ${from} to ${to}: ${(n / 60).toFixed(0)} s`); }
});
test('the feet stand on the stone and the moss that are drawn', () => {
  let n = 0; for (let a = -1.507; a < 5; a += .17) for (let b = 24.6; b < 35.6; b += .13) { const p = at(a, b), top = drawn(...p); if (a > Math.max(-.1, (b - 26.4) / 2) || top < 12) continue; const land = T.level(...p) + .15; if (land > top) continue; n++; assert.ok(Math.abs(T.surface(...p, top + .3) - top) < .005, `at ${a.toFixed(2)}, ${b.toFixed(2)}: ${T.surface(...p, top + .3).toFixed(3)} where ${top.toFixed(3)} is drawn`); } assert.ok(n > 700, `${n} places`);
  const r = rider('foot', [-4, 35.4]); go(r, [[1, 35.4], [1.2, 33], [2.1, 31.1]], (q) => { const top = drawn(q.x, q.y); if (top > T.level(q.x, q.y) + .2) assert.ok(q.z > top - .19 && q.z < top + .19, `${q.z} beside ${top}`); }); assert.ok(Math.abs(r.z - STONE) < .19);
});
test('at the open side one stays below from outside, and comes down safely from above', () => {
  const r = rider('foot', [4, 38]); for (let i = 0; i < 240; i++) { r.a = Math.atan2(...[...at(4, 34)].map((v, k) => v - [r.x, r.y][k]).reverse()); r.update(1 / 60, { go: 1, turn: 0 }); } assert.ok(local(r.x, r.y)[1] > 35.6 && r.z < 13.7, `${local(r.x, r.y)}, ${r.z}`);
  const q = rider('foot', [4.1, 35], STONE); assert.ok(Math.abs(q.z - STONE) < .01); go(q, [[4.1, 38]]); assert.ok(q.z < STONE - .1);
});
test('the camera never gets into the piano or its stool', () => {
  for (const motion of ['off', 'gentle']) for (const [from, to] of [[[-1, 33.9], [6, 33.9]], [[-1, 34.6], [6, 34.6]], [[2.1, 31], [2.8, 36]], [[4.2, 35], [0, 34]], [[2.75, 35], [2.75, 30]].reverse().map((p, i) => i ? p : [2.2, 31.5])]) {
    globalThis.matchMedia = () => ({ matches: motion === 'off' }); const r = rider('foot', from, STONE + .2), C = new THREE.PerspectiveCamera(), h = new Head(C); [r.a] = [Math.atan2(at(...to)[1] - r.y, at(...to)[0] - r.x)];
    for (let i = 0; i < 360; i++) { r.update(1 / 60, { go: 1, turn: 0 }); h.update(1 / 60, r, { base: 60 }); const p = [C.position.x, -C.position.z]; assert.ok(!inside(PIANO, ...p) && !inside(PIANO, r.x, r.y), `${from}: inside at ${local(...p).map((v) => v.toFixed(2))}, eye ${C.position.y.toFixed(2)}`); }
  }
});
test('nobody gets caught at the piano or stands in the air above it: riding in, hopping, holding the jump, and backing out', () => {
  const STOOL = [[2.35, 32.75], [3.15, 32.75], [3.15, 33.1], [2.35, 33.1]].map((p) => at(...p));
  for (const on of ['bike', 'scooter', 'foot']) for (const [from, to, go, hop, hold] of [[[-3, 32.95], [4, 32.95], 1], [[-3, 33.05], [4, 33.05], 1], [[-2.84, 30.03], [2.4, 32.8], .4], [[1, 28.6], [2.75, 33.6], 1], [[-3, 34.8], [4, 34.6], .4], [[.7, 29.7], [2.75, 32.95], 1, 20], [[1.5, 29.7], [2.4, 33.05], 1, 20], [[-3, 32.95], [4, 32.95], 1, 88, true], [[.7, 32.95], [4, 32.95], 1, 80, true], [[.7, 33.56], [4, 33.56], 1, 40, true], [[2.9, 37], [2.6, 34], 1, 30, true]]) {
    const r = rider(on, from, from[1] < 36 ? STONE + .2 : undefined), [x, y] = at(...to), name = `${on} from ${from} to ${to}${hop ? hold ? ', holding the jump' : ', hopping' : ''}`; r.a = Math.atan2(y - r.y, x - r.x);
    const ride = (go, n, hop) => { for (let i = 0; i < n; i++) { if (hop && i >= hop && (i - hop) % 45 === 0) r.jump(); r.update(1 / 60, { go, turn: 0, hop: !!(hold && hop && i >= hop) }); for (const k of on === 'foot' ? [0] : [.62, 0, -.3]) { const p = [r.x + Math.cos(r.a) * k, r.y + Math.sin(r.a) * k]; assert.ok(!inside(STOOL, ...p) && !inside(PIANO, ...p), `${name}: inside at ${local(...p).map((v) => v.toFixed(2))}, height ${(r.z - STONE).toFixed(2)}`); } } };
    ride(go, 240, hop); const end = [r.x, r.y]; ride(-1, 240); assert.ok(Math.hypot(r.x - end[0], r.y - end[1]) > 1.5, `${name}: caught at ${local(r.x, r.y).map((v) => v.toFixed(2))}`);
  }
});
test('the stone lies clear of the ground that is drawn, so its edge is a line', () => {
  const ground = [...city.tiles.values()].flatMap((t) => { const { pos, idx } = t.ground, out = []; for (let i = 0; i < idx.length; i += 3) { const q = [0, 1, 2].map((j) => { const v = idx[i + j] * 3; return [pos[v] + t.x, t.y - pos[v + 2], pos[v + 1]]; }), p = local(...q[0]); if (p[0] > -20 && p[0] < 20 && p[1] > 10 && p[1] < 50) out.push(q); } return out; });
  let n = 0; for (let a = .45; a < 6; a += .11) for (let b = 24.35; b < 35.5; b += .11) { const p = at(a, b), z = drawn(...p); if (z < 12) continue; const h = height(ground, ...p); assert.ok(z - h > .01 && h > 12, `${(z - h).toFixed(3)} m over the ground at ${a.toFixed(2)}, ${b.toFixed(2)}`); n++; } assert.ok(n > 1500, `${n} places`);
});
