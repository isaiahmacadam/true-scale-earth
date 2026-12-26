// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Building sites: a painted hoarding or a blue fence, a gate, bare soil, huts and machines, the frame of the new building as far as it
// has come, and a tower crane where the height calls for one. Where they are and how far the work is comes from sites.json
// (pipeline/21_sites.py): any city with a list of building permits can have them. Nothing here shows a real name or sign.
// What stands high is joined into one shape for each square of the city, because cranes show from far away. Fence, soil and machines
// of one site are two shapes that are only there when you are near. Fetched after the start. 3D made with: Claude Opus 5.6.
import * as THREE from 'three';
import { Kit } from './kit.js';
import { slimming } from './slim.js';
import { shadeNear } from './small.js';
import { Bit, Parks, bounds, S, Sheet, Stand, chance, places } from './parks.js'; import { whole } from '../core/bits.js';

const FAR = 2600, PHONE = 1200, SQUARE = 700;                         // metres: from where on frames and cranes stand, the same on phones, and the side of a square whose frames are one shape
const HOARD = 2.44, FENCE = 1.85, GATE = 6;             // heights of the two kinds of fence, width of the gate
const concrete = { c: '#a9a69f', r: .9 }, raw = { c: '#8f8c86', r: .95 }, ply = { c: '#b08a55', r: .85 }, net = { c: '#d8642a', r: .8 }, pane = { c: '#7f97a3', r: .07 }, frame = { c: '#4b5054', r: .5, m: .3 }, panel = { c: '#b9bcba', r: .55 }, rail = { c: '#a9bcc4', r: .12 }, bulb = { c: '#ffe2b0', r: .5, glow: 3 }, red = { c: '#ff3a22', r: .4, glow: 2.2 }, dark = { c: '#23272a', r: .6 }, stud = { c: '#c6a26a', r: .9 }, wrap = { c: '#d9dcd6', r: .7 }, felt = { c: '#3a3d40', r: .95 }, blue = { c: '#2f62a0', r: .5, m: .2 }, digger = { c: '#d99a1c', r: .5 }, soil = { c: '#6b5138', r: 1 }, hut = { c: '#d5d8d6', r: .6 }, steel = { c: '#7d5a48', r: .8, m: .2 };
const PAINT = ['#27557d', '#e4e1d6', '#3c5f49', '#36393d', '#7c3a33', '#c9b48a'], CRANES = ['#d8a51e', '#d9dad6', '#b8382c', '#d8a51e'];
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const ringOf = (o) => Array.from({ length: o.o.length / 2 }, (_, i) => [o.o[i * 2], o.o[i * 2 + 1]]);
const within = (poly, x, y, room) => { let d = 1e9, inside = false; for (let i = 0; i < poly.length; i++) { const [ax, ay] = poly[i], [bx, by] = poly[(i + 1) % poly.length], dx = bx - ax, dy = by - ay, t = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)); d = Math.min(d, Math.hypot(x - ax - dx * t, y - ay - dy * t)); if (ay > y !== by > y && x < (bx - ax) * (y - ay) / (by - ay) + ax) inside = !inside; } return inside && d >= room; };

// How far a site is: `up` floors of the frame stand, `closed` of them have their walls, and how high one floor is
export function stage({ n, t, w = 0 }) { const high = w ? 4.05 : 2.95, up = Math.floor(clamp((t - .26) / .56) * n + .001), closed = Math.min(up, Math.floor(clamp((t - .5) / .45) * n)); return { high, up, closed, top: up ? up * high + 1.5 : 0 }; }

