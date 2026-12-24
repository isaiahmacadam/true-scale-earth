// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// A helicopter of our own design, with no company marks: seats for six, five blades, a fan in a ring at the tail so that nobody
// can walk into it, and long floats to stand on land and on water. 9.9 m of body under 10.2 m of rotor, a usual size for its
// kind. Its colours are those of the belted kingfisher that hunts along the seawall. `near` is the full one with real windows,
// the other has fewer corners and dark panes, for a distance. Forward is +x, up +y, right +z; the origin is under the mast,
// where the floats touch the ground. 3D made with: Claude Opus 5.6
import * as THREE from 'three';
import { Kit } from './kit.js';
import { Hull, fin, lerp, smooth, stations, steps, strut, wing } from './airframe.js';
import { crew } from './floatplane.js';

export const SLATE = '#2c6584', MAST = 3.36, FAN = [-6.72, 2.28], REACH = 5.1;
const COAT = { c: SLATE, r: .24 }, WHITE = { c: '#f1f1ec', r: .26 }, RUST = { c: '#c9622f', r: .3 }, INK = { c: '#1d2a33', r: .35 }, DARK = { c: '#17191b', r: .7 }, ALLOY = { c: '#c3c8ca', r: .3, m: .75 }, RUBBER = { c: '#262a2d', r: .8 }, SEAM = { c: '#8b9498', r: .5 }, HEAT = { c: '#6a5f56', r: .4, m: .7 };
const PANE = { c: '#0f171b', r: .05, m: .35 }, CLEAR = { c: '#cfe0e4', r: .04 }, LINER = { c: '#bdbab1', r: .9 }, SEAT = { c: '#54463c', r: .75 }, TRIM = { c: '#33383b', r: .85 };
const { PI } = Math, TAIL = -6.06, NOSE = 3.05;

export const BODY = new Hull([[3.05, 1.20, .05, .06], [2.98, 1.21, .19, .24], [2.80, 1.25, .37, .46], [2.45, 1.34, .57, .68], [1.95, 1.48, .78, .86], [1.3, 1.59, .91, .96], [.4, 1.63, .95, .99], [-.7, 1.65, .92, .97], [-1.5, 1.74, .79, .84], [-2.2, 1.90, .55, .58], [-2.9, 2.04, .35, .36], [-4.4, 2.15, .245, .245], [-6.06, 2.26, .20, .19]], 2.6);
const HOUSE = new Hull([[1.12, 2.46, .03, .08], [.95, 2.52, .15, .28], [.55, 2.61, .28, .45], [-.2, 2.68, .36, .52], [-1.0, 2.67, .36, .50], [-1.8, 2.55, .29, .38], [-2.5, 2.42, .19, .22], [-3.1, 2.32, .08, .09]], 2.4);      // over the engine

// lines round the body as shares of half its height: the windows, the foot of the windscreen, and the edge of the colour
const HEAD = .70, SILL = .06, SCREEN = [1.72, 2.88], CHIN = [2.02, 2.58], WINDOWS = [[-.38, .62], [-1.26, -.56]], DOOR = [.80, 1.62], EDGES = [...WINDOWS.flat(), ...DOOR, ...SCREEN, ...CHIN];
const brow = (x) => lerp(.06, -.34, smooth((x - SCREEN[0]) / .9)), belt = (x) => lerp(lerp(-.5, -.36, smooth((2 - x) / 2)), -.93, smooth((-1.2 - x) / 2.2)), under = (x) => Math.max(-.985, belt(x) - .085);
const open = (x) => [...WINDOWS, DOOR].some(([a, b]) => x > a && x < b), glazed = (x) => x > SCREEN[0] && x < SCREEN[1], low = (x, j) => x > CHIN[0] && x < CHIN[1] && j > 1 && j < 5;

