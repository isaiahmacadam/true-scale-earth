// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Waterfront Station from above: its roofs lie at many heights, and a wall stands wherever two of them meet. So from no side does anyone see
// the back of a wall, or a room through a gap, near or far away. And when its room is there, only the windows in front of the room open.
import test from 'node:test'; import assert from 'node:assert/strict'; import * as THREE from 'three';
import { Site } from '../src/world/site.js'; import { Shell, Skin } from '../src/world/skin.js'; import { simplest, upTo } from '../src/world/small.js'; import { build } from '../cities/vancouver/models/waterfront-station.js';
import { Solid } from '../src/world/solid.js'; import { Rider } from '../src/play/rider.js'; import { VEHICLES } from '../src/play/vehicles.js';
import { build as furnish } from '../cities/vancouver/rooms/waterfront-station.js'; import { ANNEX, FLOOR, HEAD, SILL } from '../cities/vancouver/rooms/parts/waterfront-station-plan.js';

const s = new Site({ ground: () => 12, level: () => 13.2, surface: () => 13.2 }); build(s); s.afar = true; const station = s.finish(), a0 = Math.atan2(-83, 83.1), P = (u, t) => [619 + u * Math.cos(a0) - t * Math.sin(a0), 155.4 + u * Math.sin(a0) + t * Math.cos(a0)];
// the triangles that are drawn when a dot of the picture covers so many metres, above the street
const drawn = (dot, things = station, without = '', low = 13.4) => {
  const out = [], v = new THREE.Vector3(); things.updateMatrixWorld(true); things.traverse((o) => { for (let q = o; q; q = q.parent) if (without && q.name === without) return; const g = o.geometry, a = g?.attributes.position; if (!o.isMesh || !a || o.isInstancedMesh || g.isInstancedBufferGeometry) return; const f = simplest(g.userData.far, dot), from = f?.start || 0, n = f?.count ?? (g.userData.steps ? upTo(g.userData.steps, dot) : g.userData.far?.start ?? g.index?.count ?? a.count);
    for (let i = from; i < from + n; i += 3) { const t = [0, 1, 2].map((k) => { v.fromBufferAttribute(a, g.index ? g.index.getX(i + k) : i + k).applyMatrix4(o.matrixWorld); return [v.x, -v.z, v.y]; }); if (Math.max(t[0][2], t[1][2], t[2][2]) > low) out.push(t); } }); return out;
};
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a) => { const l = Math.hypot(...a) || 1; return a.map((x) => x / l); };
// a picture from `eye`: for each dot what lies nearest there, 0 nothing, 1 the front of a surface, 2 a back. Lists the backs that are wider than the line where two surfaces touch
const backs = (list, eye, to, fov, W = 400, H = 250, low = 13.4) => {
  const ahead = unit(sub(to, eye)), right = unit(cross(ahead, [0, 0, 1])), up = cross(right, ahead), k = H / 2 / Math.tan(fov * Math.PI / 360), near = new Float32Array(W * H).fill(1e9), what = new Uint8Array(W * H), at = new Int32Array(W * H);
  for (const [n, t] of list.entries()) {
    const back = dot3(cross(sub(t[1], t[0]), sub(t[2], t[0])), sub(eye, t[0])) <= 0, q = t.map((p) => { const d = sub(p, eye), z = dot3(d, ahead); return [W / 2 + dot3(d, right) / z * k, H / 2 - dot3(d, up) / z * k, 1 / z]; }); if (q.some((p) => p[2] <= 0 || p[2] > 2)) continue;
    const [a, b, c] = q, area = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]); if (Math.abs(area) < 1e-6) continue; const lim = (i, f, m) => Math.max(0, Math.min(m - 1, f(Math[f === Math.floor ? 'min' : 'max'](a[i], b[i], c[i]))));
    for (let y = lim(1, Math.floor, H); y <= lim(1, Math.ceil, H); y++) for (let x = lim(0, Math.floor, W); x <= lim(0, Math.ceil, W); x++) { const X = x + .5, Y = y + .5, i = ((b[0] - X) * (c[1] - Y) - (c[0] - X) * (b[1] - Y)) / area, j = ((c[0] - X) * (a[1] - Y) - (a[0] - X) * (c[1] - Y)) / area, l = 1 - i - j; if (i < 0 || j < 0 || l < 0) continue; const z = 1 / (i * a[2] + j * b[2] + l * c[2]) + (back ? .03 : 0), o = y * W + x; if (z < near[o]) { near[o] = z; what[o] = back ? 2 : 1; at[o] = n; } }
  }
  // how high above the sea the thing in a dot lies: what is below the street stands in the ground, which isn't drawn here
  const height = (x, y) => eye[2] + near[y * W + x] * (ahead[2] + right[2] * (x + .5 - W / 2) / k + up[2] * (H / 2 - y - .5) / k), found = new Set(); for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const o = y * W + x; if (what[o] === 2 && what[o - 1] === 2 && what[o + 1] === 2 && what[o - W] === 2 && what[o + W] === 2 && height(x, y) > low) found.add(list[at[o]].map((p) => p.map((n) => n.toFixed(1)).join(',')).join(' ')); } return [...found];
};
// one place from which somebody looked into it, and a ring around it at two heights
const mid = [...P(59, 14), 27], views = [[[644.84, 185.43, 59.92], [648.44, 177.62, 54.83], 64], [[...P(59, 13), 140], [...P(59, 13.9), 20], 46], [[...P(59, -8), 46], [...P(60, 14), 28], 75]];
for (let i = 0; i < 8; i++) for (const [r, z] of [[95, 62], [75, 95]]) views.push([[mid[0] + Math.cos(i * Math.PI / 4) * r, mid[1] + Math.sin(i * Math.PI / 4) * r, z], mid, 55]);

