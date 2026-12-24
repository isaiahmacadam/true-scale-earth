// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Boats of many kinds, modelled in metres: forward is +x, up is +y, and the origin floats on the waterline. Our own plain
// designs after common types, with no maker's marks. Each has a light version for looking at from further off.
// 3D made with: Claude Opus 5.6
import { BufferGeometry, Float32BufferAttribute } from 'three';
import { Kit } from './kit.js';

const gel = { c: '#eff0ec', r: .28 }, paint = { c: '#ffffff', r: .28, paint: 1 }, below = { c: '#2c2b33', r: .8 }, rust = { c: '#5a2622', r: .85 }, glass = { c: '#10171b', r: .06, m: .3 }, deck = { c: '#ddd8cb', r: .8 }, teak = { c: '#a27c50', r: .8 }, well = { c: '#8f897c', r: .85 }, black = { c: '#1a1c1e', r: .65 }, alloy = { c: '#c3c8cb', r: .32, m: .75 }, navy = { c: '#26406b', r: .92 }, sand = { c: '#b9ab8e', r: .92 }, seat = { c: '#e8e2d4', r: .75 }, orange = { c: '#d9622b', r: .7 }, rubber = { c: '#a9adad', r: .8 };
const mix = (a, b, t) => a + (b - a) * t, WATER = .07;

// a flat shape that faces a given way, whatever the order of its corners
export function plate(k, pts, look, s) {
  const pos = [], tri = [[0, 0, 0], [0, 0, 0], [0, 0, 0]]; let n = 0; for (let i = 1; i < pts.length - 1; i++) { const [a, b, c] = [pts[0], pts[i], pts[i + 1]], u = b.map((v, j) => v - a[j]), w = c.map((v, j) => v - a[j]); n += (u[1] * w[2] - u[2] * w[1]) * look[0] + (u[2] * w[0] - u[0] * w[2]) * look[1] + (u[0] * w[1] - u[1] * w[0]) * look[2]; }
  for (let i = 1; i < pts.length - 1; i++) { tri[0] = pts[0]; tri[1] = pts[n > 0 ? i : i + 1]; tri[2] = pts[n > 0 ? i + 1 : i]; pos.push(...tri.flat()); }
  const g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); k.add(g, s);
}
// an open skin over rows of points, seen from the side it looks to
export function skin(k, rows, look, s) {
  const n = rows[0].length, idx = []; for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < n - 1; j++) { const a = i * n + j, c = a + n; idx.push(a, a + 1, c, a + 1, c + 1, c); } const P = rows.flat(), g = new BufferGeometry(); let sum = 0;
  for (let i = 0; i < idx.length; i += 3) { const [a, b, c] = [P[idx[i]], P[idx[i + 1]], P[idx[i + 2]]], u = b.map((v, j) => v - a[j]), w = c.map((v, j) => v - a[j]); sum += (u[1] * w[2] - u[2] * w[1]) * look[0] + (u[2] * w[0] - u[0] * w[2]) * look[1] + (u[0] * w[1] - u[1] * w[0]) * look[2]; }
  if (sum < 0) for (let i = 0; i < idx.length; i += 3) [idx[i + 1], idx[i + 2]] = [idx[i + 2], idx[i + 1]]; g.setAttribute('position', new Float32BufferAttribute(P.flat(), 3)); g.setIndex(idx); g.computeVertexNormals(); k.add(g, s);
}
// more stations between the given ones, so that a hull bends instead of folding
function fair(S, n) {
  const at = (i, t) => S[i].map((v, j) => { const a = S[Math.max(0, i - 1)][j], b = v, c = S[i + 1][j], d = S[Math.min(S.length - 1, i + 2)][j]; return j ? .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3) : mix(b, c, t); });
  const out = []; for (let i = 0; i < S.length - 1; i++) for (let q = 0; q < n; q++) out.push(at(i, q / n)); out.push(S.at(-1)); return out.map(([x, w, d, h]) => [x, Math.max(.03, w), d, h]);
}
// A hull from its stations, stern to bow: [x, half beam, depth of the keel, height of the deck]. It is painted in bands that share
// their edges: the bottom, the side, a stripe, and the strip below the deck.
function hull(k, S, { side = gel, band = paint, bottom = below, top = deck, low = false, stripe = [.34, .14] } = {}) {
  const R = low ? S : fair(S, 3), wide = ([, w, d, h], y) => { const P = [[-d, 0], [-d * .35, w * .78], [mix(-d, h, .62), w * .95], [h, w]]; let i = 0; while (i < 2 && y > P[i + 1][0]) i++; const [a, b] = [P[i], P[i + 1]]; return mix(a[1], b[1], Math.min(1, Math.max(0, (y - a[0]) / (b[0] - a[0] || 1)))); };
  const rows = [[(q) => -q[2], (q) => -q[2] * .35, () => WATER, bottom], [() => WATER, (q) => mix(WATER, q[3] - stripe[0], .5), (q) => q[3] - stripe[0], side], [(q) => q[3] - stripe[0], null, (q) => q[3] - stripe[1], band], [(q) => q[3] - stripe[1], null, (q) => q[3], side]];
  for (const [a, m, b, s] of rows) { const ys = (q) => (m && !low ? [a(q), m(q), b(q)] : [a(q), b(q)]); for (const e of [1, -1]) skin(k, R.map((q) => ys(q).map((y) => [q[0], y, e * wide(q, y)])), [0, -.2, e], s); const q = R[0], l = ys(q); plate(k, [...l.map((y) => [q[0], y, wide(q, y)]), ...[...l].reverse().map((y) => [q[0], y, -wide(q, y)])], [-1, 0, 0], s); }
  skin(k, R.map(([x, w, , h]) => [[x, h, w], [x, h + .05, 0], [x, h, -w]]), [0, 1, 0], top);
}
// a cabin or a windscreen: sections from stern to bow [x, half width, foot, top], drawn in a little at the top
function house(k, S, s, { roof = null, crown = .05, draw = .88 } = {}) { k.loft(S.map(([x, w, b, t]) => [[x, b, -w], [x, t, -w * draw], [x, t + crown, 0], [x, t, w * draw], [x, b, w]]), s, { caps: true }); if (roof) skin(k, S.filter((q, i) => !i || S[i - 1][3] - q[3] < .5).map(([x, w, , t]) => [[x, t + .02, -w * draw - .08], [x, t + crown + .06, 0], [x, t + .02, w * draw + .08]]), [0, 1, 0], roof); }
const pulpit = (k, x0, x1, w0, h0, h1, n = 3) => { for (const s of [1, -1]) { const at = (t) => [mix(x0, x1, t), mix(h0, h1, t) + .62, s * w0 * Math.sqrt(Math.max(0, 1 - t * t * .985))]; k.tube(Array.from({ length: 5 }, (_, i) => at(i / 4)), .016, alloy, 8, 4); for (let i = 0; i < n; i++) { const p = at(i / n); k.rod([p[0], p[1] - .62, p[2]], p, .012, alloy, 4); } } };
const fender = (k, x, y, z) => k.cyl(.11, .11, .5, 7, seat, x, y, z).ball(.092, navy, x, y + .27, z, 6);
const outboard = (k, x, y, z = 0) => k.box(.34, .52, .32, black, x, y + .42, z).box(.16, .9, .14, black, x - .02, y - .2, z);
function helm(k, x, y, z) { k.box(.36, .8, .6, gel, x, y + .4, z).box(.45, .1, .5, seat, x - .75, y + .55, z).box(.1, .5, .5, seat, x - 1.0, y + .85, z).box(.1, .5, .1, alloy, x - .75, y + .25, z).torus(.17, .02, black, x - .24, y + .82, z, 0, Math.PI / 2, Math.PI * 2, 10); }