// The frame of a larger building and its crane. st places parts, o is one entry of sites.json
export const tall = (st, o, ground) => whole(rising(st, o, ground));
export function* rising(st, o, ground) {
  const [x, y, a, L, W] = o.b, f = st.from(x, y, a), g = stage(o), base = o.p && st.from(o.p[0], o.p[1], o.p[2]), corners = [[-1, -1], [1, -1], [1, 1], [-1, 1], [0, 0]].map(([u, v]) => ground(...f.at(u * L / 2, v * W / 2))), low = Math.min(...corners); f.z = Math.max(...corners); if (base) base.z = f.z;
  const level = (i) => i ? i * g.high + 1.5 : 0, luck = chance(x, y, 3);
  if (o.n <= 3) return house(st, o, f, low), f;
  if (g.up) for (let i = 0; i <= g.up; i++) {
    const wide = base && i <= Math.min(4, g.up) ? base : f, [l, w] = wide === f ? [L, W] : [o.p[3], o.p[4]], h = level(i), next = level(i + 1);
    st.box(wide, l, i ? .24 : .3 + f.z - low + 1, w, i > g.closed ? raw : concrete, 0, 0, i ? h : -(f.z - low + 1) / 2 + .1); if (i === g.up) break; if (i % 4 === 3) yield;
    const nextWide = base && i + 1 <= Math.min(4, g.up) ? base : f, [q, r] = nextWide === f ? [L, W] : [o.p[3], o.p[4]];
    if (i < g.closed) { st.box(nextWide, q - .3, next - h - .24, r - .3, pane, 0, 0, (h + next) / 2); continue; }
    const nu = Math.max(1, Math.round((q - 1.4) / 7.5)), nv = Math.max(1, Math.round((r - 1.4) / 7.5));
    for (let u = 0; u <= nu; u++) for (let v = 0; v <= nv; v++) if (u % nu === 0 || v % nv === 0) st.box(nextWide, .5, next - h - .2, .5, raw, (u / nu - .5) * (q - 1.4), (v / nv - .5) * (r - 1.4), (h + next) / 2);
    for (const s of [-1, 1]) st.box(nextWide, 1.1, .07, .14, bulb, s * q * .3, s * r * .36, next - .22);
  }
  // the finished walls: uprights over all floors at once, every few of them a solid panel, and balconies on homes
  const skin = (at, q, r, from, to) => { const h = to - from; if (h < 1) return; for (const [turn, len, off] of [[0, q, r], [1, r, q]]) for (const s of [-1, 1]) { const n = Math.max(2, Math.round(len / 1.9)), d = len / n; for (let k = 0; k <= n; k++) { const along = -len / 2 + k * d, out = s * (off / 2 - .1), solid = k < n && (k * 7 + turn * 3 + (s > 0 ? 2 : 0)) % 5 < (o.w ? 1 : 2); st.box(at, ...(turn ? [.12, h, .07] : [.07, h, .12]), frame, ...(turn ? [out, along] : [along, out]), from + h / 2); if (solid) st.box(at, ...(turn ? [.1, h, d] : [d, h, .1]), panel, ...(turn ? [out, along + d / 2] : [along + d / 2, out]), from + h / 2); } } };
  const step = base ? Math.min(4, g.closed) : 0; if (base) skin(base, o.p[3], o.p[4], .3, level(step)); yield; skin(f, L, W, step ? level(step) : .3, level(g.closed));
  if (!o.w) for (let i = Math.max(1, step); i < g.closed; i++) for (const s of [-1, 1]) for (const u of [-.32, .32]) { st.box(f, L * .2, .2, 1.7, concrete, u * L, s * (W / 2 + .8), level(i)); st.box(f, L * .2, 1.0, .04, rail, u * L, s * (W / 2 + 1.62), level(i) + .62); }
  yield; const top = level(g.up); if (g.up) {
    if (g.closed < o.n) { st.box(f, L * .3, top + 2.6, W * .36, raw, 0, 0, (top + 2.6) / 2); for (const i of [g.up, g.up - 1]) if (i > g.closed) for (const s of [-1, 1]) { st.box(f, L, 1.05, .05, net, 0, s * W / 2, level(i) + .62); st.box(f, .05, 1.05, W, net, s * L / 2, 0, level(i) + .62); } } else st.box(f, L * .45, 3, W * .45, concrete, 0, 0, top + 1.5);
    if (g.up < o.n) for (let i = 0; i < 6; i++) st.box(f, 2.4, .9, 1.2, i % 2 ? ply : steel, (chance(x, i, 1) - .5) * L * .8, (chance(y, i, 2) < .5 ? -1 : 1) * W * .32, top + .5);
  } else for (let i = 0; i < 14; i++) { const m = st.from(...f.at((i % 7 / 6 - .5) * (L - 2), (i < 7 ? -1 : 1) * W * .38), a); st.box(m, 1.5, .3, 1.5, raw, 0, 0, .12); if (o.t > .12) { st.box(m, .5, .9, .5, raw, 0, 0, .5); for (const e of [-.15, .15]) st.rod(m, [e, 0, .8], [e, 0, 2], .03, steel, 4); } }
  if (o.c) { yield; yield* lifting(st, o, f, g, luck); } return f;
}

