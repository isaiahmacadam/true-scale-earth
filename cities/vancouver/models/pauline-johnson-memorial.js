// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Pauline Johnson's memorial among the trees at Ferguson Point, over the place where her ashes lie: rough boulders with her portrait cut into the highest one, and
// a basin beside them. Put up in 1922 by the Women's Canadian Club. Place: the small clearing
// in the trees by the way into the car park, from heritagesitefinder.ca; the City's list puts it 30 m away on the road. The trees hide it from the laser scan.
// The big stones, portrait, name, small plate and the flat stones in front: Wikimedia Commons, category "Pauline Johnson memorial, Stanley Park". The cairn, the
// spring and the plate: the City's list of public art, no. 102. Guessed: its size, the back, which way it looks, the low walls and the basin, and that the
// spring is dry. 3D made with: Claude Opus 5.6
import * as THREE from 'three';
import { Sculpt, statues } from '../../../src/world/sculpt.js';
import { FINISH } from '../../../src/world/site.js';
import { hewn, place, stack } from '../../../src/world/plinth.js';
import { face } from '../../../src/world/figure.js';
import { Front, frame, rnd } from '../../../src/world/front.js';
import { letters, textWidth } from '../../../src/world/oldfront.js';
import { visited } from '../../../src/world/later.js';

export const PLAIN = [];                              // 'johnson'
export const overQuay = true;                       // its gravel lies on the mapped ground, which stays
export const at = { x: -2598.6, y: 1900.5, radius: 6 };
const rock = { c: '#85877e', r: .96, finish: FINISH.concrete }, paver = { c: '#68665b', r: .96, finish: FINISH.concrete }, gravel = { c: '#6d695f', r: 1, finish: FINISH.concrete }, joint = { c: '#5a564b', r: 1 }, cut = { c: '#3f423a', r: .97 }, plate = { c: '#3c3630', r: .5, m: .45 }, wet = { c: '#1b211d', r: .12, m: .1 };
const { sin, max, min, abs, hypot, PI } = Math, C = new THREE.Color(), [grey, pale, green, dark] = ['#6f756c', '#8d9086', '#56604c', '#3f433d'].map((c) => new THREE.Color(c));
const wave = (x, y, z) => .5 * sin(x * 3.1 + 1.7 * sin(y * 2.3 + z)) + .3 * sin(y * 5.3 + z * 3.7 + 2 * sin(x * 2.9)) + .2 * sin(z * 9 + x * 7 + 1.3 * sin(y * 8));
const tint = (o, up, x, y, z) => { const n = wave(x * 2.1, y * 2.1, z * 2.1) * .5 + .5, m = wave(x * 9, y * 9, z * 9) * .5 + .5, w = (v) => max(0, min(1, v)); return C.copy(grey).lerp(pale, w(n * 1.3 - .35)).lerp(green, w(up * 1.2 - .3) * w(1.2 - n) * .7).lerp(dark, w((.35 - z) * 1.6) * .6).multiplyScalar((.45 + .55 * o) * (.88 + .22 * m)); };

