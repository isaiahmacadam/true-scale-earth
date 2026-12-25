// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Metro trains and the track they run on. The cars are our own design in the size of the real ones, with no operator's
// colours or marks. A car's origin is on the rail head at its middle, forward is +x. 3D made with: Claude Opus 5.6
import * as THREE from 'three';
import { Kit } from './kit.js';

export const PITCH = 17.03, FLOOR = .78;                 // m from one car to the next, and from the rail head to the floor
const LONG = 16.5, AXLES = 5.4;                         // m of body, and from the middle to each bogie
const white = { c: '#e6e9ea', r: .32, m: .15 }, navy = { c: '#1f4e6b', r: .35, m: .1 }, glass = { c: '#12181c', r: .08, m: .25, glow: .0 }, lit = { c: '#cfd6d2', r: .15, glow: .16 }, black = { c: '#17191b', r: .8 }, grey = { c: '#8d9396', r: .55, m: .3 }, door = { c: '#c3cacd', r: .4, m: .2 }, rubber = { c: '#24272a', r: .95 }, steel = { c: '#6d7072', r: .4, m: .7 };

// half of a cross-section, from the sill to the middle of the roof, in bands of one finish each
const BANDS = [[[1.2, .42], [1.3, .55], [1.325, .98], navy], [[1.325, .98], [1.325, 1.5], white], [[1.325, 1.5], [1.318, 2.0], [1.28, 2.42], glass], [[1.28, 2.42], [1.2, 2.78], [1.02, 3.06], [.6, 3.22], [0, 3.27], white]];

// nose: [x, share of the width, how far the roof comes down]
function body(k, front) {
  const rows = [[-LONG / 2, 1, 0], [front ? 6.7 : LONG / 2, 1, 0]]; if (front) rows.push([7.5, .97, .06], [8.05, .9, .24], [8.42, .78, .6], [8.55, .7, .82]);
  const ring = (band, [x, w, down], z) => band.slice(0, -1).map(([a, h]) => [x, h > 1.5 ? 1.5 + (h - 1.5) * (1 - down / 1.77) : h, a * w * z]);
  for (const band of BANDS) for (const z of [1, -1]) k.loft(rows.map((r) => ring(band, r, z)), band.at(-1));
  const cap = (r, m) => { const half = [...BANDS.flatMap((b) => ring(b, r, 1))], other = half.map(([x, y, z]) => [x, y, -z]).reverse(), all = [...half, ...other], pos = []; for (let i = 1; i < all.length - 1; i++) pos.push(...all[0], ...all[i], ...all[i + 1]); const g = new THREE.BufferGeometry(); if (r[0] < 0) for (let i = 0; i < pos.length; i += 9) for (let q = 0; q < 3; q++) [pos[i + 3 + q], pos[i + 6 + q]] = [pos[i + 6 + q], pos[i + 3 + q]]; for (let i = 0; i < pos.length; i += 9) for (let q = 0; q < 3; q++) [pos[i + 3 + q], pos[i + 6 + q]] = [pos[i + 6 + q], pos[i + 3 + q]]; g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); k.add(g, m); };
  cap(rows[0], white); cap(rows.at(-1), front ? navy : white);
}

