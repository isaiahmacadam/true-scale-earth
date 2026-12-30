// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The Canoe Bridge at Olympic Village: a deck of steel grating that arches gently between two thick white tubes which stay level and turn down at both ends,
// hung from them by a zigzag of thinner tubes, with grey posts that lean out like the ribs of a canoe, a hand rail with a line of light below it, and slanted legs in the water.
// Place, length, arch, widths and heights: federal laser scan 2016. Tubes, posts, floor and their colours: Guilhem Vellut, "Olympic Village (5548785417)",
// Wikimedia Commons, 2011, CC BY 2.0, looked at only. That it follows the ribs of a canoe or kayak, its 40 m and the open steel grid
// of its floor, which lets daylight through to the water: https://miss604.com/2013/01/vancouver-icons-canoe-bridge/ (2013) and
// https://viewpointvancouver.ca/2008/04/01/new-stuff-2-the-olympic-village-passerelle/ (2008), read December 2026. Guessed: how deep
// the thick tubes go down at the ends, the line of light, how many posts and thin tubes there are, where each leg stands. The boardwalk
// at its east end: canoe-bridge-landing.js.
// 3D made with: Claude Opus 5.6, GPT-6.3 Astra (support contact)
import { pile } from '../../../src/city/columns.js';
import { FINISH } from '../../../src/world/site.js';
import { visited } from '../../../src/world/later.js';

export const at = { x: 983, y: -1393.7, radius: 24 };
export const A = [962.95, -1393.2], B = [1002.7, -1394.25];
export const L = Math.hypot(B[0] - A[0], B[1] - A[1]), U = [(B[0] - A[0]) / L, (B[1] - A[1]) / L], END = 4.12, CHORD = 5.0;
export const P = (u, v, z) => [A[0] + U[0] * u - U[1] * v, A[1] + U[1] * u + U[0] * v, z];      // u along the bridge, v to its north side
const deck = (u) => END + .76 * (1 - ((u - L / 2) / (L / 2)) ** 2);
export const planks = { c: '#4a4845', r: .95, finish: FINISH.strips, run: Math.atan2(U[1], U[0]) + Math.PI / 2 }, edge = { c: '#6f757a', r: .6, m: .4 };
const white = { c: '#d3d6d6', r: .5, m: .1 }, rib = { c: '#8d959b', r: .5, m: .35 }, metal = { c: '#a9adae', r: .4, m: .7 }, rust = { c: '#8a6b3c', r: .95 };
export const HALF = 1.52;
const grid = { c: '#4c5156', r: .72, m: .35 }, OUT = 2.95, TOP = 1.86, RIBS = 25, FAT = .21, EDGE = 1.64;      // m from the middle: the thick tubes, the posts' heads, the tube below the edge of the floor; half as thick as the thick tubes