// A house: the bare studs, then sheathing with holes for the windows and a roof
function house(st, o, f, low) {
  const [, , , L, W] = o.b, H = o.n * 2.85, t = o.t, turn = W > L; st.box(f, L, f.z - low + .5, W, concrete, 0, 0, (low - f.z) / 2 + .15); if (t < .22) return;
  if (t < .5) { for (let i = 0; i < o.n; i++) { const e = .4 + i * 2.85; for (const s of [-1, 1]) { for (const h of [e + .05, e + 2.55]) { st.box(f, L, .1, .12, stud, 0, s * (W / 2 - .06), h); st.box(f, .12, .1, W, stud, s * (L / 2 - .06), 0, h); } for (let u = -L / 2 + .06; u < L / 2; u += 1.2) st.box(f, .05, 2.5, .12, stud, u, s * (W / 2 - .06), e + 1.3); for (let v = -W / 2 + 1.2; v < W / 2 - .3; v += 1.2) st.box(f, .12, 2.5, .05, stud, s * (L / 2 - .06), v, e + 1.3); } st.box(f, L, .22, W, ply, 0, 0, e + 2.72); if (t < .22 + .28 * (i + 1) / o.n) break; } return; }
  st.box(f, L, H, W, t < .7 ? ply : wrap, 0, 0, .4 + H / 2); for (let i = 0; i < o.n; i++) for (const s of [-1, 1]) { const m = Math.max(2, Math.floor(L / 3.4)); for (let u = 0; u < m; u++) st.box(f, 1.3, 1.35, .06, dark, ((u + .5) / m - .5) * L, s * W / 2, .4 + i * 2.85 + 1.6); st.box(f, .06, 1.35, 1.5, dark, s * L / 2, 0, .4 + i * 2.85 + 1.6); }
  const [l, w] = turn ? [W, L] : [L, W], rise = w * .3, side = Math.hypot(w / 2 + .5, rise); for (const s of [-1, 1]) { const q = [[-l / 2 - .4, s * (w / 2 + .5), 0], [l / 2 + .4, s * (w / 2 + .5), 0], [l / 2 + .4, 0, rise], [-l / 2 - .4, 0, rise]].map(([u, v, h]) => st.p(f, ...(turn ? [v, u] : [u, v]), .4 + H + h * (side > 0 ? 1 : 0))); st.k.loft([[q[0], q[1]], [q[3], q[2]]], felt); st.k.loft([[q[3], q[2]], [q[0], q[1]]].map((r) => r.map(([X, Y, Z]) => [X, Y + .14, Z])), felt); }
  for (const s of [-1, 1]) { const q = [[s * l / 2, -w / 2, 0], [s * l / 2, w / 2, 0], [s * l / 2, 0, rise * .94]].map(([u, v, h]) => st.p(f, ...(turn ? [v, u] : [u, v]), .4 + H + h)); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([...q[0], ...q[1], ...q[2], ...q[0], ...q[2], ...q[1]], 3)); g.computeVertexNormals(); st.k.add(g, ply); }
}

