// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Boats of many kinds, modelled in metres: forward is +x, up is +y, and the origin floats on the waterline. Our own plain
// designs after common types, with no maker's marks. Each has a light version for looking at from further off.
// 3D made with: Claude Opus 5.6
import { BufferGeometry, Float32BufferAttribute } from 'three';
import { Kit } from './kit.js';
import { KINDS } from './boat-kinds.js';

const gel = { c: '#eff0ec', r: .2 }, paint = { c: '#ffffff', r: .24, paint: 1 }, below = { c: '#2c2b33', r: .8 }, rust = { c: '#5a2622', r: .85 }, glass = { c: '#141c21', r: .06, m: .3, glow: .5 }, deck = { c: '#ddd8cb', r: .8 }, teak = { c: '#a27c50', r: .8 }, well = { c: '#8f897c', r: .85 }, black = { c: '#1a1c1e', r: .65 }, alloy = { c: '#c3c8cb', r: .32, m: .75 }, navy = { c: '#26406b', r: .92 }, sand = { c: '#b9ab8e', r: .92 }, seat = { c: '#e8e2d4', r: .75 }, orange = { c: '#d9622b', r: .7 }, rubber = { c: '#a9adad', r: .8 };
const mix = (a, b, t) => a + (b - a) * t, WATER = .07;
let ties = null;                                       // where the ropes of the boat that is being built begin: the cleats at its bow and stern, on the left side [x, y, z]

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
// their edges: the bottom, a thin line at the water, the side, a stripe, and the strip below the deck. Both sides run into one line at the
// stem, which leans forward by `rake` metres for each metre of height, so the bow is closed whatever the boat is stretched to.
function hull(k, S, { side = gel, band = paint, bottom = below, top = deck, line = null, low = false, stripe = [.34, .14], rake = .42 } = {}) {
  const R = low ? S.map((q) => [...q]) : fair(S, 3), n = R.length, bow = R[n - 1][0], from = mix(bow, R[0][0], .4); R[n - 1][1] = 0; ties = [S.at(-2), S[0]].map(([x, w, , h], i) => [i ? x + .3 : x, h + .07, w * .9]);
  const lean = R.map(([x]) => rake * Math.max(0, (x - from) / (bow - from)) ** 2), wide = ([, w, d, h], y) => { const P = [[-d, 0], [-d * .35, w * .78], [mix(-d, h, .62), w * .95], [h, w]]; let i = 0; while (i < 2 && y > P[i + 1][0]) i++; const [a, b] = [P[i], P[i + 1]]; return mix(a[1], b[1], Math.min(1, Math.max(0, (y - a[0]) / (b[0] - a[0] || 1)))); };
  const foot = !low && line ? WATER + .08 : WATER, rows = [[(q) => -q[2], (q) => -q[2] * .35, () => WATER, bottom], foot > WATER && [() => WATER, null, () => foot, line], [() => foot, (q) => mix(foot, q[3] - stripe[0], .5), (q) => q[3] - stripe[0], side], [(q) => q[3] - stripe[0], null, (q) => q[3] - stripe[1], band], [(q) => q[3] - stripe[1], null, (q) => q[3], side]].filter(Boolean);
  const levels = [], cut = []; for (const [a, m, b, s] of rows) { if (!levels.length) levels.push(a); const i = levels.length - 1; if (m && !low) levels.push(m); levels.push(b); cut.push([i, levels.length - 1, s]); }
  const at = (i, l, e) => { const q = R[i], y = levels[l](q); return [q[0] - lean[i] * (q[3] - y), y, e * wide(q, y)]; };
  for (const e of [1, -1]) {      // one skin for the direction of the light, so that no band shows as a crease, then cut into its colours
    const m = levels.length, pos = [], idx = []; for (let i = 0; i < n; i++) for (let l = 0; l < m; l++) pos.push(...at(i, l, e));
    for (let i = 0; i < n - 1; i++) for (let l = 0; l < m - 1; l++) { const a = i * m + l, c = a + m; idx.push(...(e > 0 ? [a, c, a + 1, a + 1, c, c + 1] : [a, a + 1, c, a + 1, c + 1, c])); }
    const g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); const N = g.attributes.normal.array;
    for (const [l0, l1, s] of cut) { const w = l1 - l0 + 1, P = [], Q = [], I = []; for (let i = 0; i < n; i++) for (let l = l0; l <= l1; l++) { const o = (i * m + l) * 3; P.push(pos[o], pos[o + 1], pos[o + 2]); Q.push(N[o], N[o + 1], N[o + 2]); } for (let i = 0; i < n - 1; i++) for (let l = 0; l < w - 1; l++) { const a = i * w + l, c = a + w; I.push(...(e > 0 ? [a, c, a + 1, a + 1, c, c + 1] : [a, a + 1, c, a + 1, c + 1, c])); } const f = new BufferGeometry(); f.setAttribute('position', new Float32BufferAttribute(P, 3)); f.setAttribute('normal', new Float32BufferAttribute(Q, 3)); f.setIndex(I); k.add(f, s); }
  }
  for (const [l0, l1, s] of cut) { const l = []; for (let q = l0; q <= l1; q++) l.push(q); plate(k, [...l.map((q) => at(0, q, 1)), ...l.reverse().map((q) => at(0, q, -1))], [-1, 0, 0], s); }      // the stern, and what the round deck leaves open above it
  const [x, w, , h] = R[0]; plate(k, [[x, h, w], [x, h + .05, 0], [x, h, -w]], [-1, 0, 0], side);
  skin(k, R.map(([x, w, , h]) => [[x, h, w], [x, h + (w ? .05 : 0), 0], [x, h, -w]]), [0, 1, 0], top);
  if (!low) for (const e of [1, -1]) k.tube(R.filter((q, i) => i % 2 === (n - 1) % 2).map(([x, w, , h]) => [x, h - .035, e * (w + .004)]), .032, rubber, 14, 5);      // the rail that takes the knocks, along the edge of the deck
}
// a cabin or a windscreen: sections from stern to bow [x, half width, foot, top], drawn in a little at the top. Its foot goes `sunk` metres
// into what it stands on, for a deck bends and a cabin's foot is straight. A roof is a thin board that can be seen from below as well
function house(k, S, s, { roof = null, crown = .05, draw = .88, sunk = .12, aft } = {}) {
  const rows = S.map(([x, w, b, t]) => [[x, b - sunk, -w], [x, t, -w * draw], [x, t + crown, 0], [x, t, w * draw], [x, b - sunk, w]]);
  k.loft(rows, s, { caps: !aft, flat: s !== navy && s !== sand });      // cloth is round, all else has edges
  if (aft) {
    // End the cabin at the frame. No white end plate or solid aluminium behind the glass.
    const [w, h, y, each, low] = aft, [a, b, c, d, e] = rows[0], x = a[0], out = [-1, 0, 0], start = k.parts.length;
    plate(k, rows.at(-1), [1, 0, 0], s);
    plate(k, [b, c, d], out, s);
    const edge = rectangle(w + .07, h + .07, (u, v) => [x, y + v, u]);
    skin(k, [[a, b, d, e, a], edge], out, s);
    const pane = rectangle(w, h, (u, v) => [x - .035, y + v, u]);
    skin(k, [edge, pane], out, alloy);
    plate(k, pane.slice(0, 4), out, glass);
    // The far boat drops small fittings. The panels closing this opening must stay together.
    for (let i = start; i < k.parts.length; i++) k.parts[i].userData.panel = true;
    if (!low) bars(k, w, h, x, y, 0, true, each, alloy);
  }
  if (roof) k.loft(S.filter((q, i) => !i || S[i - 1][3] - q[3] < .5).map(([x, w, b, t], i, all) => [x + (i ? i === all.length - 1 ? .07 : 0 : -.07), w, b, t]).map(([x, w, , t]) => [[x, t - .02, -w * draw - .08], [x, t + .03, -w * draw - .08], [x, t + crown + .07, 0], [x, t + .03, w * draw + .08], [x, t - .02, w * draw + .08]]), roof, { closed: true, caps: true });
}
// a sloping window that can be seen from both sides, with its bars
function screen(k, rows, low, bars = 2) {
  skin(k, rows, [1, 1, 0], glass); skin(k, rows, [-1, -1, 0], glass); if (low) return; const [a, b] = rows, at = (r, t) => { const i = Math.min(r.length - 2, Math.floor(t * (r.length - 1))), f = t * (r.length - 1) - i; return r[i].map((v, j) => mix(v, r[i + 1][j], f) + (j === 1 ? .008 : 0)); };
  for (let i = 0; i <= bars + 1; i++) k.rod(at(a, i / (bars + 1)), at(b, i / (bars + 1)), .022, gel, 5); for (const r of rows) k.tube(r.map(([x, y, z]) => [x, y + .008, z]), .022, gel, 6, 5);
}
// A closed outline, starting at the lower left. Join two outlines for a hollow frame.
function rectangle(w, h, point) {
  const a = w / 2, b = h / 2;
  return [[-a, -b], [-a, b], [a, b], [a, -b], [-a, -b]].map(([u, v]) => point(u, v));
}
function bars(k, long, high, x, y, z, front, each, frame) {
  const n = Math.round(long / each);
  for (let i = 1; i < n; i++) {
    const d = (i / n - .5) * long;
    if (front) k.box(.11, high - .06, .045, frame, x, y, z + d);
    else k.box(.045, high - .06, .11, frame, x + d, y, z);
  }
}
// A row of windows across the bow or along either side of a cabin.
function panes(k, long, high, x, y, z, low, { front = false, aft = false, each = 1.1 } = {}) {
  if (front) k.box(.07, high, long, glass, x, y, z);
  else k.box(long, high, .07, glass, x, y, z);
  if (!low || front) {
    const side = aft ? -1 : 1;
    const edge = (r) => rectangle(long + r, high + r, (u, v) => front ? [x + side * .015, y + v, z + u] : [x + u, y + v, z + Math.sign(z) * .015]);
    skin(k, [edge(.07), edge(0)], front ? [side, 0, 0] : [0, 0, z], black);
  }
  if (!low) bars(k, long, high, x, y, z, front, each, black);
}
// what stands on every stern: cleats at its corners and, over a swim platform, a ladder, two exhausts and a lamp. h: height of the deck
function stern(k, x, w, h, foot = 0) {
  for (const s of [1, -1]) k.rod([x + .3, h + .09, s * w * .9 - .1], [x + .3, h + .09, s * w * .9 + .1], .018, alloy, 5).box(.05, .08, .05, alloy, x + .3, h + .04, s * w * .9);
  if (!foot) return; for (const s of [1, -1]) k.rod([x - .06, foot, w * .55 + s * .17], [x - .06, h + .5, w * .55 + s * .17], .016, alloy, 5).cyl(.07, .07, .06, 8, black, x - .02, foot - .02, s * w * .72, 0, 0, Math.PI / 2); for (let i = 1; i < 4; i++) k.rod([x - .06, mix(foot, h, i / 4), w * .55 - .17], [x - .06, mix(foot, h, i / 4), w * .55 + .17], .016, alloy, 5);
  k.box(.02, h - foot - .16, .02, well, x - .012, mix(foot, h, .5), -w * .2).box(.02, h - foot - .16, .02, well, x - .012, mix(foot, h, .5), -w * .6).box(.05, .05, .1, seat, x - .02, h - .06, 0);
}
// a door in the wall that faces the stern, with a window in it. y: its sill
function door(k, x, y, z, w, h, low, s = teak) {
  const out = [-1, 0, 0], rim = (width, height, mid, d) => rectangle(width, height, (u, v) => [x - d, mid + v, z + u]);
  const edge = rim(w, h, y + h / 2, .04), pane = rim(w * .62, h * .36, y + h * .72, .065);
  skin(k, [rim(w + .1, h + .1, y + h / 2, 0), edge], out, low ? s : seat);
  skin(k, [edge, pane], out, s);
  plate(k, pane.slice(0, 4), out, glass);
  if (!low) k.rod([x - .07, y + h * .42, z + w * .36], [x - .07, y + h * .52, z + w * .36], .015, alloy, 5);
}
// the rail round the stern of a sailboat, on larger ones with a life ring
function pushpit(k, x, w, h, ring = true) { for (const y of ring ? [.32, .62] : [.62]) k.tube([[x + .5, h + y, w], [x + .06, h + y, w * .92], [x - .04, h + y, 0], [x + .06, h + y, -w * .92], [x + .5, h + y, -w]], .013, alloy, ring ? 12 : 6, 4); for (const z of ring ? [.9, .35, -.35, -.9] : [.9, -.9]) k.rod([x + .05, h, z * w], [x + .05, h + .62, z * w], .013, alloy, 4); if (ring) k.torus(.19, .055, orange, x - .07, h + .46, w * .6, 0, Math.PI / 2, Math.PI * 2, 14); }
const pulpit = (k, x0, x1, w0, h0, h1, n = 3) => { for (const s of [1, -1]) { const at = (t) => [mix(x0, x1, t), mix(h0, h1, t) + .62, s * w0 * Math.sqrt(Math.max(0, 1 - t * t * .985))]; k.tube(Array.from({ length: 5 }, (_, i) => at(i / 4)), .016, alloy, 8, 4); for (let i = 0; i < n; i++) { const p = at(i / n); k.rod([p[0], p[1] - .62, p[2]], p, .012, alloy, 4); } } };
// `low`: four sides and no knob, which is enough from where a boat still has its simple shape
const fender = (k, x, y, z, low) => low ? k.cyl(.12, .12, .6, 4, seat, x, y + .05, z) : k.cyl(.11, .11, .5, 7, seat, x, y, z).ball(.092, navy, x, y + .27, z, 6);
const outboard = (k, x, y, z = 0) => k.box(.34, .52, .32, black, x, y + .42, z).box(.16, .9, .14, black, x - .02, y - .2, z);
function helm(k, x, y, z, low) { k.box(.36, .8, .6, gel, x, y + .4, z).box(.45, .1, .5, seat, x - .75, y + .55, z).box(.1, .5, .5, seat, x - 1.0, y + .85, z); if (!low) k.box(.1, .5, .1, alloy, x - .75, y + .25, z).torus(.17, .02, black, x - .24, y + .82, z, 0, Math.PI / 2, Math.PI * 2, 10); }

