// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Waterfront Station from above: its roofs lie at many heights, and a wall stands wherever two of them meet. So from no side does anyone see
// the back of a wall, or a room through a gap, near or far away. And when its room is there, only the windows in front of the room open.
import test from 'node:test'; import assert from 'node:assert/strict'; import * as THREE from 'three';
import { Site } from '../src/world/site.js'; import { simplest, upTo } from '../src/world/small.js'; import { build } from '../cities/vancouver/models/waterfront-station.js';
import { build as furnish } from '../cities/vancouver/rooms/waterfront-station.js'; import { ANNEX, FLOOR, HEAD, SILL } from '../cities/vancouver/rooms/parts/waterfront-station-plan.js';

const s = new Site({ ground: () => 12, level: () => 13.2, surface: () => 13.2 }); build(s); s.afar = true; const station = s.finish(), a0 = Math.atan2(-83, 83.1), P = (u, t) => [619 + u * Math.cos(a0) - t * Math.sin(a0), 155.4 + u * Math.sin(a0) + t * Math.cos(a0)];
// the triangles that are drawn when a dot of the picture covers so many metres, above the street
const drawn = (dot, things = station, without = '') => {
  const out = [], v = new THREE.Vector3(); things.updateMatrixWorld(true); things.traverse((o) => { for (let q = o; q; q = q.parent) if (without && q.name === without) return; const g = o.geometry, a = g?.attributes.position; if (!o.isMesh || !a || o.isInstancedMesh || g.isInstancedBufferGeometry) return; const f = simplest(g.userData.far, dot), from = f?.start || 0, n = f?.count ?? (g.userData.steps ? upTo(g.userData.steps, dot) : g.userData.far?.start ?? g.index?.count ?? a.count);
    for (let i = from; i < from + n; i += 3) { const t = [0, 1, 2].map((k) => { v.fromBufferAttribute(a, g.index ? g.index.getX(i + k) : i + k).applyMatrix4(o.matrixWorld); return [v.x, -v.z, v.y]; }); if (Math.max(t[0][2], t[1][2], t[2][2]) > 13.4) out.push(t); } }); return out;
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