// A tower crane: beside the frame where the lot has room for it, or up through a corner of the floors
export const crane = (...a) => whole(lifting(...a));
function* lifting(st, o, f, g, luck) {
  const [, , a, L, W] = o.b, poly = ringOf(o), at = [[L / 2 + 2.4, 0], [-L / 2 - 2.4, 0], [0, W / 2 + 2.4], [0, -W / 2 - 2.4]].find(([u, v]) => within(poly, ...f.at(u, v), 1.7)) || [L / 2 - 4, W / 2 - 4], c = { c: CRANES[Math.floor(luck * CRANES.length)], r: .5, m: .1 };
  const [x, y] = f.at(...at), H = Math.max(28, Math.min(g.up + 4, o.n + 1) * g.high + 13), far = Math.max(...poly.map(([X, Y]) => Math.hypot(X - x, Y - y))), J = clamp(far + 6, 32, 58), m = st.from(x, y, a); m.z = f.z;
  const s = .85, up = (k, u, v, h, w, e, z) => st.rod(k, [u, v, h], [w, e, z], .065, c, 3); st.box(m, 4.6, 1.2, 4.6, concrete, 0, 0, .3);
  for (const u of [-s, s]) for (const v of [-s, s]) st.box(m, .17, H, .17, c, u, v, H / 2 + .5);
  const n = Math.round(H / 2.6), d = H / n; for (let i = 0; i < n; i++) { const p = .5 + i * d, q = p + d, k = i % 2 ? 1 : -1; up(m, -s * k, -s, p, s * k, -s, q); up(m, s * k, s, p, -s * k, s, q); up(m, -s, s * k, p, -s, -s * k, q); up(m, s, -s * k, p, s, s * k, q); if (i % 8 === 7) yield; }
  // the arm turns with the wind when nobody works, each a little differently
  const j = st.from(x, y, luck * 6.2832); j.z = f.z; const z = H + 1.4; st.box(j, 2.2, 1.3, 2.2, c, 0, 0, H + .8); st.box(j, 1.5, 1.9, 1.3, { c: '#c9d2d4', r: .12 }, 1.3, 1.6, z + .2);
  for (const v of [-.7, .7]) st.box(j, J + 1, .16, .16, c, J / 2, v, z); st.box(j, J - 2, .16, .16, c, J / 2 - 1, 0, z + 1.35);
  const k = Math.round(J / 2.4), w = J / k; for (let i = 0; i < k; i++) { const u = i * w; for (const v of [-.7, .7]) up(j, u, v, z, Math.min(J - 2, u + w / 2), 0, z + 1.35); up(j, Math.min(J - 2, u + w / 2), 0, z + 1.35, u + w, i % 2 ? .7 : -.7, z); if (i % 8 === 7) yield; }
  const B = J * .3; for (const v of [-.6, .6]) st.box(j, B, .2, .2, c, -B / 2, v, z); st.box(j, B, .06, 1.3, frame, -B / 2, 0, z + .12); for (let i = 0; i < 3; i++) st.box(j, .8, 2.6, 1.7, raw, -B + .7 + i, 0, z - .5);
  st.box(j, .3, 6, .3, c, 0, 0, z + 3); for (const [u, h] of [[J * .62, 1.4], [J * .3, 1.4], [-B + 1, .2]]) st.rod(j, [0, 0, z + 5.9], [u, 0, z + h], .06, frame, 3);
  // the red lamps for aircraft: at the end of the arm on a beam across its two edges, behind on the deck, and on top. Each on a short post
  st.box(j, .16, .16, 1.56, c, J + .42, 0, z); for (const v of [-.7, .7]) st.rod(j, [J - 1, 0, z + 1.35], [J + .42, v, z], .065, c, 3);
  for (const [u, h, l] of [[J + .42, z + .05, .4], [-B + .15, z + .1, .7], [0, z + 5.95, .3]]) { st.rod(j, [u, 0, h], [u, 0, h + l], .05, frame, 5); st.box(j, .3, .07, .3, frame, u, 0, h + l); st.k.cyl(.16, .1, .34, 8, red, ...st.p(j, u, 0, h + l + .2)); }
  for (const v of [-1, 1]) { st.box(j, .35, .8, 1.3, bulb, 0, v * 1.75, z - 2.2); st.rod(j, [0, v * .9, z - .7], [0, v * 1.75, z - 1.9], .06, frame, 4); }     // the big lamps under the arm, each on its bracket
  // for a bird: along the top of the arm, along the arm at the back, and the very top of the mast
  const e = (u, h) => [...j.at(u, 0), f.z + h]; st.lines?.push([e(1.5, z + 1.44), e(J - 2.2, z + 1.44)], [e(-1.5, z + .15), e(-B + .7, z + .15)], [e(0, z + 6.62), e(.01, z + 6.62)], [e(J + .42, z + .82), e(J + .43, z + .82)]);
  const u = J * (.35 + .5 * chance(x, y, 5)), hook = Math.max(g.top + 6, H * .55); st.box(j, 1.6, .3, 1.5, frame, u, 0, z - .25); for (const v of [-.22, .22]) st.rod(j, [u, v, z - .3], [u, v, hook], .035, dark, 3); st.box(j, .5, .8, .6, c, u, 0, hook - .3);
}

