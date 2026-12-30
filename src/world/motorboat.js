// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The motorboat that anybody can take out: 5.5 m long, open, with a helm on the right and an outboard engine, the kind that is hired
// out for an afternoon all along the coast. Our own design, with no maker's marks. Forward is +x, up +y, right +z, in metres, and the
// origin floats on the waterline. 3D made with: Claude Opus 5.6
import * as THREE from 'three';
import { Kit } from './kit.js';
import { plate, skin } from './boats.js';
import { oval, pod, sweep, turned } from '../play/parts.js';

export const COAT = '#1d4a57';
const HULL = { c: COAT, r: .2 }, CREAM = { c: '#ece6d6', r: .3 }, INSIDE = { c: '#e4dfd3', r: .5 }, KEEL = { c: '#7b2f25', r: .75 }, TEAK = { c: '#9a6a3c', r: .62 }, TEAK2 = { c: '#8b5d33', r: .62 }, CAULK = { c: '#1b1714', r: .85 }, PAD = { c: '#cdb48c', r: .72 }, PIPE = { c: '#e9e1cf', r: .7 }, STEEL = { c: '#c9ced1', r: .16, m: .92 }, BLACK = { c: '#17191b', r: .55 }, SOFT = { c: '#202326', r: .85 }, COWL = { c: '#23282c', r: .24 }, ROPE = { c: '#e3dcc8', r: .95 }, WOOD = { c: '#a8713d', r: .3 }, RED = { c: '#e02a20', r: .3, glow: .9 }, GREEN = { c: '#1fae5c', r: .3, glow: .9 }, WHITE = { c: '#fbf4e2', r: .3, glow: 1 }, DIAL = { c: '#0c0f11', r: .2 }, MARK = { c: '#f2f0e6', r: .5, glow: .5 };
const { PI, abs, cos, hypot, max, min, sin } = Math, mix = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => min(b, max(a, v)), steps = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => mix(a, b, i / n));

// ---- the lines of the hull, from the transom to the stem ---------------------------------------------------------------
export const STERN = -2.55, STEM = 2.95, SOLE = .07, BOW = 2.06, AFT = -2.02;      // SOLE: height of the floor; the open part lies between AFT and BOW
const share = (x) => clamp((x - STERN) / (STEM - STERN), 0, 1), late = (u, a, b, p) => clamp((u - a) / (b - a), 0, 1) ** p, MEET = .915;
export const beam = (x) => { const u = share(x); return (1 + .08 * sin(min(1, u / .42) * PI / 2)) * (1 - late(u, .42, 1, 2.15)) ** .86; };       // half the width at the top
export const sheer = (x) => { const u = share(x); return .60 + .03 * u + .31 * u ** 2.7; };                                                      // height of the gunwale
export const keel = (x) => -.30 + (sheer(STEM) + .30) * late(share(x), .52, 1, 2.9);
const chine = (x) => { const u = share(x); return max(0, .885 * (1 + .02 * sin(min(1, u / .4) * PI)) * (1 - late(u, .33, MEET, 2.15))); };
const lift = (x) => { const u = share(x); return u >= MEET ? keel(x) : mix(.02 + .44 * late(u, .28, 1, 2.1), keel(x), late(u, MEET - .06, MEET, 2)); };      // height of the chine, the edge between bottom and side
// half the width of the hull at a height, on its side: a little hollow towards the bow, which throws the water outwards
export function flank(x, y) { const a = lift(x), b = sheer(x); if (y < a) return chine(x) * clamp((y - keel(x)) / (a - keel(x) || 1), 0, 1);
  const t = clamp((y - a) / (b - a || 1), 0, 1), c = chine(x), u = share(x); return mix(c, beam(x), t ** (1 + .55 * late(u, .45, .95, 1))) + .02 * sin(t * PI) * (1 - u); }
const STATIONS = [...steps(STERN, .2, 10), ...steps(.5, 2.3, 9), ...steps(2.42, STEM, 9)];

// both sides of a surface whose rows of points are given for the right side
const both = (k, xs, row, look, s) => { for (const e of [1, -1]) skin(k, xs.map((x) => row(x).map(([y, z]) => [x, y, z * e])), [look[0], look[1], look[2] * e], s); };
const band = (k, xs, a, b, n, s, out = 0) => both(k, xs, (x) => steps(a(x), b(x), n).map((y) => [y, flank(x, y) + out]), [0, 0, 1], s);

