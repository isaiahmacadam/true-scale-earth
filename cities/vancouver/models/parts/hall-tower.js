// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The clock tower of Heritage Hall from its round arches up: the louvres, four dials under round hoods, the steep slate roof and the winged beasts at its corners.
// Source: two openly licensed photos and the laser scan of 2016, see hall-parts.js. The clock of 1915 is by J. B. Joyce & Co., Whitchurch.
// Estimated: the sides to the south and to the east, where the roof of the hall leans against the tower, and the exact shape of the beasts.
// 3D made with: Claude Opus 5.6
import { face, hands } from '../../../../src/world/clockface.js';
import { arc, fill, flat, mould, ogive, rib, wall } from '../../../../src/world/gothic.js';
import { DEEP, NICHE } from './hall-walls.js';
import { CROWN, NO, TOWER, around, brick, carved, copper, dark, east, frame, from, garland, iron, joint, lathe, lead, leaf, make, north, pane, pt, reveal, roll, scales, slate, south, square, stone, stop, trim, west } from './hall-parts.js';

const { u: U, v: V, h: H } = TOWER, SPRING = 63.95, SHAFT = 71.55, sides = [[from(north(V + H), -U), true], [from(west(U - H), -V), true], [from(south(V - H), U), false], [from(east(U + H), V), false]];
const RING = [[.68, -.02], [.68, .1], [.6, .14], [.38, .14], [.35, .08], [.05, .08], [0, .04], [0, -DEEP]];
// the stage with the round arch, two sides of it; on the other two the brick is plain
function arch(F, f) {
  const o = ogive(0, NICHE, 62.95, SPRING, NICHE, 9), g = ogive(0, .95, 63.2, SPRING, .95, 8); F.rect(f, -H, 62.95, -NICHE, 64, 0, brick).rect(f, NICHE, 62.95, H, 64, 0, brick); wall(F, f, -NICHE, NICHE, 63.0, arc(o, 0, F.far ? 3 : 9), [[g, 0]], brick, -DEEP);
  mould(F, f, o, F.far ? [[.68, .1], [0, .1], [0, -DEEP]] : RING, trim, { foot: null, n: F.far ? 3 : 9 }); mould(F, f, g, F.far ? [[0, -DEEP], [0, -.55]] : [[.1, -DEEP], [.1, -DEEP + .05], [0, -DEEP + .03], [0, -.55]], stone); fill(F, f, g, -.55, pane(.3, f(0, 0)[0] * 9, 3)); F.quad(f(-.95, 63.2, -DEEP), f(.95, 63.2, -DEEP), f(.95, 63.2, -.55), f(-.95, 63.2, -.55), trim);
  for (const x of [-.34, .34]) F.bar(f, x - .04, 63.2, x + .04, SPRING + .86, -.55, -.45, frame); F.bar(f, -.95, 63.98, .95, 64.06, -.55, -.46, frame); if (!F.far) mould(F, f, g, [[0, -.44], [-.08, -.44], [-.08, -.55]], frame);
  F.shape(f, [[-.17, 65.22], [.17, 65.22], [.29, 66.36], [-.29, 66.36]], 0, .24, trim); F.block(f, -.36, 66.34, .36, 66.47, 0, .33, trim, NO); if (F.far) return;
  // the joints of the stones in the ring, and the bricks that stand on end round the window
  F.fine(() => { const spoke = (a, r0, r1, d, w, st) => { const c = Math.cos(a), s = Math.sin(a), p = (r, k) => f(-c * r + s * k, SPRING + s * r + c * k, d); F.quad(p(r1, -w), p(r0, -w), p(r0, w), p(r1, w), st); }; for (let i = 1; i < 15; i++) if (i !== 7 && i !== 8) { const a = i / 15 * Math.PI; spoke(a, NICHE + .06, NICHE + .34, .083, .007, joint); spoke(a, NICHE + .39, NICHE + .6, .143, .007, joint); } for (let i = 1; i < 44; i++) spoke(i / 44 * Math.PI, 1.06, 1.5, -DEEP + .004, .005, joint); });
}
function louvre(F, f) {
  const a = 1.22, z0 = 67.72, z1 = 70.3, d = -.34; F.rect(f, -a, z0, a, z1, d, iron); reveal(F, f, [-a, z0, a, z1], d, brick, trim); F.block(f, -a - .2, 67.46, a + .2, z0, 0, .16, trim, NO); for (const x of [-a, -.44, .36, a - .08]) F.bar(f, x, z0, x + .08, z1, d, d + .16, frame); F.bar(f, -a, z1 - .09, a, z1, d, d + .16, frame);
  const n = F.far ? 6 : 17; for (let i = 0; i < n; i++) { const z = z0 + (z1 - z0) * i / n, h = (z1 - z0) / n; F.quad(f(-a, z, d + .13), f(a, z, d + .13), f(a, z + h * .72, d + .02), f(-a, z + h * .72, d + .02), slats); }
  // the plate of stone over it, and the one that carries the dial, on three small blocks at each end
  F.block(f, -1.3, z1, 1.3, 70.98, 0, .04, stone, NO); F.shape(f, [[-1.52, 70.62], [-1.02, 70.62], [-1.0, 70.76], [-.86, 70.94], [.86, 70.94], [1.0, 70.76], [1.02, 70.62], [1.52, 70.62], [1.52, 72.38], [-1.52, 72.38]], 0, .11, stone);
  for (const e of [-1, 1]) for (const k of [1.1, 1.27, 1.44]) F.block(f, e * k - .06, 70.44, e * k + .06, 70.63, 0, .1, trim, NO); garland(F, f, -1.24, 1.24, 71.98, .64, .11, carved, .19);
}
const slats = { c: '#50555a', r: .7 }, dial = { c: '#dcd8c8', r: .5, glow: .5 }, ink = { c: '#1a1a1a', r: .6 }, R = .92, ZC = 72.38, FACE = .13;
const TOP = [[0, 71.3, 1], [.05, 71.31], [.05, 71.5], [.09, 71.53], [.09, 71.58], [.02, 71.6, 1], [.02, 71.84, 1], [.07, 71.88], [.12, 71.97], [.28, 72.0], [.36, 72.08], [.46, 72.12, 1], [.46, 72.23], [.54, 72.33, 1], [.54, 72.4, 1], [0, 72.52, 1]];
function clock(F, f) {
  const o = ogive(0, 1.2, 71.6, ZC, 1.2, 10); mould(F, f, o, [[.34, -1.9], [.34, .5]], lead, { foot: 72.3, n: F.far ? 4 : 10 }); mould(F, f, o, F.far ? [[.34, .5], [.2, .56], [0, .11]] : [[.34, .5], [.3, .56], [.22, .56], [.18, .47], [.12, .44], [.08, .3], [0, .27], [0, .11]], trim, { foot: 72.1, n: F.far ? 4 : 10 }); fill(F, f, o, .11, stone, { from: 72.3 });
  for (const [a, b] of [[-1.54, -1.2], [1.2, 1.54]]) F.quad(f(a, 72.1, .11), f(b, 72.1, .11), f(b, 72.1, .56), f(a, 72.1, .56), trim);
  const ring = (r, n = 28) => Array.from({ length: n }, (_, i) => [Math.cos(i / n * Math.PI * 2) * r, ZC + Math.sin(i / n * Math.PI * 2) * r]); face(F, f, 0, ZC, R, FACE, { dial, ink, star: true, lift: .06 }); if (F.far) return; rib(F, f, ring(1.0), .16, .1, .22, trim, { closed: true, chamfer: .03 });
  F.fine(() => { for (let i = 0; i < 36; i++) { const a = i / 36 * Math.PI * 2, x = Math.cos(a) * 1.13, z = ZC + Math.sin(a) * 1.13; F.block(f, x - .035, z - .035, x + .035, z + .035, .11, .19, carved, NO); } });
}
function shaft(F) {
  sides.forEach(([f, front]) => {
    if (front) { arch(F, f); wall(F, f, -H, H, 64, SHAFT, [[ogive(0, NICHE + .02, 63.9, SPRING, NICHE + .02, 9), 0], [flat(0, 1.22, 67.72, 70.3), 0]], brick); } else { wall(F, f, -H, H, 62.3, SHAFT, [[flat(0, 1.22, 67.72, 70.3), 0]], brick); }
    louvre(F, f); clock(F, f);
  });
  // the piers at the corners carry a piece of the cornice, a block of stone and the ledge from which the arches spring
  const k = (H - NICHE) / 2 + .02, c = H - k; for (const [x, y] of [[-1, 1], [-1, -1], [1, 1]]) { const p = square(U + x * c, V + y * c, k); around(F, CROWN, trim, p, true, 2); around(F, [[.58, 62.95, 1], [.5, 62.99], [.1, 63.08, 1], [.1, 63.14], [.03, 63.18, 1], [.03, 63.72, 1], [.07, 63.75], [.1, 63.8], [.24, 63.84, 1], [.24, 63.93], [.28, 63.97, 1], [.28, 64.0], [0, 64.06, 1]], trim, p, true, 2); }
  F.fine(() => { for (const [f] of sides.slice(0, 2)) for (const e of [-1, 1]) for (let i = 0; i < 10; i++) { const x = e * (NICHE - .1 + i * .172); F.block(f, x - .045, 62.47, x + .045, 62.59, .13, .25, trim, { back: false, top: false }); } });
  // the cornice under the roof runs from hood to hood round every corner
  const C = 1.5, L = [[U - C, V + H, U - H, V + H, U - H, V + C], [U - H, V - C, U - H, V - H, U - C, V - H], [U + C, V - H, U + H, V - H, U + H, V - C], [U + H, V + C, U + H, V + H, U + C, V + H]]; for (const [a, b, d, e, g, h] of L) around(F, TOP, trim, [pt(a, b), pt(d, e), pt(g, h)], false, 2); for (const [f] of sides) { stop(F, f, C, TOP, trim, false); stop(F, f, -C, TOP, trim, true); }
}
// The roof: four steep sides of slate, a leaf at every step of its corners, a band of leaves and iron arches round the flat top
const Z = [72.5, 77.25], W0 = 2.9, W1 = 1.27, diag = (x, y) => { const q = Math.SQRT1_2; return (k, z, d = 0) => pt(U + x * k * q - y * d * q, V + y * k * q + x * d * q, z); };
export function spire(F, u, v, [z0, z1], [a, b], c = a, st = scales) {
  const e = c - (a - b), p = [[u - a, v - c], [u + a, v - c], [u + a, v + c], [u - a, v + c]].map((q) => pt(...q)), q = [[u - b, v - e], [u + b, v - e], [u + b, v + e], [u - b, v + e]].map((r) => pt(...r));
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; F.quad([...p[i], z0], [...p[j], z0], [...q[j], z1], [...q[i], z1], st); }
  if (F.far) return q; for (let i = 0; i < 4; i++) { const A = [...p[i], z0], B = [...q[i], z1], n = Math.round((z1 - z0) / .36), o = [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([x, y]) => [-x, -y])[i], at = (t, k, s) => { const w = [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t]; return [w[0] + (o[0] - s * o[1]) * k * .7, w[1] + (o[1] + s * o[0]) * k * .7, w[2]]; }; if (!F.mute) F.s.rod(at(0, .03, 0), at(1, .03, 0), .05, dark, 5);
    F.fine(() => { for (let k = 0; k < n; k++) { const t = (k + .15) / n, t2 = (k + .95) / n, m = at(t, .19, 0); F.tri(at(t, .02, -1.6), m, at(t2, .06, 0), dark).tri(m, at(t, .02, 1.6), at(t2, .06, 0), dark).tri(at(t, .02, 1.6), m, at(t, .02, -1.6), dark); } }); } return q;
}
// a sitting beast with wings; h: outwards from the middle of the tower, height, to the side
const both = (F, h, poly, d0, d1, st) => { F.shape(h, poly, d0, d1, st); F.shape((x, z, d) => h(-x, z, -d), poly.map(([x, z]) => [-x, z]), d0, d1, st); };
function beast(F, h, k, z) {
  const n = .8, g = (x, y, d = 0) => h(k + x * n, z + y * n, d * n), oval = (x, y, a, b, m = 10) => Array.from({ length: m }, (_, i) => [x + Math.cos(i / m * Math.PI * 2) * a, y + Math.sin(i / m * Math.PI * 2) * b]);
  both(F, g, [[-.3, 0], [.3, 0], [.32, .09], [.2, .16], [.24, .34], [.3, .52], [.24, .7], [.08, .78], [-.08, .66], [-.16, .42], [-.36, .24], [-.4, .08]], 0, .12, dark); if (F.far) return;
  both(F, g, [[.0, .68], [.2, .62], [.3, .74], [.44, .8], [.4, .88], [.28, .92], [.2, 1.0], [.12, .96], [.04, .84]], 0, .08, dark); F.fine(() => { both(F, g, oval(-.16, .2, .2, .19), .1, .16, dark); both(F, g, oval(.18, .42, .12, .2), .1, .15, dark); });
  // wings: five long feathers each, spread upwards and curling forward at the tips
  for (const e of [-1, 1]) { const w = (x, y, d) => g(x, y, e * (.13 + Math.max(0, y - .4) * .34) + d); for (let i = 0; i < 5; i++) { const a = 1.0 + i * .24, l = [.62, .74, .8, .72, .56][i], c = [Math.cos(a), Math.sin(a)], o = [-.06, .5], p = (u, v) => [o[0] + c[0] * u - c[1] * v + (u * u) * .28, o[1] + c[1] * u + c[0] * v]; both(F, w, [p(0, -.06), p(l * .55, -.085), p(l * .95, -.05), p(l, .02), p(l * .8, .085), p(l * .4, .08), p(0, .06)], 0, .028 + .008 * i, dark); } }
}
export const POLE = [U + .1, V - .15];
function roof(F) {
  const z = Z[1], c = square(U, V, W1); spire(F, U, V, Z, [W0, W1]); F.cornice(c, F.far ? [[0, z - .1], [.12, z + .1], [.12, z + .4], [0, z + .45]] : [[-.03, z - .12], [.05, z - .1], [.09, z], [.05, z + .06], [.05, z + .3], [.13, z + .36], [.13, z + .44], [-.1, z + .5]], dark); F.flat(square(U, V, W1 + .1).map((p) => [...p, z + .46]), copper);
  for (const [x, y] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) beast(F, diag(x, y), W1 * Math.SQRT2 - .12, z + .46);
  F.fine(() => { const y = z + .48; for (const [f] of sides) { const d = W1 - H; for (let i = -3; i <= 3; i++) leaf(F, f, i * .33, z + .05, Math.PI / 2, .3, .1, d + .05, .07, dark); for (const [r, m] of [[.72, 0]]) { const half = Array.from({ length: 11 }, (_, i) => [m - Math.cos(i / 10 * Math.PI) * r, y + .05 + Math.sin(i / 10 * Math.PI) * r * .95]); rib(F, f, half, .05, d - .03, d + .03, iron); rib(F, (a, b, e = 0) => f(-a, b, 2 * d - e), half, .05, d - .03, d + .03, iron); for (const e of [-1, 1]) roll(F, f, e * .22, y + .22, .13, d - .025, d + .025, iron, e, { turns: 1, n: 9 }); } } lathe(F, pt(...POLE), [[.3, z + .46], [.3, z + .6], [.14, z + .75], [.2, z + .95], [.1, z + 1.1]], dark, { sides: 10 }); });
  if (!F.mute) F.s.rod([...pt(...POLE), z + .4], [...pt(...POLE), 87.7], .06, white, 8);
  F.fine(() => lathe(F, pt(...POLE), [[.02, 87.65], [.11, 87.74], [.11, 87.8], [.02, 87.9]], white, { sides: 8 }));
}
const white = { c: '#d9d9d4', r: .5 };
export function base(s) { s.flag('canada', ...pt(...POLE), 87.45, 2.7); hands(s, sides.map(([f]) => [f, 0, ZC, R, FACE + .05]), ink); }
export const parts = [make([...pt(U, V), 68], 7, shaft), make([...pt(U, V), 78], 9, roof)];