function dinghy(low) {                                 // 3.6 m inflatable
  const k = new Kit(), n = low ? 4 : 7; for (const s of [1, -1]) k.tube([[-1.7, .22, s * .62], [.6, .22, s * .62], [1.35, .28, s * .4], [1.75, .36, 0]], .21, rubber, low ? 5 : 10, n); k.box(2.7, .06, 1.0, well, -.35, .14, 0).box(.06, .42, .9, black, -1.62, .3, 0); if (!low) k.box(.26, .1, 1.0, teak, -.3, .36, 0); outboard(k, -1.78, .2); return k.build();
}
function runabout(low) {                               // 5.8 m open motorboat
  const k = new Kit(); hull(k, [[-2.8, 1.05, .3, .72], [-1.4, 1.15, .34, .74], [.2, 1.15, .34, .8], [1.6, .86, .28, .9], [2.5, .42, .14, 1.0], [2.95, .04, 0, 1.06]], { low, stripe: [.42, .12] });
  k.box(2.5, .07, 1.7, well, -1.1, .83, 0); house(k, [[.05, .9, .78, .8], [.42, .92, .8, 1.36], [.5, .92, .8, 1.36], [1.15, .72, .86, .9]], glass, { crown: .02 }); outboard(k, -2.98, .3);
  if (!low) { for (const s of [1, -1]) k.box(2.5, .2, .12, gel, -1.1, .9, s * .92); k.box(.5, .38, 1.5, seat, -2.2, 1.02, 0); helm(k, -.1, .84, -.42); k.box(.5, .45, .5, seat, -.75, 1.05, .45); pulpit(k, 1.3, 2.9, .8, .3, .45); fender(k, -.6, .5, 1.27); } return k.build();
}
function covered(low) {                                // 6.8 m, put away under its canvas
  const k = new Kit(); hull(k, [[-3.3, 1.12, .32, .85], [-1.6, 1.24, .38, .86], [.4, 1.22, .38, .94], [2.0, .9, .3, 1.04], [2.9, .44, .14, 1.14], [3.4, .04, 0, 1.2]], { low, side: paint, band: gel }); house(k, [[-3.2, 1.0, .88, 1.0], [-2.5, 1.12, .88, 1.34], [-.4, 1.14, .92, 1.72], [.35, 1.08, .95, 1.62], [2.1, .72, 1.05, 1.14]], navy, { crown: .16, draw: .8 }); outboard(k, -3.5, .42); if (!low) { pulpit(k, 1.6, 3.3, .82, .45, .6); fender(k, -1, .5, -1.35); } return k.build();
}
function cruiser(low) {                                // 8 m cabin cruiser with a canvas top
  const k = new Kit(); hull(k, [[-3.9, 1.3, .4, .95], [-2, 1.42, .45, .98], [0, 1.42, .45, 1.06], [1.8, 1.15, .4, 1.2], [3.1, .6, .25, 1.34], [4, .05, 0, 1.45]], { low });
  house(k, [[.3, 1.05, 1.02, 1.12], [.5, 1.06, 1.04, 1.52], [2.1, .84, 1.18, 1.44], [2.9, .5, 1.3, 1.36]], gel); house(k, [[-.25, 1.08, 1.05, 2.0], [.15, 1.08, 1.05, 1.98], [1.15, .86, 1.42, 1.5]], glass, { crown: .03 }); k.box(2.3, .06, 2.0, navy, -1.05, 2.12, 0);
  if (low) return k.build(); k.box(2.8, .08, 2.1, well, -2.0, 1.06, 0).box(.55, .45, 2.0, seat, -3.25, 1.3, 0); for (const s of [1, -1]) { k.rod([-2.1, 1.05, s * 1.05], [-2.0, 2.1, s * .95], .018, alloy, 5).rod([-.3, 1.95, s * .98], [-1.6, 1.1, s * 1.05], .018, alloy, 5).box(.7, .16, .03, glass, 1.35, 1.33, s * .985); fender(k, s * 1.1 - .4, .65, s * 1.52); } helm(k, -.2, 1.1, -.45);
  pulpit(k, .9, 3.9, 1.3, 1.2, 1.42, 4); k.box(.55, .06, 2.2, teak, -4.15, .32, 0).rod([-1.9, 2.15, .5], [-2.2, 3.6, .5], .012, gel, 4); return k.build();
}
function trawler(low) {                                // 11 m slow cruiser with a wheelhouse, the kind that goes up the coast
  const k = new Kit(); hull(k, [[-5.4, 1.65, .8, 1.15], [-3, 1.95, .95, 1.1], [.4, 1.95, .95, 1.3], [3, 1.6, .85, 1.75], [4.6, .8, .5, 2.1], [5.5, .06, 0, 2.3]], { low, side: paint, band: gel, bottom: rust, top: teak });
  house(k, [[-3.6, 1.4, 1.1, 2.75], [.2, 1.42, 1.25, 2.8]], gel, { roof: gel, crown: .06, draw: .97 }); house(k, [[.2, 1.45, 1.25, 3.5], [1.9, 1.38, 1.5, 3.45], [2.2, 1.3, 1.55, 2.6]], gel, { roof: gel, crown: .06, draw: .95 });
  for (const s of [1, -1]) k.box(2.9, .6, .05, glass, -1.75, 2.22, s * 1.4).box(1.25, .62, .05, glass, 1.05, 3.02, s * 1.385); k.box(.05, .6, 2.2, glass, 2.02, 3.02, 0).box(.7, 1.1, .55, paint, -1.7, 3.4, 0).rod([-.5, 2.8, 0], [-.5, 7.2, 0], .06, teak, 6).rod([-.5, 3.9, 0], [-3.9, 4.6, 0], .045, teak, 6);
  if (low) return k.build(); k.box(1.6, .5, 1.3, gel, 3.2, 2.0, 0).rod([-.5, 7.1, 0], [5.3, 2.4, 0], .009, alloy, 3).rod([-.5, 7.1, 0], [-5.2, 1.3, 0], .009, alloy, 3); for (const s of [1, -1]) { k.rod([-.5, 7.0, 0], [-1, 1.3, s * 1.85], .009, alloy, 3).tube([[-5.2, 1.95, s * 1.6], [-3, 1.95, s * 1.9], [.3, 2.1, s * 1.9]], .02, alloy, 8, 4); for (let i = 0; i < 5; i++) k.rod([-5 + i * 1.25, 1.1 + i * .03, s * (1.66 + Math.min(i, 2) * .1)], [-5 + i * 1.25, 1.96 + i * .02, s * (1.66 + Math.min(i, 2) * .1)], .014, alloy, 4); fender(k, -1 + s, .75, s * 2.08); }
  pulpit(k, 2.2, 5.4, 1.7, 1.75, 2.25, 5); k.box(1.5, .3, .8, rubber, -2.6, 3.05, .5); return k.build();
}
function troller(low) {                                // 12 m fishing boat with its trolling poles up
  const k = new Kit(); hull(k, [[-5.8, 1.5, .9, 1.2], [-3.4, 1.95, 1.1, 1.05], [.6, 2.0, 1.1, 1.3], [3.4, 1.6, .9, 1.9], [5, .8, .5, 2.4], [5.9, .06, 0, 2.7]], { low, bottom: rust, top: well });
  house(k, [[.2, 1.15, 1.25, 3.35], [2.3, 1.1, 1.55, 3.4], [2.55, 1.0, 1.6, 2.5]], gel, { roof: paint, draw: .96 }); for (const s of [1, -1]) k.box(1.4, .5, .05, glass, 1.3, 2.85, s * 1.115); k.box(.13, .55, 1.7, glass, 2.5, 2.9, 0).rod([-.2, 1.2, 0], [-.2, 9.6, 0], .08, alloy, 6).rod([-.2, 4.2, 0], [-4.2, 5, 0], .05, alloy, 5); for (const s of [1, -1]) k.rod([0, 1.4, s * 1.8], [.5, 11.4, s * 2.7], .045, teak, 5);
  if (low) return k.build(); k.box(1.9, .55, 1.6, teak, -1.9, 1.4, 0).box(.9, .7, 2.1, orange, -4.6, 1.55, 0).cyl(.45, .45, 1.2, 10, black, -3.4, 1.75, 0, Math.PI / 2).rod([-.2, 9.5, 0], [5.6, 2.8, 0], .01, alloy, 3).rod([-.2, 9.5, 0], [-5.6, 1.3, 0], .01, alloy, 3); for (const s of [1, -1]) k.rod([-.2, 9.0, 0], [.45, 10.4, s * 2.6], .008, alloy, 3).rod([-.2, 9.4, 0], [-.6, 1.3, s * 1.9], .01, alloy, 3).ball(.24, orange, -.9, 1.7, s * 1.75, 8); pulpit(k, 3, 5.8, 1.7, 1.9, 2.6, 4); return k.build();
}
function sail(k, { L, w, h, mast, x = .07, cover = navy, boom = .4, low, foot = 1.4 }) {      // mast, boom with the sail under its cover, the furled headsail, wires
  const m = x * L, tip = foot + mast, end = m - L * boom, bow = L * .485; k.rod([m, h, 0], [m, tip, 0], .075, alloy, low ? 4 : 8).rod([m, foot + .85, 0], [end, foot + .95, 0], .05, alloy, low ? 4 : 6); k.loft([[m - .1, .3, .09], [m - .5, .26, .15], [mix(m, end, .6), .2, .13], [end + .1, .08, .05]].map(([a, t, b]) => { const y = foot + .93 + (m - a) * .02; return [[a, y, -b], [a, y + t, -b * .5], [a, y + t + .06, 0], [a, y + t, b * .5], [a, y, b]]; }), cover, { caps: true }); k.rod([bow - .1, h + .35, 0], [m + .06, tip - .7, 0], .06, seat, low ? 3 : 5);
  if (low) return; k.rod([m, foot + mast * .55, -w * .62], [m, foot + mast * .55, w * .62], .025, alloy, 4).rod([-L * .485, h, 0], [m, tip, 0], .008, alloy, 3).ball(.05, gel, m, tip + .06, 0, 6).rod([m, tip, 0], [m - .05, tip + .5, .05], .008, black, 3); for (const s of [1, -1]) k.rod([m - .1, h, s * w * .9], [m, foot + mast * .55, s * w * .62], .008, alloy, 3).rod([m, foot + mast * .55, s * w * .62], [m, tip - .1, 0], .008, alloy, 3).rod([m + .3, h, s * w * .9], [m, foot + mast * .55, 0], .008, alloy, 3);
}
const lifelines = (k, L, w, h) => { for (const s of [1, -1]) { for (const y of [.32, .62]) k.tube([[-L * .47, h + y, s * w * .62], [-L * .2, h + y, s * w * .95], [L * .1, h + y, s * w * .96], [L * .33, h + y + .08, s * w * .52]], .007, alloy, 8, 3); for (const [x, y] of [[-.47, .62], [-.32, .85], [-.17, .96], [0, .98], [.15, .87], [.33, .52]]) k.rod([x * L, h, s * w * y], [x * L, h + .64, s * w * y], .013, alloy, 4); } };
function sloop(low) {                                  // 9 m, the commonest sailboat on the coast
  const k = new Kit(), S = [[-4.4, .95, .1, .92], [-2.8, 1.38, .42, .9], [0, 1.5, .5, .95], [2.3, 1.05, .4, 1.05], [3.8, .44, .18, 1.15], [4.5, .04, 0, 1.22]]; hull(k, S, { low, stripe: [.3, .16] });
  house(k, [[-1.4, .92, .95, 1.4], [.7, .92, .98, 1.42], [2.1, .55, 1.06, 1.18]], gel); for (const s of [1, -1]) k.box(1.35, .15, .03, glass, -.35, 1.24, s * .9); sail(k, { L: 9, w: 1.4, h: 1, mast: 11.2, low });
  if (low) return k.build(); k.box(2.0, .06, .8, well, -2.6, .97, 0).rod([-3.3, 1.0, 0], [-2.4, 1.3, 0], .02, teak, 5).box(.7, .07, .6, well, 1.2, 1.36, 0); for (const s of [1, -1]) k.box(2.2, .24, .3, gel, -2.6, 1.05, s * .62).cyl(.09, .09, .05, 8, alloy, -1.9, 1.2, s * .62); lifelines(k, 9, 1.42, .95); pulpit(k, 2.7, 4.45, .82, .98, 1.15); fender(k, -.8, .55, 1.62); return k.build();
}
function daysailer(low) {                              // 5.6 m, small and open, for an afternoon out
  const k = new Kit(); hull(k, [[-2.7, .78, .08, .56], [-1.6, 1.0, .24, .56], [0, 1.06, .28, .6], [1.5, .7, .22, .68], [2.4, .28, .1, .75], [2.8, .03, 0, .8]], { low, stripe: [.24, .12] }); house(k, [[.1, .62, .6, .92], [.9, .56, .64, .9], [1.6, .3, .7, .76]], gel, { crown: .04 }); sail(k, { L: 5.6, w: .98, h: .6, mast: 6.9, x: .06, foot: .85, low, cover: sand });
  if (low) return k.build(); k.box(1.9, .05, .7, well, -1.2, .66, 0).rod([-2.2, .7, 0], [-1.5, .95, 0], .018, teak, 5).box(.05, .5, .3, teak, -2.78, .3, 0); for (const s of [1, -1]) { k.box(1.9, .12, .2, teak, -1.2, .7, s * .5); fender(k, -.4 - s * .6, .4, s * 1.2); } return k.build();
}
function cruisingSloop(low) {                          // 12 m, painted, with a spray hood and a wheel
  const k = new Kit(); hull(k, [[-5.7, 1.35, .15, 1.15], [-3.6, 1.85, .6, 1.1], [0, 1.95, .7, 1.15], [3, 1.35, .55, 1.28], [5, .55, .25, 1.42], [6, .04, 0, 1.52]], { low, side: paint, band: gel, bottom: rust, top: teak });
  house(k, [[-1.6, 1.2, 1.15, 1.72], [1.2, 1.18, 1.2, 1.72], [3, .7, 1.28, 1.42]], gel); for (const s of [1, -1]) k.box(2.2, .17, .03, glass, -.1, 1.5, s * 1.165); house(k, [[-2.3, 1.15, 1.2, 2.35], [-1.7, 1.15, 1.2, 2.4], [-.8, 1.0, 1.72, 1.8]], sand, { crown: .1, draw: .85 }); sail(k, { L: 12, w: 1.85, h: 1.2, mast: 15.2, low, cover: sand, foot: 1.75 });
  if (low) return k.build(); k.box(2.6, .06, 1.0, well, -3.6, 1.18, 0).torus(.45, .02, alloy, -4.4, 1.85, 0, 0, Math.PI / 2, Math.PI * 2, 14).box(.2, .75, .25, gel, -4.25, 1.55, 0); for (const s of [1, -1]) k.box(2.7, .28, .35, gel, -3.5, 1.28, s * .85).cyl(.11, .11, .06, 8, alloy, -2.7, 1.46, s * .85).rod([-5.5, 1.15, s * .9], [-5.6, 3.1, s * .8], .02, alloy, 5); k.box(.9, .03, 1.5, black, -5.55, 3.12, 0); lifelines(k, 12, 1.9, 1.16); pulpit(k, 3.6, 5.95, 1.05, 1.32, 1.46, 4); fender(k, -1.5, .7, -2.06); fender(k, 1, .7, -2.02); return k.build();
}
function ketch(low) {                                  // 14 m with two masts and a long bowsprit
  const k = new Kit(); hull(k, [[-6.4, 1.2, .3, 1.45], [-4.2, 1.95, .9, 1.25], [0, 2.1, 1.1, 1.2], [3.4, 1.6, .8, 1.45], [5.6, .7, .4, 1.8], [6.6, .06, 0, 2.0]], { low, side: paint, band: gel, bottom: rust, top: teak, stripe: [.28, .14] });
  house(k, [[-2.2, 1.25, 1.2, 1.85], [1.4, 1.25, 1.24, 1.85], [2.6, .9, 1.38, 1.7]], teak, { roof: gel }); k.rod([6.2, 2.0, 0], [8, 2.35, 0], .08, teak, 6); sail(k, { L: 14, w: 2, h: 1.3, mast: 14.5, x: .12, boom: .36, low, foot: 1.9, cover: rust }); k.rod([-4.6, 1.3, 0], [-4.6, 11, 0], .07, teak, low ? 4 : 7).rod([-4.6, 2.5, 0], [-7, 2.6, 0], .05, teak, 5).rod([-4.7, 2.7, 0], [-6.8, 2.72, 0], .13, rust, 6);
  if (low) return k.build(); for (const s of [1, -1]) { for (let i = 0; i < 4; i++) k.cyl(.13, .13, .05, 8, alloy, -1.6 + i * .8, 1.55, s * 1.24, Math.PI / 2); k.rod([-4.6, 10.8, 0], [-4.9, 1.35, s * 1.8], .009, alloy, 3); } k.rod([8, 2.35, 0], [1.68, 16.3, 0], .009, alloy, 3).rod([1.68, 16.4, 0], [-4.6, 11, 0], .009, alloy, 3); lifelines(k, 13, 2, 1.25); return k.build();
}
function sedan(low) {                                  // 13 m motor yacht with a second helm on top
  const k = new Kit(); hull(k, [[-6.2, 1.95, .7, 1.15], [-3.4, 2.1, .8, 1.2], [.6, 2.1, .8, 1.45], [3.8, 1.55, .6, 1.8], [5.6, .75, .3, 2.05], [6.6, .05, 0, 2.2]], { low });
  house(k, [[-3.2, 1.7, 1.2, 3.0], [.9, 1.7, 1.45, 3.0], [2.7, 1.45, 1.65, 1.95]], gel, { crown: .02, draw: .92 }); for (const s of [1, -1]) k.box(3.7, .72, .05, glass, -1.15, 2.42, s * 1.655); skin(k, [[1.18, 2.92, 1.5], [2.5, 2.12, 1.38]].map(([x, y, w]) => [[x, y, -w], [x + .06, y + .05, 0], [x, y, w]]), [1, 1, 0], glass); k.box(5.6, .1, 3.7, gel, -2.6, 3.08, 0);
  house(k, [[-1.6, 1.35, 3.12, 3.7], [.5, 1.3, 3.12, 3.72], [1.1, 1.1, 3.12, 3.3]], gel, { draw: .95 }); k.box(2.6, .07, 2.7, navy, -.9, 5.1, 0); if (low) return k.build();
  for (const s of [1, -1]) { k.rod([-2.1, 3.1, s * 1.3], [-2.0, 5.1, s * 1.25], .025, alloy, 5).rod([.2, 3.7, s * 1.2], [.1, 5.1, s * 1.2], .025, alloy, 5).rod([-5, 1.2, s * 1.85], [-5, 3.05, s * 1.8], .03, gel, 5).box(.8, .16, .03, glass, 3.4, 1.62, s * 1.68); fender(k, s * 1.6 - .6, .75, s * 2.22); fender(k, s * 1.6 - 3, .7, s * 2.22); } helm(k, .2, 3.12, 0); k.box(2.6, .06, 3.5, teak, -4.9, 1.27, 0).box(.9, .06, 3.4, teak, -6.6, .35, 0).box(.5, .5, 2.4, seat, -5.8, 1.5, 0); pulpit(k, .8, 6.5, 2.05, 1.62, 2.2, 7); return k.build();
}
function yacht(low) {                                  // 18 m motor yacht
  const k = new Kit(); hull(k, [[-8.6, 2.2, .7, 1.4], [-4, 2.45, .8, 1.5], [1, 2.4, .8, 1.8], [5, 1.7, .6, 2.2], [7.6, .8, .3, 2.5], [9, .05, 0, 2.7]], { low, top: teak });
  house(k, [[-5.6, 1.98, 1.45, 3.45], [2.2, 1.95, 1.8, 3.5], [4.7, 1.4, 2.15, 2.4]], gel, { crown: .02, draw: .93 }); for (const s of [1, -1]) k.box(7, .8, .05, glass, -1.7, 2.85, s * 1.905); skin(k, [[2.45, 3.44, 1.75], [4.4, 2.58, 1.36]].map(([x, y, w]) => [[x, y, -w], [x + .08, y + .06, 0], [x, y, w]]), [1, 1, 0], glass); k.box(9.8, .12, 4.4, gel, -2.6, 3.6, 0); house(k, [[-3.6, 1.55, 3.66, 4.8], [.4, 1.5, 3.66, 4.8], [1.9, 1.2, 3.66, 3.9]], glass, { roof: gel });
  k.box(3.2, .1, 3.3, gel, -5.2, 5.0, 0).rod([-3.2, 5, 0], [-3.7, 6.7, 0], .09, gel, 6).box(.5, .12, 1.5, gel, -3.6, 6.1, 0); if (low) return k.build();
  for (const s of [1, -1]) { for (const x of [-7, -5]) k.rod([x, x < -6 ? 1.45 : 3.6, s * (x < -6 ? 2.05 : 1.6)], [x, x < -6 ? 3.6 : 4.95, s * (x < -6 ? 2.0 : 1.6)], .05, gel, 6); for (let i = 0; i < 3; i++) k.box(.7, .2, .03, glass, 1.4 + i * 1.3, 1.45 + i * .1, s * (2.33 - i * .22)); for (let i = 0; i < 3; i++) fender(k, -6 + i * 2.8, .9, s * 2.56); k.tube([[-7.4, 4.3, s * 2.05], [-5, 4.3, s * 2.1], [-3.7, 4.3, s * 2.0]], .02, alloy, 6, 4); } k.box(1, .08, 3.8, teak, -9.05, .4, 0).ball(.32, gel, -3.65, 6.5, 0, 9).box(2.4, .34, 1.3, rubber, -5.9, 3.9, 0).box(.7, .5, 3, seat, -7.7, 1.75, 0); pulpit(k, 2.2, 8.9, 2.25, 1.95, 2.7, 8); return k.build();
}
function tallYacht(low) {                              // 27 m with three decks
  const k = new Kit(); hull(k, [[-13, 2.9, 1.1, 1.7], [-7, 3.25, 1.3, 1.9], [1, 3.25, 1.3, 2.5], [7, 2.4, 1, 3.1], [11, 1.1, .5, 3.6], [13.4, .06, 0, 3.9]], { low, side: paint, band: gel, top: teak, stripe: [.5, .3] });
  house(k, [[-9, 2.65, 1.85, 4.3], [4, 2.55, 2.75, 4.4], [6.6, 1.9, 3.05, 3.4]], gel, { crown: .02, draw: .95 }); for (const s of [1, -1]) k.box(11.4, 1.0, .05, glass, -2.8, 3.55, s * 2.6); k.box(16.5, .14, 6, gel, -4, 4.5, 0); house(k, [[-6, 2.2, 4.57, 6.5], [1.6, 2.15, 4.57, 6.55], [3.9, 1.7, 4.57, 5.0]], gel, { crown: .02, draw: .95 }); for (const s of [1, -1]) k.box(6.6, .95, .05, glass, -2.1, 5.7, s * 2.155); skin(k, [[1.85, 6.45, 1.95], [3.6, 5.2, 1.66]].map(([x, y, w]) => [[x, y, -w], [x + .1, y + .08, 0], [x, y, w]]), [1, 1, 0], glass);
  k.box(10, .12, 4.9, gel, -3.4, 6.7, 0).box(3, .12, 3.4, gel, -3, 8.7, 0); for (const x of [-4.2, -1.8]) for (const s of [1, -1]) k.rod([x, 6.7, s * 1.5], [x, 8.7, s * 1.45], .09, gel, 5); k.rod([-3.4, 8.7, 0], [-4, 10.6, 0], .12, gel, 6); if (low) return k.build();
  k.box(1.6, .1, 5, teak, -13.8, .45, 0).ball(.45, gel, -2.4, 9.2, 0, 10).ball(.45, gel, -3.9, 9.9, 0, 10); for (const s of [1, -1]) { for (const [z, a, b, w] of [[5.55, -12, -6.2, 2.9], [7.75, -8.2, -4.4, 2.35]]) { k.tube([[a, z, s * w], [(a + b) / 2, z, s * w], [b, z, s * w]], .022, alloy, 6, 4); for (let i = 0; i < 5; i++) k.rod([mix(a, b, i / 4), z - .98, s * w], [mix(a, b, i / 4), z, s * w], .016, alloy, 4); } k.rod([-11.6, 1.75, s * 2.7], [-11.6, 4.45, s * 2.7], .08, gel, 6); for (let i = 0; i < 4; i++) { fender(k, -9 + i * 4, 1.2, s * 3.4); k.box(1.1, .3, .03, glass, -1 + i * 2, 1.95 + i * .16, s * (3.2 - Math.max(0, i - 1) * .27)); } } pulpit(k, 4, 13.3, 3, 2.8, 3.9, 10); k.box(4, .6, 1.6, rubber, -9.6, 4.9, 0).box(1, .5, 4, seat, -11.8, 2.1, 0); return k.build();
}
// a small round ferry like those that cross the inlet: open sides, a big window all round, an awning
export function littleFerry(low) {                     // 7.6 m, 12 seats
  const k = new Kit(); hull(k, [[-3.6, 1.0, .35, .8], [-2.6, 1.3, .45, .78], [0, 1.42, .5, .78], [2.2, 1.2, .42, .84], [3.3, .66, .22, .94], [3.8, .08, 0, 1.0]], { low, side: paint, band: gel, bottom: rust, stripe: [.24, .1] });
  const R = [[-2.9, .85], [-2.2, 1.18], [0, 1.28], [1.9, 1.1], [2.6, .72]]; k.loft(R.map(([x, w]) => [[x, .82, -w], [x, 1.22, -w], [x, 1.24, -w * .96], [x, .82, -w * .96]]), paint, { closed: true, caps: true }); k.loft(R.map(([x, w]) => [[x, .82, w], [x, 1.22, w], [x, 1.24, w * .96], [x, .82, w * .96]]), paint, { closed: true, caps: true });
  k.loft([[-3.2, .75], ...R.slice(1, 4), [3.0, .6]].map(([x, w]) => [[x, 2.38, -w - .12], [x, 2.44, -w - .12], [x, 2.58, 0], [x, 2.44, w + .12], [x, 2.38, w + .12]]), gel, { closed: true, caps: true }); for (const s of [1, -1]) for (const [x, w] of R) k.rod([x, 1.2, s * w * .98], [x, 2.42, s * w * .98], .03, gel, 5); k.box(.05, .9, 1.3, glass, 2.62, 1.75, 0); if (low) return k.build();
  for (const s of [1, -1]) k.box(3.8, .4, .36, teak, -.5, 1.0, s * .92); helm(k, 1.9, .82, 0); k.box(1.8, .02, .5, lit, -.6, 2.36, 0).torus(.27, .055, orange, -2.96, 1.75, 0, 0, Math.PI / 2, Math.PI * 2, 12).rod([1.2, 2.5, 0], [1.2, 3.3, 0], .02, gel, 5).ball(.07, lit, 1.2, 3.34, 0, 6); for (const s of [1, -1]) for (const x of [-1.8, 0, 1.6]) k.torus(.2, .07, black, x, .5, s * 1.5, 0, 0, Math.PI * 2, 10); return k.build();
}
const lit = { c: '#ffdca6', r: .5, glow: .8 };

