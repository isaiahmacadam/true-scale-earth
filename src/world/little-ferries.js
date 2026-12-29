// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Little passenger ferries, modelled in metres: forward is +x, up is +y, and the origin floats on the waterline. A round cabin with
// open windows, a gap on both sides to step aboard, and a raised wheelhouse in the middle where the captain stands and looks over the
// roof. `letters` holds what is painted on them, as strips over a picture that the browser draws (see print).
// 3D made with: Claude Opus 5.6
import * as THREE from 'three';
import { Kit } from './kit.js';
import { plate } from './boats.js';
import { patch } from '../core/shared.js';

const white = { c: '#f1f2ee', r: .3 }, floor = { c: '#8d9294', r: .85 }, wood = { c: '#9a6237', r: .6 }, rubber = { c: '#17191b', r: .7 }, alloy = { c: '#b9bfc2', r: .35, m: .75 }, rust = { c: '#8a2f24', r: .8 }, seat = { c: '#d9dde0', r: .7 }, ring = { c: '#e2622c', r: .7 }, lit = { c: '#ffdca6', r: .5, glow: .8 }, red = { c: '#c8202b', r: .8 }, ceiling = { c: '#f4e6cb', r: .6, glow: .1 }, lining = { c: '#f1efe8', r: .4, glow: .03 }, awning = { c: '#ffffff', r: .75, paint: 1 };
const RAINBOW = ['#c9304c', '#e2452e', '#ee882a', '#f1c232', '#2f9c55', '#2b73bd', '#6a4595'].map((c) => ({ c, r: .4 })), COATS = ['#3b4a63', '#a33c35', '#d7a23c', '#5d7f6b', '#7f8b96', '#8a5a78', '#2c6f8f'], SKIN = ['#e0b08e', '#a9714b', '#f0c9a8', '#7a4f36'], HAIR = ['#2b211c', '#6a4a30', '#b9a184', '#8d8f92'];
const mix = (a, b, t) => a + (b - a) * t, pow = (v, p) => Math.sign(v) * Math.abs(v) ** p;

// lengths and heights of each kind, in metres. door: the gap amidships; w: half the width of the cabin; low, sill, eave, top: height of
// the side deck, of the wall below the windows, of the cabin's roof and of the wheelhouse's roof
export const KINDS = {
  round: { L: 6.1, B: 2.44, low: .5, rise: .3, aft: -2.72, door: [-.95, .25], fore: 2.58, w: 1, sill: 1.06, eave: 1.78, top: 2.6, wheel: [-1.12, .98], hull: '#1b2d52', wall: { c: '#62addf', r: .4 }, trim: { c: '#8ccbec', r: .35 } },
  big: { L: 7.4, B: 2.7, low: .72, rise: .36, aft: -3.3, door: [-1.75, -.6], fore: 3.05, w: 1.12, sill: 1.24, eave: 2.02, top: 2.86, wheel: [-1.9, .5], hull: '#1b2d52', wall: white, trim: { c: '#8ccbec', r: .35 } },
  rainbow: { L: 6.1, B: 2.44, low: .5, rise: .3, aft: -2.72, door: [-.95, .25], fore: 2.58, w: 1, sill: 1.1, eave: 1.78, top: 2.6, wheel: [-1.12, .98], hull: '#2472c2', trim: { c: '#3d86cf', r: .35 }, squares: [11, 17] },
  bikes: { L: 8.3, B: 3.05, squares: [17, 17] },
};

