// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The walk from Granville Street over West Cordova Street: cars fit below it, people can stand wherever they get in below, every way on it is without
// a gap or a high step, and nothing stands in front of the doors it leads to.
import test from 'node:test'; import assert from 'node:assert/strict';
import { Site } from '../src/world/site.js'; import { whole } from '../src/world/later.js';
import * as walk from '../cities/vancouver/models/granville-walk.js'; import * as cordova from '../cities/vancouver/models/sinclair-cordova.js'; import { GRANVILLE } from '../cities/vancouver/models/sinclair-court.js';

// the sidewalk beside the walk as the laser scan has it, and the roadway of West Cordova Street
const SIDEWALK = [[-7, 18.9], [0, 18.35], [9, 17.69], [18, 17], [27, 16.31], [36, 15.65], [45, 14.98], [54, 14.31], [63, 13.63], [70, 13.18], [120, 13.18]], ROAD = 13.24;
const { P } = walk, along = (x, y) => (x - 527) * .70153 + (y - 100) * .71264, level = (x, y) => { const u = along(x, y), i = Math.max(1, SIDEWALK.findIndex(([a]) => a > u)), [a, b] = [SIDEWALK[i - 1], SIDEWALK[i]]; return a[1] + (b[1] - a[1]) * (u - a[0]) / (b[0] - a[0]) - .15; };
const made = (m) => { const s = new Site({ height: level, level, ground: level }); m.build(s); whole(s); return s; }, S = made(walk), tri = (s) => ['kit', 'glass', 'thin', 'lace'].flatMap((k) => s[k].parts.flatMap((g) => { const p = g.attributes.position.array, at = (i) => [p[i * 3], -p[i * 3 + 2], p[i * 3 + 1]], ix = g.index?.array ?? Array.from({ length: p.length / 3 }, (_, i) => i), out = []; for (let i = 0; i < ix.length; i += 3) out.push([at(ix[i]), at(ix[i + 1]), at(ix[i + 2])]); return out; }));
const T = tri(S), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], minus = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
// how far a look from p in direction d goes
const look = (list, p, d, far = 40) => { let best = far; for (const [a, b, c] of list) { const e = minus(b, a), f = minus(c, a), h = cross(d, f), k = dot(e, h); if (Math.abs(k) < 1e-9) continue; const s = minus(p, a), u = dot(s, h) / k; if (u < 0 || u > 1) continue; const q = cross(s, e), v = dot(d, q) / k; if (v < 0 || u + v > 1) continue; const t = dot(f, q) / k; if (t > 1e-4 && t < best) best = t; } return best; }, UP = [0, 0, 1];
const land = (u, v, z) => S.land.at(...P(u, v).slice(0, 2), z, .6);