export function build(s) {
  const n = 20, us = Array.from({ length: n + 1 }, (_, i) => L * i / n), side = (v, dz = 0) => us.map((u) => P(u, v, deck(u) + dz));
  s.run(us.map((u) => [P(u, -HALF, deck(u)), P(u, HALF, deck(u))]), [grid], { step: 4, under: .3 });
  const l = side(HALF), r = side(-HALF); for (let i = 0; i < n; i++) { const low = ([x, y, z]) => [x, y, z - .3]; s.panel(low(r[i]), low(r[i + 1]), r[i + 1], r[i], edge).panel(low(l[i + 1]), low(l[i]), l[i], l[i + 1], edge).panel(low(l[i]), low(l[i + 1]), low(r[i + 1]), low(r[i]), edge); }
  for (const e of [0, L]) s.panel(P(e - .16, -HALF - .1, END + .012), P(e + .16, -HALF - .1, END + .012), P(e + .16, HALF + .1, END + .012), P(e - .16, HALF + .1, END + .012), metal);
  for (const v of [1, -1]) {
    // the thick level tube. At both ends it turns down in a round knee and goes into the wall of the quay and the beach.
    const tube = (pts, r, n) => s.kit.tube(pts.map(([x, y, z]) => [x, z, -y]), r, white, n, 12), knee = [[-.35, 1.2], [.1, 3.7], [.2, 4.3], [.42, 4.7], [.75, 4.93], [1.15, CHORD], [1.6, CHORD]];
    for (const e of [0, 1]) tube(knee.map(([u, z]) => P(e ? L - u : u, OUT * v, z)), FAT, 14);
    s.rod(P(1.5, OUT * v, CHORD), P(L - 1.5, OUT * v, CHORD), FAT, white, 12);
    const low = (u) => deck(u) - .2, edges = us.map((u) => P(u, EDGE * v, low(u))); tube(edges, .12, 20);
    // in to the floor: tubes in a zigzag below it, and thin ones, nearly level, to the heads of the posts
    const bays = 12, d = L / bays; for (let i = 0; i < bays; i++) { const u0 = Math.max(.9, i * d), u1 = Math.min(L - .9, (i + 1) * d), m = (i + .5) * d; s.rod(P(u0, OUT * v, CHORD), P(m, EDGE * v, low(m)), .1, white, 8).rod(P(m, EDGE * v, low(m)), P(u1, OUT * v, CHORD), .1, white, 8); }
    for (let i = 1; i < RIBS - 1; i += 2) { const u = .45 + (L - .9) * i / (RIBS - 1); s.rod(P(u, OUT * v, CHORD + .1), P(u, (TOP + .3) * v, deck(u) + .96), .055, white, 7); }
    // legs: they meet the water close together and spread below the bridge
    for (const [foot, head] of [[15, 13.3], [16.7, 16.3], [18.6, 21]]) { const top = low(head), a = P(foot, 1.3 * v, -3), b = P(head, EDGE * v, top), t = 4.2 / (top + 3), k = a.map((q, i) => q + (b[i] - q) * t); s.rod(a, k, .14, rust, 9).rod(k, b, .135, white, 9); pile(s, a, k, .14, 9); pile(s, k, b, .135, 9); }
    for (let i = 0; i < RIBS; i++) {      // a plate that widens upward, with a bracket at its top that reaches out
      const u = .45 + (L - .9) * i / (RIBS - 1), z = deck(u), t = .02, plate = [[HALF + .02, -.12], [HALF + .17, -.12], [TOP + .15, .92], [TOP + .36, .99], [TOP + .36, 1.06], [TOP - .02, 1.06]], q = (k, o) => P(u + o, plate[k][0] * v, z + plate[k][1]);
      for (const o of [-t, t]) for (const [a, b, c, e] of [[0, 1, 2, 5], [5, 2, 3, 4]]) { const f = [q(a, o), q(b, o), q(c, o), q(e, o)]; s.panel(...((o > 0) === (v > 0) ? f : f.reverse()), rib); }
      for (const [a, b] of [[5, 0], [1, 2], [2, 3], [4, 5]]) { const f = [q(a, -t), q(b, -t), q(b, t), q(a, t)]; s.panel(...(v > 0 ? f : f.reverse()), rib); }
    }
    for (let i = 0; i < n; i++) s.rod(P(us[i], (TOP - .06) * v, deck(us[i]) + 1.09), P(us[i + 1], (TOP - .06) * v, deck(us[i + 1]) + 1.09), .032, metal, 7);
    for (let i = 0; i < n; i += 2) { const a = P(us[i], TOP * v, 0), b = P(us[i + 2], TOP * v, 0); s.rails.push(a[0], a[1], b[0], b[1], Math.max(deck(us[i]), deck(us[i + 2])) + 1.1, END - .4); }
    for (let i = 0; i < 9; i++) { const u = L * (i + .5) / 9, [x, y] = P(u, 1.7 * v, 0); s.lamp(x, y, deck(u) + 1.9, 1.9, { reach: 5, power: .22, glow: i % 3 === 1 }); }      // counted as higher than the strip hangs, or the rail itself would stay dark
  }
  visited(s, [at.x, at.y], 130, [(d) => {
    const strip = (a, b, w, st) => { const t = [(b[1] - a[1]), -(b[0] - a[0])], k = Math.hypot(...t), o = [t[0] / k * w, t[1] / k * w]; d.panel([a[0] + o[0], a[1] + o[1], a[2]], [b[0] + o[0], b[1] + o[1], b[2]], [b[0] - o[0], b[1] - o[1], b[2]], [a[0] - o[0], a[1] - o[1], a[2]], st); };
    for (let k = 0; k < 13; k++) { const v = -1.38 + 2.76 * k / 12, q = side(v, .008); for (let i = 0; i < n; i++) strip(q[i], q[i + 1], .009, metal); }      // metal strips against slipping
    for (const v of [1, -1]) {
      for (let h = 0; h < 7; h++) { const f = (h + 1) / 8, w = (HALF + .06 + (TOP - .04 - HALF - .06) * f) * v, q = side(w, f * 1.02 - .02); for (let i = 0; i < n; i++) d.rod(q[i], q[i + 1], .006, metal, 3); }
      const g = side((TOP - .1) * v, 1.045); for (let i = 0; i < n; i++) d.rod(g[i], g[i + 1], .011, light, 4);
    }
  }]);
}
const light = { c: '#ffe2b4', r: .5, glow: 1.4 };
