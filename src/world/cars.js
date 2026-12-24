// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Road vehicles, lofted from side profiles. Forward is +x, origin on the ground.
import { BufferGeometry, CircleGeometry, Color, Float32BufferAttribute, LatheGeometry, RingGeometry, Vector2 } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Kit, kitMaterial } from './kit.js';
import { Skin, along, outline, tub, lerp } from './carbody.js';

// Lamps carry a glow too faint to see. A parked car stays dark; drive.js knows the lamps of a moving car by these numbers.
export const LAMP = { front: .004, rear: .008, turn: .012, inside: .016, sign: .02 };
const paint = { c: '#ffffff', r: .28, m: .25, paint: 1 }, glass = { c: '#0c1114', r: .05, m: .3 }, black = { c: '#131416', r: .7 }, tyre = { c: '#161617', r: .92 }, rim = { c: '#a4a9ad', r: .3, m: .85 }, chrome = { c: '#c9cdd0', r: .2, m: .9 };
const gloss = { c: '#0b0d0f', r: .12, m: .2 }, lamp = { c: '#eef3ff', r: .1, glow: LAMP.front }, red = { c: '#c01212', r: .2, glow: LAMP.rear }, dull = { c: '#4a0c0e', r: .12 }, plate = { c: '#dfe3e6', r: .5 }, amber = { c: '#d8791a', r: .25, glow: LAMP.turn };
const flank = [[0, .93], [.12, .972], [.42, 1], [.6, .984], [.72, .982], [.86, 1], [.95, .975], [1, .93]];      // bottom to shoulder: how far the side stands out