export const STRIPE = [.235, .17];                      // m below the gunwale, where the light stripe begins and ends
export function hull(k, near = true) {
  const xs = near ? STATIONS : STATIONS.filter((_, i) => i % 3 === 0 || i === STATIONS.length - 1), n = near ? 5 : 2, side = (x, off) => max(lift(x), sheer(x) - off * (1 - .25 * share(x)));
  both(k, xs, (x) => steps(0, 1, near ? 4 : 1).map((t) => [mix(keel(x), lift(x), t) - .018 * sin(t * PI), chine(x) * t]), [0, -1, .3], KEEL);
  const boot = (x) => max(lift(x), min(.075, side(x, STRIPE[0]))); band(k, xs, lift, boot, 1, KEEL); band(k, xs, boot, (x) => max(boot(x), min(.105, side(x, STRIPE[0]))), 1, CREAM);
  const from = (x) => max(boot(x), min(.105, side(x, STRIPE[0]))); band(k, xs, from, (x) => side(x, STRIPE[0]), n, HULL); band(k, xs, (x) => side(x, STRIPE[0]), (x) => side(x, STRIPE[1]), 1, CREAM); band(k, xs, (x) => side(x, STRIPE[1]), sheer, 1, HULL);
  // the transom, painted like the sides, with rounded corners
  const at = (y) => [STERN, y, flank(STERN, y)], ring = (a, b, m) => { const r = steps(a, b, m).map(at); return [...r, ...[...r].reverse().map(([x, y, z]) => [x, y, -z])]; }, q = sheer(STERN); plate(k, [[STERN, keel(STERN), 0], [STERN, lift(STERN), chine(STERN)], [STERN, .075, flank(STERN, .075)], [STERN, .075, -flank(STERN, .075)], [STERN, lift(STERN), -chine(STERN)]], [-1, 0, 0], KEEL); plate(k, ring(.075, .105, 1), [-1, 0, 0], CREAM); plate(k, ring(.105, q, 4), [-1, 0, 0], HULL);
  if (!near) return k;
  // two rails along the bottom and the lip of the chine, which keep the spray down
  for (const e of [1, -1]) { k.loft(steps(STERN, 1.9, 22).map((x) => { const t = .52, w = chine(x) * t, y = mix(keel(x), lift(x), t) - .018, f = 1 - late(share(x), .5, .82, 1); return [[x, y + .01, (w - .045 * f) * e], [x, y - .022 * f, (w + .012) * e], [x, y + .012, (w + .02) * e]]; }), KEEL); k.loft(steps(STERN, 2.15, 24).map((x) => { const w = flank(x, lift(x) + .001), y = lift(x), f = 1 - .8 * late(share(x), .45, .86, 1); return [[x, y - .012, (w - .03) * e], [x, y - .016, (w + .032 * f) * e], [x, y + .012, (w + .034 * f) * e], [x, y + .03, (w - .004) * e]]; }), KEEL); }
  k.tube(steps(2.25, STEM, 9).map((x) => [x + .004, keel(x) - .002, 0]), .011, STEEL, 18, 6);      // a band of steel on the stem
  // the rub rail: soft and dark with a line of steel
  for (const e of [1, -1]) { const line = [...steps(STERN, 2.2, 14), ...steps(2.4, STEM, 6)]; k.loft(line.map((x) => { const w = beam(x), y = sheer(x) - .012; return [[-.026, -.004], [-.026, .02], [-.012, .034], [.012, .034], [.026, .02], [.026, -.004]].map(([v, o]) => [x + o * late(share(x), .6, 1, 2), y + v, (w + o) * e]); }), SOFT, { closed: true, caps: true }); k.tube(line.map((x) => [x + .036 * late(share(x), .6, 1, 2), sheer(x) - .012, (beam(x) + .034) * e]), .0055, STEEL, 40, 5); }
  return k;
}

// ---- deck, floor and seats --------------------------------------------------------------------------------------------
const EDGE = .125, inner = (x) => max(.02, beam(x) - EDGE * (1 + .2 * late(share(x), .6, 1, 1))), shell = (x, y) => max(0, min(inner(x), flank(x, y) - .045)), top = (x, z, up = 0) => sheer(x) + .016 + up * (1 - (z / max(beam(x), .05)) ** 2);
// a cushion with a soft crown and piping along its edge: corners of the outline seen from above, height of its foot, thickness
function cushion(k, line, y, thick, s = PAD, tilt = null) {
  const c = line.reduce((a, p) => [a[0] + p[0] / line.length, a[1] + p[1] / line.length], [0, 0]), put = tilt || ((x, h, z) => [x, h, z]), curve = new THREE.CatmullRomCurve3(line.map(([x, z]) => new THREE.Vector3(x, 0, z)), true, 'catmullrom', .18), P = curve.getPoints(line.length * 8).slice(0, -1), ring = (h, off) => P.map((p) => { const dx = c[0] - p.x, dz = c[1] - p.z, l = hypot(dx, dz) || 1; return put(p.x + dx / l * off, y + h, p.z + dz / l * off); });
  k.loft([ring(0, .012), ring(.012, 0), ring(thick * .72, 0), ring(thick * .9, .010), ring(thick, .035), ring(thick * 1.07, .10), ring(thick * 1.09, .19)].concat([P.map(() => put(c[0], y + thick * 1.1, c[1]))]), s, { closed: true }); const pipe = ring(thick * .8, -.002); k.tube([...pipe, pipe[0]].filter((_, i) => i % 2 === 0 || i === pipe.length), .0055, PIPE, P.length, 5);
}
const cleat = (k, x, y, z, a = 0) => { const c = cos(a), s = sin(a), at = (u, h) => [x + c * u, y + h, z + s * u]; for (const u of [-.028, .028]) k.rod(at(u, 0), at(u, .032), .0075, STEEL, 8); k.tube([at(-.085, .043), at(-.05, .034), at(0, .034), at(.05, .034), at(.085, .043)], .0085, STEEL, 12, 7); pod(k, .1, .008, .034, .003, STEEL, x, y + .002, z, 0, -a, 0); };