export function body(coat = COAT, near = true) {
  const k = new Kit(), g = near ? new Kit() : k, B = BODY, l = near ? .2 : .7, back = stations(TAIL, SCREEN[0], l, EDGES), front = stations(SCREEN[0], NOSE, near ? .12 : .35, EDGES), xs = [...back, ...front.slice(1)], n = (v) => (near ? v : Math.max(1, v >> 1));
  B.skin(k, back, 1, HEAD, n(8), coat).skin(k, back, HEAD, SILL, n(4), coat, { skip: open }).skin(k, back, SILL, belt, n(4), coat).skin(k, front, 1, brow, n(12), coat, { skip: glazed }).skin(k, front, brow, belt, n(3), coat);
  B.skin(k, xs, belt, under, 1, RUST).skin(k, xs, under, -1, 8, WHITE, { skip: near ? low : undefined });
  const glass = near ? CLEAR : PANE, off = near ? -.012 : 0; for (const w of [...WINDOWS, DOOR]) B.skin(g, stations(...w, near ? .25 : .6), HEAD, SILL, n(4), glass, { off }); B.skin(g, stations(...SCREEN, near ? .12 : .4), 1, brow, n(12), glass, { off }); if (near) B.skin(g, stations(...CHIN, .15), under, -1, 8, glass, { off, skip: (x, j) => !low(x, j) });
  // frames and posts
  for (const w of [...WINDOWS, DOOR]) B.frame(k, ...w, SILL, HEAD, RUBBER, { n: near ? 5 : 1, wide: .045, r: .13 }); const s = (a, b, m) => steps(a, b, near ? m : 4), post = near ? .055 : .08;
  B.band(k, s(SCREEN[0] - .02, SCREEN[1], 16).map((x) => [x, brow(x)]), post, INK, { off: .018 }).band(k, s(SCREEN[0], SCREEN[1], 14).map((x) => [x, 1]), post * .9, INK, { off: .018, sides: [1] }); for (const x of SCREEN) B.band(k, s(1, brow(x), 16).map((a) => [x, a]), post, INK, { off: .032 });
  if (near) {
    B.band(k, [...steps(CHIN[0], CHIN[1], 6).map((x) => [x, Math.sin(turn(x, 2))]), ...steps(CHIN[1], CHIN[0], 6).map((x) => [x, Math.sin(turn(x, 5))])], .035, INK, { closed: true, off: .016 });
    // doors, handles, seams, lamps, a wire cutter, aerials
    const door = (x0, x1, lo, hi = .8) => B.band(k, [...steps(hi, lo, 14).map((a) => [x1, a]), ...steps(x1, x0, 6).slice(1).map((x) => [x, lo]), ...steps(lo, hi, 14).slice(1).map((a) => [x0, a]), ...steps(x0, x1, 6).slice(1, -1).map((x) => [x, hi])], .013, RUBBER, { closed: true }); door(.72, 1.66, -.72); door(-.46, .66, -.72);
    for (const e of [1, -1]) { for (const x of [.86, -.34]) k.box(.15, .032, .035, ALLOY, ...B.at(x, -.06, e, .03)); B.band(k, [[-.5, -.74], [-2.0, -.74]], .03, ALLOY, { sides: [e] }); }       // the rail of the sliding door
    for (const x of [-2.5, -3.6, -4.7, -5.6]) B.band(k, steps(1, -1, 22).map((a) => [x, Math.sin(a * PI / 2)]), .010, SEAM); k.cyl(.10, .10, .04, 20, ALLOY, 2.30, .80, 0, 0, 0, .35).cyl(.082, .082, .02, 20, { c: '#fff7e2', r: .1, glow: .8 }, 2.31, .777, 0, 0, 0, .35);
    fin(k, [[2.40, 1.62, .16, .02], [2.72, 1.52, .07, .015]], INK); k.rod([-3.2, 2.36, 0], [-3.42, 2.86, 0], .010, DARK).rod([-1.9, 1.33, 0], [-2.0, 1.06, 0], .011, DARK).rod([2.96, 1.22, .1], [3.36, 1.24, .1], .012, ALLOY, 6);
  }
  return near ? [k, g] : k;
}
const turn = (x, j) => { const a = BODY.turn(under(x)), b = -PI / 2; return a + (b - a) * j / 8; };