// Every car is a list of measures. top: the line of hood, shoulder and trunk. nose, tail: how far the skin leans in at a height.
// cab: the glasshouse, at its foot and at the roof, each from x to x with a half width; posts: x of the pillars between the doors.
const CARS = {
  sedan: { L: 4.7, w: .92, r: .335, ax: [1.44, -1.38], sill: .2, front: { w: .8, r: .26, bow: .2 }, back: { w: .8, r: .2, bow: .1 }, top: [[-2.36, .97], [-1.9, 1.0], [-1.1, .96], [.2, .94], [.95, .9], [1.7, .8], [2.2, .7], [2.36, .66]],
    nose: [[.2, .1], [.36, 0], [.5, 0], [.62, .05], [.75, .16]], tail: [[.2, .1], [.4, .02], [.6, 0], [.84, .04], [1, .02]], cab: { foot: [1.02, -1.98, .8], roof: [.12, -1.12, .62], y: 1.44, crown: .035 }, posts: [-.42], doors: [.86, -.42, -1.32], lamps: [.5, .655, 6.6, .56, .86], grille: [.2, .5, 3.2], bar: 1 },
  hatch: { L: 4.06, w: .9, r: .32, ax: [1.26, -1.25], sill: .2, front: { w: .76, r: .27, bow: .17 }, back: { w: .8, r: .2, bow: .08 }, top: [[-2.03, .98], [-1.2, 1.0], [.2, .97], [.95, .94], [1.5, .84], [2.03, .7]],
    nose: [[.2, .1], [.36, 0], [.5, 0], [.64, .06], [.8, .17]], tail: [[.2, .09], [.4, .01], [.6, 0], [.98, .07]], cab: { foot: [1.12, -1.9, .78], roof: [.3, -1.62, .61], y: 1.49, crown: .03 }, posts: [-.36, -1.3], doors: [.9, -.36, -1.2], lamps: [.52, .69, 6.6, .54, .9], grille: [.16, .4, 3], bar: 0 },
  suv: { L: 4.7, w: .96, r: .37, ax: [1.44, -1.4], sill: .27, front: { w: .84, r: .24, bow: .14 }, back: { w: .86, r: .2, bow: .07 }, top: [[-2.35, 1.1], [-1.2, 1.12], [.3, 1.1], [1.05, 1.07], [1.8, .98], [2.35, .86]],
    nose: [[.27, .1], [.45, 0], [.7, 0], [.84, .04], [1, .12]], tail: [[.27, .1], [.5, .01], [.7, 0], [1.1, .06]], cab: { foot: [1.2, -2.2, .84], roof: [.48, -1.95, .68], y: 1.7, crown: .03 }, posts: [-.34, -1.42], doors: [.96, -.34, -1.34], lamps: [.64, .84, 6, .56, .92], grille: [.28, .78, 3.8], clad: 1, rails: 1, bar: 1 },
  van: { L: 5.5, w: 1, r: .35, ax: [1.78, -1.74], sill: .27, front: { w: .86, r: .25, bow: .16 }, back: { w: .96, r: .08, bow: .02 }, top: [[-2.75, 1.22], [1, 1.22], [1.75, 1.18], [2.3, 1.06], [2.75, .92]],
    nose: [[.27, .08], [.45, 0], [.7, 0], [.9, .06], [1.1, .16]], tail: [[.27, .03], [.5, 0], [1.2, 0]], cab: { foot: [2.26, -2.72, .95], roof: [1.42, -2.66, .84], y: 2.12, crown: .04 }, posts: [.62], doors: [1.62, .62, -.62], lamps: [.6, .84, 6, .4, .97], grille: [.3, .7, 3], clad: 1, solid: .55, bar: 0 },
  pickup: { L: 5.5, w: .99, r: .4, ax: [1.78, -1.62], sill: .36, front: { w: .9, r: .16, bow: .1 }, back: { w: .93, r: .07, bow: .02 }, top: [[-2.75, 1.16], [-.9, 1.16], [.5, 1.16], [1.2, 1.15], [2.2, 1.09], [2.75, 1.0]],
    nose: [[.36, .08], [.5, 0], [.85, 0], [1.05, .03], [1.16, .09]], tail: [[.36, 0], [1.2, 0]], cab: { foot: [1.32, -1.32, .87], roof: [.62, -1.16, .71], y: 1.84, crown: .03 }, posts: [-.12], doors: [1.16, -.12, -1.12], lamps: [.7, .95, 6, .6, 1.02], grille: [.4, .84, 4.4], clad: 1, bed: [-1.42, -2.62], bar: 0 },
  delivery: { L: 7, w: 1.1, r: .4, ax: [2.45, -1.95], sill: .36, front: { w: .95, r: .16, bow: .1 }, back: { w: 1.08, r: .05, bow: 0 }, top: [[-3.5, 1.2], [1.8, 1.2], [2.75, 1.2], [3.2, 1.14], [3.5, 1.06]],
    nose: [[.36, .06], [.5, 0], [.9, 0], [1.05, .04], [1.2, .1]], tail: [[.36, 0], [1.2, 0]], cab: { foot: [3.02, -3.49, 1.06], roof: [2.5, -3.49, 1.03], y: 2.86, crown: .05 }, posts: [1.5], doors: [2.6, 1.5], lamps: [.66, .92, 6, .5, 1.05], grille: [.34, .66, 3.6], clad: 1, solid: 1.4, bar: 0 },
  sport: { L: 4.5, w: .98, r: .35, ax: [1.36, -1.3], sill: .13, front: { w: .8, r: .3, bow: .3 }, back: { w: .92, r: .16, bow: .06 }, top: [[-2.25, .86], [-1.5, .9], [-1.05, .86], [-.2, .76], [.7, .76], [1.36, .74], [1.9, .56], [2.25, .44]],
    nose: [[.13, .04], [.22, 0], [.34, .06], [.48, .22]], tail: [[.13, .16], [.34, .03], [.6, .02], [.88, 0]], cab: { foot: [1.26, -1.9, .76], roof: [.1, -.72, .5], y: 1.16, crown: .02 }, posts: [], doors: [.86, -.46], lamps: [.33, .43, 6, .66, .82], grille: [.0, .42, 4], bar: 1, low: 1 },
};
const N = 4, END = N * 2, SIDE = 9;                     // points along half a nose, up to the end of the corner, and along the side of the glasshouse

function wheel(k, r, x, z, d, low, spokes = 5) {        // d: the side it faces
  const lathe = (p, n) => { const g = new LatheGeometry(p.map(([a, b]) => new Vector2(a * r, b)), n); g.rotateX(Math.PI / 2 * d); return g; };
  if (low) {                                            // the same look with flat spokes
    const on = [0, d > 0 ? 0 : Math.PI]; k.cyl(r, r, .2, 12, tyre, x, r, z, Math.PI / 2).add(new CircleGeometry(r * .66, 10), { c: '#1b1d1f', r: .6, m: .3 }, x, r, z + d * .11, ...on).add(new RingGeometry(r * .64, r * .735, 12), rim, x, r, z + d * .13, ...on);
    for (let i = 0; i < spokes; i++) { const a = i / spokes * Math.PI * 2 + .3, c = Math.cos(a), s = Math.sin(a), at = (q, w) => [-1, 1].map((e) => [x + c * q * r - s * w * e, r + s * q * r + c * w * e, z + d * .13]), p = [at(.06, .03), at(.67, .02)]; k.loft(d > 0 ? p.reverse() : p, rim, { keep: true }); } return;
  }
  k.add(lathe([[.6, -.105], [.96, -.105], [1, -.05], [1, .04], [.98, .08], [.9, .108], [.7, .1], [.6, .06]], 22), tyre, x, r, z);
  k.add(lathe([[.735, .106], [.715, .114], [.66, .09], [.64, .03]], 22), rim, x, r, z).add(new CircleGeometry(r * .66, 18), { c: '#1b1d1f', r: .6, m: .3 }, x, r, z + d * .03, 0, d > 0 ? 0 : Math.PI).cyl(r * .42, r * .42, .012, 16, { c: '#6d7073', r: .35, m: .8 }, x, r, z + d * .038, Math.PI / 2);
  for (let i = 0; i < spokes; i++) { const a = i / spokes * Math.PI * 2 + .3, c = Math.cos(a), s = Math.sin(a), at = (q, w, h) => [[x + c * q * r - s * w, r + s * q * r + c * w, z + d * h], [x + c * q * r + s * w, r + s * q * r - c * w, z + d * h]]; const [p, q] = at(.1, .034, .088), [u, v] = at(.68, .024, .098), e = (t) => [t[0], t[1], t[2] - d * .03]; k.loft([[e(p), p, q, e(q)], [e(u), u, v, e(v)]], rim, { flat: true }); }
  k.cyl(r * .13, r * .15, .03, 10, rim, x, r, z + d * .088, Math.PI / 2 * d);
}