// a boulder split off a cliff: an egg with flat faces broken off it, and small chips off the edges between them. own: faces known from pictures of the stone, [x, y, z, how far out]
function boulder(s, [a, b, c], [p, q, h], seed, { faces = 11, chips = 26, own = [], bow = .03, rough = .012, front = null, open = 1, k = .03 } = {}) {
  const F = Array.from({ length: faces + chips }, (_, i) => { const u = rnd(i, seed) * 2 - 1, t = rnd(i, seed, 2) * 2 * PI, r = Math.sqrt(1 - u * u); return [Math.cos(t) * r, sin(t) * r, u, i < faces ? .66 + rnd(i, seed, 3) * .16 : .90 + rnd(i, seed, 3) * .14]; }).filter((f) => f[1] < open).concat(own), R = min(p, q, h);
  return s.part((x, y, z) => { x = (x - a) / p; y = (y - b) / q; z = (z - c) / h; let d = Math.cbrt(abs(x) ** 3 + abs(y) ** 3 + abs(z) ** 3) - 1; for (const f of F) d = max(d, x * f[0] + y * f[1] + z * f[2] - f[3]); d *= R; if (front !== null) { const e = y * q + b - front + bow * wave(x * p * 2.1 + seed, 0, z * h * 2.1), k = .05, w = max(k - abs(d - e), 0) / k; d = max(d, e) + w * w * k / 4; } return d + rough * wave(x * p * 3 + seed, y * q * 3, z * h * 3) + rough * .4 * wave(x * p * 11, y * q * 11, z * h * 11 + seed); }, [a - p, b - q, c - h], [a + p, b + q, c + h], { k });
}
export function stones() {
  const s = new Sculpt({ k: .03, cell: .036, even: true });
  boulder(s, [0, .42, .40], [.62, .50, .50], 5, { rough: .026 }); boulder(s, [.50, .02, 1.12], [.44, .40, .80], 9, { front: .32 }); boulder(s, [-.50, .02, 1.10], [.46, .42, .80], 12, { front: .34, bow: .006 });
  boulder(s, [0, -.12, .80], [.42, .30, .75], 3); boulder(s, [-1.12, -.12, 1.0], [.42, .36, .74], 17); boulder(s, [.92, -.22, .70], [.34, .34, .60], 23);
  // the low walls to both sides
  for (let i = 0; i < 9; i++) { const e = i < 3 ? 1 : -1, j = i < 3 ? i : i - 3; boulder(s, [e * (1.02 + j * .40), .02 + rnd(i, 1) * .1, .24 + (j % 2) * .06], [.29, .27, .34 - j * .015], 31 + i, { faces: 8 }); if (j < 4 && j) boulder(s, [e * (.86 + j * .40), -.02, .58 - j * .03], [.25, .24, .19], 51 + i, { faces: 8 }); }
  return s;
}
// The highest stone, and in a finer skin the portrait on it: she looks to the right, with braided hair, a feather, a necklace of claws and a fringed collar
const F = .36;
export const top = () => boulder(new Sculpt({ k: .03, cell: .036, even: true }), [0, -.02, 2.0], [.74, .52, .80], 44, { front: F, open: .12, rough: .012, faces: 9, own: [[-.80, .60, .06, .93], [-.45, .30, .84, .92], [.93, .1, .36, .90], [.30, .42, .86, .98]] });
export function portrait() {
  const s = new Sculpt({ k: .02, cell: .0095 }), y = F - .036, S = 1.62, X = -.02, Z = 2.16, on = (a, h, o = 0) => [X - a * S, y + o, Z + h * S];       // a: metres towards her face, h: up from between her ears, in life size
  s.limb([[...on(-.040, -.03), .072 * S * .9], [...on(-.045, -.17), .070 * S * .9], [...on(-.05, -.22), .090 * S * .9]], { k: .04 }).limb([[...on(-.19, -.31), .06], [...on(-.05, -.245, .005), .095], [...on(.07, -.285, .005), .085], [...on(.15, -.35), .05]], { k: .06 }).limb([[...on(-.15, -.35, -.02), .07], [...on(0, -.35, -.01), .09], [...on(.10, -.38, -.02), .06]], { k: .08 });
  s.in(on(0, 0, .018), [-1, .06, -.02], [.02, 0, 1], S, (q) => {
    q.limb([[0, -.045, .020, .092], [0, -.020, .050, .094]], { k: .012, cloth: [26, .006, 1] }); face(q, { neck: false, nose: 1.05, jaw: .95 });
    for (let i = 0; i < 6; i++) q.limb([[.040 + .008 * i, .060 - i * .022, .098 - i * .004, .011], [.072 + .004 * i, .030 - i * .022, .062 - i * .008, .014], [.082, -.015 - i * .016, .015 - i * .013, .014], [.074, -.060 - i * .008, -.03 - i * .009, .012]], { k: .007, cloth: [22, .004, 1] });
    for (let i = 0; i < 6; i++) { const e = .42 + i * .20; q.limb([.35, .9, 1.5, 2.1, 2.7].map((a, j) => { const h = e + .07 * sin(j * 2 + i), R = .096; return [R * Math.cos(h) * sin(a), -.020 + R * Math.cos(h) * Math.cos(a), .050 + R * sin(h) - .012 * j / 4, .0125 - .001 * abs(j - 2)]; }), { k: .003, cloth: [40, .003, 1] }); }
    q.limb([[.050, .072, .072, .0125], [.080, .030, .050, .0145], [.092, -.02, .012, .0155], [.080, -.075, -.032, .016]], { k: .005, cloth: [48, .010, 2] }).ball([0, .088, -.004], [.014, .010, .014], { k: .008 }).ball([.060, -.095, -.045], [.040, .038, .042], { k: .015, cloth: 1 });
  });
  s.limb([[...on(-.13, -.02, .045), .012], [...on(-.165, -.09, .045), .026], [...on(-.185, -.17, .04), .024], [...on(-.19, -.23, .035), .008]], { k: .006, flat: [[0, 1, 0], .5] }).limb([[...on(-.12, .0, .06), .006], [...on(-.19, -.23, .05), .004]], { k: .003 });
  for (let i = 0; i < 9; i++) { const t = i / 8, a = -.115 + t * .155, d = -.150 - .035 * sin(t * PI) - t * .012, o = .075 + .025 * sin(t * PI); const p = s.onto(on(a, d, o)), q = s.onto(on(a + .006, d - .040 - .012 * sin(t * PI), o)); s.limb([[...p, .012], [...q, .004]], { k: .003 }); }
  for (const [j, w] of [[0, 1], [1, .92]]) for (let i = 0; i < 15; i++) { const t = i / 14, a = -.20 + t * .36 * w, d = -.255 - j * .04 - .028 * t + .03 * sin(t * PI); const p = s.onto(on(a, d, .10)), q = s.onto(on(a - .006 + .012 * (i % 2), d - .035, .10)); s.limb([[...p, .013], [...q, .006]], { k: .004 }); }
  return s;
}