// Every model with its length and beam, its group in the city files (0 motorboat, 1 with a mast, 2 yacht), the shortest and the
// longest boat that is drawn with it, and how often it is picked among those that fit.
export const BOATS = [
  [dinghy, 3.6, 1.66, 0, 0, 4.4, 1], [runabout, 5.95, 2.3, 0, 4.2, 7.6, 3], [covered, 6.9, 2.48, 0, 5.4, 8.6, 2], [cruiser, 8.2, 2.84, 0, 6.6, 20, 4], [trawler, 10.9, 3.9, 0, 9, 20, 2],
  [daysailer, 5.6, 2.12, 1, 0, 7.2, 4], [sloop, 8.9, 3.0, 1, 6.4, 11, 4], [cruisingSloop, 11.7, 3.9, 1, 9.6, 20, 4], [ketch, 13.2, 4.2, 1, 12.5, 30, 2], [troller, 11.7, 4.0, 1, 10, 16, 1],
  [sedan, 13.1, 4.2, 2, 0, 15.5, 3], [yacht, 18, 4.9, 2, 14, 24, 3], [tallYacht, 27, 6.5, 2, 21.5, 99, 1],
];
export const HULLS = ['#24476f', '#8c1f1f', '#1d1f22', '#2f6b5a', '#e9e9e6', '#e9e9e6', '#d8dcde', '#3a5d86', '#efeee9', '#1f2c40', '#e4e0d2', '#5c7f8c'];