// One shape with the wheels at its end, so that a moving car can leave them out and turn its own: `body` counts the numbers before them.
function joined(k, wheels) { const body = k.build(), w = new Kit(); wheels(w); const g = mergeGeometries([body, w.build()], false); g.userData.steps = []; g.userData.body = body.index.count; g.userData.lamps = [LAMP.front, LAMP.rear].map((l) => lampAt(g, l)); g.computeBoundingSphere(); return g; }
function lampAt(g, glow) { const p = g.attributes.position, q = g.attributes.kit; let x = 0, y = 0, z = 0, n = 0; for (let i = 0; i < p.count; i++) if (Math.abs(q.getZ(i) - glow) < 2e-4) { x = Math.abs(p.getX(i)) > Math.abs(x) ? p.getX(i) : x; y += p.getY(i); z += Math.abs(p.getZ(i)); n++; } return [x, z / n, y / n]; }      // how far to the front or back, to the side, and up

function vehicle(c, low) {
  const k = new Kit(), wide = along([[-c.L / 2, c.w * .97], [c.ax[1], c.w], [0, c.w * .985], [c.ax[0], c.w], [c.L / 2, c.w * .9]]), arch = c.r + .05, half = c.L / 2, step = low ? 3 : 8;
  const side = [.98, .5, 0, -.5].filter((x) => Math.abs(x - c.ax[0]) > arch + .1 && Math.abs(x - c.ax[1]) > arch + .1); for (const a of c.ax) for (let i = 0; i <= step; i++) side.push(a + arch * Math.cos(i / step * Math.PI)); for (const a of c.ax) side.push(a - arch - .02, a + arch + .02); side.sort((a, b) => b - a);
  const pts = outline({ x: half, ...c.front }, { x: -half, ...c.back }, wide, side, low ? 2 : N), end = low ? 4 : END, top = along(c.top), body = tub({ pts, low: along([[-half, c.sill + .06], [-half + .5, c.sill], [half - .5, c.sill], [half, c.sill + .02]]), top, side: along(flank), nose: along(c.nose), tail: along(c.tail), L: c.L, arches: c.ax.map((x) => [x, arch, c.r]) }), n = body.n;
  body.around(k, paint, low ? [0, .4, .9, 1] : [0, .12, .3, .42, .6, .72, .86, .95, 1]);
  const open = c.bed, u0 = open ? body.find(open[0]) : 0; body.lid(k, paint, 1, c.low ? .05 : .03, low ? [1, .6, 0] : [1, .93, .6, 0]);
  // the glasshouse
  const { foot: [fx, bx, fw], roof: [rx, qx, rw], y: up, crown } = c.cab, ring = (x0, x1, w, bow, r) => { const f = low ? 2 : N, a = outline({ x: x0, w, r, bow }, { x: x1, w, r, bow: bow * .6 }, () => w, [], f), i = f * 2 + 1, s = []; for (let q = 1; q < SIDE; q++) { const t = q / SIDE; s.push([lerp(a[i - 1][0], a[i][0], t), w + Math.sin(t * Math.PI) * .03]); } return [...a.slice(0, i), ...s, ...a.slice(i)]; };
  const F = ring(fx, bx, fw, .2, .12), R = ring(rx, qx, rw, .1, .1), cab = new Skin(F.length - 1, (i, v) => { const [x, z] = F[i], [X, Z] = R[i], y = top(x) - .02, b = Math.sin(v * Math.PI) * .025; return [lerp(x, X, v) + (i < 4 ? b : i > F.length - 5 ? -b : 0), lerp(y, up, v ** .97), lerp(z, Z, v) + (i > 4 && i < F.length - 5 ? b : 0)]; }), m = cab.n, e = low ? 4 : END, solid = c.solid !== undefined ? cab.find(c.solid) : 1e9;
  cab.around(k, paint, low ? [0, 1] : [0, .3, .65, .95, 1]); cab.lid(k, paint, 1, crown, low ? [1, 0] : [1, .9, .5, 0], low ? .012 : 0);
  const big = low ? .5 : 1; {
    const lo = .1, hi = .93, row = low ? 1 : 3, first = e + .35 * big, last = m - e - .3 * big; cab.patch(k, glass, -e + .9 * big, e - .9 * big, .06, .94, .02, row, false); cab.patch(k, glass, m - e + .9 * big, m, c.solid ? .3 : .16, .9, .02, row);
    const cuts = [first, ...c.posts.map((x) => cab.find(x)), last].filter((u) => u <= solid + .01); for (let i = 0; i < cuts.length - 1; i++) cab.patch(k, glass, cuts[i] + (i ? .1 * big : 0), cuts[i + 1] - (cuts[i + 1] === last ? 0 : .1 * big), lo, hi, .02, row);
    for (const x of c.posts) { const u = cab.find(x); if (u < solid) cab.patch(k, gloss, u - .1 * big, u + .1 * big, lo, hi, .02, row); }
  }
  // lamps, grille, plates and bumpers lie on the skin
  const [y0, y1, reach, t0, t1] = c.lamps, V = (y) => (u) => { const a = body.at(Math.abs(u), 0)[1], b = body.at(Math.abs(u), 1)[1]; return Math.min(.97, Math.max(0, (y - a) / (b - a))); }, rear = n - reach * big * .92, slim = (a, b, t) => a + (b - a) * t;
  const inner = c.grille[2] * big * .9, m2 = low ? 1 : 2; body.patch(k, gloss, inner, reach * big, V(y0 - .02), V(y1), .02, m2); body.patch(k, lamp, inner + .3 * big, (reach - .25) * big, V(slim(y0, y1, .55)), V(slim(y0, y1, .85)), .036); body.patch(k, amber, (reach - 1.1) * big, (reach - .25) * big, V(slim(y0, y1, .12)), V(slim(y0, y1, .42)), .036);
  if (!low) body.patch(k, chrome, inner + .5, Math.min(inner + 1.6, reach - 1.3), V(slim(y0, y1, .1)), V(slim(y0, y1, .42)), .036);
  body.patch(k, dull, rear, n - 2.2 * big, V(slim(t0, t1, .42)), V(t1), low ? .03 : .02, m2); body.patch(k, red, rear + .2 * big, n - 2.4 * big, V(slim(t0, t1, .72)), V(slim(t0, t1, .92)), low ? .05 : .036); if (c.bar) body.patch(k, dull, n - 2.2 * big, n, V(slim(t0, t1, .7)), V(slim(t0, t1, .94)), low ? .04 : .02); body.patch(k, amber, rear + .2 * big, rear + 1.1 * big, V(slim(t0, t1, .5)), V(slim(t0, t1, .64)), low ? .05 : .036);
  const [g0, g1, gw] = c.grille; body.patch(k, black, -gw * big, gw * big, V(c.sill + .06), V(Math.min(c.sill + .12 + g0 * .75, y0 - .06)), .02, 2, false); if (g1 > g0 + .1) body.patch(k, gloss, -gw * big * .8, gw * big * .8, V(c.sill + g0 + .14), V(Math.min(c.sill + g1 + .04, y1 - .03)), .02, 4, false);
  body.patch(k, black, n - 5 * big, n, V(c.sill), V(c.sill + .17), .02); body.patch(k, black, end + .2, n - end - .2, 0, c.clad ? .12 : .06, .02);
  k.box(c.L * .8, .4, c.w * 1.2, black, 0, c.sill + .24, 0);
  const py = c.sill + (c.low ? .1 : .3), [px] = body.out(0, V(py)(0), .02), [qx2] = body.out(n, V(slim(t0, t1, c.solid || open ? -.1 : .1))(n), .02); k.box(.012, .15, .3, plate, px + .012, py, 0).box(.012, .15, .3, plate, qx2 - .012, slim(t0, t1, c.solid || open ? -.1 : .1), 0);
  for (const x of c.doors) { const u = body.find(x); body.patch(k, black, u - .02, u + .02, .07, .985, low ? .036 : .02, low ? 4 : 10); }
  const p = cab.out((END + .7) * big, .12, .1); if (low) for (const z of [1, -1]) k.box(.1, .15, .19, paint, p[0], p[1] + .05, z * (p[2] + .03)); else {      // the mirrors
    if (c.doors.length > 1) for (const x of c.doors.slice(1)) { const u = body.find(x + .17), p = body.out(u, .87, .018); for (const z of [1, -1]) k.box(.18, .026, .026, paint, p[0], p[1], z * p[2]); }
    if (c.clad) for (const a of c.ax) { const u = body.find(a - arch * .98), w = body.find(a + arch * .98); body.patch(k, black, w, u, 0, .1, .036); }
    for (const a of c.ax) for (const z of [1, -1]) k.loft((z > 0 ? [0, 1] : [1, 0]).map((q) => Array.from({ length: 9 }, (_, i) => { const t = i / 8 * Math.PI, x = a + arch * Math.cos(t); return [x, c.r + arch * Math.sin(t), z * (wide(x) * (q ? .6 : .95))]; })), black, { keep: true });
    for (const z of [1, -1]) k.loft([[.07, .02], [.03, .085], [-.05, .09], [-.06, .06]].map(([x, h]) => [[-1, 0], [-.5, h], [.5, h * .95], [1, 0], [.5, -h * .7], [-.5, -h * .7]].map(([a, b]) => [p[0] + x, p[1] + .05 + b, z * (p[2] + .03 + a * .1)])), paint, { closed: true, caps: true }).box(.05, .03, .12, black, p[0], p[1] - .01, z * (p[2] - .06)).box(.012, .1, .16, gloss, p[0] - .074, p[1] + .05, z * (p[2] + .03));
    if (c.rails) for (const z of [1, -1]) k.tube([[rx - .15, up + .02, z * (rw - .06)], [rx - .4, up + .075, z * (rw - .05)], [qx + .4, up + .075, z * (rw - .05)], [qx + .15, up + .02, z * (rw - .06)]], .014, chrome, 8, 5); else if (!c.solid && !c.low) k.loft([[qx + .3, .012], [qx + .1, .075]].map(([x, h]) => [[x, up + crown, .02], [x, up + crown + h, 0], [x, up + crown, -.02]]), black);
    if (c.low) { k.box(.34, .03, 1.5, gloss, -half + .2, 1.03, 0); for (const z of [.5, -.5]) k.box(.1, .16, .05, gloss, -half + .24, .94, z); for (const z of [1, -1]) k.cyl(.05, .05, .08, 12, chrome, -half + .04, .34, z * .2, 0, 0, Math.PI / 2); const u = body.find(-.62), w = body.find(-.78); body.patch(k, gloss, u, w + .9, .5, .84, .02); }
  }
  if (open) { const [a, b] = open, y = top(a) + .045, w = c.w - .14; k.box(a - b, .02, w * 2, black, (a + b) / 2, y, 0); }
  return joined(k, (w) => { for (const x of c.ax) for (const z of [1, -1]) wheel(w, c.r, x, z * (wide(x) - .125), z, low, c.low ? 10 : c.r > .36 ? 6 : 5); });
}