for (const [name, dot] of [['close by', 0], ['from the street', .085], ['from across the water', .65], ['from afar', .81], ['from very far', 2.01]]) test(`nobody looks into the station from above, ${name}`, () => {
  const list = drawn(dot); assert.ok(list.length > 500); // a simpler shape is looked at from where it is shown: a dot of the picture covers `dot` metres. There a column of the front is a flat
  // strip with a back, so only what lies above the columns counts
  const far = dot > .5, seen = far ? views.slice(3).map(([eye, to]) => { const l = 215 * dot, d = unit(sub(eye, to)); return [to.map((c, i) => c + d[i] * l), to, 60, Math.ceil(170 / dot), 250, 25]; }) : views;
  const found = seen.flatMap(([eye, to, ...rest], i) => backs(list, eye, to, ...rest).map((t) => `view ${i}: ${t}`)); assert.deepEqual(found, []);
});
test('something covers every place inside its walls', () => {
  const list = drawn(0), open = []; for (let u = 1; u < 117; u += 1.5) for (let t = 1; t < (u < 100 ? 16 : 20); t += 1.5) { const [x, y] = P(u, t); if (!list.some(([a, b, c]) => { const side = (p, q) => (q[0] - p[0]) * (y - p[1]) - (q[1] - p[1]) * (x - p[0]), i = side(a, b), j = side(b, c), k = side(c, a); return i >= 0 && j >= 0 && k >= 0 && i + j + k > 0 && Math.min(a[2], b[2], c[2]) > 21; })) open.push([u, t]); } assert.deepEqual(open, []);
});
// how many surfaces a level look from outside meets within `far` metres of a wall
const met = (list, [x, y, z], [dx, dy], far) => list.filter(([a, b, c]) => { const n = cross(sub(b, a), sub(c, a)), k = n[0] * dx + n[1] * dy; if (Math.abs(k) < 1e-6) return false; const d = dot3(n, sub(a, [x, y, z])) / k; if (d < 0 || d > far) return false; const p = [x + dx * d, y + dy * d, z], s = [[a, b], [b, c], [c, a]].map(([q, r]) => dot3(n, cross(sub(r, q), sub(p, q)))); return s.every((v) => v >= 0); }).length;
test('when the room is there, a window opens only where the room lies behind it, and nowhere is glass drawn twice', async () => {
  const room = await furnish(), glass = new THREE.Group(), walls = new THREE.Group(); room.G.done(); glass.add(new THREE.Mesh(room.glass.build())); for (const { F, kit } of room.k) { F.done(); if (kit.parts.length) walls.add(new THREE.Mesh(kit.build())); } const shut = drawn(0), open = drawn(0, station, 'shut waterfront-station'), panes = drawn(0, glass), inner = drawn(0, walls), wrong = []; let count = 0;
  ANNEX.forEach(([u, t, window], i) => { if (!window) return; const a = P(u, t), b = P(...ANNEX[(i + 1) % ANNEX.length]), l = Math.hypot(b[0] - a[0], b[1] - a[1]), [dx, dy] = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], n = Math.max(1, Math.round(l / 2.5));
    for (let k = 0; k < n; k++) { const m = (k + .5) * l / n + .2, eye = [a[0] + dx * m + dy * .2, a[1] + dy * m - dx * .2, FLOOR + (SILL + HEAD) / 2], look = [-dy, dx], is = [shut, open, panes].map((q) => met(q, eye, look, .8)), want = i < 8 ? [1, 0, 1] : [1, 1, 0]; if (i > 7) count++; if (is.join() !== want.join()) wrong.push(`side ${i}, window ${k}: ${is}, not ${want}`); if (met(inner, eye, look, .4)) wrong.push(`side ${i}, window ${k}: something of the room stands in front of its glass`); } });
  assert.equal(count, 40); assert.deepEqual(wrong, []);
});
test('the glass beside the way out in the east lies in front of the wall of the corridor', () => { const [x, y] = P(117.65, 17.3), way = Math.atan2(-83, 83.1) + Math.PI; assert.ok(met(drawn(0, station, 'shut waterfront-station'), [x, y, 15], [Math.cos(way), Math.sin(way)], .44) > 0); });

