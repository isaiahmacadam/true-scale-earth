// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// BC Place (1983, new roof 2011): a round concrete stadium under a white fabric roof that hangs from 36 leaning masts.
// Measured in the 2016 federal laser scan: every mast tip (89.1 m above sea level), roof edge, steel ring, middle hub, the
// heights of the fabric, and the eight gate blocks (24.7 m). Opening 100 x 85 m, cushion band 12.5 m and masts 47.5 m above
// their feet: Structure magazine. From photos of 2012 to 2026: struts, cables, green glass skirt, concrete, colours.
// Estimated: the gates' doors, letters and pictures (our own), the doors under the walkway, the walls under the skirt, the seats and the pitch. The screen shows a pattern of our own, no team or sponsor. The
// four runners are plain stand-ins for the Terry Fox memorial by Douglas Coupland. 3D made with: Claude Opus 5.6
import * as THREE from 'three';
import { FINISH } from '../../../src/world/site.js';
import { Front, frame, near, pick, rnd } from '../../../src/world/front.js';
import { glassFront, room } from '../../../src/world/lobby.js';
import { letters, textWidth } from '../../../src/world/oldfront.js';
import { lowered, standing } from './bc-place-grounds.js';
import { U } from '../../../src/core/shared.js';
import { Show } from '../../../src/world/show.js';
import lights from '../lights.json' with { type: 'json' };

const fabric = { c: '#eceeec', r: .7, glow: .02 }, steel = { c: '#cfd3d4', r: .45, m: .25, glow: .03 }, mast = { c: '#d6dadb', r: .45, m: .2, glow: (x, y, z) => .15 - .09 * Math.min(1, Math.max(0, (z - 39) / 50)) }, cable = { c: '#aeb4b6', r: .4, m: .5, glow: .02 }, cushion = { c: '#8b9093', r: .3, m: .35, glow: .1 }, seam = { c: '#5f6467', r: .5, m: .3 }, band = { c: '#c6cac9', r: .4, m: .4, finish: FINISH.panels }, conc = { c: '#a19888', r: .9, finish: FINISH.concrete }, ribbed = { c: '#9b9283', r: .9, finish: FINISH.ribs }, pale = { c: '#aaa192', r: .88 }, dark = { c: '#2e2d2b', r: .9 }, green = { c: '#2f7f79', r: .4, m: .4 }, tar = { c: '#8f8c86', r: 1 }, ink = { c: '#1c1f21', r: .4, m: .3 }, seat = [{ c: '#5d6468', r: .8 }, { c: '#7c2f2b', r: .8 }, { c: '#6a7074', r: .8 }], grass = { c: '#4d7a3a', r: 1, finish: FINISH.meadow }, bronze = { c: '#3d3a33', r: .4, m: .6 }, granite = { c: '#b3b1aa', r: .7, finish: FINISH.slabs };
const paving = { c: '#a8a39a', r: .92, finish: FINISH.slabs }, shutter = { c: '#b4b2ab', r: .6, finish: FINISH.slats };
const glass = [{ c: '#3f7f77', r: .08, m: .4, glow: .28 }, { c: '#2f6a66', r: .06, m: .5 }, { c: '#36746e', r: .06, m: .5 }, { c: '#2d6461', r: .06, m: .5 }], hall = [{ c: '#6e6a58', r: .1, m: .3, glow: .7 }, { c: '#38545c', r: .07, m: .5 }, { c: '#456570', r: .07, m: .5 }];

