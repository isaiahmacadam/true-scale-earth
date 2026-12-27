// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// A seaplane of our own design, with no company marks: a high-wing floatplane with one turbine and seats for eight, at the usual
// size for its kind, 11.4 m long with 15.8 m of wing. The one you fly and the ones at the docks have the same shape: `near` is
// the full one with real windows, the other has fewer corners and dark panes, for many at once. Forward is +x, up +y, right +z;
// the origin floats on the waterline under the wing. 3D made with: Claude Opus 5.6
import * as THREE from 'three';
import { Kit } from './kit.js';
import { Hull, fin, lerp, smooth, stations, steps, strut, wing } from './airframe.js';

export const COAT = '#e2553a';
export const WHITE = { c: '#f3f4f2', r: .24 }, INK = { c: '#20303a', r: .3 }, DARK = { c: '#191b1d', r: .7 }, ALLOY = { c: '#c6cbcd', r: .3, m: .75 };
const PANE = { c: '#10181c', r: .05, m: .35 }, CLEAR = { c: '#cfe0e4', r: .04 }, SEAM = { c: '#9da3a4', r: .5 }, RUBBER = { c: '#23282b', r: .75 }, TRIM = { c: '#3a3f42', r: .85 }, SEAT = { c: '#6b4a34', r: .75 }, LINER = { c: '#c9c6be', r: .9 }, GRIP = { c: '#4a4e4f', r: .95 }, HEAT = { c: '#6e6258', r: .4, m: .7 };
const { PI } = Math;

export const BODY = new Hull([[4.1, 2.0, .22, .22], [3.98, 2.0, .30, .285], [3.55, 1.985, .395, .385], [2.9, 1.965, .475, .475], [2.25, 1.96, .55, .57], [1.85, 2.06, .72, .65], [1.35, 2.175, .89, .70], [.8, 2.20, .92, .70], [-1.5, 2.20, .92, .70], [-2.4, 2.26, .83, .65], [-3.6, 2.41, .63, .485], [-4.8, 2.545, .43, .32], [-6.0, 2.67, .27, .18], [-6.9, 2.745, .15, .09], [-7.2, 2.77, .09, .05]], 2.9);
const NOSE = 2.25, TAIL = -7.2;                         // m, where the cowling begins and the body ends
// lines round the body, as shares of half its height: the top and bottom of the windows, and the edge of the colour, which sweeps up towards the fin
const HEAD = .66, SILL = .17, belt = (x) => lerp(-.13, .9, smooth((-2.5 - x) / 2.9)), under = (x) => belt(x) - (.075 + .05 * smooth((-2.5 - x) / 2.9)), head = (x) => Math.max(HEAD, belt(x) + .02), sill = (x) => Math.max(SILL, belt(x) + .01);
const WINDOWS = [[.24, .78], [-.50, .04], [-1.24, -.70], [-1.98, -1.44]], DOOR = [1.02, 1.80], SCREEN = [1.46, 2.2];
const open = (x) => [...WINDOWS, DOOR].some(([a, b]) => x > a && x < b), ahead = (x) => x > SCREEN[0] && x < SCREEN[1];
const EDGES = [...WINDOWS.flat(), ...DOOR, ...SCREEN];

// the wing: its leading edge, height, chord and thickness, z metres out
export const wingAt = (z) => { const a = Math.abs(z), tip = Math.max(0, (a - 7.3) / .6); return { x: 1.02 - .02 * a - .5 * tip ** 2.4, y: 3.17 + a * .026 + .05 * tip ** 2, c: (a < 4 ? 1.92 : 1.92 - (a - 4) * .13) * (1 - .42 * tip ** 2.4), t: (.30 - a * .012) * (1 - .55 * tip ** 2) }; };
const wingRows = (l, share = 1) => l.map((z) => { const w = wingAt(z); return [z, w.x, w.y, w.c * share, w.t]; });