// The hall over the tracks: p metres along its two pitched roofs from their north-west corner, q metres from there towards the station
const Q = (p, q) => P(19.4 + p * .9791 + q * .2034, 54.5 + p * .2034 - q * .9791), over = (list, [x, y], below = 1e9) => Math.max(-1, ...list.map(([a, b, c]) => { const w = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]); if (Math.abs(w) < 1e-6) return -1; const i = ((x - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (y - a[1])) / w, j = ((b[0] - a[0]) * (y - a[1]) - (x - a[0]) * (b[1] - a[1])) / w; if (i < 0 || j < 0 || i + j > 1) return -1; const z = a[2] + (b[2] - a[2]) * i + (c[2] - a[2]) * j; return z < below ? z : -1; }));
// the scan of 2018-08-28, read every metre or so: [p, q, height]. The east covered way isn't in the list, because it lies up to 80 cm lower here
const SCAN = [[1, 4, 18.4], [3, 4, 19.55], [5.3, 4, 20.9], [8, 4, 19.4], [10.5, 4, 18.2], [13, 4, 19.5], [15.8, 4, 20.7], [19, 4, 18.9], [-3, 5, 15.45], [-7, 5, 13.15], [-11, 5, 10.9], [-15, 5, 8.55], [-18, 5, 7.6], [31.2, 14, 19.8], [29.5, 14, 18.95], [33, 14, 18.95], [26, 16, 18], [0, 22, 18], [16, 10, 17.45]];
test('the roofs of the hall over the tracks lie as high as in the scan', () => { const list = drawn(0, station, '', 5); for (const [p, q, z] of SCAN) { const h = over(list, Q(p, q)); assert.ok(Math.abs(h - z) < .35, `${h.toFixed(2)} instead of ${z} at ${p}, ${q}`); } });
test('from afar the pitched roofs and the covered ways are still there', () => { for (const dot of [.65, .81]) { const list = drawn(dot, station, '', 5); for (const [p, q, z] of SCAN) assert.ok(Math.abs(over(list, Q(p, q)) - z) < 1.3, `${dot}: ${over(list, Q(p, q)).toFixed(2)} instead of ${z} at ${p}, ${q}`); } });
test('no roof reaches into the room of that hall, and the covered way in the east passes below the walkway to the ferries', () => {
  const list = drawn(0, station, 'shut waterfront-station'), [ring] = [ANNEX.slice(1, 8).map(([u, t]) => [u, t])], mid = ring.reduce((a, q) => [a[0] + q[0] / ring.length, a[1] + q[1] / ring.length], [0, 0]);
  for (const [u, t] of [mid, [54, 45], [50, 52], [58, 38], [52, 40]]) for (const e of [[0, 0], [.7, .5], [-.7, -.5]]) { const place = P(u + e[0], t + e[1]); assert.ok(over(list, place, FLOOR + 4) < FLOOR + .1, `something lies ${over(list, place, FLOOR + 4).toFixed(2)} high in the hall at ${u}, ${t}`); }
  // the walkway of the ferries: its middle line, half its width 2.45 m, its underside at 13.0 m
  const c = Math.atan2(222.9 - 158.4, 781.6 - 692.2), way = (S, t) => [692.2 + S * Math.cos(c) - t * Math.sin(c), 158.4 + S * Math.sin(c) + t * Math.cos(c)]; for (let S = 1.6; S < 9; S += .3) for (const t of [-2.4, -1.2, 0, 1.2, 2.4]) if (S > 1.7 - .414 * t) { const h = over(list, way(S, t)); assert.ok(h < 12.95, `${h.toFixed(2)} under the walkway at ${S.toFixed(1)}, ${t}`); }
});
test('whoever flies lands on these roofs, and nobody walks through the lower end of a covered way', () => {
  const shell = new Shell({ ground: () => 3.5, level: () => 3.5, surface: () => 3.5 }); build(shell); const skin = new Skin(shell, true); for (const _ of skin.work || []); for (const [p, q, z] of SCAN) { const h = skin.top(...Q(p, q), z + 6); assert.ok(Math.abs(h - z) < .35, `${h.toFixed(2)} instead of ${z} at ${p}, ${q}`); }
  // does a wall or a rail stand between two places for somebody whose feet are at 3.5 m?
  const stops = (a, b) => { const cut = (list, n) => { for (let i = 0; i < list.length; i += n) { const [x0, y0, x1, y1, top, low = -99] = list.slice(i, i + n), side = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]), c = [x0, y0], d = [x1, y1]; if (top > 3.9 && low < 5.4 && side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0) return true; } return false; }; return cut(s.walls, 5) || cut(s.rails, 6); };
  for (const [p, q0, q1, shut] of [[-18, 1.5, 8.5, true], [-15.8, 1.5, 8.5, true], [-6, 1.5, 8.5, false], [35.4, .5, 5, true], [33.6, .5, 5, true], [25, .5, 7, false]]) assert.equal(stops(Q(p, q0), Q(p, q1)), shut, `across the covered way at ${p}`);
});
// The game's own rider goes below both covered ways, on level ground as high as the real one there; in the east also as high as the platform of the trains, 4.15 m. How much room is above a head comes from what is drawn, not from the numbers in the model.
// A way: where it begins and which way it leads, its two sides, how far down it reaches the ground, and how far across it one can go: a wall of the hall stands 40 cm beside the east one
const HEADROOM = 1.88, WAYS = { west: [0, -1, 2.8, 7.1, 16.7, 9.6], east: [21.14, 1, 1.7, 5.3, 13.1, 4.4] }, { min: low, max: high } = Math, bulk = drawn(0, station, '', 3).map((t) => [t, ...[0, 1].flatMap((k) => [low(...t.map((c) => c[k])), high(...t.map((c) => c[k]))]), high(...t.map((c) => c[2]))]).filter(([, x0, x1, y0, y1]) => Object.values(WAYS).some(([p0, e, q0, q1]) => { const l = [[-1, q0 - 3], [-1, q1 + 3], [24, q0 - 3], [24, q1 + 3]].map(([d, q]) => Q(p0 + e * d, q)), [X, Y] = [0, 1].map((k) => l.map((c) => c[k])); return x1 > low(...X) && x0 < high(...X) && y1 > low(...Y) && y0 < high(...Y); }));
const room = ([x, y], z) => { let least = 99; for (const [t, x0, x1, y0, y1, top] of bulk) if (x >= x0 && x <= x1 && y >= y0 && y <= y1 && top > z) { const h = over([t], [x, y]); if (h > z) least = low(least, h - z); } return least; };
const city = new Solid({ extent: [0, 0, 2000, 2000], tile: 400 }); city.decks = null; city.near = () => []; city.addWalls(new Float32Array(s.walls), 'model', 0); city.addWalls(new Float32Array(s.rails), 'model', 2);
// goes straight from a to b, both [metres down the way, metres across it], and says whether it got there, the least room above the head on its way, and the room above its front where it ended
const go = ([p0, e], a, b, kind, ground) => {
  const at = ([d, q]) => Q(p0 + e * d, q), r = new Rider(city, { ground: () => ground, surface: () => ground }), [x, y] = at(a), [X, Y] = at(b), l = Math.hypot(X - x, Y - y), look = Math.atan2(Y - y, X - x), c = Math.cos(look), n = Math.sin(look); r.walk = kind === 'foot'; if (!r.walk) r.spec = VEHICLES[kind]; r.limit = 30; Object.assign(r, { x, y, a: look, z: ground, floor: ground, base: ground, own: ground });
  const ahead = r.walk ? 0 : (r.spec.eye || VEHICLES.bike.eye)[1]; const place = (f) => [r.x + Math.cos(r.a) * f, r.y + Math.sin(r.a) * f]; let far = 0, best = 0, still = 0, least = 99, last = null; while (far < l && still < 60) { r.a = look; r.update(1 / 60, { go: 1, turn: 0 }); far = (r.x - x) * c + (r.y - y) * n; still = far > best + .02 ? 0 : still + 1; best = high(best, far); const spot = place(ahead); if (!last || Math.hypot(spot[0] - last[0], spot[1] - last[1]) > .1) { last = spot; least = low(least, room(spot, ground)); } }
  return { whole: far >= l, least: low(least, room(place(ahead), ground)), front: room(place(r.walk ? .34 : .96), ground) };
};
for (const [name, way] of Object.entries(WAYS)) for (const kind of ['foot', 'bike', 'scooter']) {
  const [p0, e, q0, q1, end, far] = way, grounds = e < 0 ? [3.5, 3.85] : [3.5, 3.85, 4.15], free = (d, ground) => d + .4 > end ? 0 : low(...[-.4, 0, .4].map((o) => room(Q(p0 + e * (d + o), (q0 + q1) / 2), ground)));
  test(`below the covered way in the ${name}, ${kind}: down the middle and along its sides one stops before the head meets the concrete, and no sooner`, () => {
    for (const ground of grounds) for (const q of [q0 + .5, (q0 + q1) / 2, q1 - .5]) { const { least, front, whole } = go(way, [2, q], [end + 1, q], kind, ground); assert.ok(!whole, 'through the lower end'); assert.ok(least > HEADROOM, `only ${least.toFixed(2)} m above ${ground} at ${q}`); assert.ok(front < 2.15, `stopped with ${front.toFixed(2)} m still free ahead at ${q}`); }
  });
  test(`across the covered way in the ${name}, ${kind}: from both sides the way is free where there is room for the head, and shut where there is none`, () => {
    let open = 0, shut = 0; for (const ground of grounds) for (let d = end - 6; d < end + 1.5; d += .35) for (const [a, b] of [[q0 - 2.5, far], [far, q0 - 2.5]]) { if (a < q1 && a > q0 && free(d, ground) < 2.15) continue; const { whole, least } = go(way, [d, a], [d, b], kind, ground), h = free(d, ground), where = `${d.toFixed(1)} m down, ground ${ground}, ${h.toFixed(2)} m free`; assert.ok(least > HEADROOM, `the head has only ${least.toFixed(2)} m, ${where}`); if (h > 2.15) { open++; assert.ok(whole, `an invisible wall, ${where}`); } else if (h < 1.4) { shut++; assert.ok(!whole, `through the concrete, ${where}`); } }
    assert.ok(open > 8 && shut > 4, `${open} places open, ${shut} shut`);
  });
  test(`the lower end of the covered way in the ${name}, ${kind}: whoever comes towards it stops in front of it`, () => { for (const ground of grounds) for (const q of [q0 + .5, (q0 + q1) / 2, q1 - .5]) { const { least, whole } = go(way, [end + 7, q], [end - 3, q], kind, ground); assert.ok(!whole && least > HEADROOM, `${least.toFixed(2)} m at ${q}`); } });
}
// somebody at [metres down the way, metres across it] who looks towards another such place, over ground that may have a step
const stand = ([p0, e], kind, a, b, surface) => { const at = ([d, q]) => Q(p0 + e * d, q), [x, y] = at(a), [X, Y] = at(b), r = new Rider(city, { ground: surface, surface }), z = surface(x, y); r.walk = kind === 'foot'; if (!r.walk) r.spec = VEHICLES[kind]; return Object.assign(r, { x, y, a: Math.atan2(Y - y, X - x), z, floor: z, base: z, own: z }); };
const above = (r) => { const f = r.walk ? 0 : r.spec.eye[1]; return room([r.x + Math.cos(r.a) * f, r.y + Math.sin(r.a) * f], r.z); };
for (const [name, way] of Object.entries(WAYS)) {
  const [p0, e, q0, q1, end, far] = way, middle = (q0 + q1) / 2;
  test(`whoever jumps below the covered way in the ${name} is never thrown along it, nor whoever starts there`, () => {
    // one push out of a rail is 34 cm, and a bike has two wheels
    for (const [kind, limit] of [['foot', .36], ['bike', .72]]) { let most = 0; for (const ground of [3.5, 4.15]) for (const [a, b] of [[[end - 6, middle], [end, middle]], ...[4, 3, 2.5, 2].map((d) => [[end - d, q0 - 2], [end - d, far]]), ...Array.from({ length: 30 }, (_, i) => [[end - .5 - i * .15, middle], [end + 9, middle]])]) { const r = stand(way, kind, a, b, () => ground), look = r.a; for (let i = 0; i < 150; i++) { const was = [r.x, r.y]; r.a = look; if (i % 45 === 5) r.jump(); r.update(1 / 60, { go: 1, turn: 0 }); most = high(most, Math.hypot(r.x - was[0], r.y - was[1]) - Math.abs(r.v) / 60); } } assert.ok(most < limit, `${kind}: thrown ${most.toFixed(2)} m in one picture`); }
  });
  test(`a bike that jumps and swerves below the covered way in the ${name} never ends in its closed end`, () => {
    // the first start of each way is one from which the rider was once carried in there: metres down, metres across, heading, a jump every so many pictures, the first of them, and where the swerving begins
    const ground = e < 0 ? 3.85 : 4.15, [ox, oy] = Q(p0, 0), [dx, dy] = Q(p0 + e, 0).map((v, k) => v - [ox, oy][k]), [ux, uy] = Q(p0, 1).map((v, k) => v - [ox, oy][k]); let seed = 7, runs = 0; const any = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    for (const [d, q, look, every, first, swerve] of [e < 0 ? [12.61, 4.625, 5.096, 48, 17, 57] : [10.228, 4.855, 5.109, 40, 19, 279], ...Array.from({ length: 250 }, (_, i) => [end - 6.5 + any() * 5.5, q0 - 2 + any() * (q1 - q0 + 4), any() * 6.2832, 37 + i % 23, i % 20, i])]) {
      const r = stand(way, 'bike', [d, q], [d + Math.cos(look), q + Math.sin(look)], () => ground); if (above(r) < 2 || [.62, -.3].some((o) => Math.hypot(...r.collide(r.x + Math.cos(r.a) * o, r.y + Math.sin(r.a) * o, .36)) > .01)) continue; runs++; const from = `from ${d.toFixed(3)}, ${q.toFixed(3)}, heading ${look.toFixed(3)}, run ${swerve}`;
      for (let i = 0; i < 240; i++) { if (i % every === first) r.jump(); const { x, y } = r; r.update(1 / 60, { go: 1, turn: Math.sin(i / 60 + swerve) * .4, hop: true }); const far = Math.hypot(r.x - x, r.y - y), down = (r.x - ox) * dx + (r.y - oy) * dy, across = (r.x - ox) * ux + (r.y - oy) * uy; assert.ok(far < .95, `carried ${far.toFixed(2)} m in one picture, ${from}`); assert.ok(!(down > end + .1 && down < end + 2 && across > q0 && across < q1), `in the closed end, ${from}`); }
    } assert.ok(runs > 100, `${runs}`);
  });
  test(`a jump on the spot below the covered way in the ${name} moves nobody aside by more than one push`, () => {
    let jumps = 0; for (const ground of e < 0 ? [3.5, 3.7] : [3.7, 4.15]) for (let d = end - 6; d < end; d += .1) for (const q of [middle, 4]) for (const hop of [false, true]) {
      const r = stand(way, 'foot', [d, q], [d, q + 1], () => ground), still = () => r.update(1 / 60, { go: 0, turn: 0, hop }); for (let i = 0; i < 30; i++) still(); const { x, y } = r; jumps++; r.jump(); let up = 0; for (let i = 0; i < 70; i++) { still(); up = high(up, r.z - ground); const far = Math.hypot(r.x - x, r.y - y); assert.ok(far < .36, `${far.toFixed(2)} m aside, ${d.toFixed(1)} m down, ground ${ground}`); } assert.ok(up > .5, 'it was a jump');
    } assert.ok(jumps > 100, `${jumps}`);
  });
  test(`at an angle nobody gets the head into the covered way in the ${name}`, () => {
    for (const kind of ['foot', 'bike']) for (const d of [end - 3, end - 1.5]) for (const turn of [.4, .8, 1.2, 1.9, 2.4]) { const c = Math.cos(turn), n = Math.sin(turn), k = (middle - q0 + 2) / n, r = stand(way, kind, [d - c * k, middle - n * k], [d, middle], () => 3.7), look = r.a; let least = 99; for (let i = 0; i < 360; i++) { if (i < 200) r.a = look; r.update(1 / 60, { go: 1, turn: 0 }); if (i % 4 === 0) least = low(least, above(r)); } assert.ok(least > 1.8, `${kind}: only ${least.toFixed(2)} m, ${d.toFixed(1)} m down at an angle of ${turn}`); }
  });
  if (e > 0) test('on foot, on a bike and on a scooter one gets from the tracks up to the platform and across below the east way, wherever there is room for the head', () => {
    const [ox, oy] = Q(0, 0), [ux, uy] = Q(0, 1).map((v, k) => v - [ox, oy][k]), surface = (x, y) => (x - ox) * ux + (y - oy) * uy > 2.5 ? 4.12 : 3.68, across = (r) => (r.x - ox) * ux + (r.y - oy) * uy; let open = 0, shut = 0;
    for (const kind of ['foot', 'bike', 'scooter']) for (const from of [q0 - 2, .8]) for (const d of [8, 9, 9.5, 10, 10.3, 10.5, 10.6, 10.7, 10.8, 10.85, 11.6, 11.8, 12, 12.5]) {
      const r = stand(way, kind, [d, from], [d, far], surface), look = r.a, free = room(Q(p0 + d, 4), 4.12), where = `${kind}, ${d} m down, from ${from}, ${free.toFixed(2)} m free`; let most = -9, least = 99; for (let i = 0; i < 360 && most < 4.3; i++) { r.a = look; r.update(1 / 60, { go: 1, turn: 0 }); most = high(most, across(r)); if (i % 4 === 0) least = low(least, above(r)); }
      assert.ok(least > 1.8, `only ${least.toFixed(2)} m above the head: ${where}`); if (free > 2.15) { open++; assert.ok(most > 4.2, `stopped ${most.toFixed(2)} m across: ${where}`); } else { shut++; assert.ok(most < 2.6, `let in ${most.toFixed(2)} m: ${where}`); }
    } assert.deepEqual([open, shut], [60, 24]);
  });
  if (e > 0) test('whoever steps up from the tracks to the platform below the east way has room for the head there too', () => {
    const [ux, uy] = [0, 1].map((k) => Q(0, 1)[k] - Q(0, 0)[k]), [ox, oy] = Q(0, 0), surface = (x, y) => (x - ox) * ux + (y - oy) * uy > 2.5 ? 4.12 : 3.68;
    for (const kind of ['foot', 'bike']) for (let d = end - 4; d < end; d += .25) { const r = stand(way, kind, [d, q0 - 2], [d, far], surface), look = r.a; let least = 99; for (let i = 0; i < 300; i++) { r.a = look; r.update(1 / 60, { go: 1, turn: 0 }); if (i % 4 === 0) least = low(least, above(r)); } assert.ok(least > 1.8, `${kind}: only ${least.toFixed(2)} m, ${d.toFixed(1)} m down`); }
  });
}