// a surface between two rings of points. look: 1 seen from outside, -1 from inside, 2 from above
function band(k, a, b, s, look = 1, closed = true) {
  const n = a.length, pos = [...a, ...b].flat(), idx = []; let sum = 0; for (let i = 0; i < (closed ? n : n - 1); i++) { const j = (i + 1) % n; idx.push(i, j, n + i, j, n + j, n + i); }
  for (let i = 0; i < idx.length; i += 3) { const [p, q, r] = [0, 1, 2].map((o) => pos.slice(idx[i + o] * 3, idx[i + o] * 3 + 3)), u = q.map((v, o) => v - p[o]), w = r.map((v, o) => v - p[o]), m = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; sum += look === 2 ? m[1] : (m[0] * p[0] + m[2] * p[2]) * look; }
  if (sum < 0) for (let i = 0; i < idx.length; i += 3) [idx[i + 1], idx[i + 2]] = [idx[i + 2], idx[i + 1]]; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); k.add(g, s);
}
// an outline seen from above, from +x round over +z: blunt or pointed at either end
const oval = (x0, x1, w, n, bow = 1, stern = .8) => Array.from({ length: n }, (_, i) => { const t = i / n * Math.PI * 2, c = Math.cos(t), e = c > 0 ? bow : stern; return [(x0 + x1) / 2 + pow(c, e === 1 ? 1 : .8) * (x1 - x0) / 2, w * pow(Math.sin(t), c > 0 ? .95 : .72)]; });
// half an outline, a U that is open at x0 and round at x1, in equal steps
export function horseshoe(x0, x1, w, n) {
  const P = [], S = [0]; for (let i = 0; i <= 160; i++) { const t = (i / 160 - .5) * Math.PI; P.push([x0 + (x1 - x0) * Math.abs(Math.cos(t)) ** .62, w * pow(Math.sin(t), .74)]); if (i) S.push(S[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); }
  return Array.from({ length: n + 1 }, (_, i) => { const s = S[160] * i / n; let j = 1; while (j < 160 && S[j] < s) j++; const t = (s - S[j - 1]) / (S[j] - S[j - 1] || 1); return [mix(P[j - 1][0], P[j][0], t), mix(P[j - 1][1], P[j][1], t)]; });
}
// a roof over an outline: its edge, a slightly domed top and a ceiling
function roof(k, O, y, thick, crown, top, edge, low) {
  const m = O.reduce((q, p) => [q[0] + p[0] / O.length, q[1] + p[1] / O.length], [0, 0]), at = (f, h) => O.map(([x, z]) => [mix(m[0], x, f), h, mix(m[1], z, f)]);
  band(k, at(1, y), at(1, y + thick), edge); band(k, at(1, y + thick), at(.62, y + thick + crown * .8), top, 2); plate(k, at(.62, y + thick + crown * .8), [0, 1, 0], top); if (!low || y > 2.3) plate(k, at(1, y), [0, -1, 0], ceiling);
}
function person(k, x, y, z, i, look = 1) {                 // from the seat up; y is the seat
  const coat = { c: COATS[i % 7], r: .9 }, skin = { c: SKIN[i * 5 % 4], r: .8 }, hair = { c: HAIR[i * 3 % 4], r: .9 };
  k.cyl(.15, .19, .4, 7, coat, x, y + .22, z).ball(.17, coat, x, y + .42, z, 7).ball(.105, skin, x + look * .02, y + .7, z, 8).ball(.112, hair, x - look * .025, y + .735, z, 7);
}
function captain(k, x, y, z) {                             // stands, both hands on the wheel, with a cap
  const navy = { c: '#22304a', r: .9 }, skin = { c: SKIN[0], r: .8 }; for (const s of [1, -1]) k.rod([x, y, z + s * .09], [x, y + .84, z + s * .08], .075, { c: '#3a3f47', r: .9 }, 6).rod([x, y + 1.36, z + s * .2], [x + .16, y + 1.12, z + s * .25], .05, navy, 6).rod([x + .16, y + 1.12, z + s * .25], [x + .4, y + 1.16, z + s * .12], .042, navy, 6);
  k.cyl(.16, .2, .56, 8, navy, x, y + 1.1, z).ball(.19, navy, x, y + 1.36, z, 8).ball(.105, skin, x + .02, y + 1.62, z, 9).cyl(.112, .108, .09, 9, navy, x, y + 1.7, z).box(.12, .015, .16, navy, x + .13, y + 1.665, z);
}
function flag(k, x, y) {                                   // red, white, red, on a short staff over the stern
  k.rod([x, y, 0], [x - .16, y + .95, 0], .014, wood, 5); const a = [x - .15, y + .72], f = (u, w, s) => k.box(w, .27, .012, s, a[0] - u - w / 2, a[1] - u * .1, 0, 0, 0, .1); f(.01, .13, red); f(.14, .26, { c: '#f4f4f1', r: .85 }); f(.4, .13, red); k.box(.1, .1, .016, red, a[0] - .27, a[1] - .027, 0, 0, 0, Math.PI / 4);
}
// the wall below the windows: one colour, or squares in the colours of the rainbow
function wall(k, U, foot, sill, { wall: s, squares }, low, floor_) {
  const n = U.length - 1, down = (x) => (floor_ === undefined ? foot(x) - .13 : floor_ - .02), put = (P, c) => { const a = P.map(([x, z]) => [x, down(x), z]), b = P.map(([x, z]) => [x, sill, z]), q = P.map(([x, z]) => [x * .985, sill, z * .96]), r = P.map(([x, z]) => [x * .985, down(x), z * .96]); band(k, a, b, c, 1, false); band(k, r, q, lining, -1, false); band(k, b, q, white, 2, false); };
  if (!squares) return put(U, s); for (let i = 0; i < n; i++) put(U.slice(i, i + 2), RAINBOW[(U[n >> 1][0] > 0 ? n - 1 - i : i) % 7]);
}

function cabinFerry(kind, low) {
  const K = KINDS[kind], k = new Kit(), { L, B, low: h, rise, aft, door, fore, w, sill, eave, top, wheel, trim } = K, N = low ? 16 : 36, half = L / 2, FLOOR = h - .16, skin = { c: K.hull, r: .22 };
  const sheer = (x) => h + rise * (x / half) ** 2 * (x > 0 ? 1 : .7), O = (f, g) => oval(-half * f, half * f, B / 2 * g, N, 1, .8), lift = (P, y) => P.map(([x, z]) => [x, typeof y === 'function' ? y(x) : y, z]), out = O(1, 1);
  if (low) band(k, lift(O(.8, .3), -.45), lift(O(.96, .93), .06), rust); else { band(k, lift(O(.8, .3), -.45), lift(O(.93, .84), -.12), rust); band(k, lift(O(.93, .84), -.12), lift(O(.96, .93), .06), rust); } const a = lift(O(.96, .93), .06), b = lift(out, (x) => sheer(x) - .13); band(k, a, b, skin); band(k, b, lift(out, sheer), white); if (kind === 'rainbow' && !low) for (const f of [.3, .72]) { const m = (e) => a.map((p, i) => [mix(p[0], b[i][0], f + e) * 1.008, mix(p[1], b[i][1], f + e), mix(p[2], b[i][2], f + e) * 1.014]); band(k, m(-.05), m(.05), rubber); }
  const inner = O(.9, .85); band(k, lift(out, sheer), lift(inner, (x) => sheer(x) + .015), white, 2); band(k, lift(inner, FLOOR), lift(inner, (x) => sheer(x) + .015), white, -1); plate(k, lift(inner, FLOOR), [0, 1, 0], floor);
  const count = K.squares || (low ? [7, 9] : [12, 16]), ends = [horseshoe(door[0], aft, w, count[0]), horseshoe(door[1], fore, w, count[1])], foot = (x) => sheer(x) + .01;
  ends.forEach((U, e) => {
    wall(k, U, foot, sill, K, low, FLOOR); const x0 = door[e], x1 = e ? fore : aft, R = horseshoe(x0, x1 + (e ? .16 : -.14), w + .13, low ? 8 : 18); roof(k, R, eave, .17, .07, white, kind === 'round' ? white : trim, low); if (!low) { const T = horseshoe(x0, x1 + (e ? .185 : -.165), w + .155, 18); band(k, lift(T, eave + .16), lift(T, eave + .2), trim, 1, false); band(k, lift(T, eave + .2), lift(R, eave + .2), trim, 2, false); }
    const posts = low ? 4 : e ? 8 : 6; for (let i = 0; i <= posts; i++) { const [x, z] = U[Math.round(i * (U.length - 1) / posts)]; k.rod([x, sill, z], [x, eave + .02, z], low ? .035 : .026, kind === 'round' ? wood : white, low ? 4 : 6); }
    if (low) { k.box(Math.abs(x1 - x0) * .6, .42, w * 1.3, { c: '#59606c', r: .9 }, (x0 + x1) / 2, h + .62, 0); return; }
    for (const s of [1, -1]) k.box(Math.abs(x1 - x0) * .56, .06, .38, seat, mix(x0, x1, .32), FLOOR + .42, s * (w - .3)); const many = e ? 3 : 2; for (let i = 0; i < many * 2; i++) if ((i + e) % 5 !== 2) person(k, mix(x0, x1, .13 + (e ? .22 : .3) * (i >> 1)), FLOOR + .44, (i % 2 ? 1 : -1) * (w - .3), i * 3 + e * 2 + (kind === 'rainbow' ? 4 : 0), e ? 1 : -1); k.box(Math.abs(x1 - x0) * .5, .02, .16, lit, mix(x0, x1, .5), eave - .012, 0);
  });
  // the wheelhouse: tall corner posts beside the two gaps, and a rounded front with windows that looks over the roof
  const W = w * .78, F = horseshoe(door[1], wheel[1] - .06, W, 12); roof(k, oval(wheel[0] - .1, wheel[1] + .12, w * .95, low ? 12 : 26, .8, .8), top, .06, .07, white, trim, low); for (const s of [1, -1]) for (const x of door) k.rod([x, h, s * (w - .02)], [x, top + .02, s * W], .034, kind === 'big' ? white : wood, low ? 4 : 6);
  band(k, lift(F, eave + .19), lift(F, eave + .34), white, 1, false); band(k, lift(F, eave + .19), lift(F, eave + .34), white, -1, false); for (const i of low ? [0, 4, 8, 12] : [0, 2, 4, 6, 8, 10, 12]) k.rod([F[i][0], eave + .3, F[i][1]], [F[i][0], top + .02, F[i][1]], .026, white, low ? 4 : 6);
  if (low) { k.box(.3, 1.3, .4, { c: '#22304a', r: .9 }, mix(...door, .6), FLOOR + .75, 0); return k.build(); }
  const at = mix(...door, .62); captain(k, at, FLOOR, 0); k.box(.2, .95, .5, white, door[1] + .06, FLOOR + .5, 0).torus(.2, .016, wood, at + .44, FLOOR + 1.16, 0, 0, Math.PI / 2, Math.PI * 2, 12).box(.34, .06, .34, seat, at - .42, FLOOR + .8, 0).rod([at - .42, FLOOR, 0], [at - .42, FLOOR + .8, 0], .04, alloy, 6);
  flag(k, aft - .12, sheer(aft) + .02); k.rod([mix(...wheel, .55), top + .1, .1], [mix(...wheel, .5), top + (kind === 'big' ? 1.6 : 1), .1], .012, white, 4).ball(.05, lit, mix(...wheel, .7), top + .17, 0, 6).torus(.24, .05, ring, mix(aft, door[0], .45), eave + .29, 0, Math.PI / 2, 0, Math.PI * 2, 12);
  for (const s of [1, -1]) { for (const x of [door[0] + .1, door[1] - .1]) k.torus(.13, .055, rubber, x, h - .22, s * (B / 2 + .02), 0, 0, Math.PI * 2, 9); k.box(.18, .05, .05, alloy, fore - .1, sheer(fore) + .05, s * .34).box(.12, .06, .04, s > 0 ? { c: '#2c9a4a', r: .4, glow: .5 } : { c: '#c22a2a', r: .4, glow: .5 }, wheel[1] - .1, top + .03, s * w * .8); } return k.build();
}

function bicycle(k, x, y, z, c) {
  const s = { c, r: .4 }; for (const e of [0, 1.02]) k.torus(.33, .018, rubber, x + e, y + .34, z, 0, 0, Math.PI * 2, 14); k.rod([x, y + .34, z], [x + .4, y + .3, z], .016, s, 5).rod([x + .4, y + .3, z], [x + .3, y + .84, z], .016, s, 5).rod([x + .33, y + .7, z], [x + .86, y + .74, z], .016, s, 5).rod([x + .4, y + .3, z], [x + .86, y + .72, z], .016, s, 5).rod([x + 1.02, y + .34, z], [x + .83, y + .92, z], .016, s, 5).rod([x + .83, y + .94, z - .26], [x + .83, y + .94, z + .26], .014, rubber, 5).box(.24, .05, .12, rubber, x + .28, y + .87, z);
}
function bikeFerry(low) {                                  // two floats under a flat deck, wide gates for bikes and wheelchairs, a canvas roof
  const K = KINDS.bikes, k = new Kit(), half = K.L / 2, w = 1.38, DECK = .62, SILL = 1.42, EAVE = 2.5, n = low ? 6 : 12, D = oval(-half + .1, half - .05, K.B / 2, low ? 16 : 30, .8, .7), lift = (P, y) => P.map(([x, z]) => [x, y, z]);
  for (const s of [1, -1]) k.loft([[-3.95, .3], [-3.8, .4], [3.1, .4], [3.75, .26], [4.0, .05]].map(([x, r]) => Array.from({ length: n }, (_, i) => [x, .06 + (x > 3 ? (x - 3.1) * .16 : 0) + r * Math.cos(i / n * Math.PI * 2), s * 1.02 + r * Math.sin(i / n * Math.PI * 2)])), alloy, { closed: true, caps: true });
  band(k, lift(D, DECK - .16), lift(D, DECK), alloy); plate(k, lift(D, DECK), [0, 1, 0], floor); plate(k, lift(D, DECK - .16), [0, -1, 0], alloy);
  const ends = [horseshoe(-1.0, -3.72, w, 17), horseshoe(1.0, 3.72, w, 17)]; ends.forEach((U, e) => { wall(k, U, () => DECK + .13, SILL, K, low); for (let i = 0; i <= (low ? 4 : 8); i++) { const [x, z] = U[Math.round(i * 17 / (low ? 4 : 8))]; k.rod([x, DECK, z], [x, EAVE + .04, z], low ? .035 : .026, awning, low ? 4 : 6); } });
  const C = oval(-half, half, K.B / 2 + .06, low ? 16 : 36, .8, .7), at = (f, y) => C.map(([x, z]) => [x * f, y, z * f]); band(k, at(1.01, EAVE - .14), at(1, EAVE + .03), awning); band(k, at(1, EAVE - .14), at(.995, EAVE + .03), awning, -1); band(k, at(1, EAVE + .03), at(.6, EAVE + .24), awning, 2); plate(k, at(.6, EAVE + .24), [0, 1, 0], awning); plate(k, at(.99, EAVE), [0, -1, 0], ceiling);
  k.box(.5, .62, .4, rubber, -half + .12, .62, 0); if (low) { for (const s of [1, -1]) k.box(4.6, .5, .4, { c: '#59606c', r: .9 }, 0, DECK + .75, s * .8); return k.build(); }
  for (const s of [1, -1]) for (const e of [1, -1]) { k.box(1.6, .06, .4, seat, e * 1.9, DECK + .45, s * 1.05); for (let i = 0; i < 3; i++) if ((i + s + e) % 4 !== 1) person(k, e * (1.35 + i * .62), DECK + .47, s * 1.05, i * 2 + s + e * 2 + 6, -e); } k.box(3.6, .02, .16, lit, 0, EAVE - .015, 0);
  captain(k, 2.55, DECK, 0); k.box(.24, .95, .56, white, 3.1, DECK + .5, 0).torus(.2, .016, rubber, 2.96, DECK + 1.14, 0, 0, Math.PI / 2, Math.PI * 2, 12); bicycle(k, -.6, DECK, .22, '#3c8f7a'); bicycle(k, -.45, DECK, -.3, '#c8553d'); flag(k, -half + .12, DECK + .1); k.torus(.26, .055, ring, -1.05, 1.95, 1.2, 0, 0, Math.PI * 2, 12).ball(.05, lit, 2.6, EAVE + .3, 0, 6).rod([2.2, EAVE + .2, 0], [2.1, EAVE + 1.1, 0], .012, white, 4);
  for (const s of [1, -1]) k.tube([[-.98, DECK + .95, s * w], [0, DECK + .9, s * w], [.98, DECK + .95, s * w]], .014, { c: '#e6b93a', r: .6 }, 6, 4).box(.12, .06, .04, s > 0 ? { c: '#2c9a4a', r: .4, glow: .5 } : { c: '#c22a2a', r: .4, glow: .5 }, 3.4, EAVE - .02, s * 1.2); return k.build();
}
export const littleFerry = (kind, low) => kind === 'bikes' ? bikeFerry(low) : cabinFerry(kind, low);

// --- what is painted on them. The names are our own: `words` belongs to the city, [letters for the squares, line on the roof, names]
const PIC = [1024, 640], FONT = 'Georgia, "Times New Roman", serif', SANS = '"Figtree Variable", Arial, sans-serif';
function picture({ squares, roof: line, names }) {
  const c = document.createElement('canvas'), g = c.getContext('2d'); [c.width, c.height] = PIC; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.font = `900 118px ${FONT}`; [...squares].forEach((l, i) => g.fillText(l, i * 128 + 64, 60));
  g.fillStyle = '#14181d'; g.font = `800 58px ${SANS}`; g.fillText(line, 512, 162, 1000); names.forEach(([say, look], i) => { g.fillStyle = look === 'plate' ? '#14181d' : '#fff'; g.font = look === 'script' ? `italic 700 50px ${FONT}` : `700 44px ${SANS}`; g.fillText(say, (i % 2) * 512 + 256, 224 + (i >> 1) * 64, 500); });
  const t = new THREE.CanvasTexture(c); t.anisotropy = 8; return t;
}
// strips that hug the walls, each along points [x, z] on an outline. cell: [left, top, width, height] in the picture; own: 1 for the
// name, which is another one on every boat. Every strip reads from left to right for whoever looks at it from outside.
export function letters(kind) {
  const K = KINDS[kind], pos = [], uv = [], own = [], idx = [], line = [0, 128, 1024, 64], name = [0, 192, 512, 64];
  const put = (P, y0, y1, [cx, cy, cw, ch], mine = 0) => {
    const [a, b] = [P[0], P.at(-1)], m = P[P.length >> 1], nx = m[0] * .1, nz = m[1]; if ((b[0] - a[0]) * nz - (b[1] - a[1]) * nx < 0) P = [...P].reverse(); const o = pos.length / 3, n = P.length - 1;
    P.forEach(([x, z], i) => { const l = Math.hypot(x * .1, z) || 1, [u, w] = [x + x * .1 / l * .012, z + z / l * .012]; for (const [y, v] of [[y0, 1], [y1, 0]]) { pos.push(u, typeof y === 'function' ? y(x) : y, w); uv.push((cx + cw * i / n) / PIC[0], 1 - (cy + ch * v) / PIC[1]); own.push(mine); } if (i < n) { const q = o + i * 2; idx.push(q, q + 2, q + 1, q + 1, q + 2, q + 3); } });
  };
  const sides = (P, a, b, ...rest) => { const n = P.length - 1; put(P.slice(a, b + 1), ...rest); put(P.slice(n - b, n - a + 1), ...rest); };
  if (kind === 'bikes' || K.squares) {
    const [w, doors, tips, y0, y1] = kind === 'bikes' ? [1.38, [-1, 1], [-3.72, 3.72], .75, 1.42] : [K.w, K.door, [K.aft, K.fore], K.low + .05, K.sill];
    doors.forEach((d, e) => { const n = K.squares[e], U = horseshoe(d, tips[e], w, n), mid = (y0 + y1) / 2 + .01, r = Math.min(y1 - y0, Math.hypot(U[1][0] - U[0][0], U[1][1] - U[0][1]) * 1.2) * .46; for (let i = 0; i < n; i++) put([U[i], U[i + 1]], mid - r, mid + r, [(e ? n - 1 - i : i) % 7 * 128, 0, 128, 128]); });
  }
  if (kind === 'bikes') for (const s of [1, -1]) put([[1.0, s * K.B / 2], [2.1, s * K.B / 2]], .47, .61, name, 1);
  if (kind === 'round' || kind === 'big') {
    sides(horseshoe(K.door[1], K.fore + .16, K.w + .13, 40), 1, 13, K.eave + .015, K.eave + .15, line);
    if (kind === 'round') sides(horseshoe(K.door[1], K.fore, K.w, 40), 2, 13, K.sill - .3, K.sill - .06, name, 1);
    else { const W = oval(-K.L / 2, K.L / 2, K.B / 2, 72, 1, .8).slice(5, 15), y = (x) => K.low + K.rise * (x / K.L * 2) ** 2 - .42; put(W, y, (x) => y(x) + .24, name, 1); put(W.map(([x, z]) => [x, -z]), y, (x) => y(x) + .24, name, 1); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('own', new THREE.Float32BufferAttribute(own, 1)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
export function print(words) {
  return patch(new THREE.MeshStandardMaterial({ roughness: .45, metalness: 0, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }), {
    key: 'ferrytext', shadowAt: 'vW + vec3(0., 1.2, 0.)', uniforms: { uText: { value: picture(words) } }, vPars: 'attribute float own; attribute float slot; varying vec2 vT;', vMain: 'vT = uv + own * vec2(mod(slot, 2.) * .5, -floor(slot * .5) * .1);', fPars: 'varying vec2 vT; uniform sampler2D uText;',
    fColor: 'vec4 x_ = texture(uText, vT); if (x_.a < .02) discard; diffuseColor = vec4(x_.rgb / max(x_.a, .01), x_.a); float ao = skyOpen(vW); occ = ambient(ao); occS = ao;',
  });
}