// Everything is the same after half a turn round the middle, so 18 masts and 18 bays are enough.
const C = [654.07, -878.9], RAD = Math.PI / 180, TAU = Math.PI * 2;
const TIPS = [[134, 8.5], [131.6, 30.25], [123.6, 50.95], [111.75, 69.7], [98.7, 87.2], [83.95, 103.75], [66.65, 117.55], [46.55, 126.3], [24.7, 129.1], [2.8, 126], [-18.05, 118.65], [-38.15, 108.6], [-57.05, 95.7], [-75.3, 81.7], [-93, 67.45], [-108.5, 51.25], [-121.3, 33.1], [-130.5, 13.05]];
const BAYS = [[8.3, 122, 123.4], [17.7, 121.5, 125.5], [27.2, 120, 126.5], [36.7, 118.75, 127], [46.2, 119.75, 126.5], [55.8, 121.6, 125.4], [65.1, 122, 123.5], [74.5, 120, 120.7], [83.9, 115.5, 117.6], [93.7, 109.9, 113.4], [104, 104.3, 109.9], [115.1, 99.9, 107.3], [126.7, 98, 106.5], [138.4, 99.6, 107.5], [149.4, 104.5, 110], [159.7, 109.9, 113.6], [169.5, 115.8, 117.4], [179.1, 120.3, 120.7]];      // angle, roof edge, ring
const MASTS = [...TIPS, ...TIPS.map(([x, y]) => [-x, -y])].map(([x, y]) => ({ x, y, a: Math.atan2(y, x), r: Math.hypot(x, y) }));
// a radius between the measured bays, smooth all the way round
const smooth = (col) => (t) => { const a = ((t / RAD) % 180 + 180) % 180, n = BAYS.length; let i = BAYS.findIndex((b) => b[0] > a); if (i < 0) i = n; const at = (k) => [BAYS[(k + n) % n][0] + 180 * Math.floor(k / n), BAYS[(k + n) % n][col]], [p0, p1, p2, p3] = [at(i - 2), at(i - 1), at(i), at(i + 1)], u = (a - p1[0]) / (p2[0] - p1[0]), m1 = (p2[1] - p0[1]) / 2, m2 = (p3[1] - p1[1]) / 2; return p1[1] * (1 + 2 * u) * (1 - u) ** 2 + p2[1] * u * u * (3 - 2 * u) + m1 * u * (1 - u) ** 2 - m2 * u * u * (1 - u); };
const edge = smooth(1), hoop = smooth(2), hole = (t) => { const a = t - 25 * RAD; return 1 / Math.hypot(Math.cos(a) / 51.5, Math.sin(a) / 43); };
const P = (t, r, z) => [C[0] + Math.cos(t) * r, C[1] + Math.sin(t) * r, z];

export const overGround = true;      // the street and pavements go on below the walkway
export const at = { x: C[0], y: C[1], radius: 130 };