test('the bridge leaves 4.2 m over both roadways', () => {
  for (const [a, b] of [[72, 80.5], [85, 96]]) for (let u = a; u <= b; u += .5) for (let v = -2.8; v <= 3.8; v += .3) { const free = look(T, P(u, v, ROAD + .01), UP); assert.ok(free > 4.2, `${free.toFixed(2)} m at ${u}, ${v.toFixed(1)}`); }
});
test('below the walk there is room to stand, and where there is not nobody gets in', () => {
  let n = 0; for (let u = 28; u < 70; u += .45) for (let v = -2.6; v < 2.4; v += .4) { const z = land(u, v, 17); if (z === null || Math.abs((u - 32.8) % 7.3) < .45 && Math.abs(v + .4) < .5) continue; const free = look(T, P(u, v, z + .05), UP) + .05; n++; assert.ok(free > 2.1, `${free.toFixed(2)} m at ${u.toFixed(1)}, ${v.toFixed(1)}`); }
  assert.ok(n > 500, `${n} places`);
  const shut = []; for (let i = 0; i < S.rails.length; i += 6) { const [x0, y0, x1, y1, top, low] = S.rails.slice(i, i + 6), a = along(x0, y0), b = along(x1, y1); if (low < 16.3 && top > 18) shut.push([a, b]); } assert.ok(shut.some(([a, b]) => a < 22.5 && b > 27.5), 'the low part is open');
});
test('every way over the walk goes on without a gap or a high step', () => {
  const ways = { 'to the square': [[-3, 0], [100.4, 0]], 'to the lower doors': [[20, 4], [32, 4], [32, 10.8]], 'to the upper doors': [[31.3, 1], [31.3, 10.8]] };
  for (const [name, line] of Object.entries(ways)) { let z = land(...line[0], 19.4), last = z; assert.ok(z !== null, name); if (name.includes('lower')) z = last = 19.13; for (let i = 1; i < line.length; i++) { const [a, b] = [line[i - 1], line[i]], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / .2); for (let k = 0; k <= n; k++) { const u = a[0] + (b[0] - a[0]) * k / n, v = a[1] + (b[1] - a[1]) * k / n; z = land(u, v, last + .1); assert.ok(z !== null && Math.abs(z - last) < .22, `${name}: from ${last?.toFixed(2)} to ${z?.toFixed(2)} at ${u.toFixed(1)}, ${v.toFixed(1)}`); last = z; } } }
  assert.ok(Math.abs(land(32, 10.8, 15.5) - 15.36) < .05 && Math.abs(land(31.3, 10.8, 20) - 19.98) < .05, 'both landings are as high as the floors behind the doors');
});
// The ground of the model: all below the first flight and landing, then up to a line from there to the corner of the mapped path, 5.8 m from the foot. Beside that line lies the lawn of the map, and past 5.7 m its path lies on the model's ground
test('below the stair beside the bridge one gets as far as there is room to stand, and its plate and the ground are closed', () => {
  const at = (d, t) => [600.3 - 2.2 * t + .70153 * d, 165.9 + 2.2 * t + .71264 * d], ground = (x, y) => S.land.at(x, y, 13.3, 0) ?? level(x, y) + .15, DOWN = [0, 0, -1]; let last = 13.14;
  for (let d = .1; d < 13.4; d += .1) { const z = S.land.at(...at(d, .5), last + .1, .6); assert.ok(z !== null && Math.abs(z - last) < .2, `from ${last.toFixed(2)} to ${z?.toFixed(2)} at ${d.toFixed(1)}`); last = z; }
  for (let d = .8; d < 13.3; d += .25) for (const t of [.05, .35, .65, .95]) { const p = at(d, t), z = ground(...p), free = look(T, [...p, z + .04], UP) + .04; const plate = S.land.at(...p) - .3 - z; if (plate > .05) assert.ok(Math.abs(free - plate) < .02, `no underside at ${d}, ${t}: ${free.toFixed(2)} m, not ${plate.toFixed(2)}`); if (d > 5.3) assert.ok(free > 2.1, `${free.toFixed(2)} m at ${d}, ${t}`); if (d < 3.4 || d < 5.7 && (d - 3.45) / 2.33 < t * 3.11 / .9 - .02 || d < 6.9 && (d - 3.45) / 3.5 < t - .02) assert.ok(look(T, [...p, z + .04], DOWN) < .05, `no ground at ${d}, ${t}`); }
  for (let d = .1; d < 13.3; d += .3) for (const t of [-.02, 1.02]) { const top = S.land.at(...at(d, t < 0 ? .01 : .99)), p = at(d, t); assert.ok(Math.abs(look(T, [...p, top + .6], DOWN) - .32) < .05, `no kerb at ${d.toFixed(1)}`); }
  // whoever stands below on 13.18 m is stopped where less than 1.9 m are left, and nowhere with more than 2.6 m: a rail stops those who have less than 1.6 m below it. From 1.3 m on the wall of the square closes the other side
  const stops = ([px, py], [qx, qy], z = 13.18) => { for (let i = 0; i < S.rails.length; i += 6) { const [ax, ay, bx, by, top, low] = S.rails.slice(i, i + 6), side = (x, y, u, v, m, w) => (u - x) * (w - y) - (v - y) * (m - x); if (top > z + .35 && low < z + 1.6 && side(ax, ay, bx, by, px, py) * side(ax, ay, bx, by, qx, qy) < 0 && side(px, py, qx, qy, ax, ay) * side(px, py, qx, qy, bx, by) < 0) return true; } return false; };
  for (let d = .1; d < 13.3; d += .2) { const free = S.land.at(...at(d, .5)) - .3 - 13.18; for (const [a, b] of d < 1.3 ? [[-.5, .5], [.5, 1.5]] : [[-.5, .5]]) { const shut = stops(at(d, a), at(d, b)); assert.ok(shut ? free < 2.6 : free > 1.9, `${shut ? 'stopped' : 'let in'} at the side with ${free.toFixed(2)} m at ${d.toFixed(1)}`); } }
  for (const t of [.05, .5, .95]) assert.ok(stops(at(5.1, t), at(4.3, t)) && !stops(at(13, t), at(5.1, t)), 'from the side of the bridge one gets too far below, or not far enough');
  // and on the stair people are stopped where the steps end, not only at the railing 15 cm further out
  for (let d = .1; d < 13.3; d += .1) for (const [a, b] of [[.1, -.01], [.9, 1.01]]) assert.ok(stops(at(d, a), at(d, b), S.land.at(...at(d, a))), `nothing stops people at ${b} beside the steps at ${d.toFixed(1)}`);
});
test('nothing stands in front of the doors on either floor', () => {
  const all = [...T, ...tri(made(cordova))], f = GRANVILLE, back = minus(f(0, 0, -1), f(0, 0, 0)); for (const z of [15.36, 19.98]) { let seen = 0, n = 0; for (let u = .4; u < f.l - .3; u += .1) for (const h of [.6, 1.2, 1.8]) { n++; if (look(all, f(u, z + h, 1.2), back) > 1.24) seen++; } assert.ok(seen / n > .7, `${seen} of ${n} looks reach the glass at ${z} m`); }
});