export function cowling(coat = { c: COAT, r: .26 }, near = true) {
  const k = new Kit(), xs = stations(NOSE, 4.1, near ? .2 : .6), n = near ? 1 : .5, B = BODY;
  B.skin(k, xs, 1, belt, 9 * n + .5 | 0, WHITE).skin(k, xs, belt, under, 1, INK).skin(k, xs, under, -1, 8 * n | 0, coat); k.cyl(.215, .215, .02, near ? 28 : 12, DARK, 4.1, 2.0, 0, 0, 0, PI / 2);
  // the air intake under the spinner, and an oil cooler behind it
  const chin = (s, x0, x1, y, h, w) => k.loft([[x0, .5], [lerp(x0, x1, .55), 1], [x1 - .05, 1.02], [x1, .9]].map(([x, g]) => steps(0, 1, near ? 16 : 8).slice(0, -1).map((t) => { const a = t * 2 * PI, c = Math.cos(a), q = Math.sin(a); return [x, y + Math.sign(q) * Math.abs(q) ** .7 * h * g + (1 - g) * h * .9, Math.sign(c) * Math.abs(c) ** .7 * w * g]; })), s, { closed: true, caps: true });
  chin(coat, 2.75, 4.02, 1.70, .13, .22); k.box(.03, .15, .31, DARK, 4.022, 1.71, 0);
  for (const s of [1, -1]) {                             // exhaust pipes, bent back along the cowling
    k.tube([[3.32, 1.92, s * .36], [3.24, 1.88, s * .50], [3.02, 1.80, s * .58], [2.72, 1.75, s * .625]], .082, HEAT, near ? 14 : 5, near ? 14 : 6).cyl(.066, .066, .012, near ? 14 : 6, DARK, 2.712, 1.748, s * .627, 0, -s * .13, PI / 2 - .14);
    if (!near) continue; for (let i = 0; i < 5; i++) B.band(k, [[3.0 - i * .075, .32], [2.965 - i * .075, .02]], .03, DARK, { off: .014, sides: [s] });
    B.band(k, [[3.72, .52], [3.0, .5], [2.32, .46]], .012, SEAM, { sides: [s] }); for (const x of [2.36, 2.95, 3.55]) k.box(.09, .035, .014, ALLOY, ...B.at(x, .5, s, .02), 0, 0, 0);
  }
  if (near) for (const x of [2.27, 3.7]) B.band(k, steps(1, -1, 26).map((a) => [x, Math.sin(a * PI / 2)]), .012, SEAM);
  return k;
}