export function build(s) {
  const F = new Front(s), foot = (t) => edge(t) - 5.4, N = 144, low = 1;
  // a band that runs round the stadium between two lines [distance from the foot of the wall, height]
  const turn = (d0, z0, d1, z1, st, n = N, from = 0, to = TAU) => { for (let i = 0; i < n; i++) { const a = from + (to - from) * i / n, b = from + (to - from) * (i + 1) / n; F.quad(P(a, foot(a) + d0, z0), P(b, foot(b) + d0, z0), P(b, foot(b) + d1, z1), P(a, foot(a) + d1, z1), typeof st === 'function' ? st(i) : st); } };

  // --- the roof: 36 strips of fabric between the cables, each a row of pillows --------------------------------------
  const level = (f) => 62.6 - 2.4 * f - 8.8 * f * f, sag = (r) => 67.4 + 20.4 * ((r - 9) / 125) ** 2;
  const shell = []; MASTS.forEach((m, k) => {
    const b = MASTS[(k + 1) % 36], a0 = m.a, a1 = b.a < a0 ? b.a + TAU : b.a, rows = [], L = 27, W = 8;
    for (let i = 0; i <= L; i++) { const f = i / L, row = []; for (let j = 0; j <= W; j++) { const u = j / W, t = a0 + (a1 - a0) * u, r0 = hole(t), r = r0 + (edge(t) - 2 - r0) * f, puff = Math.sin(Math.PI * u) ** .7, [x, y, z] = P(t, r, level(f) + puff * (.75 + 1.15 * Math.abs(Math.sin(f * 9 * Math.PI)) ** .7) * (1 - f ** 9 * .8)); row.push([x, z, -y]); } rows.push(row); }
    s.kit.loft(rows, fabric); shell.push(rows);
  });
  const round = (r0, z0, r1, z1, st, n = N) => { for (let i = 0; i < n; i++) { const a = i / n * TAU, b = (i + 1) / n * TAU; F.quad(P(a, r0(a), z0), P(b, r0(b), z0), P(b, r1(b), z1), P(a, r1(a), z1), st); } };
  round((t) => edge(t) - 2.1, 51.4, (t) => edge(t) - 1.2, 51.7, steel); round((t) => edge(t) - 1.2, 51.7, (t) => edge(t) - 1.2, 52.8, steel); round((t) => edge(t) - .9, 52.8, (t) => edge(t) - 1.2, 52.8, steel); round((t) => edge(t) - .9, 50.9, (t) => edge(t) - .9, 52.8, steel); round((t) => edge(t) - 1.7, 50.9, (t) => edge(t) - .9, 50.9, steel);
  round((t) => hole(t) - .5, 61.6, (t) => hole(t) - .5, 62.9, steel); round((t) => hole(t) + .3, 62.9, (t) => hole(t) - .5, 62.9, steel, 72);

  // the hub in the middle hangs on cables from every mast; more cables carry the inner edge of the fabric
  for (const [r0, z0, r1, z1] of [[9.6, 65.4, 9.6, 67.6], [9.6, 67.6, .01, 67.9], [7, 59.4, 9.6, 65.4], [.01, 59.4, 7, 59.4]]) round(() => r0, z0, () => r1, z1, fabric, 36);
  for (const m of MASTS) {
    const top = [C[0] + m.x, C[1] + m.y], line = (r) => { const q = P(m.a, r, sag(r)); const k = Math.max(0, (r - 100) / (m.r - 1 - 100)); return [q[0] + (top[0] - P(m.a, m.r)[0]) * k, q[1] + (top[1] - P(m.a, m.r)[1]) * k, q[2]]; };
    const R = [9.5, 40, 70, 100, m.r - .6]; for (let i = 0; i < 4; i++) s.rod(line(R[i]), line(R[i + 1]), .09, cable, 4); s.rod(P(m.a, 9, 61), P(m.a, hole(m.a) - .3, 62.2), .07, cable, 4);
    for (let i = 1; i < 8; i++) { const h = hole(m.a), r = h + (edge(m.a) - 2 - h) * i / 8; s.rod(P(m.a, r, sag(r)), P(m.a, r, level(i / 8)), .035, cable, 3); }
  }

  // --- masts, struts and the ring ------------------------------------------------------------------------------------
  const zTop = 89.1, zFoot = 39.4;
  for (const m of MASTS) {
    const lean = .365, at_ = (z) => P(m.a, m.r - (zTop - z) * lean, z), f = frame(P(m.a - Math.PI / 2, 1, 0), P(m.a + Math.PI / 2, 1, 0)), ux = -Math.sin(m.a), uy = Math.cos(m.a), nx = Math.cos(m.a), ny = Math.sin(m.a), ring = hoop(m.a);
    const cut = (z, w, d) => { const [x, y] = at_(z); return [[-w, -d], [w, -d], [w, d], [-w, d]].map(([p, q]) => [x + ux * p + nx * q, y + uy * p + ny * q, z]); }, A = [cut(zFoot, .75, .5), cut(56, .8, .55), cut(zTop - 1.6, .3, .22), cut(zTop, .1, .12)];
    for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) { const k = (j + 1) % 4; F.quad(A[i][k], A[i][j], A[i + 1][j], A[i + 1][k], mast); }
    const beam = (p, q, w, h) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]), b = new THREE.BoxGeometry(w, h, l), M = new THREE.Matrix4().lookAt(new THREE.Vector3(p[0], p[2], -p[1]), new THREE.Vector3(q[0], q[2], -q[1]), new THREE.Vector3(0, 1, 0)); b.applyMatrix4(M); s.kit.add(b, steel, (p[0] + q[0]) / 2, (p[2] + q[2]) / 2, -(p[1] + q[1]) / 2); };
    beam(at_(51.6), P(m.a, ring + 3.4, 51.6), .7, .9); beam(P(m.a, ring + 2.6, 50.8), P(m.a, foot(m.a) + 1, 40.2), .6, .7); beam(P(m.a, ring + .6, 50.8), at_(44.5), .4, .45);
    for (const e of [-.35, 0, .35]) s.rod([P(m.a, ring + 3.2, 52.3)[0] + ux * e, P(m.a, ring + 3.2, 52.3)[1] + uy * e, 52.3], at_(86.8), .07, cable, 4);
  }
  // the ring runs straight from mast to mast
  const nodes = MASTS.map((m) => [m.a, hoop(m.a)]); nodes.forEach(([a, r], i) => { const [b, q] = nodes[(i + 1) % 36], c = [0, 2.8].map((d) => [P(a, r + d), P(b, q + d)]); const [[i0, i1], [o0, o1]] = c, z = (p, h) => [p[0], p[1], h]; F.quad(z(o0, 50.8), z(o1, 50.8), z(o1, 52.6), z(o0, 52.6), steel).quad(z(i1, 50.8), z(i0, 50.8), z(i0, 52.6), z(i1, 52.6), steel).quad(z(o0, 52.6), z(o1, 52.6), z(i1, 52.6), z(i0, 52.6), steel).quad(z(i0, 50.8), z(i1, 50.8), z(o1, 50.8), z(o0, 50.8), steel); });

  // --- the wall: seven rows of air cushions, pale metal band, concrete with beam ends, green glass skirt ---------------
  const skin = []; for (let r = 0; r < 7; r++) for (let k = 0; k < 4; k++) { const v = (q) => (r + q / 4) / 7, d = (q) => .1 + 3.7 * v(q) + .42 * Math.sin(Math.PI * q / 4) ** .6, z = (q) => 39.6 + 11.3 * v(q); turn(d(k), z(k), d(k + 1), z(k + 1), k === 0 ? seam : cushion); if (r % 1 === 0 && k === 0) skin.push([d(0) + .5, z(0), .1 + 3.7 * (r + 1) / 7 + .5, 39.6 + 11.3 * (r + 1) / 7]); }
  turn(1.7, 39.5, .1, 39.6, band); turn(1.7, 36.7, 1.7, 39.5, band); turn(1, 36.7, 1.7, 36.7, pale); turn(1, 33.6, 1, 36.7, conc); turn(-1.4, 33.6, 1, 33.6, pale); turn(-1.4, 30, -1.4, 33.6, dark);
  turn(8.8, 24.9, -1.4, 30.2, (i) => pick(glass, .62, 3, i), 216); turn(8.8, 22.9, 8.8, 24.9, (i) => pick(glass, .5, 4, i), 216); turn(1.5, 22.9, 8.8, 22.9, pale); turn(8.9, 21.9, 8.9, 22.95, pale); turn(1.5, 21.9, 8.9, 21.9, pale);
  turn(1.5, low, 1.5, 17.6, conc); turn(1.5, 17.6, 1.5, 21.9, (i) => pick(hall, .5, 5, i), 216);
  for (let i = 0; i < 72; i++) {
    const t = (i + .5) / 72 * TAU, w = .45 / foot(t), g = (d, z, e) => P(t + e * w, foot(t) + d, z), side = (e) => { const q = [g(-1.4, 30.2, e), g(1.9, 32.3, e), g(1.9, 34.4, e), g(-1.4, 34.4, e)]; F.quad(...(e > 0 ? q : q.reverse()), pale); }; side(1); side(-1); F.quad(g(1.9, 32.3, -1), g(1.9, 32.3, 1), g(1.9, 34.4, 1), g(1.9, 34.4, -1), pale).quad(g(-1.4, 30.2, -1), g(-1.4, 30.2, 1), g(1.9, 32.3, 1), g(1.9, 32.3, -1), pale);
    s.rod(g(8.4, 24.95, 0), g(-1.4, 30.3, 0), .1, green, 4); s.rod(g(4.5, low, 0), g(4.5, 21.9, 0), .45, pale, 6);
  }

  for (const [d, z] of [[8.8, 24.9], [5.4, 26.7], [2, 28.5]]) turn(d + .05, z + .05, d - .25, z + .21, green);

  // The raised walkway round the outside, on columns where the street lies lower. It joins the plaza at both ends.
  const OUT = [[254, 115], [262, 117], [270, 114.5], [280, 115], [290, 114], [300, 111.5], [310, 111.5], [320, 114], [330, 125], [340, 124.5], [350, 129], [360, 134], [390, 136], [400, 134], [410, 139], [420, 142], [430, 141], [440, 139], [450, 131], [460, 125], [472, 122]], DECK = [[254, 10.2], [402, 10.2], [410, 11.4], [420, 13.4], [430, 15.9], [472, 15.9]], along = (list, a) => { const i = Math.max(1, list.findIndex((q) => q[0] >= a)), [p, q] = [list[i - 1], list[i]]; return p[1] + (q[1] - p[1]) * (a - p[0]) / (q[0] - p[0]); };
  const rows = []; for (let a = 254; a <= 472; a += 2) { const t = a * RAD, r = Math.max(foot(t) + 6, along(OUT, a)), z = along(DECK, a); rows.push([P(t, foot(t) + 1.5, z), P(t, r, z)]); }
  s.run(rows, paving, { under: .7 }); const rim = rows.map((r) => r[1]), free = (p) => lowered(...p) || s.terrain.ground(p[0], p[1]) < p[2] - 1.2;
  for (let i = 0; i < rim.length - 1; i++) { const [a, b] = [rim[i], rim[i + 1]], f = frame(a, b), z = (u, h) => a[2] + (b[2] - a[2]) * u / f.l + h; if (!free(a) || !free(b)) continue; const q = (u, h, d) => f(u, z(u, h), d), l = f.l; F.quad(q(0, -.9, .12), q(l, -.9, .12), q(l, .75, .12), q(0, .75, .12), pale).quad(q(l, 0, -.1), q(0, 0, -.1), q(0, .75, -.1), q(l, .75, -.1), pale).quad(q(0, .75, .12), q(l, .75, .12), q(l, .75, -.1), q(0, .75, -.1), pale); s.railing([q(0, 0, 0), q(l, 0, 0)], 1.15, green);
    if (i % 3 === 1) { const t = (256 + i * 2 - 1) * RAD, [x, y] = P(t, Math.hypot(a[0] - C[0], a[1] - C[1]) - 1.4), g = lowered(x, y) ? 4 : s.terrain.ground(x, y); s.box(x, y, g - .3, 1, .8, a[2] - g - .3, pale, t); const m = P(t, foot(t) + 1.5), w = Math.hypot(x - m[0], y - m[1]) + 1; s.box((x + m[0]) / 2, (y + m[1]) / 2, a[2] - 1.7, w, .7, 1, pale, t); s.solid([[-.5, -.4], [.5, -.4], [.5, .4], [-.5, .4]].map(([p, q]) => [x + Math.cos(t) * p - Math.sin(t) * q, y + Math.sin(t) * p + Math.cos(t) * q]), a[2] - .8); } }
  // where it runs just above the street the mapped ground is cut away below it: a floor there, so that nobody looks under its edge into nothing
  for (let i = 0; i < rows.length - 1; i++) for (let k = 0; k < 8; k++) {
    const at_ = (j, q) => { const [a, b] = rows[j], x = a[0] + (b[0] - a[0]) * q / 8, y = a[1] + (b[1] - a[1]) * q / 8, g = lowered(x, y) ? -9 : s.terrain.ground(x, y); return [x, y, Math.min(g - .08, a[2] - .74), a[2] - g]; }, c = [at_(i, k), at_(i, k + 1), at_(i + 1, k + 1), at_(i + 1, k)];
    if (c.every((p) => p[3] < 4) && c.some((p) => p[3] > .6)) F.quad(...c.map((p) => p.slice(0, 3)), conc);
  }
  // doors and shutters at street level below it
  for (let a = 258; a < 466; a += 4) { const t = a * RAD, f = frame(P(t, foot(t) + 1.62), P(t + 2.6 * RAD, foot(t + 2.6 * RAD) + 1.62)), g = standing(s, ...P(t, foot(t) + 2.5).slice(0, 2)), kind = rnd(8, a); if (g + 4.4 > along(DECK, a)) continue; F.block(f, 0, g - .5, f.l, g + 3.6, -.3, .06, kind < .4 ? shutter : ink); if (kind > .7) F.glazing(f, .2, f.l - .2, g, g + 3.3, { bay: 1.4, floor: 3.3, list: hall, lit: .7, id: a, line: green, d: .08, out: .14 }); }

  // eight gate blocks: [from, to, how far out]. Blank concrete with green glass at both corners.
  const below = []; for (let a = 257; a < 466; a += 6) { const t = a * RAD, z = along(DECK, a) - .72, [x, y] = P(t, foot(t) + 5.4); if (standing(s, x, y) + 3.4 < z) { s.kit.cyl(.17, .17, .06, 10, bulb, x, z - .03, -y); below.push([x, y, z - .08]); } } s.sparks(below, { c: '#ffdca8', size: .8, power: .8 });      // lamps under the walkway
  const GATES = [[7, 26, 10.4], [67, 92, 13.5], [101, 143, 14], [164, 188, 18.5], [199, 208, 9.4], [223, 240, 9.4], [271, 295, 10.5], [332, 342, 9.8]], block = [], level_ = (a, f) => { const q = a < 254 ? a + 360 : a, h = Math.max(...[0, .5, 1].map((t) => standing(s, ...f(f.l * t, 0, .8).slice(0, 2)))); return q <= 472 && !(a > 112 && a < 254) ? Math.max(h, along(DECK, q)) : h; };
  for (const [a, b, out] of GATES) {
    const n = Math.max(3, Math.round((b - a) / 3)), ts = Array.from({ length: n + 1 }, (_, i) => (a + (b - a) * i / n) * RAD), O = ts.map((t) => P(t, foot(t) + out, 0)), I = ts.map((t) => P(t, foot(t) + 1, 0)), z0 = low, top = 24.8;
    const poly = [...O, ...[...I].reverse()].map((p) => [p[0], p[1]]); block.push(poly); F.flat(poly.map((p) => [...p, top]), tar);
    const mid = Math.floor(n / 2), letter = 'ABCDEFGH'[block.length - 1];
    for (let i = 0; i < n; i++) { const f = frame(O[i], O[i + 1]), end = i === 0 || i === n - 1; if (i === mid && a !== 101) gate(s, F, f, z0, top, letter, level_((a + (b - a) * (i + .5) / n), f)); else if (end) { F.rect(f, 0, z0, f.l, 10, 0, conc); F.glazing(f, 0, f.l, 10, top - .6, { bay: 1.7, floor: 2.4, list: glass, lit: .55, id: 90 + i + a, line: green, w: .09 }); F.rect(f, 0, top - .6, f.l, top, 0, pale); } else { F.rect(f, 0, z0, f.l, top - .9, 0, ribbed).rect(f, 0, top - .9, f.l, top, .05, pale); if (a !== 101 && n > 5 && Math.abs(i - mid) === 2) poster(F, f, level_(a + (b - a) * (i + .5) / n, f) + 4.2, i + a); else if (a !== 101 && Math.abs(i - mid) === 1) lower(s, F, f, level_(a + (b - a) * (i + .5) / n, f)); } }
    for (const f of [frame(I[0], O[0]), frame(O[n], I[n])]) { F.rect(f, 0, z0, f.l, 10, 0, conc); F.glazing(f, 0, f.l, 10, top - .6, { bay: 1.7, floor: 2.4, list: glass, lit: .55, id: 190 + a, line: green, w: .09 }); F.rect(f, 0, top - .6, f.l, top, 0, pale); }
  }

  // Robson Street side: the big outdoor screen (21 x 12 m) and the black canopy over the main doors
  const g = (t) => P(t * RAD, foot(t * RAD) + 14.1), S0 = g(110.5), S1 = g(121.5), sf = frame(S0, S1), su = (sf.l - 21) / 2; F.block(sf, su - .4, 17.4, su + 21.4, 30.2, .1, .9, pale); F.rect(sf, su, 17.8, su + 21, 29.8, .95, ink);
  const door = frame(g(127), g(138)); F.block(door, 1, 16, door.l - 1, 21.5, .1, .6, ink); F.glazing(door, 1.6, door.l - 1.6, 16, 20.4, { bay: 2.2, floor: 4.4, list: hall, lit: .8, id: 77, line: ink, d: .65, out: .75 }); F.block(door, 0, 21.4, door.l, 22.4, .2, 5.5, ink);

  const step = (door.l - 3.2) / 3; glassFront(F, s, door, 1.6, door.l - 1.6, 16.02, 20.4, { d: .86, doors: [0, 1, 2].map((i) => 1.6 + step * (i + .5) - 1.13), bar: ink, land: (x, y) => standing(s, x, y) });

  // inside, seen from the air: two rings of seats round the pitch
  const bowl = (r0, z0, k0, r1, z1, k1, id) => { for (let i = 0; i < 72; i++) { const a = i / 72 * TAU, b = (i + 1) / 72 * TAU, r = (t, d, k) => d + (foot(t) - d) * k; F.quad(P(b, r(b, r0, k0), z0), P(a, r(a, r0, k0), z0), P(a, r(a, r1, k1), z1), P(b, r(b, r1, k1), z1), i % 6 === 0 ? pale : seat[Math.floor(rnd(id, i) * 2.99)]); } };
  bowl(58, 7, 0, 58, 17, .45, 1); bowl(58, 21, .45, 58, 38, .95, 2); round((t) => 58 + (foot(t) - 58) * .45, 17, (t) => 58 + (foot(t) - 58) * .45, 21, dark, 72);
  const c = Math.cos(33 * RAD), n = Math.sin(33 * RAD), field = (x, y) => [C[0] + x * c - y * n, C[1] + x * n + y * c, 6.4]; F.flat(Array.from({ length: 48 }, (_, i) => P(i / 48 * TAU, 60, 6.3)), tar); F.flat([field(-56, -36), field(56, -36), field(56, 36), field(-56, 36)], grass);
  for (const [x0, y0, x1, y1] of [[-53, -34, 53, -33.8], [-53, 33.8, 53, 34], [-53, -34, -52.8, 34], [52.8, -34, 53, 34], [-.1, -34, .1, 34], [-36.5, -20, -36.3, 20], [36.3, -20, 36.5, 20]]) F.flat([[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(([x, y]) => { const p = field(x, y); p[2] += .05; return p; }), fabric);
  F.done();

  s.solid(Array.from({ length: 72 }, (_, i) => { const t = i / 72 * TAU; return P(t, foot(t) + 1.6).slice(0, 2); }), 58); for (const b of block) s.solid(b, 24.8);

  // The fabric over the opening slides out from the hub when it rains and after dark, and gathers there on a dry day.
  const lid = s.part((k) => { for (let i = 0; i < 36; i++) { const a0 = i / 36 * TAU, a1 = (i + 1) / 36 * TAU, rows = []; for (let q = 0; q <= 12; q++) { const row = []; for (let j = 0; j <= 4; j++) { const t = a0 + (a1 - a0) * j / 4, r = 9.2 + (hole(t) - 9.6) * q / 12, z = 64.6 - 2 * (q / 12) ** 2 + .5 * Math.sin(Math.PI * j / 4) * (.6 + .4 * Math.abs(Math.sin(q * Math.PI / 4))); row.push([Math.cos(t) * r, z, -Math.sin(t) * r]); } rows.push(row); } k.loft(rows, fabric); } });
  lid.position.set(C[0], 0, -C[1]); let open = null, time = 0;
  // At night 1,728 lamps behind the cushions and others on the ring and the masts light wall and roof in the same slowly changing
  // colour (lumenpulse.com/projects/4/bc-place). Which colours and how fast: lights.json.
  const show = new Show(lights['BC Place'], 'BC Place').mirrored(...C, 112, 38, .8), uC = { value: show.now };
  const domePos = [], domeAt = [], domeIdx = []; for (const rows of shell) { const o = domePos.length / 3, L = rows.length - 1, W = rows[0].length - 1; rows.forEach((row, i) => row.forEach(([x, y, z], j) => { domePos.push(x, y + .22, z); domeAt.push(i / L, Math.sin(Math.PI * j / W)); })); for (let i = 0; i < L; i++) for (let j = 0; j < W; j++) { const a = o + i * (W + 1) + j, b = a + W + 1; domeIdx.push(a, a + 1, b, a + 1, b + 1, b); } }
  const glowPos = []; for (const [d0, z0, d1, z1] of skin) for (let i = 0; i < 72; i++) { const a = i / 72 * TAU, b = (i + 1) / 72 * TAU, q = [P(a, foot(a) + d0, z0), P(b, foot(b) + d0, z0), P(b, foot(b) + d1, z1), P(a, foot(a) + d1, z1)].map(([x, y, z]) => [x, z, -y]); for (const v of [0, 1, 2, 0, 2, 3]) glowPos.push(...q[v]); }
  const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(glowPos, 3)); const glow = new THREE.Mesh(gg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uNight: U.uNight, uC }, vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform float uNight; uniform vec3 uC; varying vec3 vP; void main(){ float v = (vP.y - 39.6) / 11.3; float row = .55 + .45 * abs(sin(v * 21.99)); gl_FragColor = vec4(uC * row * mix(.95, .5, v), uNight * .88);\n#include <colorspace_fragment>\n }` })); glow.renderOrder = 4; s.extra.push(glow);
  const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.Float32BufferAttribute(domePos, 3)); dg.setAttribute('uv', new THREE.Float32BufferAttribute(domeAt, 2)); dg.setIndex(domeIdx);
  const dome = new THREE.Mesh(dg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4, uniforms: { uNight: U.uNight, uC }, vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform float uNight; uniform vec3 uC; varying vec2 vU; void main(){ float edge = smoothstep(.62, 1., vU.x), lit = .2 + .2 * vU.x + .35 * edge; gl_FragColor = vec4(uC * lit * (.5 + .5 * vU.y), uNight * .9);\n#include <colorspace_fragment>\n }` })); dome.renderOrder = 4; s.extra.push(dome);
  // light under the glass skirt falls on the plaza and the walkway (estimated)
  for (let a = 6; a < 366; a += 12) { const q = P(a * RAD, foot(a * RAD) + 7, 21.6); s.lamp(...q, 6, { reach: 15, power: .55, glow: false }); }

  // the screen: slow bars of colour, our own pattern
  const cells = 12, bars = s.part((k) => { for (let i = 0; i < cells; i++) k.box(21 / cells - .12, 2 + 8 * Math.abs(Math.sin(i * .9)), .05, { c: ['#d9e6e4', '#3e8f97', '#e0843c', '#2d5f86'][i % 4], r: .4, glow: .55 }, -10.5 + (i + .5) * 21 / cells, 0, 0); }); const sm = sf(su + 10.5, 23.8, 1); bars.position.set(sm[0], sm[2], -sm[1]); bars.rotation.y = sf.a;
  s.moving.push((dt, w) => {
    const d = Math.hypot(w.x - C[0], w.y - C[1]); time += dt; show.update(U.uTime.value); glow.visible = dome.visible = U.uNight.value > .02; const want = U.uWet.value > .25 || U.uNight.value > .5 ? 1 : .16; open = open === null ? want : open + Math.max(-dt / 25, Math.min(dt / 25, want - open)); lid.scale.set(open, 1, open); bars.visible = d < 420; bars.scale.y = .75 + .25 * Math.sin(time * .8);
  });

  // plaza: four runners in a line, each larger than the one before, on a low granite strip
  near(s, [512, -797], 220, (d) => {
    const from = [518.9, -803.4], dir = [-Math.SQRT1_2, Math.SQRT1_2], side = [dir[1], -dir[0]], q = (u, v) => [from[0] + dir[0] * u + side[0] * v, from[1] + dir[1] * u + side[1] * v], zAt = (u) => d.terrain.ground(...q(u, 0)) + .15; for (let u = -3; u < 23; u += 2) d.slab([[u, -1.7], [u + 2, -1.7], [u + 2, 1.7], [u, 1.7]].map(([a, b]) => [...q(a, b), zAt(a) + .18]), .5, { top: granite });
    [1.05, 1.25, 1.5, 1.8].forEach((h, i) => { const [x, y] = q(i * 6.2, 0), z = zAt(i * 6.2), J = (f, l, up) => [x + (dir[0] * f + side[0] * l) * h, y + (dir[1] * f + side[1] * l) * h, z + .18 + up * h], limb = (a, b, r) => { d.rod(a, b, r * h, bronze, 7); d.kit.ball(r * h, bronze, b[0], b[2], -b[1], 7); };
      const e = i % 2 ? 1 : -1; limb(J(0, 0, .92), J(.1, 0, 1.45), .17); const hd = J(.16, 0, 1.68); d.kit.ball(.135 * h, bronze, hd[0], hd[2], -hd[1], 10); limb(J(0, e * .09, .92), J(.3, e * .09, .52), .085); limb(J(.3, e * .09, .52), J(.16, e * .09, .06), .06); limb(J(.16, e * .09, .06), J(.34, e * .09, .05), .05); limb(J(0, -e * .09, .92), J(-.12, -e * .09, .5), .08); limb(J(-.12, -e * .09, .5), J(-.42, -e * .09, .22), .055); limb(J(-.42, -e * .09, .22), J(-.36, -e * .09, .05), .05);
      for (const a of [1, -1]) { limb(J(.1, a * .19, 1.4), J(.1 - a * e * .2, a * .24, 1.12), .055); limb(J(.1 - a * e * .2, a * .24, 1.12), J(.3 - a * e * .14, a * .18, 1.12 + .08), .045); } d.solid([[-.4, -.4], [.4, -.4], [.4, .4], [-.4, .4]].map(([p, v]) => q(i * 6.2 + p, v)), z + 2 * h); });
  });
  s.hem();
}

// ---- street level of the gate blocks (doors, letters and pictures are guesses; the real ones carry other names and posters) ----
const bulb = { c: '#ffe6bd', r: .4, glow: 1 }, bright = { c: '#eef1ee', r: .4, glow: .55 }, tones = ['#1f5f66', '#e0a13a', '#c24d36', '#f0e7d2', '#35507a'].map((c) => ({ c, r: .8 }));
// a glass entrance hall in the middle of a block, with a big letter over it
function gate(s, F, f, z0, top, letter, z) {
  const h = z + 3.6, a = .5, b = f.l - .5; F.rect(f, 0, z0, f.l, z, 0, conc).rect(f, 0, z, a, h, 0, conc).rect(f, b, z, f.l, h, 0, conc).rect(f, 0, h, f.l, top - .9, 0, ribbed).rect(f, 0, top - .9, f.l, top, .05, pale);
  room(F, s, f, a, b, z + .02, h, { kind: 'lobby', id: letter.charCodeAt(0), d: -.25, deep: 5, doors: [f.l / 2 - 2.4, f.l / 2 + .1], bar: ink, land: (x, y) => Math.max(standing(s, x, y), z) });
  F.block(f, .1, h, f.l - .1, h + .5, 0, 2.6, ink); const t = `GATE ${letter}`, size = Math.min(.95, (f.l - 1) / textWidth(t, 1)); F.block(f, .1, h + .5, f.l - .1, h + .9 + size, 2.4, 2.56, green, { back: true }); letters(F, f, t, (f.l - textWidth(t, size)) / 2, h + .7, size, 2.62, bright);
  const q = [1.4, f.l - 1.4].map((u) => f(u, h - .06, 1.6)); for (const [x, y, k] of q) s.kit.cyl(.14, .14, .05, 10, bulb, x, k + .03, -y); s.sparks(q, { c: '#ffe3b8', size: .8, power: .8 });
}
// a large framed picture on a blank wall: hills, sea and sun in our own colours
function poster(F, f, z, id) {
  const w = Math.min(5, f.l - .8), a = (f.l - w) / 2, T = z + 7.4, c = (i) => tones[(Math.round(id) + i) % 5], at = (u, k) => [a + .15 + u * (w - .3), z + .15 + k * 7.1]; F.block(f, a, z, a + w, T, 0, .16, ink).rect(f, ...at(0, 0), ...at(1, 1), .18, c(3));
  F.shape(f, [at(0, 0), at(1, 0), at(1, .34), at(.6, .27), at(.25, .36), at(0, .3)], .19, .2, c(0)); F.shape(f, [at(0, .3), at(.25, .36), at(.6, .27), at(1, .34), at(1, .5), at(.72, .68), at(.45, .44), at(.2, .58), at(0, .46)], .19, .2, c(1)); F.shape(f, Array.from({ length: 16 }, (_, i) => at(.72 + Math.cos(i / 8 * Math.PI) * .11, .83 + Math.sin(i / 8 * Math.PI) * .072)), .19, .2, c(2));
}
// beside the doors: a service door, a ticket window and a low concrete base
function lower(s, F, f, z) {
  F.block(f, 0, z - .4, f.l, z + .5, 0, .14, conc); F.block(f, .7, z - .1, 1.9, z + 2.4, 0, .1, green).rect(f, .78, z, 1.82, z + 2.32, .12, ink); F.block(f, 2.7, z + 1, f.l - .7, z + 2.5, 0, .12, ink).rect(f, 2.8, z + 1.1, f.l - .8, z + 2.4, .14, hall[0]).block(f, 2.6, z + .92, f.l - .6, z + 1, 0, .5, pale).block(f, 2.6, z + 2.6, f.l - .6, z + 2.72, 0, 1, green);
}