// the stretch between a and b where something holds: [from, to], or null
const reach = (a, b, ok) => { let from = null, to = null; for (const x of steps(a, b, 240)) if (ok(x)) { from ??= x; to = x; } return from === null ? null : [from, to]; };

export function deck(k, near = true) {
  const open = near ? [...steps(AFT, 1.5, 14), ...steps(1.6, BOW, 5)] : [AFT, -1, 0, 1, 1.6, BOW], n = near ? 14 : 5;
  // the gunwale, one smooth strip from the transom to the foredeck, and the lining down to the floor
  both(k, open, (x) => [[sheer(x), beam(x)], [top(x, beam(x) - .02), beam(x) - .02], [top(x, 0) + .004, mix(beam(x), inner(x), .5)], [top(x, 0), inner(x) + .01], [top(x, 0) - .012, inner(x)]], [0, 1, 0], CREAM);
  both(k, open, (x) => { const a = sheer(x) + .004; return [[a, inner(x)], ...steps(a - .05, max(SOLE, keel(x) + .07), near ? 5 : 1).map((y) => [y, shell(x, y)])]; }, [0, 0, -1], INSIDE);
  // foredeck with a low crown, and the wall below it
  const fore = near ? [...steps(BOW, 2.6, 5), ...steps(2.68, STEM, 5)] : [BOW, 2.5, STEM]; skin(k, fore.map((x) => steps(-1, 1, near ? 10 : 2).map((t) => [x, top(x, t * beam(x), .035), t * beam(x)])), [0, 1, 0], CREAM); plate(k, [...steps(-1, 1, 10).map((t) => [BOW, top(BOW, t * inner(BOW), .035) - .004, t * inner(BOW)]), ...steps(.78, .17, 8).map((y) => [BOW, y, shell(BOW, y)]), ...steps(.17, .78, 8).map((y) => [BOW, y, -shell(BOW, y)])], [-1, 0, 0], INSIDE);
  // the deck around the engine: two shoulders and a well between them
  const q = sheer(STERN), w = .36, y = .36; for (const e of [1, -1]) { skin(k, [STERN, AFT].map((x) => [w, .7, beam(x) - .02, beam(x)].map((z, i) => [x, (i === 3 ? sheer(x) : top(x, z)), z * e])), [0, 1, 0], CREAM); plate(k, [[STERN, y, w * e], [AFT, y, w * e], [AFT, top(AFT, w), w * e], [STERN, top(STERN, w), w * e]], [0, 0, -e], CREAM); }
  plate(k, [[STERN, y, -w], [STERN, y, w], [AFT, y, w], [AFT, y, -w]], [0, 1, 0], INSIDE);
  // The detailed boat draws its lining from both sides. Only the one-sided
  // distant hull needs another face looking back into the engine well.
  if (!near) plate(k, [[AFT, y, -w], [AFT, y, w], [AFT, top(AFT, w) + .05, w], [AFT, top(AFT, w) + .05, -w]], [-1, 0, 0], CREAM);
  const wide = inner(AFT); plate(k, [[AFT, SOLE, -shell(AFT, SOLE)], [AFT, SOLE, shell(AFT, SOLE)], [AFT, top(AFT, 0), wide], [AFT, top(AFT, 0) + .05, w], [AFT, top(AFT, 0) + .05, -w], [AFT, top(AFT, 0), -wide]], [1, 0, 0], INSIDE);
  if (!near) { skin(k, open.map((x) => [[x, SOLE, -shell(x, SOLE)], [x, SOLE, shell(x, SOLE)]]), [0, 1, 0], TEAK); return k; }
  // the floor: planks of teak with dark seams, cut to the curve of the hull
  skin(k, open.map((x) => steps(-1, 1, 2).map((t) => [x, SOLE - .0135, t * shell(x, SOLE)])), [0, 1, 0], CAULK); const P = .082; for (let i = -10; i <= 10; i++) { const z = i * P, a = z - P / 2 + .003, b = z + P / 2 - .003; const [p, q] = [a, b].map((v) => reach(AFT, BOW, (x) => shell(x, SOLE) > abs(v) + .004)); if (p && q) plate(k, [[p[0] + .004, SOLE, a], [p[1], SOLE, a], [q[1], SOLE, b], [q[0] + .004, SOLE, b]], [0, 1, 0], i % 2 ? TEAK : TEAK2); }
  // planks on the foredeck, and on the two steps at the stern
  for (let i = -5; i <= 5; i++) { const z = i * .075, side = [z - .0345, z, z + .0345], end = side.map((o) => reach(BOW + .03, STEM, (x) => beam(x) > abs(o) + .10)?.[1] ?? BOW + .03); if (max(...end) > BOW + .06) skin(k, steps(0, 1, 6).map((t) => side.map((o, j) => { const x = mix(BOW + .03, end[j], t); return [x, top(x, o, .035) + .0135, o]; })), [0, 1, 0], i % 2 ? TEAK2 : TEAK); }
  for (const e of [1, -1]) for (let i = 0; i < 6; i++) { const z = .425 + i * .068; plate(k, [[STERN + .04, 0, z - .0315], [AFT - .03, 0, z - .0315], [AFT - .03, 0, z + .0315], [STERN + .04, 0, z + .0315]].map(([x, , o]) => [x, top(x, o) + .0135, o * e]), [0, 1, 0], i % 2 ? TEAK : TEAK2); }
  // ---- seats: the bench at the stern, two chairs, and cushions around the bow
  pod(k, .5, .30, 1.62, .02, INSIDE, AFT + .265, SOLE + .15, 0); for (const z of [-.55, 0, .55]) { const h = .262; cushion(k, [[AFT + .045, z - h], [AFT + .52, z - h], [AFT + .52, z + h], [AFT + .045, z + h]], SOLE + .30, .10); cushion(k, [[0, z - h], [.36, z - h], [.36, z + h], [0, z + h]], 0, .085, PAD, (u, v, o) => [AFT + .02 + v * .98 - u * .16, SOLE + .43 + u * .98, o]); }
  for (const e of [1, -1]) {
    const z = e * SEAT[1], X = SEAT[0]; turned(k, [X, SOLE, z], [X, .52, z], [[0, .15], [.04, .15], [.07, .05], [.92, .042], [1, .11]], STEEL, 20); k.box(.40, .03, .42, SOFT, X, .53, z); const side = .235;
    cushion(k, [[X - .21, z - side], [X + .24, z - side + .015], [X + .24, z + side - .015], [X - .21, z + side]], .545, .115); cushion(k, [[0, z - side], [.42, z - side + .03], [.42, z + side - .03], [0, z + side]], 0, .10, PAD, (u, v, o) => [X - .25 + v + .02 - u * .22, .66 + u * .97, o]);
  }
  // around the bow: a bench on each side that meets at the front, with a back along the gunwale
  const f = [1.12, 1.4, 1.7, 2.0]; both(k, f, (x) => [[SOLE, max(.05, shell(x, .3) - .36)], [.34, max(.04, shell(x, .3) - .38)]], [0, 0, -1], INSIDE); plate(k, [[.17, -1], [.34, -1], [.34, 1], [.17, 1]].map(([y, e]) => [2.0, y, min(.3, shell(2.0, y)) * e]), [-1, 0, 0], INSIDE); skin(k, [1.12, 1.5, BOW].map((x) => steps(-1, 1, 4).map((t) => [x, .335, t * shell(x, .34)])).slice(1), [0, 1, 0], INSIDE);
  for (const e of [1, -1]) { const z = (x, o) => e * max(.02, shell(x, .36) - o); cushion(k, [[1.12, z(1.12, .39)], [1.12, z(1.12, .012)], [1.36, z(1.36, .01)], [1.6, z(1.6, .01)], [1.6, z(1.6, .39)], [1.36, z(1.36, .39)]], .335, .095); cushion(k, [[1.63, z(1.63, .40)], [1.63, z(1.63, .01)], [1.84, z(1.84, .01)], [2.03, z(2.03, .012)], [2.03, e * .012], [1.72, e * .012 + e * .02]], .335, .095);
    k.loft(steps(1.1, 1.98, 9).map((x) => { const g = sheer(x) - .035, a = .45, o = shell(x, g) - .004, i = shell(x, a) - .004, d = .055; return [[x, a, i * e], [x, g, o * e], [x, g + .012, (o - d * .5) * e], [x, g - .01, (o - d) * e], [x, mix(a, g, .5), ((o + i) / 2 - d * 1.25) * e], [x, a + .01, (i - d) * e]]; }), PAD, { closed: true, caps: true }); }
  // ---- fittings
  for (const e of [1, -1]) { cleat(k, STERN + .14, top(STERN, .6) + .012, e * .93, 0); cleat(k, -.15, top(-.15, 0) + .012, e * (beam(-.15) - .062)); cleat(k, 2.32, top(2.32, .3, .035) + .013, e * (beam(2.32) - .075), -e * .72); for (const x of [-1.5, -.95]) k.tube([[x, top(x, 0) - .002, e * (beam(x) - .065)], [x + .04, top(x, 0) + .045, e * (beam(x) - .065)], [x + .36, top(x + .36, 0) + .045, e * (beam(x + .36) - .065)], [x + .4, top(x + .4, 0) - .002, e * (beam(x + .4) - .065)]], .0095, STEEL, 18, 7); }
  { const at = (x, e, up = .215) => [x, top(x, 0) + up * min(1, .35 + (x - 1.18) * 1.6), e * (beam(x) - .07 - .02 * late(share(x), .8, 1, 1))]; for (const e of [1, -1]) { const xs = [1.18, 1.32, 1.6, 1.9, 2.2, 2.46, 2.66, 2.78]; k.tube([[1.12, top(1.12, 0), e * (beam(1.12) - .07)], ...xs.map((x) => at(x, e))], .0125, STEEL, 40, 9); for (const x of [1.6, 2.05, 2.46]) { k.rod([x, top(x, 0), e * (beam(x) - .07)], at(x, e), .009, STEEL, 8); k.cyl(.02, .02, .008, 12, STEEL, x, top(x, 0) + .004, e * (beam(x) - .07)); } } const a = at(2.78, 1), b = at(2.78, -1); k.tube([a, [2.845, a[1] + .003, a[2] * .62], [2.868, a[1] + .004, 0], [2.845, b[1] + .003, b[2] * .62], b], .0125, STEEL, 14, 9); k.rod([2.8, top(2.8, 0, .035), 0], [2.868, a[1] + .004, 0], .009, STEEL, 8); }
  pod(k, .10, .05, .075, .014, STEEL, 2.52, top(2.52, 0, .035) + .024, 0); for (const [e, s] of [[1, GREEN], [-1, RED]]) pod(k, .052, .026, .022, .006, s, 2.545, top(2.52, 0, .035) + .028, e * .034);
  k.rod([STERN + .11, top(STERN, .7), -.72], [STERN + .06, 1.42, -.72], .011, STEEL, 8); turned(k, [STERN + .06, 1.42, -.72], [STERN + .055, 1.49, -.72], [[0, .02], [.2, .024], [.8, .024], [1, .012]], WHITE, 14);
  // a line coiled down on the foredeck, made fast to the cleat
  { const c = [2.31, 0, -.02], pts = []; for (let i = 0; i <= 84; i++) { const a = i / 14 * 2 * PI, r = .062 + .085 * (i / 84); pts.push([c[0] + cos(a) * r, top(c[0] + cos(a) * r, sin(a) * r, .035) + .023 + (i % 14 < 2 ? .003 : 0), c[2] + sin(a) * r]); } pts.push([2.38, top(2.38, .2, .035) + .023, .2], [2.33, top(2.33, .28, .035) + .04, beam(2.32) - .085]); k.tube(pts, .0075, ROPE, 240, 5); }
  // the paddle on its two hooks, on the left inside
  { const X = -1.42, z = (x) => -(shell(x, .36) - .045); k.rod([X, .345, z(X)], [X + 1.12, .37, z(X + 1.12)], .0135, WOOD, 8); k.loft([[-.40, .035], [-.36, .07], [-.18, .082], [-.04, .04], [.02, .014]].map(([u, h]) => [[X + u, .345 + h, z(X + u) + .008], [X + u, .345, z(X + u) + .014], [X + u, .345 - h, z(X + u) + .008], [X + u, .345, z(X + u) - .004]]), WOOD, { closed: true, caps: true }); pod(k, .035, .03, .09, .01, WOOD, X + 1.13, .37, z(X + 1.12), PI / 2); for (const u of [.15, .85]) k.torus(.028, .005, STEEL, X + u, .35, z(X + u), 0, PI / 2, PI * 2, 12); }
  return k;
}
export const SEAT = [-.44, .50];                        // m ahead and to the side, the middle of the two chairs