export function engine(coat = COAT, near = true) {
  const k = new Kit(), B = HOUSE, xs = stations(-3.1, 1.12, near ? .2 : .7); B.skin(k, xs, 1, -1, near ? 14 : 5, coat);
  for (const s of [1, -1]) {                             // air goes in at the front and out at the back
    if (near) { B.band(k, [...steps(0, 1, 14).map((t) => [.40 + Math.cos(t * 2 * PI) * .24, .16 + Math.sin(t * 2 * PI) * .34])].slice(0, -1), .035, INK, { closed: true, sides: [s] }); for (let i = 0; i < 6; i++) B.band(k, [[.24 + i * .064, .36], [.24 + i * .064, -.06]], .034, DARK, { off: .010, sides: [s] }); for (let i = 0; i < 5; i++) B.band(k, [[-.55 - i * .10, .34], [-.61 - i * .10, -.02]], .035, DARK, { sides: [s] }); }
    k.tube([[-1.45, 2.62, s * .30], [-1.75, 2.66, s * .42], [-2.05, 2.72, s * .52]], .125, HEAT, near ? 10 : 4, near ? 14 : 6).cyl(.10, .10, .014, near ? 14 : 6, DARK, -2.065, 2.724, s * .525, 0, -s * .32, PI / 2 + .19);
  }
  k.loft([[2.86, .36], [3.0, .24], [3.10, .13], [3.12, .09]].map(([y, r]) => steps(0, 1, near ? 20 : 8).slice(0, -1).map((t) => [Math.cos(t * 2 * PI) * r * 1.5 - (r - .1) * .5, y, Math.sin(t * 2 * PI) * r])), coat, { closed: true, caps: true }).cyl(.075, .075, .34, near ? 16 : 6, ALLOY, 0, 3.2, 0);
  k.ball(.07, { c: '#d3241c', r: .2, glow: .6 }, -1.35, 3.03, 0, near ? 10 : 5); return k;
}

// the tail: a ring round the fan, a fin that sweeps back, and a small wing with end plates
export function tail(coat = COAT, near = true) {
  const k = new Kit(), [X, Y] = FAN, prof = [[.57, .10], [.585, .17], [.64, .205], [.71, .17], [.755, .08], [.755, -.08], [.71, -.17], [.64, -.205], [.585, -.17], [.57, -.10]]; k.loft(steps(0, 1, near ? 40 : 14).map((t) => prof.map(([r, z]) => [X + Math.cos(t * 2 * PI) * r, Y + Math.sin(t * 2 * PI) * r, z])), coat, { closed: true });
  if (near) { k.torus(.572, .012, ALLOY, X, Y, .12, 0, 0, PI * 2, 40).torus(.572, .012, ALLOY, X, Y, -.12, 0, 0, PI * 2, 40); for (let i = 0; i < 5; i++) { const a = i * 2 * PI / 5 + .3; k.rod([X, Y, -.09], [X + Math.cos(a) * .58, Y + Math.sin(a) * .58, -.09], .017, coat, 6); } k.cyl(.10, .10, .09, 18, coat, X, Y, -.09, PI / 2); } else k.cyl(.58, .58, .10, 14, DARK, X, Y, 0, PI / 2);
  fin(k, [[2.88, -6.18, 1.02, .20], [3.15, -6.40, .86, .15], [3.60, -6.68, .68, .10], [3.95, -6.92, .52, .07], [4.03, -7.04, .34, .03]], coat); fin(k, [[3.46, -6.60, .74, .175], [3.62, -6.69, .675, .158]], RUST, { cut: .84 }); fin(k, [[1.16, -6.86, .22, .03], [1.24, -6.78, .36, .05], [1.60, -6.52, .66, .12]], coat); k.rod([-6.98, 1.17, 0], [-7.18, 1.12, 0], .018, DARK, 6);
  if (near) for (const s of [1, -1]) for (const f of [[[-6.86, 3.24], [-6.52, 3.36], [-6.60, 3.12]], [[-6.60, 3.12], [-6.52, 3.36], [-6.36, 3.28]], [[-6.52, 3.36], [-6.36, 3.28], [-6.27, 3.38]]]) k.loft([[f[0], f[1]], [f[0], f[2]]].map((r) => r.map(([x, y]) => [x, y, s * .115])), WHITE);      // a kingfisher in three folds, beak ahead
  wing(k, [[-1.28, -4.86, 2.24, .36, .05], [-1.2, -4.8, 2.24, .44, .07], [0, -4.62, 2.18, .60, .10], [1.2, -4.8, 2.24, .44, .07], [1.28, -4.86, 2.24, .36, .05]], coat, { plain: !near }); for (const s of [1, -1]) { fin(k, [[1.96, -4.98, .30, .02, s * 1.30], [2.04, -4.86, .46, .028, s * 1.30], [2.44, -4.92, .46, .028, s * 1.30], [2.62, -5.06, .30, .02, s * 1.30]], WHITE); k.ball(.055, { c: s > 0 ? '#19c25c' : '#e02a22', r: .2, glow: 1.2 }, -4.96, 2.24, s * 1.345, near ? 10 : 5); } return k;
}