// Letters of the sign above the driver, seven rows of five dots, each row a number.
const DOTS = { D: [30, 17, 17, 17, 17, 17, 30], O: [14, 17, 17, 17, 17, 17, 14], W: [17, 17, 17, 21, 21, 27, 17], N: [17, 25, 25, 21, 19, 19, 17], T: [31, 4, 4, 4, 4, 4, 4], A: [14, 17, 17, 31, 17, 17, 17], X: [17, 17, 10, 4, 10, 17, 17], I: [14, 4, 4, 4, 4, 4, 14],
  S: [15, 16, 16, 14, 1, 1, 30], L: [16, 16, 16, 16, 16, 16, 31], E: [31, 16, 16, 30, 16, 16, 31], Y: [17, 17, 10, 4, 4, 4, 4], P: [30, 17, 17, 30, 16, 16, 16], R: [30, 17, 17, 30, 20, 18, 17], K: [17, 18, 20, 24, 20, 18, 17], U: [17, 17, 17, 17, 17, 17, 14], B: [30, 17, 17, 30, 17, 17, 30], C: [14, 17, 16, 16, 16, 17, 14], H: [17, 17, 17, 31, 17, 17, 17], G: [14, 17, 16, 23, 17, 17, 14], V: [17, 17, 17, 17, 17, 10, 4], ' ': [0, 0, 0, 0, 0, 0, 0] };