// ---- the helm ---------------------------------------------------------------------------------------------------------
export const WHEEL = { at: [.245, 1.0, .50], tilt: .62, r: .185 }, THROTTLE = { at: [.33, .885, .865] };
const DASH = { x: .375, y: .955, tilt: .85 };              // middle of the sloping face with the gauges, and how far it leans back from upright
const face = (up, z, out = 0) => { const c = cos(DASH.tilt), s = sin(DASH.tilt); return [DASH.x + up * s - out * c, DASH.y + up * c + out * s, z]; };
const SCREEN = (e) => [[.20, .985], [.42, .955], [.62, .90], [.74, .80], [.795, .64], [.805, .44], [.805, .215]].map(([x, z]) => [x, z * e]);      // the foot of the windscreen, from the side around to the middle
export function helm(k, glass, near = true) {
  for (const e of [1, -1]) {
    // a console on each side with a passage between them: its outline from the side, drawn from the gunwale to the passage
    const P = [[.40, SOLE], [.37, .60], [.27, .80], [.255, .86], [.275, .885], [.475, 1.035], [.52, 1.05], [.80, 1.045], [.86, 1.02], [1.02, .72], [1.07, .40], [1.09, SOLE]], cols = near ? [0, .03, .35, .7, 1] : [0, 1], wall = (x, y) => max(.3, (y < sheer(x) ? shell(x, max(y, SOLE)) : beam(x) - .05 - (y - sheer(x)) * .22) + (y > sheer(x) ? 0 : .01));
    skin(k, cols.map((z, i) => P.map(([x, y]) => { const o = mix(.205, wall(x, y), z), r = near && i === 0 ? .02 : 0; return [mix(x, .65, r * 1.4), y - r * .7 * (y > .3), o * e]; })), [-1, .6, 0], INSIDE);
    // Fan from the bow end. The aft corner cannot see past the notch under the dashboard.
    plate(k, P.slice().reverse().map(([x, y]) => [mix(x, .65, near ? .028 : 0), y - (near && y > .3 ? .014 : 0), .205 * e]), [0, 0, -e], INSIDE); plate(k, P.filter(([, y]) => y > .55).map(([x, y]) => [x, y, wall(x, y) * e]), [0, 0, e], CREAM);
    // the windscreen: low, in a frame, leaning back
    const foot = SCREEN(e), m = foot.length, rise = (i) => .205 * (i === 0 ? .12 : i === 1 ? .72 : i === 2 ? .95 : 1), up = foot.map(([x, z], i) => { const h = rise(i), y0 = i < 2 ? max(sheer(x) + .03, 1.03 - (2 - i) * .012) : 1.045; return { a: [x, y0, z], b: [x - h * .78, y0 + h, z * (1 - .035 * h / .2)] }; }), line = (f) => { const c = new THREE.CatmullRomCurve3(up.map((p) => new THREE.Vector3(...f(p))), false, 'catmullrom', .3); return c.getPoints(near ? 26 : 6).map((v) => [v.x, v.y, v.z]); };
    const A = line((p) => p.a), B = line((p) => p.b); glass.loft([A, B], { c: '#dfeaec', r: .05 }, { keep: false }); if (!near) continue; k.tube(B, .0105, STEEL, 40, 8).tube(A.map(([x, y, z]) => [x, y + .004, z]), .009, SOFT, 40, 6).rod(A.at(-1), B.at(-1), .0105, STEEL, 8); for (const i of [8, 17]) k.rod(A[i], B[i], .007, STEEL, 6);
    // a shelf for things with a lip on it, a cup in its ring, and the backs of the front seats
    cushion(k, [[0, e * .235], [.46, e * .235], [.44, e * .80], [0, e * .76]], 0, .07, PAD, (u, v, o) => [1.085 - u * .10 + v, .47 + u, o]); k.torus(.043, .006, STEEL, .62, 1.052, e * .29, PI / 2, 0, PI * 2, 22).cyl(.04, .04, .004, 18, SOFT, .62, 1.048, e * .29);
  }
  if (!near) return k;
  // on the left a locker with a round latch, and a rail to hold on to
  pod(k, .012, .185, .50, .006, CREAM, ...face(.012, -.52, .002), 0, 0, -DASH.tilt).cyl(.016, .016, .012, 16, STEEL, ...face(-.05, -.52, .010), 0, 0, PI / 2 - DASH.tilt); { const g = (z, o) => face(.125, z, o); k.tube([g(-.30, 0), g(-.31, .035), g(-.36, .05), g(-.68, .05), g(-.73, .035), g(-.74, 0)], .010, STEEL, 30, 8); }
  turned(k, [.62, 1.02, -.29], [.62, 1.15, -.29], [[0, .03], [.7, .037], [.72, .039], [.76, .039], [.8, .034], [.98, .032], [1, .0]], { c: '#7a2f28', r: .35 }, 18);      // somebody's coffee on the left
  // the panel: dark, with two large gauges, two small ones, a row of switches and a compass on top
  pod(k, .012, .185, .60, .005, BLACK, ...face(.012, .53, .002), 0, 0, -DASH.tilt);
  const dial = (u, z, r, a, n) => { const q = [0, 0, PI / 2 - DASH.tilt]; k.cyl(r, r, .010, 30, DIAL, ...face(u, z, .010), ...q); k.add(new THREE.TorusGeometry(r, .0055, 8, 32).rotateX(PI / 2), STEEL, ...face(u, z, .016), ...q); for (let i = 0; i < n; i++) { const t = -2.3 + i / (n - 1) * 4.6; k.box(.0018, .0022, r * (i % 2 ? .10 : .17), MARK, ...face(u + cos(t) * r * .82, z + sin(t) * r * .82, .0165), t === 0 ? 0 : 0, 0, -DASH.tilt); } k.cyl(.007, .007, .006, 12, SOFT, ...face(u, z, .018), ...q); if (a !== null) k.rod(face(u, z, .019), face(u + cos(a) * r * .72, z + sin(a) * r * .72, .019), .0016, { c: '#e8593a', r: .5, glow: .5 }, 5); };
  dial(.022, .50, .062, null, 13); dial(.024, .355, .043, .5, 9); dial(.024, .645, .043, -.7, 9);
  for (let i = 0; i < 5; i++) { const z = .74 + i * .02; if (i < 3) pod(k, .02, .034, .013, .004, SOFT, ...face(.03, z, .012), 0, 0, -DASH.tilt); } for (let i = 0; i < 4; i++) k.cyl(.0055, .0055, .008, 10, i ? STEEL : RED, ...face(-.055, .335 + i * .028, .010), 0, 0, PI / 2 - DASH.tilt);
  turned(k, [.655, 1.047, .50], [.655, 1.075, .50], [[0, .062], [.4, .064], [1, .052]], SOFT, 26); k.torus(.047, .005, STEEL, .655, 1.078, .50, PI / 2, 0, PI * 2, 26); glass.add(new THREE.SphereGeometry(.045, 22, 9, 0, PI * 2, 0, PI / 2), { c: '#dfe9ee', r: .04 }, .655, 1.078, .50);
  k.rod([.30, .94, .50], [WHEEL.at[0] + .01, WHEEL.at[1] - .008, .50], .03, SOFT, 14);                  // the column
  pod(k, .15, .04, .09, .012, SOFT, THROTTLE.at[0], THROTTLE.at[1] - .008, THROTTLE.at[2], 0, 0, .64); return k;
}
// the card that floats in the compass: it stays with the north while the boat turns under it
export function card() { const k = new Kit(); turned(k, [0, 0, 0], [0, .02, 0], [[0, .036], [.5, .038], [1, .02]], { c: '#101416', r: .5 }, 24); for (let i = 0; i < 16; i++) { const a = i / 16 * 2 * PI; k.box(i % 4 ? .003 : .006, .009, .0025, i ? MARK : RED, cos(a) * .0385, .006, sin(a) * .0385, 0, -a + PI / 2, 0); } return k; }
export const COMPASS = [.655, 1.082, .50];
// The wheel lies in its own plane: it turns about y, with x away from the driver
export function wheel() {
  const k = new Kit(), R = WHEEL.r; k.add(new THREE.TorusGeometry(R, .0145, 12, 56).rotateX(PI / 2), WOOD); k.add(new THREE.TorusGeometry(R, .0152, 10, 14, .9).rotateX(PI / 2), SOFT, 0, 0, 0, 0, .45, 0); turned(k, [0, -.035, 0], [0, .012, 0], [[0, .028], [.55, .045], [.8, .05], [1, .034]], STEEL, 24); k.cyl(.027, .027, .004, 20, COWL, 0, .013, 0);
  for (const a of [0, 2.2, -2.2]) { const c = cos(a), s = sin(a), row = (t, w, h) => { const r = t * R, y = -.02 + .018 * t; return [[-w, 0], [0, h], [w, 0], [0, -h]].map(([o, v]) => [c * r - s * o, y + v, s * r + c * o]); }; k.loft([row(.12, .017, .006), row(.5, .011, .005), row(.97, .013, .005)], STEEL, { closed: true, caps: true }); } return k;
}
export const GRIP = [.012, .142];                      // where the hand holds the lever
export function throttle() { const k = new Kit(); turned(k, [0, 0, -.028], [0, 0, .028], [[0, .028], [.1, .034], [.9, .034], [1, .028]], STEEL, 20); sweep(k, [[0, .02], [.012, .09], [.012, .135]], () => [.008, .009, 3], STEEL, 8); turned(k, [GRIP[0], GRIP[1], -.052], [GRIP[0], GRIP[1], .052], [[0, .004], [.03, .013], [.12, .0165], [.5, .0155], [.88, .0165], [.97, .013], [1, .004]], SOFT, 16); return k; }
// the needle of the large gauge, which shows how hard the engine works
export function needle() { const k = new Kit(); k.box(.004, .0022, .05, { c: '#e8593a', r: .5, glow: .6 }, 0, 0, -.021).cyl(.006, .006, .005, 10, SOFT); return k; }
export const GAUGE = { at: face(.022, .50, .020), tilt: DASH.tilt };