// Two long air-filled floats, joined to the body by two bent tubes. They are what it stands on, on land as well.
export function floats(near = true) {
  const k = new Kit(), Z = 1.15, m = near ? 18 : 8, line = [[-2.72, .03, .37], [-2.66, .15, .345], [-2.45, .235, .305], [-2.0, .28, .285], [-1.0, .285, .285], [.6, .285, .285], [1.8, .285, .285], [2.3, .26, .325], [2.62, .195, .40], [2.80, .11, .465], [2.87, .02, .50]], rows = near ? line : line.filter((_, i) => i % 2 === 0);
  for (const s of [1, -1]) {
    const ring = ([x, r, y], g = 0) => steps(0, 1, m).slice(0, -1).map((t) => [x, y + Math.sin(t * 2 * PI) * (r + g), s * Z + Math.cos(t * 2 * PI) * (r + g)]); k.loft(rows.map((r) => ring(r)), RUBBER, { closed: true, caps: true });
    if (near) for (const x of [-1.75, -.6, .55, 1.7]) k.loft([x - .05, x + .05].map((q) => ring([q, .285, .285], .013)), x > 1 || x < -1 ? RUST : INK, { closed: true });      // its chambers
    k.rod([-1.9, .60, s * Z], [1.95, .60, s * Z], .035, ALLOY, near ? 10 : 5); for (const x of [-1.75, -.6, .55, 1.7]) k.rod([x, .55, s * Z], [x, .62, s * Z], .03, ALLOY, 5);
    if (near) k.loft(steps(-.5, 1.6, 1).map((x) => [[x, .656, s * (Z - .02) - .11], [x, .656, s * (Z - .02) + .11]]), { c: '#4a4e4f', r: .95 });      // a step along the doors
  }
  for (const x of [1.25, -.95]) k.tube([[x, .60, -1.15], [x, .74, -.98], [x, .86, -.55], [x, .88, 0], [x, .86, .55], [x, .74, .98], [x, .60, 1.15]], .045, INK, near ? 24 : 8, near ? 10 : 5); return k;
}