export function car({ front = 0 } = {}) {               // front: 1 drives ahead, -1 is the last car and shows red, 0 is in between
  const k = new Kit(); body(k, !!front);
  for (const z of [1, -1]) {
    const side = (x, y, w, h, m, o = .008) => k.box(w, h, .016, m, x, y + h / 2, z * (1.325 + o - Math.max(0, y + h / 2 - 1.6) * .03));
    for (const x of [-5.2, 0, 5.2]) { side(x, .8, 1.56, 1.72, door, .012); for (const d of [-.38, .38]) side(x + d, 1.36, .56, 1.0, lit, .02); side(x, .8, .03, 1.72, black, .024); side(x, 2.56, 1.7, .05, black, .0); }
    for (const x of [-7.4, -2.6, 2.6, ...(front ? [] : [7.4])]) side(x, 1.6, x % 2.6 ? 1.5 : 3.0, .74, lit, .004); if (front) side(6.55, 1.6, .5, .74, lit, .004);
  }
  if (front) { k.box(.05, .62, 1.46, glass, 8.6, 1.78, 0, 0, 0, .34); k.box(.06, .16, 1.0, { c: '#ffb648', r: .3, glow: .35 }, 8.42, 2.24, 0, 0, 0, .55); for (const z of [1, -1]) k.box(.08, .13, .3, front > 0 ? { c: '#fbfdff', r: .1, glow: 1 } : { c: '#d01414', r: .2, glow: .9 }, 8.56, 1.12, z * .66, 0, z * .12, 0); k.box(.5, .32, 1.5, black, 8.3, .5, 0); }
  for (const x of front ? [-1] : [1, -1]) k.box(.3, 2.3, 1.7, rubber, x * (LONG / 2 + .13), 1.85, 0);
  for (const x of [-3.2, 3.4]) k.box(2.6, .2, 1.6, grey, x, 3.3, 0);
  k.box(6.6, .34, 2.2, black, 0, .4, 0); for (const x of [-AXLES, AXLES]) { k.box(2.7, .3, 1.9, black, x, .42, 0); for (const d of [-.9, .9]) for (const z of [1, -1]) k.cyl(.29, .29, .12, 14, steel, x + d, .29, z * .74, Math.PI / 2); }
  return k.build();
}

// Draws the trains of `trains` (src/life/trains.js) as three kinds of car, each kind in one go.
export const running = new Map();                        // every train car that is drawn just now, for whoever flies: { x, y, z, a, v }, by the line it runs on
export class RailCars {
  constructor(site, trains, most = 90) {
    this.trains = trains; this.kinds = [1, 0, -1].map((front) => { site.instances(car({ front }), Array.from({ length: most }, () => ({ x: 0, y: 0, z: -90 }))); const m = site.extra.at(-1); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.count = 0; return m; });
    this.voices = new Map(); this.a = [0, 0, 0]; this.b = [0, 0, 0]; this.M = new THREE.Matrix4(); this.E = new THREE.Euler(0, 0, 0, 'YZX'); this.Q = new THREE.Quaternion(); this.P = new THREE.Vector3(); this.one = new THREE.Vector3(1, 1, 1);
  }
  update(dt, w) {
    this.trains.update(dt, w.hour); for (const m of this.kinds) m.count = 0; const on = []; running.set(this, on);
    for (const q of this.trains.list) {
      const { track, cars } = q; let near = 1e9;
      for (let i = 0; i < cars; i++) {
        const s = q.s + ((cars - 1) / 2 - i) * PITCH; if (!track.shows(s - LONG / 2) || !track.shows(s + LONG / 2)) continue; const f = track.at(s + AXLES, this.a), r = track.at(s - AXLES, this.b), dx = f[0] - r[0], dy = f[1] - r[1], dz = f[2] - r[2];
        this.P.set((f[0] + r[0]) / 2, (f[2] + r[2]) / 2, -(f[1] + r[1]) / 2); this.E.set(0, Math.atan2(dy, dx), Math.atan2(dz, Math.hypot(dx, dy))); const m = this.kinds[i ? i === cars - 1 ? 2 : 1 : 0], back = i === cars - 1 && cars > 1;
        on.push({ x: this.P.x, y: -this.P.z, z: this.P.y, a: this.E.y, v: q.v }); if (back) { this.E.y += Math.PI; this.E.z *= -1; } if (m.count < m.instanceMatrix.count) m.setMatrixAt(m.count++, this.M.compose(this.P, this.Q.setFromEuler(this.E), this.one));
        near = Math.min(near, Math.hypot(this.P.x - w.x, -this.P.z - w.y, this.P.y - w.z));
      }
      this.hum(q, near, w);
    }
    for (const m of this.kinds) { m.visible = m.count > 0; m.instanceMatrix.needsUpdate = true; } for (const [q, v] of this.voices) if (!this.trains.list.includes(q)) { v.stop(); this.voices.delete(q); }
  }
  hum(q, near, w) {                                      // only trains close enough to hear have a voice
    let v = this.voices.get(q); if (near > 700) { if (v) { v.stop(); this.voices.delete(q); } return; }
    const [x, y, z] = q.track.at(q.s, this.a); if (!v) { v = w.sound?.voice?.('skytrain', { x, y, z }); if (!v) return; this.voices.set(q, v); } if (q.v > .15 && v.was === 0) w.sound.play?.('train-leaves', { x, y, z }); v.was = q.v > .15 ? q.v : 0; v.set(x, y, z, { gain: .15 + .85 * Math.min(1, q.v / 20), rate: .6 + .5 * q.v / 22 });
  }
}