const THINGS = {
  hut(st, f) { st.box(f, 6, 2.6, 2.4, hut, 0, 0, 1.45); st.box(f, .04, 2, .9, frame, 3, .4, 1.2); for (const u of [-1.6, .6]) st.box(f, 1.2, .9, .04, dark, u, 1.21, 1.75); st.box(f, 6.1, .1, 2.5, frame, 0, 0, 2.8); st.box(f, .5, .12, .16, bulb, 2.6, 1.27, 2.5); st.block(f, 0, 0, 6, 2.4, 2.8); },
  toilet(st, f) { st.box(f, 1.1, 2.15, 1.1, { c: '#2c6e9b', r: .5 }, 0, 0, 1.1); st.box(f, 1.18, .14, 1.18, hut, 0, 0, 2.22); st.box(f, .03, 1.8, .7, { c: '#3b86b5', r: .5 }, .56, 0, 1.05); st.block(f, 0, 0, 1.1, 1.1, 2.2); },
  skip(st, f) { const c = { c: '#3f6d4e', r: .7 }; st.box(f, 5.2, .12, 2.2, c, 0, 0, .3); for (const s of [-1, 1]) { st.box(f, 5.2, 1.5, .08, c, 0, s * 1.1, 1); st.box(f, .08, 1.5, 2.2, c, s * 2.6, 0, 1); for (const u of [-1.6, 0, 1.6]) st.box(f, .12, 1.4, .1, c, u, s * 1.18, 1); } st.box(f, 4.8, .5, 1.9, ply, 0, 0, 1.1); st.block(f, 0, 0, 5.2, 2.3, 1.8); },
  timber(st, f) { for (let i = 0; i < 3; i++) st.box(f, 3.6, .35, 1.1, i === 1 ? ply : stud, (i - 1) * .1, 0, .3 + i * .42); st.block(f, 0, 0, 3.7, 1.2, 1.4); },
  bars(st, f) { for (let i = 0; i < 9; i++) st.rod(f, [-3, (i % 5) * .22 - .45, .2 + (i > 4) * .14], [3, (i % 5) * .22 - .42, .2 + (i > 4) * .14], .05, steel, 4); for (const u of [-1.8, 1.8]) st.box(f, .15, .14, 1.3, stud, u, 0, .08); },
  heap(st, f) { st.k.cyl(2.3, .5, 1.6, 9, soil, ...st.p(f, 0, 0, .7)); st.k.cyl(1.5, .3, 1.0, 8, soil, ...st.p(f, 1.7, .9, .4)); st.block(f, 0, 0, 2.8, 2.8, 1.3); },
  digger(st, f) { for (const v of [-1, 1]) st.box(f, 3.6, .8, .55, dark, 0, v, .42); st.box(f, 2.8, .25, 2.2, frame, 0, 0, .9); st.box(f, 2.6, 1.0, 2.3, digger, -.5, 0, 1.55); st.box(f, 1.3, 1.5, 1.0, { c: '#32414a', r: .1 }, .45, .62, 1.85); st.box(f, 1.35, .08, 1.05, digger, .45, .62, 2.64); st.box(f, 3.6, .42, .38, digger, 2.1, -.35, 2.75, .62); st.box(f, 2.9, .34, .32, digger, 4.2, -.35, 2.75, -.95); st.box(f, .95, .8, 1.1, frame, 4.9, -.35, 1.15, .3); st.block(f, 0, 0, 3.6, 2.6, 2.4); },
};