// the rotor, turning round y at the origin, with a little droop towards the tips
export function hub(near = true) { const k = new Kit(); k.cyl(.19, .16, .13, near ? 20 : 8, ALLOY, 0, 0, 0).cyl(.10, .06, .09, near ? 16 : 6, INK, 0, .11, 0); if (near) k.cyl(.17, .17, .03, 20, INK, 0, -.17, 0); return k; }
export function rotor(near = true) {
  const k = new Kit();
  for (let i = 0; i < 5; i++) {
    const b = new Kit(), at = (z, x, c, t, a) => [[0, 0], [.08, .38], [.3, .5], [1, 0], [.3, -.32], [.08, -.26]].map(([u, v]) => { const p = x - u * c, q = v * t; return [p * Math.cos(a) - q * Math.sin(a), p * Math.sin(a) + q * Math.cos(a) - .0055 * z * z, z]; }), blade = (l, s) => b.loft(l.map((r) => at(...r)), s, { closed: true, caps: true });
    blade([[.60, .055, .13, .05, .16], [.95, .09, .27, .036, .15], [2.6, .09, .27, .032, .10], [4.45, .09, .27, .028, .05]], INK); blade([[4.45, .09, .27, .028, .05], [4.80, .09, .27, .026, .04]], WHITE); blade([[4.80, .09, .27, .026, .04], [5.0, .05, .23, .02, .035], [REACH, -.03, .13, .012, .03]], RUST);
    if (near) { b.box(.11, .07, .50, ALLOY, 0, 0, .40).rod([.10, -.17, .16], [.10, -.02, .42], .012, ALLOY, 6).cyl(.045, .045, .12, 10, DARK, -.09, .0, .5, 0, 0, 0); } else b.box(.1, .06, .5, ALLOY, 0, 0, .4); const g = b.build(); g.rotateY(i * 2 * PI / 5); k.parts.push(g);
  } return k;
}
// the fan in the ring, turning round z at the origin
export function fan() { const k = new Kit(); k.cyl(.12, .10, .12, 18, ALLOY, 0, 0, .02, PI / 2); for (let i = 0; i < 9; i++) { const a = i * 2 * PI / 9, c = Math.cos(a), s = Math.sin(a), p = (r, w, z) => [c * r - s * w, s * r + c * w, z]; k.loft([[.10, .045, .04], [.55, .05, .018]].map(([r, w, z]) => [p(r, w, z + .02), p(r, 0, .035), p(r, -w, -z + .02), p(r, 0, .012)]), INK, { closed: true, caps: true }); } return k; }

// What can be seen through the windows: lining, floor, seats and the panel, which is low so that the pilots look out over it
export const PANEL = { x: 2.30, y: 1.30, tilt: .34 };
export function saloon() {
  const k = new Kit(), B = BODY, xs = stations(-1.6, SCREEN[0], .25, EDGES), fore = stations(SCREEN[0], 2.7, .15, EDGES);
  B.skin(k, xs, 1, HEAD, 6, LINER, { off: -.035 }).skin(k, xs, HEAD, SILL, 1, LINER, { off: -.035, skip: open }).skin(k, xs, SILL, -.86, 5, LINER, { off: -.035 }).skin(k, fore, (x) => brow(x) - .02, under, 3, TRIM, { off: -.03 }); k.box(3.3, .03, 1.42, TRIM, .02, .885, 0).box(.03, 1.36, 1.5, LINER, -1.62, 1.72, 0); k.loft([[1.6, .43], [2.05, .16]].map(([x, w]) => [[x, .89, -w], [x, .89, w]]), TRIM);
  const seat = (x, z, back = 1) => { k.box(.46, .10, .44, SEAT, x, 1.17, z, 0, 0, .05 * back).box(.11, .62, .42, SEAT, x - .25 * back, 1.49, z, 0, 0, .16 * back).box(.09, .17, .24, SEAT, x - .32 * back, 1.87, z, 0, 0, .16 * back).box(.3, .24, .08, TRIM, x, 1.0, z); for (const e of [-.13, .13]) k.box(.012, .5, .035, DARK, x - .185 * back, 1.5, z + e, 0, 0, .16 * back); }; for (const s of [1, -1]) seat(1.45, s * .38); for (const z of [-.62, -.2, .2, .62]) if (Math.abs(z) > .3) seat(-1.05, z * .9); for (const s of [1, -1]) seat(.35, s * .55);
  // the pod with the instruments, on a column between the pilots' feet
  k.box(.16, .52, 1.16, DARK, PANEL.x, PANEL.y, 0, 0, 0, PANEL.tilt).box(.30, .045, 1.24, DARK, PANEL.x - .02, PANEL.y + .275, 0, 0, 0, .1).box(.44, .5, .26, TRIM, 2.2, .98, 0); return k;
}
export function pilots() { const k = new Kit(); for (const p of crew().parts) { p.translate(.50, -.70, .72); k.parts.push(p); } return k; }

// the whole machine in one piece, for a distance; its body takes the colour of the instance
export function helicopter() {
  const coat = { c: '#ffffff', r: .24, paint: 1 }, k = new Kit(); for (const p of [body(coat, false), engine(coat, false), tail(coat, false), floats(false)]) k.parts.push(...p.parts); for (const p of [...hub(false).parts, ...rotor(false).parts]) { p.translate(0, MAST, 0); k.parts.push(p); } return k.build();
}