// writes a word in the middle of a plate that looks along +x, or along -x with d = -1: each row of lit dots is made of bars
function write(k, word, s, x, y, h, d = 1) {
  const p = h / 7, long = word.length * 6 - 1;
  [...word].forEach((l, i) => DOTS[l].forEach((bits, r) => { for (let c = 0; c < 5; c++) { let n = 0; while (c + n < 5 && bits >> (4 - c - n) & 1) n++; if (!n) continue; const at = (i * 6 + c - long / 2) * p, m = y + (3 - r) * p, end = (q) => [-1, 1].map((e) => [x, m + e * p * .4, -d * q]); k.loft([end(at + n * p - p * .1), end(at + p * .1)], s, { keep: true }); c += n; } }));
}

function bus(low) {
  const white = { c: '#e6e9e8', r: .32, m: .05 }, teal = { c: '#0e5f63', r: .32, m: .05 }, sun = { c: '#e0a63a', r: .35 }, frame = { c: '#6b7073', r: .4, m: .5 }, L = 12.2, half = L / 2, ax = [3.7, -3.05], arch = .58, k = new Kit(), f = low ? 2 : 3, step = low ? 3 : 8, side = low ? [1.2, -1.2, -1.9, -4.3, -5.2] : [5.4, 4.9, 2.4, 1.2, 0, -1.2, -1.9, -4.2, -4.8, -5.4];
  for (const a of ax) { for (let i = 0; i <= step; i++) side.push(a + arch * Math.cos(i / step * Math.PI)); side.push(a - arch - .02, a + arch + .02); } side.sort((a, b) => b - a);
  const pts = outline({ x: half, w: 1.27, r: .24, bow: .16 }, { x: -half, w: 1.27, r: .16, bow: .04 }, () => 1.27, side, f), body = tub({ pts, low: () => .34, top: () => 3, side: along([[0, .975], [.12, 1], [.86, 1], [.95, .985], [1, .95]]), nose: along([[.34, .06], [.7, 0], [1.2, .02], [3, .26]]), tail: along([[.34, .06], [.8, 0], [3, .06]]), L, arches: ax.map((x) => [x, arch, .49]) }), n = body.n, u = (x) => body.find(x), c = f * 2;
  const V = (y) => (q) => { const a = body.at(Math.abs(q), 0)[1]; return Math.max(0, ((typeof y === 'function' ? y(q) : y) - a) / (3 - a)); };
  body.around(k, white, low ? [0, .2, .9, 1] : [0, .1, .25, .45, .75, .88, .95, 1]); body.lid(k, white, 1, .09, low ? [1, 0] : [1, .9, .5, 0]); k.box(L * .9, .4, 1.7, black, 0, .62, 0);
  // the colours: a band along the foot that sweeps up at the back
  const sweep = (q) => lerp(.94, 2.86, Math.min(1, Math.max(0, (-1.9 - body.at(q, .5)[0]) / 2.4)) ** 1.3), wave = [u(-1.9), n]; body.patch(k, teal, 0, wave[0], V(.42), V(.93), .02, 2); body.patch(k, teal, ...wave, V(.42), V(sweep), low ? .03 : .02, low ? 4 : 8); body.patch(k, sun, u(5.4), wave[0], V(.95), V(1.01), .036);
  // one dark band of windows, the windshield, the sign above it, and two doors on the right
  const room = { ...glass, glow: LAMP.inside }; body.patch(k, room, u(5.3), u(-5.2), V(1.42), V(2.42), .052, low ? 1 : 2); body.patch(k, glass, -c + .5, c - .5, V(1.02), V(2.4), .052, low ? 1 : 3, false); body.patch(k, gloss, -c + .7, c - .7, V(2.46), V(2.86), .052, 1, false); body.patch(k, room, n - c + 1.2, n, V(1.75), V(2.5), .052);
  const back = body.at(n, .2)[0];
  for (const [a, b] of [[5.5, 4.4], [.1, -1.3]]) { body.patch(k, { ...gloss, glow: LAMP.inside }, u(a), u(b), V(.42), V(2.5), low ? .09 : .068, low ? 1 : 3, false); for (const x of [a - .03, (a + b) / 2, b + .03]) body.patch(k, frame, u(x + .025), u(x - .025), V(.44), V(2.48), low ? .115 : .084, low ? 1 : 3, false); }
  { const b = low ? 2 / 3 : 1; body.patch(k, gloss, c - 2.6 * b, c - .3 * b, V(.6), V(.86), .052); body.patch(k, lamp, c - 2.4 * b, c - 1.3 * b, V(.65), V(.81), .068); body.patch(k, amber, c - 1.1 * b, c - .5 * b, V(.65), V(.81), .068); }
  for (const z of [1, -1]) k.box(.05, .56, .18, dull, back - .035, 1.15, z * .98).box(.03, .2, .13, red, back - .07, 1.27, z * .98).box(.03, .1, .13, amber, back - .07, 1.0, z * .98);
  for (const x of [2.75, 1.45, -2.3, -3.6]) body.patch(k, black, u(x + .035), u(x - .035), V(1.42), V(2.42), .068, low ? 1 : 2);
  k.box(.03, .6, 1.5, black, back - .025, .95, 0); for (let i = 0; i < 5; i++) k.box(.02, .035, 1.36, frame, back - .055, .75 + i * .1, 0); k.box(.012, .15, .3, plate, back - .035, 1.4, 0);
  for (const [x, l, w, h] of [[2.6, 1.9, 1.5, .2], [-2.6, 2.6, 1.7, .26]]) k.box(l, h, w, white, x, 3.07 + h / 2, 0).box(l * .7, .02, w * .6, frame, x, 3.08 + h, 0);
  for (const z of [1, -1]) k.box(.07, .42, .2, black, half + .16, 2.2, z * 1.24);
  if (!low) {
    body.patch(k, black, u(4.2), u(.3), V(2.1), V(2.135), .068); body.patch(k, black, u(-1.5), u(-5.2), V(2.1), V(2.135), .068);
    for (const z of [1, -1]) { k.rod([half - .3, 2.6, z * 1.12], [half + .16, 2.42, z * 1.2], .018, black, 5).box(.012, .36, .16, chrome, half + .118, 2.2, z * 1.24); for (const a of ax) k.loft((z > 0 ? [0, 1] : [1, 0]).map((q) => Array.from({ length: 9 }, (_, i) => { const t = i / 8 * Math.PI; return [a + arch * Math.cos(t), .49 + arch * Math.sin(t), z * (q ? .75 : 1.24)]; })), black, { keep: true }); }
    // the rack for two bicycles, folded up
    const steel = { c: '#25282a', r: .5, m: .5 }, X = half + .1; for (const y of [.62, .86]) k.tube([[X - .14, y, -.75], [X + .06, y, -.7], [X + .06, y, .7], [X - .14, y, .75]], .018, steel, 12, 5); for (const z of [-.5, 0, .5]) k.rod([X + .06, .5, z], [X + .06, .98, z], .014, steel, 5);
  }
  return joined(k, (w) => { for (const x of ax) for (const z of [1, -1]) wheel(w, .49, x, z * 1.13, z, low, 8); });
}