export const all = () => [stones(), top(), portrait()];

export function build(s) {
  const pt = place(at.x, at.y, -.25, -.968), g = s.height([at.x, at.y]), z = (h) => g + h;
  s.solid([[-1.5, -.4], [1.3, -.4], [1.3, .3], [.7, .6], [-.7, .6], [-1.5, .3]].map(([u, v]) => pt(u, v)), z(2.4)); s.solid([[-3.1, -.25], [-1.5, -.25], [-1.5, .28], [-3.1, .28]].map(([u, v]) => pt(-u, v)), z(.5));
  // the gravel in front, on which nothing grows
  const L = (u, v) => { const p = pt(u, v); return [...p, s.height(p) + .05]; }, C0 = .9; for (let i = -5; i < 5; i++) for (let j = -1; j < 5; j++) if (hypot((i + 1.2) / 4.6, (j + .5 - 1.8) / 3.6) < 1) { const q = [L(i * C0, j * C0), L((i + 1) * C0, j * C0), L((i + 1) * C0, (j + 1) * C0), L(i * C0, (j + 1) * C0)]; for (const k of [[0, 1, 2], [0, 2, 3]]) s.tri(...k.map((n) => q[n]), gravel); }
  if (PLAIN.includes('johnson')) { stack(s, pt, 0, 0, [[z(0), 1.8, .8], [z(2.4), 1.4, .7]], rock); return; }
  statues(s, [at.x, at.y], [{ parts: [stones(), top(), portrait()], at: pt(0, 0, g - .06), a: pt.angle, s: 1, style: rock, tint }], { reach: 160, fine: 24, coarse: 2.6 });
  visited(s, [at.x, at.y], 110, [(d) => {
    // the basin on the left: a rim of flat stones round dark water
    const rim = [[-2.75, .10, -1.10, .42], [-2.75, 1.55, -1.10, 1.87], [-2.75, .42, -2.43, 1.55], [-1.42, .42, -1.10, 1.55]]; for (const [i, [u0, v0, u1, v1]] of rim.entries()) { const n = u1 - u0 > v1 - v0 ? 3 : 2, U = u1 - u0 > v1 - v0; for (let k = 0; k < n; k++) { const a = U ? u0 + (u1 - u0) * k / n : u0, b = U ? u0 + (u1 - u0) * (k + 1) / n : u1, c = U ? v0 : v0 + (v1 - v0) * k / n, e = U ? v1 : v0 + (v1 - v0) * (k + 1) / n; hewn(d, pt, (a + b) / 2, (c + e) / 2, z(-.25), z(.21 + rnd(i, k) * .035), [b - a - .02, e - c - .02], [b - a - .035, e - c - .035], paver, { seed: i * 7 + k, cell: .16, deep: .014, solid: false }); } }
    d.panel(...[[-2.43, 1.55], [-1.42, 1.55], [-1.42, .42], [-2.43, .42]].map(([u, v]) => pt(u, v, z(.07))), wet);
    // flat stones in front, laid without a pattern, and one rough edge towards the gravel
    for (let i = 0; i < 9; i++) for (let j = 0; j < 4; j++) { const w = .62, o = j % 2 * .3, u0 = -1.02 + i * w - o + rnd(i, j) * .1 - .0, u1 = -1.02 + (i + 1) * w - o + rnd(i + 1, j) * .1 - .035, v0 = .55 + j * .47 + .018, v1 = .55 + (j + 1) * .47 - .018, k = () => 0; if (u1 > 3.4 || (j === 3 && rnd(i, 9) > .72)) continue; const q = [[u0, v1], [u1, v1], [u1, v0], [u0, v0]].map(([u, v], n) => { const p = pt(u + (rnd(i, j, n) - .5) * .05, v + (rnd(i, j, n + 5) - .5) * .04); return [...p, d.height(p) + .10]; }); d.panel(...q, paver); for (let n = 0; n < 4; n++) { const a = q[n], b = q[(n + 1) % 4]; d.panel([a[0], a[1], a[2] - .09], [b[0], b[1], b[2] - .09], b, a, joint); } }
  }]);
  visited(s, [at.x, at.y], 30, [(d) => { const D = new Front(d), f = frame(pt(-.80, .350), pt(-.20, .350)); [['E', .06, 1.42], ['PAULINE', .04, 1.31], ['JOHNSON', .04, 1.20], ['1861   1913', .06, 1.10]].forEach(([t, u, h], i) => letters(D, f, t, u, z(h), i > 2 ? .042 : .062, .006, cut)); D.done(); stack(d, pt, .50, .352, [[z(1.22), .20, .02], [z(1.32), .20, .02]], plate, { solid: false }); }]);
}