export function fuselage(coat = { c: COAT, r: .26 }, near = true) {
  const k = new Kit(), g = near ? new Kit() : k, B = BODY, xs = stations(TAIL, NOSE, near ? .22 : .8, EDGES), n = (v) => (near ? v : Math.max(1, v >> 1));
  B.skin(k, xs, 1, head, n(8), WHITE, { skip: ahead }).skin(k, xs, head, sill, n(3), WHITE, { skip: open }).skin(k, xs, sill, belt, n(2), WHITE).skin(k, xs, belt, under, 1, INK).skin(k, xs, under, -1, n(8), coat); k.ball(.06, WHITE, TAIL, 2.77, 0, near ? 10 : 5);
  const glass = near ? CLEAR : PANE, off = near ? -.012 : 0; for (const w of [...WINDOWS, DOOR]) B.skin(g, stations(...w, near ? .3 : .6), HEAD, SILL, n(3), glass, { off }); B.skin(g, stations(...SCREEN, near ? .15 : .4), 1, HEAD, n(6), glass, { off });
  for (const w of WINDOWS) B.frame(k, ...w, SILL, HEAD, RUBBER, { n: near ? 4 : 1, wide: .045 }); B.frame(k, ...DOOR, SILL, HEAD, WHITE, { r: .07, wide: .06, n: near ? 4 : 1 });
  // posts of the windscreen, and the edge where it meets the cowling and the wing
  const l = (a, b, m) => steps(a, b, near ? m : 3); B.band(k, l(1.42, 2.24, 8).map((x) => [x, HEAD]), .07, WHITE, { off: .017 }).band(k, l(1.44, 2.22, 8).map((x) => [x, 1]), .05, WHITE, { off: .017, sides: [1] }); for (const x of [SCREEN[0], SCREEN[1]]) B.band(k, l(HEAD, 1, 12).map((a) => [x, a]), .06, x > 2 ? RUBBER : WHITE, { off: .02 });
  // doors, seams, handles, a step, aerials
  if (near) {
    const door = (x0, x1, lo) => B.band(k, [...steps(.84, lo, 14).map((a) => [x1, a]), ...steps(x1, x0, 5).slice(1).map((x) => [x, lo]), ...steps(lo, .84, 14).slice(1).map((a) => [x0, a]), ...steps(x0, x1, 5).slice(1, -1).map((x) => [x, .84])], .014, RUBBER, { closed: true }); door(-2.12, -1.32, -.62);
    B.band(k, steps(.92, -.55, 16).map((a) => [.93, a]), .014, RUBBER).band(k, [...steps(.93, 1.9, 6).map((x) => [x, -.55]), ...steps(-.55, .1, 5).slice(1).map((a) => [1.9, a])], .014, RUBBER); for (const s of [1, -1]) { for (const [x, a] of [[-1.42, .02], [1.05, .02]]) k.box(.15, .03, .035, ALLOY, ...B.at(x, a, s, .03)); k.box(.42, .03, .2, ALLOY, -1.7, 1.30, s * .68).rod([-1.7, 1.42, s * .5], [-1.7, 1.3, s * .7], .015, ALLOY, 6); }
    for (const x of [-3.1, -4.3, -5.4]) B.band(k, steps(1, -1, 24).map((a) => [x, Math.sin(a * PI / 2)]), .010, SEAM);
    k.rod([-3.4, 3.0, 0], [-3.62, 3.46, 0], .011, DARK).rod([-.75, 1.30, 0], [-.85, 1.08, 0], .012, DARK); k.loft([[-2.6, .16], [-2.9, .02]].map(([x, h]) => [[x, 3.02, -.02], [x + .02, 3.05 + h, 0], [x, 3.02, .02]]), WHITE, { caps: true });
  }
  // the fin with its long root, a stripe, and our own mark: a heron made of three folds
  fin(k, [[2.74, -3.9, 2.82, .02], [2.95, -4.7, 2.01, .06], [3.15, -5.25, 1.45, .11], [3.45, -5.56, 1.13, .125], [4.0, -5.86, .83, .115], [4.36, -6.06, .63, .10], [4.46, -6.22, .47, .05]], coat, { cut: 1 }); fin(k, [[4.02, -5.84, .83, .165], [4.10, -5.885, .78, .16]], WHITE, { cut: .7 });
  if (near) for (const s of [1, -1]) for (const f of [[[-6.42, 3.40], [-5.98, 3.62], [-6.10, 3.34]], [[-6.10, 3.34], [-5.98, 3.62], [-5.80, 3.52]], [[-6.44, 3.72], [-6.05, 3.66], [-6.30, 3.50]]]) k.loft([[f[0], f[1]], [f[0], f[2]]].map((r) => r.map(([x, y]) => [x, y, s * .088])), WHITE);
  // tailplane with a small fin at each end, which keeps a floatplane straight
  wing(k, [[-2.7, -5.66, 2.86, .60, .07], [-2.55, -5.6, 2.86, .68, .1], [0, -5.38, 2.84, .82, .15], [2.55, -5.6, 2.86, .68, .1], [2.7, -5.66, 2.86, .60, .07]], WHITE, { plain: !near }); for (const s of [1, -1]) fin(k, [[2.60, -5.86, .34, .02, s * 2.72], [2.68, -5.74, .50, .03, s * 2.72], [2.98, -5.74, .52, .03, s * 2.72], [3.16, -5.90, .34, .02, s * 2.72]], coat);
  return near ? [k, g] : k;
}