// The lit sign on the roof of a taxi, the word on both faces.
// Where buses say they go: parts of town, not the lines of any bus company. All words lie in one shape, each marked by its
// metal number, and the material in drive.js shows the one that belongs to the bus.
export const PLACES = ['DOWNTOWN', 'STANLEY PARK', 'UBC', 'HASTINGS', 'GRANVILLE'], LED = '#ffb52e', SIGN = [5.9263, 2.66];       // the middle of the plate above the windshield
export function busSigns() { const k = new Kit(); PLACES.forEach((w, i) => write(k, w, { c: LED, r: .5, m: (i + 1) / 10, glow: LAMP.sign }, SIGN[0], SIGN[1], w.length > 9 ? .15 : .2)); return k.build(); }
export function taxiSign() { const k = new Kit(), at = [-.5, 1.465]; k.box(.2, .05, .72, black, at[0], at[1] + .025, 0).loft([[.11, .05], [.09, .2], [-.09, .2], [-.11, .05]].map(([x, h]) => [[at[0] + x, at[1] + h, -.33], [at[0] + x, at[1] + h, .33]]), { c: '#f4e6b8', r: .4, glow: LAMP.sign }); for (const d of [1, -1]) write(k, 'TAXI', { c: '#15130c', r: .6 }, at[0] + d * .122, at[1] + .125, .11, d); return k.build(); }