// ---- the engine: the origin is where it hangs on the transom and swings from side to side ----------------------------------
export const ENGINE = [STERN - .10, .52, 0];
export function engine(near = true) {
  const k = new Kit(), n = near ? 28 : 8, ring = (y, x, l, w, p = 3.2) => oval(l, w, p, n).map(([a, b]) => [x + a, y, b]);
  const list = [[.08, -.10, .16, .115], [.10, -.10, .205, .145], [.16, -.105, .235, .162], [.34, -.12, .25, .168], [.44, -.13, .245, .162], [.51, -.145, .215, .14], [.55, -.16, .16, .10], [.565, -.17, .07, .04]]; k.loft((near ? list : list.filter((_, i) => i % 2)).map((q) => ring(...q)), COWL, { closed: true, caps: true });
  k.loft([[-.02, -.06, .10, .08], [.05, -.09, .15, .11], [.09, -.10, .18, .125]].map((q) => ring(...q)), { c: '#3a4146', r: .35 }, { closed: true, caps: true });
  const foil = (y, x, l, w) => [[l, 0], [l * .55, w], [-l * .3, w * .85], [-l, 0], [-l * .3, -w * .85], [l * .55, -w]].map(([a, b]) => [x + a, y, b]); k.loft([foil(0, -.07, .13, .075), foil(-.30, -.085, .125, .055), foil(-.62, -.10, .12, .035), foil(-.72, -.10, .12, .03)], COWL, { closed: true, caps: true });
  if (!near) return k;
  k.loft([ring(.205, -.107, .2395, .1665), ring(.235, -.110, .2435, .1685)], CREAM, { closed: true }); k.loft([ring(.105, -.10, .21, .149), ring(.122, -.10, .219, .155)], STEEL, { closed: true });                 // a light line around the hood, and its edge
  for (let i = 0; i < 4; i++) pod(k, .012, .012, .15, .004, SOFT, -.372 - i * .004, .30 + i * .03, 0); pod(k, .06, .03, .10, .01, SOFT, .11, .30, 0);
  k.loft([foil(-.475, -.16, .20, .012), foil(-.485, -.165, .205, .10), foil(-.495, -.16, .20, .012)], COWL, { closed: true });        // the plate above the propeller
  turned(k, [.10, -.70, 0], [-.27, -.70, 0], [[0, .004], [.08, .026], [.25, .044], [.75, .046], [1, .034]], COWL, 18); turned(k, [-.27, -.70, 0], [-.37, -.70, 0], [[0, .036], [.6, .03], [1, .008]], STEEL, 14); k.loft([foil(-.74, -.09, .10, .012), foil(-.87, -.13, .05, .006)], COWL, { closed: true, caps: true });
  for (let i = 0; i < 3; i++) { const a = i * 2 * PI / 3; k.loft([[.03, .03, .9], [.08, .055, .75], [.13, .055, .6], [.165, .025, .5]].map(([r, w, t]) => [[-w, 0], [0, .003], [w, 0], [0, -.003]].map(([o, h]) => { const u = o * cos(t), v = o * sin(t) + h; return [-.32 + v, -.70 + cos(a) * r - sin(a) * u, sin(a) * r + cos(a) * u]; })), STEEL, { closed: true, caps: true }); }
  for (const e of [1, -1]) { pod(k, .13, .30, .03, .008, { c: '#3a4146', r: .4 }, .045, -.10, e * .13); k.rod([.02, -.02, e * .09], [.02, -.02, e * .145], .014, STEEL, 10); } k.tube([[.07, .20, .05], [.20, .13, .09], [.34, -.03, .10], [.56, -.10, .10]], .02, SOFT, 14, 8);      // the clamp, and the hose with the cables
  return k;
}

// ---- in one piece, for a distance --------------------------------------------------------------------------------------
export function plain() {
  const k = new Kit(), g = new Kit(); hull(k, false); deck(k, false); helm(k, g, false); for (const p of engine(false).parts) { p.translate(...ENGINE); k.parts.push(p); } for (const p of g.parts) { k.parts.push(p); const a = p.attributes.color; for (let i = 0; i < a.count; i++) a.setXYZ(i, .05, .07, .08); } k.box(.44, .42, 1.6, PAD, AFT + .31, .28, 0); for (const e of [1, -1]) k.box(.42, .12, .46, PAD, SEAT[0], .60, e * SEAT[1]).box(.10, .44, .44, PAD, SEAT[0] - .24, .86, e * SEAT[1]); return k.build();
}
// a sheet over the opening of the hull, a little below the gunwale. It is never seen: it only keeps the sea out of the boat (see play/motorboat.js)
export function lid() { const xs = steps(AFT + .01, BOW - .01, 16), k = new Kit(); skin(k, xs.map((x) => [[x, sheer(x) - .03, -inner(x) + .004], [x, sheer(x) - .03, inner(x) - .004]]), [0, 1, 0], INSIDE); return k.build(); }