// Everything that is only there when you are near: soil, fence, gate, boards, huts and machines
export const yard = (o, ground) => whole(yarding(o, ground));
export function* yarding(o, ground) {
  const poly = ringOf(o), x = o.b[0], y = o.b[1], z = ground(x, y), kit = new Kit(), st = new Stand(kit, ground, [x, y, z]), sheet = new Sheet(ground, x, y, z), big = o.n > 3, luck = chance(x, y), high = big ? HOARD : FENCE;
  sheet.lay({ x, y, a: 0 }, poly.map(([u, v]) => [u - x, v - y]), o.t < .9 ? [.17, .125, .082] : [.2, .19, .17], S.sand, { L: 1, W: 1, up: .04 });
  const c = { c: PAINT[Math.floor(luck * 997) % PAINT.length], r: .6 }, pale = { c: new THREE.Color(c.c).lerp(new THREE.Color('#f2efe6'), .28).getStyle(), r: .6 }, white = { c: '#ecebe4', r: .5 };
  let nth = 0; for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]), way = Math.atan2(b[1] - a[1], b[0] - a[0]), q = (s) => [a[0] + (b[0] - a[0]) * s / L, a[1] + (b[1] - a[1]) * s / L]; if (L < .3) continue; yield;
    const g = o.g && Math.hypot(...[0, 1].map((k) => (a[k] + b[k]) / 2 - o.g[k])) < .1 ? Math.min(GATE, L * .6) / 2 : 0;
    for (const [s, e] of g ? [[0, L / 2 - g], [L / 2 + g, L]] : [[0, L]]) {
      const n = Math.max(1, Math.round((e - s) / (big ? 3.66 : 3))), d = (e - s) / n;
      for (let k = 0; k < n; k++) {
        const f = st.from(...q(s + (k + .5) * d), way), slope = Math.atan2(ground(...q(s + (k + 1) * d)) - ground(...q(s + k * d)), d);
        if (big) { st.box(f, d + .01, HOARD, .05, nth++ % 4 === 3 ? pale : c, 0, 0, HOARD / 2, slope); st.box(f, d + .01, .16, .07, white, 0, 0, HOARD - .06, slope); st.box(f, d + .01, .2, .07, frame, 0, 0, .1, slope); st.box(f, .09, HOARD, .09, stud, -d / 2, .07, HOARD / 2); } else { sheet.wall(q(s + k * d), q(s + (k + 1) * d), FENCE, [.025, .12, .30], S.chain, .06); for (const h of [.12, FENCE]) st.box(f, d, .035, .035, blue, 0, 0, h, slope); st.box(f, .05, FENCE, .05, blue, -d / 2, 0, FENCE / 2); st.box(f, .24, .14, .7, concrete, -d / 2, 0, .07); }
      }
      st.solid.push(...q(s), ...q(e), Math.max(ground(...q(s)), ground(...q(e))) + high);
    }
    if (!g) continue;
    // the gate: two leaves of wire in a frame, closed, and beside it the boards that every site has, without a word on them
    sheet.wall(q(L / 2 - g), q(L / 2 + g), FENCE + .25, [.3, .31, .32], S.chain, .08); const f = st.from(...q(L / 2), way), h = FENCE + .3; for (const u of [-g, -.04, .04, g]) st.box(f, .07, h, .07, frame, u, 0, h / 2); for (const e of [.1, 1.1, h]) st.box(f, g * 2, .05, .05, frame, 0, 0, e); st.solid.push(...q(L / 2 - g), ...q(L / 2 + g), f.z + h);
    const s = L / 2 - g - 1.6; if (big && s > 1.2) { const m = st.from(...q(s), way); st.box(m, 1.2, .9, .05, { c: '#e2b81f', r: .5 }, 0, -.06, 1.5); st.box(m, 1.2, .16, .055, dark, 0, -.062, 1.86); for (let k = 0; k < 3; k++) st.box(m, .8 - k * .15, .05, .055, dark, 0, -.062, 1.6 - k * .16); if (s > 5) { const w = st.from(...q(s - 3.6), way); st.box(w, 2.6, 1.7, .05, white, 0, -.07, 1.45); st.box(w, 1.1, 1.1, .055, { c: '#8fa3ad', r: .6 }, -.6, -.072, 1.5); for (let k = 0; k < 4; k++) st.box(w, .9, .05, .055, frame, .65, -.072, 1.9 - k * .22); } }
  }
  // things lie where the new building leaves room
  const [bx, by, a, L, W] = o.p || o.b, r = W / 2 + .3, m = Math.max(1, Math.ceil(L / W)), taken = []; for (let k = 0; k < m; k++) { const u = m > 1 ? (k / (m - 1) - .5) * (L - W) : 0; taken.push(bx + Math.cos(a) * u, by + Math.sin(a) * u, r); }
  if (o.g) taken.push(o.g[0], o.g[1], 3.5); const early = o.t < .3, free = early && big ? [] : taken, want = big ? [...early ? [['digger', 4], ['heap', 2.6], ['digger', 4], ['heap', 2.6]] : [], ['hut', 3.4], ['skip', 3], ['toilet', 1], ['bars', 3.1], ['timber', 2], ['toilet', 1], ['hut', 3.4]] : [['toilet', 1], ['timber', 2], ...early ? [['heap', 2.6]] : [], ['skip', 3]];
  if (o.t < .95) for (const g of places(poly, want, early && big ? [bx, by, Math.min(L, W) * .3] : free)) { yield; THINGS[g.name](st, st.from(g.x, g.y, a + (chance(g.x, g.y, 2) < .5 ? 0 : Math.PI / 2))); }
  const g = stage(o); if (g.up || !big) { const f = st.from(x, y, o.b[2]); st.block(f, 0, 0, o.b[3], o.b[4], big ? g.top : o.t < .5 ? 3 : o.n * 2.85 + 1); }
  yield; const flat = sheet.build(); yield; return { x, y, z, sheet: flat, kit: yield* kit.building(), solid: st.solid };
}