// The two poles of a trolley bus: they start at the pivot on the roof and lie backward, 6.2 m long, a shoe on each end.
export const POLE = { x: -.9, y: 3.42, L: 6.2 };
export function poles() { const k = new Kit(), dark = { c: '#25282a', r: .5, m: .4 }; for (const z of [.3, -.3]) k.rod([0, 0, z], [-POLE.L, 0, z], .032, dark, 6).box(.22, .06, .07, dark, -POLE.L + .05, .01, z).box(.5, .07, .12, dark, .05, -.03, z); return k.build(); }

// A wheel that turns, of radius 1, for the moving cars.
export function turningWheel() { const k = new Kit(); wheel(k, 1, 0, 0, 1, false, 5); return k.build().translate(0, -1, 0); }

// The number of a kind is its place in this list. A taxi is a sedan with a sign on its roof.
export const CAR_KINDS = ['sedan', 'hatch', 'suv', 'van', 'bus', 'pickup', 'sport', 'delivery', 'taxi'], BUS = 4, TAXI = 8;
// m from the eye: closer than this a car has all its parts. The simple shape has the same colours in the same places, so nobody sees the change
export const allParts = (reach) => 34 * Math.max(.7, reach);
export const carShape = (kind) => kind === TAXI ? 0 : kind;
export const carModels = () => CAR_KINDS.slice(0, TAXI).map((n) => n === 'bus' ? [bus(false), bus(true)] : [vehicle(CARS[n], false), vehicle(CARS[n], true)]);
// A parked car seen from afar, one metre each way and stretched to size: a body with a dark foot, windows and a roof, 18 triangles.
// It makes room for the model closer than `near` and sinks into the ground at the end of its reach.
export function carBlock(near, reach) {
  const pos = [], col = [], kit = [], W = [1, 1, 1], G = [.02, .025, .03], B = [.02, .02, .022], ring = (y, a, b, w) => [[a, y, w], [b, y, w], [b, y, -w], [a, y, -w]], quad = (q, c) => { for (const i of [0, 1, 2, 0, 2, 3]) { pos.push(...q[i]); col.push(...c[i]); kit.push(c === GLASS ? .1 : .35, .1, 0, 0); } }, GLASS = [G, G, G, G];
  const skin = (lo, hi, c) => { for (let i = 0; i < 4; i++) quad([lo[i], lo[(i + 1) % 4], hi[(i + 1) % 4], hi[i]], c); }, a = ring(.06, -.49, .49, .47), b = ring(.62, -.5, .5, .5), c = ring(.98, -.28, .1, .36), d = ring(.62, -.44, .27, .45); skin(a, b, [B, B, W, W]); quad(b, [W, W, W, W]); skin(d, c, GLASS); quad(c, [W, W, W, W]);
  const g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(pos, 3)); g.setAttribute('color', new Float32BufferAttribute(col, 3)); g.setAttribute('kit', new Float32BufferAttribute(kit, 4)); g.computeVertexNormals(); const at = { value: near }, end = { value: reach };
  const mat = kitMaterial({ key: 'block', vPars: 'uniform float uNear, uEnd;', vMain: 'float far_ = distance(cameraPosition, instanceMatrix[3].xyz); transformed *= step(uNear, far_) * smoothstep(uEnd, uEnd * .8, far_);', patch: { uniforms: { uNear: at, uEnd: end } } }); return { geo: g, mat, near: at, end };
}
const each = (f) => CAR_KINDS.map((n) => f(CARS[n === 'taxi' ? 'sedan' : n]));
export const CAR_SIZE = each((c) => c ? [c.L, c.cab.y + c.cab.crown, c.w * 2] : [12.2, 3.1, 2.54]);               // length, height, width in metres
export const CAR_LENGTH = CAR_SIZE.map((s) => s[0]), CAR_TOP = CAR_SIZE.map((s) => s[1]);
export const CAR_AXLES = each((c) => c ? [...c.ax, c.r] : [3.7, -3.05, .49]);                                      // front, rear, and the radius of a wheel
// common Canadian car colours, most frequent first
const CAR_PAINT = ['#d9dbda', '#d9dbda', '#e8e8e6', '#1c1e20', '#1c1e20', '#24272b', '#6f7478', '#6f7478', '#94999c', '#a9adaf', '#1f3a5c', '#28486e', '#8a1c1c', '#7a1f22', '#3f4a3d', '#a89a7e'];
const OWN = { van: ['#e8e8e6', '#e8e8e6', '#e8e8e6', '#94999c', '#24272b', '#1f3a5c'], delivery: ['#e8e8e6', '#e8e8e6', '#5a3d2b', '#c9b27c', '#3c6e8f'], sport: ['#d8a013', '#b3201a', '#d9571b', '#e8e8e6', '#1c1e20', '#2f7d4f'], taxi: ['#e2a512'] };
const tones = CAR_KINDS.map((n) => (OWN[n] || CAR_PAINT).map((h) => { const c = new Color(h); return [c.r, c.g, c.b, 1]; }));
export const carTone = (kind, seed) => tones[kind][seed % tones[kind].length];
// which kinds there are at the curb and on the road, each with its share. Sports cars are rare.
const pick = (l) => (r) => { for (const [k, p] of l) if ((r -= p) < 0) return k; return 0; };
const parked = pick([[0, .29], [1, .2], [2, .36], [3, .05], [5, .09], [6, .01]]); export const drivenKind = pick([[0, .29], [1, .16], [2, .33], [5, .08], [3, .04], [7, .035], [8, .05], [6, .015]]);
export const carKind = (seed) => parked((seed * 7919 % 1000) / 1000);
// Whether a parked car is there when only a share of the places is taken. Always the same cars for the same share.
export const isParked = (seed, share) => share >= 1 || seed % 1009 / 1009 < share;