// Fewer points where a track runs straight: every point that is left out lies within 15 mm of the line between its neighbours.
export function straighten(rows, off = .015) {
  const keep = new Set([0, rows.length - 1]), cut = (a, b) => { let far = off, at = -1; const [p, q] = [rows[a], rows[b]], d = [0, 1, 2].map((k) => q[k] - p[k]), l = d[0] ** 2 + d[1] ** 2 + d[2] ** 2 || 1; for (let i = a + 1; i < b; i++) { const r = rows[i], t = [0, 1, 2].reduce((n, k) => n + (r[k] - p[k]) * d[k], 0) / l, e = r[3] !== p[3] || r[3] !== q[3] ? 1 + Math.min(i - a, b - i) : Math.hypot(...[0, 1, 2].map((k) => r[k] - p[k] - d[k] * t)); if (e > far) { far = e; at = i; } } if (at > 0) { keep.add(at); cut(a, at); cut(at, b); } };
  cut(0, rows.length - 1); return rows.filter((_, i) => keep.has(i));
}

// The track on top of a guideway: concrete strips, steel rails 1.435 m apart, the flat plate that the motor pushes against and
// the power rail at the side. `rows`: [x, y, height of the rail head, own], where `own` means that the guideway itself is
// missing from the map there and a slab with low walls has to carry the track.
export function layTrack(site, rows, { power = 1 } = {}) {
  (site.laid ||= []).push(...rows); rows = straighten(rows); const pad = { c: '#a19f99', r: .95 }, bed = { c: '#8b8983', r: .95 }, rail = { c: '#8a8583', r: .3, m: .8 }, plate = { c: '#b9bdbf', r: .35, m: .7 }, cover = { c: '#c8b88a', r: .6 }, slab = { c: '#a9a7a1', r: .92 };
  const side = rows.map((q, i) => { const a = rows[Math.max(0, i - 1)], b = rows[Math.min(rows.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; });
  const at = (i, r, h) => [rows[i][0] + side[i][0] * r, rows[i][1] + side[i][1] * r, rows[i][2] + h];
  const beam = (a, b, lo, hi, m, only = () => true) => { for (let i = 0; i < rows.length - 1; i++) { if (!only(i)) continue; const j = i + 1; site.panel(at(j, a, hi), at(i, a, hi), at(i, b, hi), at(j, b, hi), m); if (hi - lo > .02) { site.panel(at(j, a, lo), at(i, a, lo), at(i, a, hi), at(j, a, hi), m); site.panel(at(i, b, lo), at(j, b, lo), at(j, b, hi), at(i, b, hi), m); } } };
  beam(-1.28, 1.28, -.75, -.2, bed); for (const s of [-1, 1]) { beam(s * .7175 - .22, s * .7175 + .22, -.2, -.13, pad); beam(s * .7175 - .035, s * .7175 + .035, -.13, 0, rail); } beam(-.17, .17, -.1, -.04, plate); beam(power * 1.1 - .06, power * 1.1 + .06, -.2, .12, cover);
  const own = (i) => rows[i][3] || rows[i + 1][3]; beam(-1.75, 1.75, -1.7, -.36, slab, own); for (const s of [-1, 1]) beam(s * 1.7 - .09, s * 1.7 + .09, -.4, .6, slab, own); return site;
}

// Where a train goes in under cover: a frame of concrete around a dark opening. `at` is a point on the rail in front of the wall, `out`
// the direction (radians) in which the wall looks, `gaps` the openings as [middle, width] to the left of `at`. The dark sheet stands
// 6 cm in front of the wall, so a train goes through it and is gone, by day and at night. `top` is how high the frame reaches above the rail.
export function tunnelMouth(site, at, out, gaps, { top = 5, high = 4.3, side = .7, deep = .7, low = -.75, style = { c: '#a3a19b', r: .92 } } = {}) {
  const c = Math.cos(out), n = Math.sin(out), dark = { c: '#050607', r: 1 }, z = at[2], block = (d0, d1, t0, t1, h0, h1, m) => { const d = (d0 + d1) / 2, t = (t0 + t1) / 2; site.box(at[0] + c * d - n * t, at[1] + n * d + c * t, z + h0, d1 - d0, t1 - t0, h1 - h0, m, out); };
  const edges = [...gaps].sort((a, b) => a[0] - b[0]).map(([t, w]) => [t - w / 2, t + w / 2]), A = edges[0][0] - side, B = edges.at(-1)[1] + side; let from = A;
  for (const [a, b] of [...edges, [B, B]]) { if (a - from > .05) block(0, deep, from, a, low, high, style); from = b; } block(0, deep, A, B, high, top, style); block(-.3, .06, A + .1, B - .1, low, high + .1, dark);
  for (const [a, b] of edges) { const t = (a + b) / 2; (site.mouths ||= []).push([at[0] - n * t, at[1] + c * t, z]); } return { A, B };      // for tools/check-rails.mjs
}

// Ballast below a track that lies on the land, from the track down to the ground on both sides.
export function ballast(site, rows) {
  const stone = { c: '#8a8780', r: 1 }, cut = rows.map((q, i) => { const a = rows[Math.max(0, i - 1)], b = rows[Math.min(rows.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, u = (b[1] - a[1]) / l, v = -(b[0] - a[0]) / l, top = q[2] - .22; return [-1, 1].flatMap((e) => { const g = site.terrain.level(q[0] + u * e * 2.4, q[1] + v * e * 2.4) - .1, r = 1.75 + Math.max(.1, top - g) * 1.4, foot = [q[0] + u * e * r, q[1] + v * e * r, g], edge = [q[0] + u * e * 1.75, q[1] + v * e * 1.75, top]; return e < 0 ? [foot, edge] : [edge, foot]; }); });
  for (let i = 0; i < cut.length - 1; i++) for (let k = 0; k < 3; k++) site.panel(cut[i][k], cut[i][k + 1], cut[i + 1][k + 1], cut[i + 1][k], stone); return site;
}

// The fence that keeps everybody off a track where driverless trains run on the ground: posts and wires, 2.4 m high.
export function trackFence(site, line, { h = 2.4, foot = (x, y) => site.terrain.level(x, y) + .1 } = {}) {
  const steel = { c: '#7d8385', r: .5, m: .5 }; for (let i = 0; i < line.length - 1; i++) {
    const [a, b] = [line[i], line[i + 1]], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 3)), at = (k) => { const x = a[0] + (b[0] - a[0]) * k / n, y = a[1] + (b[1] - a[1]) * k / n; return [x, y, foot(x, y)]; };
    for (let k = 0; k < n; k++) { const p = at(k), q = at(k + 1), up = (r, d) => [r[0], r[1], r[2] + d]; site.rod(up(p, -.3), up(p, h), .035, steel, 5); for (const d of [.15, h * .38, h * .7, h - .04]) site.rod(up(p, d), up(q, d), d > 1.4 && d === h - .04 ? .025 : .012, steel, 3); site.rails.push(p[0], p[1], q[0], q[1], Math.max(p[2], q[2]) + h, Math.min(p[2], q[2]) - .3); }
  } const e = line.at(-1), z = foot(...e); site.rod([e[0], e[1], z - .3], [e[0], e[1], z + h], .035, steel, 6); return site;
}