export class Sites extends Parks {
  take(d) {
    this.list = d.sites.map((o) => ({ o, ...bounds(o), made: null, placing: yarding })); const cells = new Map();
    for (const o of d.sites) { const k = `${Math.floor(o.b[0] / SQUARE)},${Math.floor(o.b[1] / SQUARE)}`; if (!cells.has(k)) cells.set(k, []); cells.get(k).push(o); }
    this.cells = [...cells.values()].map((own) => ({ own, x: own.reduce((s, o) => s + o.b[0], 0) / own.length, y: own.reduce((s, o) => s + o.b[1], 0) / own.length })); return this;
  }
  update(x, y, up = 0, reach = 1) {
    const far = this.low ? PHONE : FAR * Math.min(1, reach);
    if (this.rising) { const c = this.risen; if (Math.hypot(c.x - x, c.y - y) > far + 250) { this.rising.work.return(); this.rising = null; } else if (this.rising.go(this.rush)) this.rising = null; }
    if (!this.rising) for (const c of this.cells) { const d = Math.hypot(c.x - x, c.y - y); if (!c.made && d < far) { const job = new Bit(this.raise(c)); if (!job.go(this.rush)) { this.rising = job; this.risen = c; } if (!this.rush) break; } else if (c.made && d > far + 250) { this.scene.remove(c.made); c.made.geometry.dispose(); c.made = null; } }
    super.update(x, y, up, reach);
  }
  // frame and crane of each larger site as a model of its own, for world/skin.js: { name: { at: [x, y, radius], build(site) } }
  models() { return Object.fromEntries(this.list.flatMap(({ o }, i) => o.n > 3 ? [[`site ${i}`, { at: [o.b[0], o.b[1], o.c ? 60 : Math.hypot(o.b[3], o.b[4]) / 2 + 3], build: (s) => { const st = new Stand(s.kit, this.ground, [0, 0, 0]); st.lines = s.lines = []; tall(st, o, this.ground); } }]] : [])); }
  *raise(c) {
    const z = this.ground(c.x, c.y), kit = new Kit(), st = new Stand(kit, this.ground, [c.x, c.y, z]); for (const o of c.own) { yield* rising(st, o, this.ground); yield; }
    const all = yield* kit.building(); yield; yield* slimming(all); yield; const m = c.made = shadeNear(new THREE.Mesh(all, this.solid)); m.position.set(c.x, z, -c.y); m.updateMatrixWorld(); m.matrixAutoUpdate = false; m.receiveShadow = true; m.castShadow = !this.low; this.scene.add(m);
  }
}