export function wings(coat = { c: COAT, r: .26 }, near = true) {
  const k = new Kit(), cut = near ? .74 : 1, main = near ? [-7.05, -6, -5, -4, -2.6, -1.2, 0, 1.2, 2.6, 4, 5, 6, 7.05] : [-7.05, -4, 0, 4, 7.05]; wing(k, wingRows(main), WHITE, { cut, plain: !near }); if (near) wing(k, wingRows([-.82, 0, .82]), WHITE);
  for (const s of [1, -1]) {
    const row = (l) => wingRows(l.map((z) => z * s)), tip = near ? [7.42, 7.56, 7.66, 7.76, 7.84, 7.9] : [7.42, 7.7, 7.9]; wing(k, row([7.05, 7.42]), coat, { plain: !near }); wing(k, row(tip), WHITE, { plain: !near });
    strut(k, [.55, 1.42, s * .64], [.50, 3.24, s * 3.95], .17, .06, WHITE, near && WHITE); strut(k, [-.42, 1.42, s * .64], [-.16, 3.22, s * 3.88], .12, .045, WHITE, near && WHITE);
    if (near) {
      strut(k, [.05, 2.36, s * 2.27], [.42, 3.16, s * 2.5], .05, .025, WHITE);
      for (const z of [1.3, 2.7, 4.05, 5.6, 7.0]) { const w = wingAt(z), x = w.x - w.c * .74; k.loft([[x + .34, .015], [x + .1, .075], [x - .12, .085], [x - .3, .02]].map(([q, d]) => [[q, w.y - .06, s * z - .018], [q, w.y - .06 - d, s * z], [q, w.y - .06, s * z + .018]]), WHITE, { caps: true }); }       // hinges of the flaps and ailerons
      for (const z of [1.7, 3.3]) k.cyl(.055, .055, .02, 14, ALLOY, wingAt(z).x - .62, wingAt(z).y + wingAt(z).t * .595, s * z);                                  // fuel caps
      for (const z of [.72, 4.36]) { const w = wingAt(z); k.box(w.c * .5, .008, .012, SEAM, w.x - w.c * .42, w.y + w.t * .6 + .012, s * z); }
    }
    k.ball(.075, { c: s > 0 ? '#19c25c' : '#e02a22', r: .2, glow: 1.2 }, .47, 3.425, s * 7.9, near ? 10 : 5);
  }
  if (near) k.rod([.86, 3.2, -5.4], [1.32, 3.17, -5.4], .014, ALLOY, 6).rod([.80, 3.22, -5.4], [.86, 3.2, -5.4], .03, WHITE, 6).ball(.075, { c: '#d3241c', r: .2, glow: .6 }, -.4, 3.37, 0, 10);      // speed probe, beacon
  return k;
}

// The floats: a deck with a walkway, a sharp keel with a step, side walls in the coat's colour, rudders, ladders and bracing
const FLOAT = [[-4.55, .10, .30, .47], [-4.2, .17, .22, .51], [-3.4, .29, .07, .535], [-2.2, .36, -.05, .55], [-1.0, .405, -.14, .555], [-.71, .41, -.165, .555], [-.70, .42, -.34, .555], [.4, .425, -.36, .555], [1.6, .42, -.36, .555], [2.5, .39, -.29, .565], [3.1, .33, -.17, .575], [3.55, .245, .0, .59], [3.85, .13, .2, .585], [3.98, .05, .36, .56]], MID = 1.42;
export function floats(coat = { c: COAT, r: .26 }, near = true) {
  const k = new Kit(), rows = near ? FLOAT : FLOAT.filter((_, i) => ![1, 3, 5, 7, 9, 11].includes(i) || i === 5), chine = (b) => b + (b < 0 ? .23 : .15);
  for (const s of [1, -1]) {
    const z = s * MID, f = (g) => rows.map(([x, w, b, t]) => g(x, w, b, t)), high = (t) => t - .13;
    k.loft(f((x, w, b, t) => [[x, Math.min(chine(b), t - .1), z - w], [x, b + .05, z - w * .4], [x, b, z], [x, b + .05, z + w * .4], [x, Math.min(chine(b), t - .1), z + w]]), WHITE, { caps: true });       // bottom, hollowed towards the edges to throw the spray down
    for (const e of [1, -1]) { k.loft(f((x, w, b, t) => [[x, high(t), z + e * w], [x, Math.min(chine(b), t - .14), z + e * w]]), coat); k.loft(f((x, w, b, t) => [[x, high(t), z + e * w], [x, t - .06, z + e * w * .97], [x, t - .012, z + e * w * .84], [x, t, z + e * w * .6]]), WHITE); if (near) k.loft(f((x, w, b, t) => [[x, high(t) + .03, z + e * (w + .016)], [x, high(t) - .012, z + e * (w + .016)]]).slice(1, -1), INK); }
    k.loft(f((x, w, b, t) => [[x, t, z - w * .6], [x, t + .008, z], [x, t, z + w * .6]]), WHITE); k.loft(steps(-2.6, 2.5, near ? 6 : 1).map((x) => [[x, .584, z - .15], [x, .584, z + .15]]), GRIP);
    k.loft([[3.9, .15], [4.03, .13], [4.1, .05]].map(([x, r]) => steps(0, 1, near ? 14 : 6).slice(0, -1).map((t) => [x, .43 + Math.sin(t * 2 * PI) * r, z + Math.cos(t * 2 * PI) * r * .95])), RUBBER, { closed: true, caps: true });
    k.loft([[.36, -4.52, -4.76], [.05, -4.56, -4.82], [-.04, -4.59, -4.8]].map(([y, a, b]) => [[a, y, z - .014], [a, y, z + .014], [b, y, z + .008], [b, y, z - .008]]), ALLOY, { closed: true, caps: true });
    // legs, braces and a ladder up to the cockpit door
    for (const [x, u] of [[1.75, 1.45], [-1.55, -1.1]]) strut(k, [x, .53, z], [u, 1.45, s * .58], .15, .055, WHITE, near && WHITE); strut(k, [1.70, .56, z], [-1.05, 1.42, s * .60], .07, .035, WHITE);
    if (near) {
      for (const x of [2.9, .55, -2.95]) k.box(.2, .02, .035, ALLOY, x, .63, z).rod([x - .05, .58, z], [x - .05, .63, z], .012, ALLOY, 6).rod([x + .05, .58, z], [x + .05, .63, z], .012, ALLOY, 6);                  // cleats
      for (const x of [2.1, .95, -.6, -2.1, -3.3]) k.cyl(.075, .075, .014, 16, x === 2.1 ? ALLOY : SEAM, x, .572 - (x < -3 ? .012 : 0), z + s * .21);                                                            // hatches for the pump
      k.rod([-4.52, .5, z], [-4.52, .75, z], .014, ALLOY, 6).rod([-4.52, .73, z], [-1.5, .72, z - s * .1], .004, ALLOY, 4);
      const foot = (x, h) => [x - h * .16, .57 + h * .78, s * (1.18 - h * .45)]; for (const x of [1.62, 1.36]) k.rod(foot(x, 0), foot(x, 1), .016, ALLOY, 8); for (let i = 1; i < 5; i++) k.rod(foot(1.62, i / 5), foot(1.36, i / 5), .012, ALLOY, 6);
    }
  }
  for (const [x, u] of [[1.75, 1.45], [-1.55, -1.1]]) { strut(k, [x, .47, -1.2], [x, .47, 1.2], .13, .05, WHITE); if (near) k.rod([x, .56, -1.3], [u, 1.42, .52], .010, ALLOY, 5).rod([x, .56, 1.3], [u, 1.42, -.52], .010, ALLOY, 5); }
  return k;
}