function dinghy(low) {                                 // 3.6 m inflatable
  const k = new Kit(), n = low ? 4 : 7; k.tube([[-1.7, .22, .62], [.6, .22, .62], [1.35, .28, .42], [1.6, .34, 0], [1.35, .28, -.42], [.6, .22, -.62], [-1.7, .22, -.62]], .21, rubber, low ? 10 : 24, n); for (const s of [1, -1]) k.cyl(.02, .21, .2, n, rubber, -1.79, .22, s * .62, 0, 0, -Math.PI / 2); k.box(2.7, .06, 1.0, well, -.35, .14, 0).box(.06, .42, .9, black, -1.62, .3, 0); if (!low) k.box(.26, .1, 1.0, teak, -.3, .36, 0); outboard(k, -1.78, .2); return k.build();
}
function runabout(low) {                               // 5.8 m open motorboat
  const k = new Kit(); hull(k, [[-2.8, 1.05, .3, .72], [-1.4, 1.15, .34, .74], [.2, 1.15, .34, .8], [1.6, .86, .28, .9], [2.5, .42, .14, 1.0], [2.95, .04, 0, 1.06]], { low, stripe: [.42, .12] });
  k.box(2.5, .07, 1.7, well, -1.1, .83, 0); house(k, [[.05, .9, .78, .8], [.42, .92, .8, 1.36], [.5, .92, .8, 1.36], [1.15, .72, .86, .9]], glass, { crown: .02 }); outboard(k, -2.98, .3);
  for (const s of [1, -1]) k.box(2.5, .2, .12, gel, -1.1, .9, s * .92); k.box(.5, .38, 1.5, seat, -2.2, 1.02, 0).box(.5, .45, .5, seat, -.75, 1.05, .45); fender(k, -.6, .5, 1.27, low); helm(k, -.1, .84, -.42, low); if (!low) { pulpit(k, 1.3, 2.9, .8, .3, .45); stern(k, -2.8, 1.05, .72); } return k.build();
}
function covered(low) {                                // 6.8 m, put away under its canvas
  const k = new Kit(); hull(k, [[-3.3, 1.12, .32, .85], [-1.6, 1.24, .38, .86], [.4, 1.22, .38, .94], [2.0, .9, .3, 1.04], [2.9, .44, .14, 1.14], [3.4, .04, 0, 1.2]], { low, side: paint, band: gel }); house(k, [[-3.2, 1.0, .88, 1.0], [-2.5, 1.12, .88, 1.34], [-.4, 1.14, .92, 1.72], [.35, 1.08, .95, 1.62], [2.1, .72, 1.05, 1.14]], navy, { crown: .16, draw: .8 }); outboard(k, -3.5, .42); if (!low) { pulpit(k, 1.6, 3.3, .82, .45, .6); fender(k, -1, .5, -1.35); stern(k, -3.3, 1.12, .85); for (const x of [-2.6, -1.4, -.2, 1]) k.rod([x, .62, 1.3 - Math.max(0, x) * .2], [x, .62, -1.3 + Math.max(0, x) * .2], .012, seat, 4); } return k.build();
}
function cruiser(low) {                                // 8 m cabin cruiser with a canvas top
  const k = new Kit(); hull(k, [[-3.9, 1.3, .4, .95], [-2, 1.42, .45, .98], [0, 1.42, .45, 1.06], [1.8, 1.15, .4, 1.2], [3.1, .6, .25, 1.34], [4, .05, 0, 1.45]], { low });
  house(k, [[.3, 1.05, 1.02, 1.12], [.5, 1.06, 1.04, 1.52], [2.1, .84, 1.18, 1.44], [2.9, .5, 1.3, 1.36]], gel); house(k, [[-.25, 1.08, 1.05, 2.0], [.15, 1.08, 1.05, 1.98], [1.15, .86, 1.42, 1.5]], glass, { crown: .03 }); k.box(2.3, .06, 2.0, navy, -1.05, 2.12, 0);
  k.box(2.8, .08, 2.1, well, -2.0, 1.06, 0).box(.55, .45, 2.0, seat, -3.25, 1.3, 0); for (const s of [1, -1]) fender(k, s * 1.1 - .4, .65, s * 1.52, low); helm(k, -.2, 1.1, -.45, low); if (low) return k.build(); for (const s of [1, -1]) { k.rod([-2.1, 1.05, s * 1.05], [-2.0, 2.1, s * .95], .018, alloy, 5).rod([-.3, 1.95, s * .98], [-1.6, 1.1, s * 1.05], .018, alloy, 5).box(.7, .16, .03, glass, 1.35, 1.33, s * .985); }
  stern(k, -3.9, 1.3, .95, .35); pulpit(k, .9, 3.9, 1.3, 1.2, 1.42, 4); k.box(.55, .06, 2.2, teak, -4.15, .32, 0).rod([-1.9, 2.15, .5], [-2.2, 3.6, .5], .012, gel, 4); return k.build();
}
function trawler(low) {                                // 11 m slow cruiser with a wheelhouse, the kind that goes up the coast
  const k = new Kit(); hull(k, [[-5.4, 1.65, .8, 1.15], [-3, 1.95, .95, 1.1], [.4, 1.95, .95, 1.3], [3, 1.6, .85, 1.75], [4.6, .8, .5, 2.1], [5.5, .06, 0, 2.3]], { low, side: paint, band: gel, bottom: rust, top: teak });
  house(k, [[-3.6, 1.4, 1.1, 2.75], [.2, 1.42, 1.25, 2.8]], gel, { roof: gel, crown: .06, draw: .97 }); house(k, [[.2, 1.45, 1.25, 3.5], [1.9, 1.38, 1.5, 3.45], [2.2, 1.3, 1.55, 2.6]], gel, { roof: gel, crown: .06, draw: .95 });
  door(k, -3.6, 1.2, .6, .68, 1.45, low); panes(k, .95, .55, -3.6, 2.25, -.5, low, { front: true, aft: true, each: .5 }); for (const s of [1, -1]) { panes(k, 2.9, .6, -1.75, 2.22, s * 1.4, low); panes(k, 1.25, .62, 1.05, 3.02, s * 1.385, low, { each: .7 }); } panes(k, 2.2, .6, 2.02, 3.02, 0, low, { front: true, each: .75 }); k.box(.7, 1.1, .55, paint, -1.7, 3.4, 0).rod([-.5, 2.8, 0], [-.5, 7.2, 0], .06, teak, 6).rod([-.5, 3.9, 0], [-3.9, 4.6, 0], .045, teak, 6);
  k.box(1.6, .5, 1.3, gel, 3.2, 2.0, 0); if (low) return k.build(); k.rod([-.5, 7.1, 0], [5.3, 2.4, 0], .009, alloy, 3).rod([-.5, 7.1, 0], [-5.2, 1.3, 0], .009, alloy, 3); for (const s of [1, -1]) { k.rod([-.5, 7.0, 0], [-1, 1.3, s * 1.85], .009, alloy, 3).tube([[-5.2, 1.95, s * 1.6], [-3, 1.95, s * 1.9], [.3, 2.1, s * 1.9]], .02, alloy, 8, 4); for (let i = 0; i < 5; i++) k.rod([-5 + i * 1.25, 1.1 + i * .03, s * (1.66 + Math.min(i, 2) * .1)], [-5 + i * 1.25, 1.96 + i * .02, s * (1.66 + Math.min(i, 2) * .1)], .014, alloy, 4); fender(k, -1 + s, .75, s * 2.08); }
  pulpit(k, 2.2, 5.4, 1.7, 1.75, 2.25, 5); k.box(1.5, .3, .8, rubber, -2.6, 3.05, .5); stern(k, -5.4, 1.65, 1.15); return k.build();
}
function troller(low) {                                // 12 m fishing boat with its trolling poles up
  const k = new Kit(); hull(k, [[-5.8, 1.5, .9, 1.2], [-3.4, 1.95, 1.1, 1.05], [.6, 2.0, 1.1, 1.3], [3.4, 1.6, .9, 1.9], [5, .8, .5, 2.4], [5.9, .06, 0, 2.7]], { low, bottom: rust, top: well });
  house(k, [[.2, 1.15, 1.25, 3.35], [2.3, 1.1, 1.55, 3.4], [2.55, 1.0, 1.6, 2.5]], gel, { roof: paint, draw: .96 }); door(k, .2, 1.32, .5, .62, 1.75, low, seat); panes(k, .7, .5, .2, 2.7, -.45, low, { front: true, aft: true }); for (const s of [1, -1]) panes(k, 1.4, .5, 1.3, 2.85, s * 1.115, low, { each: .7 }); panes(k, 1.7, .55, 2.45, 2.92, 0, low, { front: true, each: .6 }); k.rod([-.2, 1.2, 0], [-.2, 9.6, 0], .08, alloy, 6).rod([-.2, 4.2, 0], [-4.2, 5, 0], .05, alloy, 5); for (const s of [1, -1]) k.rod([0, 1.4, s * 1.8], [.5, 11.4, s * 1.95], .045, teak, 5);
  k.box(1.9, .55, 1.6, teak, -1.9, 1.4, 0).box(.9, .7, 2.1, orange, -4.6, 1.55, 0); if (low) return k.build(); k.cyl(.45, .45, 1.2, 10, black, -3.4, 1.75, 0, Math.PI / 2).rod([-.2, 9.5, 0], [5.6, 2.8, 0], .01, alloy, 3).rod([-.2, 9.5, 0], [-5.6, 1.3, 0], .01, alloy, 3); for (const s of [1, -1]) k.rod([-.2, 9.0, 0], [.45, 10.4, s * 1.93], .008, alloy, 3).rod([-.2, 9.4, 0], [-.6, 1.3, s * 1.9], .01, alloy, 3).ball(.24, orange, -.9, 1.7, s * 1.75, 8); pulpit(k, 3, 5.8, 1.7, 1.9, 2.6, 4); stern(k, -5.8, 1.5, 1.2); return k.build();
}
function sail(k, { L, w, h, mast, x = .07, cover = navy, boom = .4, low, foot = 1.4 }) {      // mast, boom with the sail under its cover, the furled headsail, wires
  const m = x * L, tip = foot + mast, end = m - L * boom, bow = L * .485; k.rod([m, h, 0], [m, tip, 0], .075, alloy, low ? 4 : 8).rod([m, foot + .85, 0], [end, foot + .95, 0], .05, alloy, low ? 4 : 6); k.loft([[m - .1, .3, .09], [m - .5, .26, .15], [mix(m, end, .6), .2, .13], [end + .1, .08, .05]].map(([a, t, b]) => { const y = foot + .93 + (m - a) * .02; return [[a, y, -b], [a, y + t, -b * .5], [a, y + t + .06, 0], [a, y + t, b * .5], [a, y, b]]; }), cover, { caps: true, closed: true }); k.rod([bow - .1, h + .35, 0], [m + .06, tip - .7, 0], .06, seat, low ? 3 : 5);
  if (low) return; k.rod([m, foot + mast * .55, -w * .62], [m, foot + mast * .55, w * .62], .025, alloy, 4).rod([-L * .485, h, 0], [m, tip, 0], .008, alloy, 3).ball(.05, gel, m, tip + .06, 0, 6).rod([m, tip, 0], [m - .05, tip + .5, .05], .008, black, 3); for (const s of [1, -1]) k.rod([m - .1, h, s * w * .9], [m, foot + mast * .55, s * w * .62], .008, alloy, 3).rod([m, foot + mast * .55, s * w * .62], [m, tip - .1, 0], .008, alloy, 3).rod([m + .3, h, s * w * .9], [m, foot + mast * .55, 0], .008, alloy, 3);
}
const lifelines = (k, L, w, h) => { for (const s of [1, -1]) { for (const y of [.32, .62]) k.tube([[-L * .47, h + y, s * w * .62], [-L * .2, h + y, s * w * .95], [L * .1, h + y, s * w * .96], [L * .33, h + y + .08, s * w * .52]], .007, alloy, 8, 3); for (const [x, y] of [[-.47, .62], [-.32, .85], [-.17, .96], [0, .98], [.15, .87], [.33, .52]]) k.rod([x * L, h, s * w * y], [x * L, h + .64, s * w * y], .013, alloy, 4); } };
function sloop(low) {                                  // 9 m, the commonest sailboat on the coast
  const k = new Kit(), S = [[-4.4, .95, .1, .92], [-2.8, 1.38, .42, .9], [0, 1.5, .5, .95], [2.3, 1.05, .4, 1.05], [3.8, .44, .18, 1.15], [4.5, .04, 0, 1.22]]; hull(k, S, { low, stripe: [.3, .16] });
  house(k, [[-1.4, .92, .95, 1.4], [.7, .92, .98, 1.42], [2.1, .55, 1.06, 1.18]], gel); for (const s of [1, -1]) k.box(1.35, .15, .03, glass, -.35, 1.24, s * .9); sail(k, { L: 9, w: 1.4, h: 1, mast: 11.2, low });
  k.box(.05, .42, .56, teak, -1.42, 1.2, 0).box(.75, .05, .62, seat, -1.0, 1.46, 0).box(.42, .42, .03, alloy, -.05, 1.44, 0, Math.PI / 2); pushpit(k, -4.4, .9, .93, false); k.box(2.0, .06, .8, well, -2.6, .97, 0); for (const s of [1, -1]) k.box(2.2, .24, .3, gel, -2.6, 1.05, s * .62); if (low) return k.build(); k.rod([-3.3, 1.0, 0], [-2.4, 1.3, 0], .02, teak, 5).box(.7, .07, .6, well, 1.2, 1.36, 0); for (const s of [1, -1]) k.cyl(.09, .09, .05, 8, alloy, -1.9, 1.2, s * .62); lifelines(k, 9, 1.42, .95); stern(k, -4.4, .95, .92); pulpit(k, 2.7, 4.45, .82, .98, 1.15); fender(k, -.8, .55, 1.62); return k.build();
}
function daysailer(low) {                              // 5.6 m, small and open, for an afternoon out
  const k = new Kit(); hull(k, [[-2.7, .78, .08, .56], [-1.6, 1.0, .24, .56], [0, 1.06, .28, .6], [1.5, .7, .22, .68], [2.4, .28, .1, .75], [2.8, .03, 0, .8]], { low, stripe: [.24, .12] }); house(k, [[.1, .62, .6, .92], [.9, .56, .64, .9], [1.6, .3, .7, .76]], gel, { crown: .04 }); sail(k, { L: 5.6, w: .98, h: .6, mast: 6.9, x: .06, foot: .85, low, cover: sand });
  k.box(1.9, .05, .7, well, -1.2, .66, 0).box(.05, .5, .3, teak, -2.78, .3, 0); for (const s of [1, -1]) k.box(1.9, .12, .2, teak, -1.2, .7, s * .5); for (const s of [1, -1]) fender(k, -.4 - s * .6, .4, s * 1.2, low); if (low) return k.build(); k.rod([-2.2, .7, 0], [-1.5, .95, 0], .018, teak, 5); return k.build();
}
function cruisingSloop(low) {                          // 12 m, painted, with a spray hood and a wheel
  const k = new Kit(); hull(k, [[-5.7, 1.35, .15, 1.15], [-3.6, 1.85, .6, 1.1], [0, 1.95, .7, 1.15], [3, 1.35, .55, 1.28], [5, .55, .25, 1.42], [6, .04, 0, 1.52]], { low, side: paint, band: gel, bottom: rust, top: teak });
  house(k, [[-1.6, 1.2, 1.15, 1.72], [1.2, 1.18, 1.2, 1.72], [3, .7, 1.28, 1.42]], gel); for (const s of [1, -1]) k.box(2.2, .17, .03, glass, -.1, 1.5, s * 1.165); house(k, [[-2.3, 1.15, 1.2, 2.35], [-1.7, 1.15, 1.2, 2.4], [-.8, 1.0, 1.72, 1.8]], sand, { crown: .1, draw: .85 }); k.box(.05, .92, 1.7, black, -2.31, 1.78, 0); sail(k, { L: 12, w: 1.85, h: 1.2, mast: 15.2, low, cover: sand, foot: 1.75 });
  k.box(2.6, .06, 1.0, well, -3.6, 1.18, 0).box(.9, .03, 1.5, black, -5.55, 3.12, 0); for (const s of [1, -1]) k.box(2.7, .28, .35, gel, -3.5, 1.28, s * .85); if (low) return k.build(); k.torus(.45, .02, alloy, -4.4, 1.85, 0, 0, Math.PI / 2, Math.PI * 2, 14).box(.2, .75, .25, gel, -4.25, 1.55, 0); for (const s of [1, -1]) k.cyl(.11, .11, .06, 8, alloy, -2.7, 1.46, s * .85).rod([-5.5, 1.15, s * .9], [-5.6, 3.1, s * .8], .02, alloy, 5); lifelines(k, 12, 1.9, 1.16); pushpit(k, -5.7, 1.28, 1.16); stern(k, -5.7, 1.35, 1.15); pulpit(k, 3.6, 5.95, 1.05, 1.32, 1.46, 4); fender(k, -1.5, .7, -2.06); fender(k, 1, .7, -2.02); return k.build();
}
function ketch(low) {                                  // 14 m with two masts and a long bowsprit
  const k = new Kit(); hull(k, [[-6.4, 1.2, .3, 1.45], [-4.2, 1.95, .9, 1.25], [0, 2.1, 1.1, 1.2], [3.4, 1.6, .8, 1.45], [5.6, .7, .4, 1.8], [6.6, .06, 0, 2.0]], { low, side: paint, band: gel, bottom: rust, top: teak, stripe: [.28, .14] });
  house(k, [[-2.2, 1.25, 1.2, 1.85], [1.4, 1.25, 1.24, 1.85], [2.6, .9, 1.38, 1.7]], teak, { roof: gel }); k.box(.05, .5, .62, well, -2.22, 1.55, 0); for (const s of [1, -1]) k.box(.1, .26, .5, glass, -6.4, 1.0, s * .55); k.rod([6.2, 2.0, 0], [8, 2.35, 0], .08, teak, 6); sail(k, { L: 14, w: 2, h: 1.3, mast: 14.5, x: .12, boom: .36, low, foot: 1.9, cover: rust }); k.rod([-4.6, 1.3, 0], [-4.6, 11, 0], .07, teak, low ? 4 : 7).rod([-4.6, 2.5, 0], [-7, 2.6, 0], .05, teak, 5).rod([-4.7, 2.7, 0], [-6.8, 2.72, 0], .13, rust, 6);
  if (low) return k.build(); for (const s of [1, -1]) { for (let i = 0; i < 4; i++) k.cyl(.13, .13, .05, 8, alloy, -1.6 + i * .8, 1.55, s * 1.24, Math.PI / 2); k.rod([-4.6, 10.8, 0], [-4.9, 1.35, s * 1.8], .009, alloy, 3); } k.rod([8, 2.35, 0], [1.68, 16.3, 0], .009, alloy, 3).rod([1.68, 16.4, 0], [-4.6, 11, 0], .009, alloy, 3); lifelines(k, 13, 2, 1.25); pushpit(k, -6.3, 1.15, 1.4); stern(k, -6.4, 1.2, 1.45); for (const s of [1, -1]) {
    const rim = (r) => rectangle(.5 + r, .26 + r, (u, v) => [-6.415, 1 + v, s * .55 + u]);
    skin(k, [rim(.08), rim(0)], [-1, 0, 0], teak);
  } return k.build();
}
function sedan(low) {                                  // 13 m motor yacht with a second helm on top
  const k = new Kit(); hull(k, [[-6.2, 1.95, .7, 1.15], [-3.4, 2.1, .8, 1.2], [.6, 2.1, .8, 1.45], [3.8, 1.55, .6, 1.8], [5.6, .75, .3, 2.05], [6.6, .05, 0, 2.2]], { low });
  house(k, [[-3.2, 1.7, 1.2, 3.0], [.9, 1.7, 1.45, 3.0], [2.7, 1.45, 1.65, 1.95]], gel, { crown: .02, draw: .92, aft: [2.4, 1.5, 2.08, .8, low] }); for (const s of [1, -1]) panes(k, 3.7, .72, -1.15, 2.42, s * 1.655, low, { each: 1.25 }); screen(k, [[1.18, 2.92, 1.5], [2.5, 2.12, 1.38]].map(([x, y, w]) => [[x, y, -w], [x + .06, y + .05, 0], [x, y, w]]), low); k.box(5.6, .1, 3.7, gel, -2.6, 3.08, 0);
  house(k, [[-1.6, 1.35, 3.12, 3.7], [.5, 1.3, 3.12, 3.72], [1.1, 1.1, 3.12, 3.3]], gel, { draw: .95 }); k.box(2.6, .07, 2.7, navy, -.9, 5.1, 0); if (low) return k.build();
  for (const s of [1, -1]) { k.rod([-2.1, 3.1, s * 1.3], [-2.0, 5.1, s * 1.25], .025, alloy, 5).rod([.2, 3.7, s * 1.2], [.1, 5.1, s * 1.2], .025, alloy, 5).rod([-5, 1.2, s * 1.85], [-5, 3.05, s * 1.8], .03, gel, 5).box(.8, .16, .03, glass, 3.4, 1.62, s * 1.68); fender(k, s * 1.6 - .6, .75, s * 2.22); fender(k, s * 1.6 - 3, .7, s * 2.22); } helm(k, .2, 3.12, 0); k.box(2.6, .06, 3.5, teak, -4.9, 1.27, 0).box(.9, .06, 3.4, teak, -6.6, .35, 0).box(.5, .5, 2.4, seat, -5.8, 1.5, 0); pulpit(k, .8, 6.5, 2.05, 1.62, 2.2, 7); stern(k, -6.2, 1.95, 1.15, .38); return k.build();
}
function yacht(low) {                                  // 18 m motor yacht
  const k = new Kit(); hull(k, [[-8.6, 2.2, .7, 1.4], [-4, 2.45, .8, 1.5], [1, 2.4, .8, 1.8], [5, 1.7, .6, 2.2], [7.6, .8, .3, 2.5], [9, .05, 0, 2.7]], { low, top: teak });
  house(k, [[-5.6, 1.98, 1.45, 3.45], [2.2, 1.95, 1.8, 3.5], [4.7, 1.4, 2.15, 2.4]], gel, { crown: .02, draw: .93, aft: [3.1, 1.65, 2.42, 1, low] }); for (const s of [1, -1]) panes(k, 7, .8, -1.7, 2.85, s * 1.905, low, { each: 1.4 }); screen(k, [[2.45, 3.44, 1.75], [4.4, 2.58, 1.36]].map(([x, y, w]) => [[x, y, -w], [x + .08, y + .06, 0], [x, y, w]]), low); k.box(9.8, .12, 4.4, gel, -2.6, 3.6, 0); house(k, [[-3.6, 1.55, 3.66, 4.8], [.4, 1.5, 3.66, 4.8], [1.9, 1.2, 3.66, 3.9]], glass, { roof: gel });
  k.box(3.2, .1, 3.3, gel, -5.2, 5.0, 0).rod([-3.2, 5, 0], [-3.7, 6.7, 0], .09, gel, 6).box(.5, .12, 1.5, gel, -3.6, 6.1, 0); if (low) return k.build();
  for (const s of [1, -1]) { for (const x of [-7, -5]) k.rod([x, x < -6 ? 1.45 : 3.6, s * (x < -6 ? 2.05 : 1.6)], [x, x < -6 ? 3.6 : 4.95, s * (x < -6 ? 2.0 : 1.6)], .05, gel, 6); for (let i = 0; i < 3; i++) k.box(.7, .2, .03, glass, 1.4 + i * 1.3, 1.45 + i * .1, s * (2.33 - i * .22)); for (let i = 0; i < 3; i++) fender(k, -6 + i * 2.8, .9, s * 2.56); k.tube([[-7.4, 4.3, s * 2.05], [-5, 4.3, s * 2.1], [-3.7, 4.3, s * 2.0]], .02, alloy, 6, 4); } k.box(1, .08, 3.8, teak, -9.05, .4, 0).ball(.32, gel, -3.65, 6.5, 0, 9).box(2.4, .34, 1.3, rubber, -5.9, 3.9, 0).box(.7, .5, 3, seat, -7.7, 1.75, 0); pulpit(k, 2.2, 8.9, 2.25, 1.95, 2.7, 8); stern(k, -8.6, 2.2, 1.4, .44); return k.build();
}
function tallYacht(low) {                              // 27 m with three decks
  const k = new Kit(); hull(k, [[-13, 2.9, 1.1, 1.7], [-7, 3.25, 1.3, 1.9], [1, 3.25, 1.3, 2.5], [7, 2.4, 1, 3.1], [11, 1.1, .5, 3.6], [13.4, .06, 0, 3.9]], { low, side: paint, band: gel, top: teak, stripe: [.5, .3] });
  house(k, [[-9, 2.65, 1.85, 4.3], [4, 2.55, 2.75, 4.4], [6.6, 1.9, 3.05, 3.4]], gel, { crown: .02, draw: .95, aft: [4.2, 2, 3, 1.05, low] }); for (const s of [1, -1]) panes(k, 11.4, 1, -2.8, 3.55, s * 2.6, low, { each: 1.6 }); screen(k, [[4.5, 4.29, 2.1], [6.0, 3.71, 1.7]].map(([x, y, w]) => [[x, y, -w], [x + .06, y + .05, 0], [x, y, w]]), low, 3); k.box(16.5, .14, 6, gel, -4, 4.5, 0); house(k, [[-6, 2.2, 4.57, 6.5], [1.6, 2.15, 4.57, 6.55], [3.9, 1.7, 4.57, 5.0]], gel, { crown: .02, draw: .95, aft: [3.2, 1.6, 5.5, 1.05, low] }); for (const s of [1, -1]) panes(k, 6.6, .95, -2.1, 5.7, s * 2.155, low, { each: 1.6 }); screen(k, [[1.85, 6.45, 1.95], [3.6, 5.2, 1.66]].map(([x, y, w]) => [[x, y, -w], [x + .1, y + .08, 0], [x, y, w]]), low, 3);
  k.box(10, .12, 4.9, gel, -3.4, 6.7, 0).box(3, .12, 3.4, gel, -3, 8.7, 0); for (const x of [-4.2, -1.8]) for (const s of [1, -1]) k.rod([x, 6.7, s * 1.5], [x, 8.7, s * 1.45], .09, gel, 5); k.rod([-3.4, 8.7, 0], [-4, 10.6, 0], .12, gel, 6); if (low) return k.build();
  k.box(1.6, .1, 5, teak, -13.8, .45, 0).ball(.45, gel, -2.4, 9.2, 0, 10).ball(.45, gel, -3.9, 9.9, 0, 10); for (const s of [1, -1]) { for (const [z, a, b, w] of [[5.55, -12, -6.2, 2.9], [7.75, -8.2, -4.4, 2.35]]) { k.tube([[a, z, s * w], [(a + b) / 2, z, s * w], [b, z, s * w]], .022, alloy, 6, 4); for (let i = 0; i < 5; i++) k.rod([mix(a, b, i / 4), z - .98, s * w], [mix(a, b, i / 4), z, s * w], .016, alloy, 4); } k.rod([-11.6, 1.75, s * 2.7], [-11.6, 4.45, s * 2.7], .08, gel, 6); for (let i = 0; i < 4; i++) { fender(k, -9 + i * 4, 1.2, s * 3.4); k.box(1.1, .3, .03, glass, -1 + i * 2, 1.95 + i * .16, s * (3.2 - Math.max(0, i - 1) * .27)); } } pulpit(k, 4, 13.3, 3, 2.8, 3.9, 10); stern(k, -13, 2.9, 1.7, .5); k.box(4, .6, 1.6, rubber, -9.6, 4.9, 0).box(1, .5, 4, seat, -11.8, 2.1, 0); return k.build();
}

// from a model's own middle to the middle of all that floats, swim platform and bowsprit included: what KINDS says is what lies in the water
const mid = (make, dx, name) => Object.defineProperty((low) => { ties = null; const g = make(low).translate(-dx, 0, 0); g.userData.ties = ties?.map(([x, y, z]) => [x - dx, y, z]); return g; }, 'name', { value: name });
// Every model with the numbers of boat-kinds.js: [how to build it, length, beam ...]
export const BOATS = [[dinghy, -.07], [runabout, -.09], [covered, -.13], [cruiser, -.2], [trawler, .06], [daysailer, 0], [sloop, .05], [cruisingSloop, .09], [ketch, .5], [troller, .06], [sedan, -.22], [yacht, -.27], [tallYacht, -.6]].map(([make, dx], i) => [mid(make, dx, KINDS[i][0]), ...KINDS[i].slice(1)]);
export { HULLS } from './boat-kinds.js';