// What can be seen through the windows: floor, lining, seats, the panel and somebody at the controls
export function saloon() {
  const k = new Kit(), B = BODY, xs = stations(-2.6, 2.05, .25, EDGES);
  B.skin(k, xs, 1, head, 6, LINER, { off: -.035, skip: ahead }).skin(k, xs, head, sill, 1, LINER, { off: -.035, skip: open }).skin(k, xs, sill, -.8, 5, LINER, { off: -.035 }); k.box(4.7, .03, 1.16, TRIM, -.3, 1.47, 0).box(.03, 1.2, 1.05, LINER, -2.55, 2.1, 0);
  // the top of the panel, up to the foot of the windscreen, and the wall behind the engine
  const foot = [...steps(HEAD - .25, 1, 7).map((a) => B.at(2.19, a, -1, -.025)), ...steps(1, HEAD - .25, 7).slice(1).map((a) => B.at(2.19, a, 1, -.025))]; k.loft([[1.74, .025], [1.72, 0], [1.76, -.02], [1.9, -.02]].map(([x, d]) => foot.map(([, , z]) => [x, 2.335 - d, z * 1.02])).reverse().slice(2).concat([foot.map(([, , z]) => [1.76, 2.355, z * 1.02]), foot]), DARK);
  k.loft([-1, 1].map((e) => steps(1, -1, 14).map((t) => B.at(2.2, Math.sin(t * PI / 2), e, -.02))), DARK);
  const seat = (x, z) => { k.box(.46, .11, .44, SEAT, x, 1.86, z, 0, 0, .05).box(.12, .62, .42, SEAT, x - .25, 2.18, z, 0, 0, .16).box(.10, .17, .26, SEAT, x - .32, 2.57, z, 0, 0, .16).box(.3, .3, .08, TRIM, x, 1.65, z); }; for (const x of [.98, .12, -.66, -1.4]) for (const s of [1, -1]) seat(x, s * .34);
  k.box(.22, .5, 1.1, TRIM, 2.0, 2.08, 0, 0, 0, .15).box(.5, .22, .2, TRIM, 1.65, 1.62, 0); return k;
}
export function crew() {                                 // the pilot, from outside
  const k = new Kit(), z = -.34, shirt = { c: '#e8ebee', r: .85 }, skin = { c: '#b98562', r: .7 }, navy = { c: '#1f2a3a', r: .85 }, hair = { c: '#2a201a', r: .9 }, ring = (y, x, a, b) => steps(0, 1, 14).slice(0, -1).map((t) => [x + Math.cos(t * 2 * PI) * a, y, z + Math.sin(t * 2 * PI) * b]);
  k.loft([ring(1.92, .95, .13, .18), ring(2.1, .93, .125, .17), ring(2.3, .90, .125, .20), ring(2.42, .90, .10, .185), ring(2.47, .91, .06, .08)], shirt, { closed: true, caps: true }).loft([ring(2.45, .92, .05, .052), ring(2.55, .935, .05, .05)], skin, { closed: true });
  k.loft([ring(2.53, .97, .05, .05), ring(2.57, .955, .085, .066), ring(2.65, .95, .098, .077), ring(2.72, .94, .095, .076), ring(2.77, .935, .06, .05)], skin, { closed: true, caps: true }).loft([ring(2.655, .925, .098, .083), ring(2.73, .93, .104, .086), ring(2.785, .932, .07, .06), ring(2.80, .932, .02, .02)], hair, { closed: true, caps: true });
  k.torus(.105, .011, DARK, .94, 2.665, z, 0, PI / 2, PI, 14); for (const s of [1, -1]) { k.cyl(.042, .042, .035, 12, DARK, .94, 2.655, z + s * .095, PI / 2); k.tube([[.91, 2.38, z + s * .19], [1.05, 2.16, z + s * .24], [1.32, 2.08, z + s * .19], [1.58, 2.13, z + s * .14]], .038, shirt, 10, 8).ball(.045, skin, 1.6, 2.135, z + s * .14, 8).tube([[.96, 1.95, z + s * .1], [1.32, 1.98, z + s * .11], [1.45, 1.72, z + s * .11], [1.52, 1.52, z + s * .11]], .062, navy, 10, 8); }
  k.rod([.98, 2.60, z - .1], [1.05, 2.575, z - .03], .007, DARK, 5); return k;
}
export function propeller(coat = { c: COAT, r: .26 }, near = true) {                                                                          // turns round x, at the origin
  const k = new Kit(), m = near ? 24 : 10; k.loft([[-.08, .205], [.06, .195], [.18, .16], [.28, .105], [.34, .045], [.355, .005]].map(([x, r]) => steps(0, 1, m).map((t) => [x, Math.sin(t * 2 * PI) * r, Math.cos(t * 2 * PI) * r])), coat, { caps: true });
  for (let i = 0; i < 4; i++) { const b = new Kit(), rows = [[.12, .05, .10, .085, 1.1], [.3, .075, .15, .06, .85], [.55, .10, .2, .04, .62], [.85, .10, .2, .03, .46], [1.1, .085, .17, .022, .38], [1.12, .085, .17, .022, .37], [1.2, .07, .14, .016, .34], [1.23, .04, .08, .01, .33]], blade = (l, s) => b.loft(l.map(([z, x, c, t, a]) => [[0, 0], [.1, .4], [.35, .5], [1, 0], [.35, -.25], [.1, -.2]].map(([u, v]) => { const p = x - u * c, q = v * t; return [p * Math.cos(a) - q * Math.sin(a), p * Math.sin(a) + q * Math.cos(a), z]; })), s, { closed: true, caps: true }); blade(near ? rows.slice(0, 5) : [rows[0], rows[2], rows[4]], INK); blade(near ? rows.slice(5) : [rows[5], rows[7]], WHITE); const g = b.build(); g.rotateX(i * PI / 2 + .4); k.parts.push(g); }
  return k;
}

// The whole plane in one piece, for the ones that lie at a dock or pass by: the coat takes the colour of each one
export function floatplane() {
  const coat = { c: '#ffffff', r: .26, paint: 1 }, k = new Kit(); for (const p of [cowling(coat, false), fuselage(coat, false), wings(coat, false), floats(coat, false)]) k.parts.push(...p.parts);
  for (const p of propeller(coat, false).parts) { p.translate(4.18, 2.0, 0); k.parts.push(p); }
  wing(k, [[-2.6, -6.24, 2.86, .42, .06], [0, -6.2, 2.85, .5, .08], [2.6, -6.24, 2.86, .42, .06]], coat, { plain: true }); fin(k, [[2.86, -6.72, .50, .07], [4.40, -6.72, .38, .05]], INK); return k.build();
}
