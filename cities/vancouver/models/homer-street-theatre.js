// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The theatre at 777 Homer Street (1995), across from the library: a wall of rosy granite whose top steps down like a stair, behind it the
// end of a barrel roof in dark metal shingles, a tall cone of glass over the doors and a round glass canopy.
// Measured in the 2016 federal laser scan: outline, front wall 46.1 m, barrel roof 51.2 m, stage house 58.4 m with an open arch of slats up to
// 61.4 m over its roof, tip of the cone 49 m, round canopy 29.5 m, long canopy 29.4 to 30.8 m.
// Photo on Wikimedia Commons, looked at 2026-12-24: "Ctrperformingarts-van.jpg", Arnold C, 2006: granite in courses, slots below the edge, stepped
// top with the shingles behind it, rings of the cone, round canopy, piers and doors.
// Guessed: the arch with two posters, white light along the steps, the cross, lobby, floors behind the glass, lane side, width of the slats. The posters are invented. 3D made with: Claude Opus 5.6
import { FINISH } from '../../../src/world/site.js';
import { Front, frame, near, pick, rnd } from '../../../src/world/front.js';
import { room } from '../../../src/world/lobby.js';
import { letters, textWidth } from '../../../src/world/oldfront.js';

// s runs along Homer Street to the north-east, t away from it to the north-west, as at the hotel next door
const O = [312, -512], K = Math.SQRT1_2, pt = (s, t, z) => { const p = [O[0] + (s - t) * K, O[1] + (s + t) * K]; if (z !== undefined) p.push(z); return p; }, box = (s0, t0, s1, t1) => [pt(s0, t0), pt(s1, t0), pt(s1, t1), pt(s0, t1)], wall = (a, b) => frame(pt(...a), pt(...b));
const W = -2.7, E = 58.2, S = -17.5, N = 15.9, L = 11.3, R = 38.5, EDGE = 46.1, BAND = 31.4, SKIN = -.5, CONE = 5.2, TIP = 49;
export const at = { x: 332, y: -493, radius: 42 };
const arc = (s) => 51.22 - 22.9 + Math.sqrt(22.9 ** 2 - (s - 25.5) ** 2);      // the barrel roof

// the top of the granite wall below the shingles: ten high steps, a drop, then low steps that flatten out. [from, to, height]
const STEPS = [...Array.from({ length: 10 }, (_, i) => [L + i * 1.18, L + (i + 1) * 1.18, 44.5 - i * .74]), ...Array.from({ length: 14 }, (_, i) => [23.1 + i * 1.1, 23.1 + (i + 1) * 1.1, 34.7 - 3.2 * (1 - (1 - i / 14) ** 1.6)])], stair = (s) => (STEPS.find(([, b]) => s < b) || STEPS.at(-1))[2];
const wash = (x, y, z) => { const s = ((x - O[0]) + (y - O[1])) * K, up = Math.max(0, z - stair(s)), side = Math.max(0, R - s); return Math.round(6 * Math.min(1, Math.exp(-up / 1.1) + .5 * Math.exp(-side / .7))) / 5 + .02; };

const granite = { c: '#8f7668', r: .78, finish: FINISH.courses }, plain = { c: '#887063', r: .85 }, inner = { c: '#8b7265', r: .85 }, lit = { c: '#c4b8b0', r: .8, glow: .9 }, cast = { c: '#a08c7d', r: .92, finish: FINISH.concrete }, roof = { c: '#a19c93', r: .95 }, zinc = { c: '#5c6165', r: .5, m: .4 }, dark = { c: '#24282b', r: .5, m: .3 }, slot = { c: '#2b2624', r: .9 }, steel = { c: '#c3c8ca', r: .3, m: .5 }, slat = { c: '#8d8578', r: .7 };
const scales = ['#54575a', '#5a5d60', '#4f5255', '#5f6264'].map((c) => ({ c, r: .5, m: .35, glow: wash })), seam = { c: '#84888b', r: .35, m: .5, glow: wash }, clear = { c: '#a9c4c8' }, pale = { c: '#b7cdd0', thin: true }, white = { c: '#e4e0d4', r: .7, glow: .14 }, warm = { c: '#d9a662', r: .8, glow: .4 }, carpet = { c: '#7d2f2b', r: .95, glow: .08 }, bulb = { c: '#fff0cf', r: .4, glow: 1.2 }, panes = [{ c: '#a07c4c', r: .12, m: .1, glow: .6 }, { c: '#2c3437', r: .1, m: .4 }, { c: '#343d40', r: .1, m: .4 }, { c: '#262e31', r: .1, m: .4 }], strip = [{ c: '#a08a5c', r: .12, m: .1, glow: .5 }, { c: '#40565a', r: .1, m: .4 }, { c: '#4a6165', r: .1, m: .4 }];

export function build(s) {
  const F = new Front(s).glass(clear, pale), h = wall([0, S], [E, S]); granites(s, F, h); shingles(s, F, h); entrance(s, F, h); arcade(s, F, h); arch(s, F, h); corner(s, F); body(s, F); F.done();
}

// a strip of wall below the edge with a row of small slots
function slots(F, f, u0, u1, z0, z1, { pitch = .85, w = .2, h = .42, at = .55, st = granite, skip = null, edge = 0 } = {}) {
  const n = Math.floor((u1 - u0) / pitch), e = (u1 - u0) / n, y = z1 - at - h; for (let i = 0; i < n; i++) { const a = u0 + i * e, m = a + e / 2; if (skip && skip(m)) F.rect(f, a, z0, a + e, z1, edge, st); else F.hole(f, a, z0, a + e, z1, [m - w / 2, y, m + w / 2, y + h], .2, { wall: st, side: inner, pane: slot }); }
}

function granites(s, F, h) {
  // beside the cone: the wall is open where the glass stands in front of it
  const half = (z) => 1.72 * (TIP - z) / (TIP - 30.2), z0 = 30.2, z1 = 44.6, a = half(z0), b = half(z1), c = half(EDGE);
  F.quad(h(0, z0), h(CONE - a, z0), h(CONE - b, z1), h(0, z1), granite).quad(h(CONE + a, z0), h(L, z0), h(L, z1), h(CONE + b, z1), granite); slots(F, h, 0, CONE - b, z1, EDGE); slots(F, h, CONE + b, L, z1, EDGE); F.quad(h(CONE - b, z1), h(CONE - c, EDGE), h(CONE - c, EDGE, -.3), h(CONE - b, z1, -.3), inner);
  for (const e of [-1, 1]) { const p = h(CONE + e * a, z0), q = h(CONE + e * b, z1), r = h(CONE + e * b, z1, -.4), t = h(CONE + e * a, z0, -.4); e < 0 ? F.quad(p, t, r, q, inner) : F.quad(t, p, q, r, inner); }
  // the steps, each with its upper side and the face towards the next one
  let top = EDGE; for (const [u0, u1, z] of STEPS) { F.rect(h, u0, BAND, u1, z, 0, granite).quad(h(u0, z), h(u1, z), h(u1, z, SKIN), h(u0, z, SKIN), lit).quad(h(u0, z), h(u0, z, SKIN), h(u0, top, SKIN), h(u0, top), lit); top = z; }
  F.quad(h(R, top, SKIN), h(R, top), h(R, EDGE), h(R, EDGE, SKIN), lit);
}

// the end of the barrel: diamonds of dark metal with fine seams, cut off along the curve of the roof
function shingles(s, F, h) {
  const n = 24, edge = Array.from({ length: n + 1 }, (_, i) => { const u = R - i * (R - L) / n; return [u, arc(u)]; }), region = [[L, BAND - .4], [R, BAND - .4], ...edge], A = 1.18, B = .95;
  const cut = (poly) => { let p = poly; for (let i = 0; i < region.length && p.length; i++) { const a = region[i], b = region[(i + 1) % region.length], side = (q) => (b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0]), out = []; p.forEach((q, k) => { const r = p[(k + 1) % p.length], x = side(q), y = side(r); if (x >= 0) out.push(q); if (x >= 0 !== y >= 0) out.push([0, 1].map((j) => q[j] + (r[j] - q[j]) * x / (x - y))); }); p = out; } return p; };
  const put = (poly, d, st) => { const p = cut(poly); for (let i = 1; i < p.length - 1; i++) F.tri(h(...p[0], d), h(...p[i], d), h(...p[i + 1], d), st); };
  for (let j = 0; j < 46; j++) for (let i = -1; i < 25; i++) { const u = L + (i + (j % 2) / 2) * A, z = BAND - .5 + j * B / 2; if (z + B / 2 < stair(u + A) - 1.6 && z + B / 2 < stair(u - A) - 1.6) continue; put([[u, z - B / 2], [u + A / 2, z], [u, z + B / 2], [u - A / 2, z]], SKIN, scales[Math.floor(rnd(i, j, 3) * 4)]); }
  const k = B / A, w = .028; for (let c = -20; c < 48; c++) for (const e of [1, -1]) { const u = L + c * A, z = BAND - .5 - B / 2, l = 24; put(e > 0 ? [[u - w, z], [u + w, z], [u + w + l, z + l * k], [u - w + l, z + l * k]] : [[u - w, z], [u + w, z], [u + w - l, z + l * k], [u - w - l, z + l * k]], SKIN + .06, seam); }
  // the roof itself, with a light rim
  for (let i = 0; i < n; i++) { const a = edge[i + 1], b = edge[i], p = (q, t, up = 0) => pt(q[0], t, q[1] + up), top = [p(a, S + .35, .12), p(b, S + .35, .12), p(b, N, .12), p(a, N, .12)]; if (Math.abs(a[1] - b[1]) < .1 * Math.abs(a[0] - b[0])) F.stand(top); F.quad(...top, zinc).quad(p(a, S + .35, -.12), p(b, S + .35, -.12), p(b, S + .35, .12), p(a, S + .35, .12), steel).quad(p(b, S + .35, -.12), p(a, S + .35, -.12), p(a, S + .55, -.12), p(b, S + .55, -.12), steel); }
  const o = [[39.82, arc(39.82)], [R, arc(R)]]; F.quad(pt(o[1][0], S + .35, o[1][1] + .12), pt(o[0][0], S + .35, o[0][1] + .12), pt(o[0][0], N, o[0][1] + .12), pt(o[1][0], N, o[1][1] + .12), zinc);
}

function entrance(s, F, h) {
  const g = (u, d = .6) => s.height(h(u, 0, d).slice(0, 2)), z = Math.max(g(3), g(7.5)), foot = g(.5) - 1, HEAD = 29.1, top = 30.2;
  // openings in the foot of the wall: a lit poster on both sides, the doors between them
  const holes = [[1, 2.15], [2.7, 7.7], [9.5, 10.8]]; let u = 0; holes.forEach(([a, b], i) => { const mid = i === 1, y = mid ? z : g((a + b) / 2) + .1, next = i < 2 ? (b + holes[i + 1][0]) / 2 : 14.4, deep = mid ? 1.2 : .5; F.hole(h, u, foot, next, i < 2 ? top : 30.2, [a, y, b, HEAD], deep, { wall: granite, side: inner, pane: mid ? null : panes[1] }); u = next; if (!mid) poster(F, h, a + .14, y + .5, b - .14, y + 2.3, -.42, i); });
  F.rect(h, L, top, 14.4, BAND, 0, granite); room(F, s, h, 2.7, 7.7, z, HEAD, { d: -1.2, deep: 3.4, doors: [2.9, 5.2], id: 7, land: (x, y) => s.height([x, y]) });
  // inside, seen through the cone: floors with white edges, one above the other
  const q = (u, y, d) => h(u, y, d), a = 2.4, b = 8, D = -3.6; F.rect(h, a, top, b, 45.6, D, warm).quad(q(a, top, -.35), q(a, top, D), q(a, 45.6, D), q(a, 45.6, -.35), warm).quad(q(b, top, D), q(b, top, -.35), q(b, 45.6, -.35), q(b, 45.6, D), warm).quad(q(a, top, -.35), q(b, top, -.35), q(b, top, D), q(a, top, D), carpet);
  for (const y of [33.9, 37.6, 41.3]) F.block(h, a, y, b, y + .9, -1.9, -1.8, white, { ends: false, back: false }).quad(q(a, y, D), q(b, y, D), q(b, y, -1.8), q(a, y, -1.8), white);
  // the cone: twelve sides, eight rings, a metal tip. Its foot stands clear of the wall, its tip above the edge of it
  const n = 12, ring = (y) => { const f = (TIP - y) / (TIP - 30.2), r = 1.72 * f; return Array.from({ length: n + 1 }, (_, i) => h(CONE + Math.cos(i / n * 2 * Math.PI) * r, y, .55 * f + Math.sin(i / n * 2 * Math.PI) * r)); }, zs = Array.from({ length: 9 }, (_, i) => 29.6 + i * 2.2), rings = zs.map(ring);
  for (let i = 0; i < n; i++) { const p = rings[0][i], q = rings[0][i + 1], r = rings[8][i + 1], t = rings[8][i]; F.quad(q, p, t, r, pale); s.rod(rings[0][i], rings[8][i], .035, steel, 4); } for (const [k, r] of rings.entries()) for (let i = 0; i < n; i++) s.rod(r[i], r[i + 1], k ? .045 : .09, steel, 5);
  const tip = rings[8]; for (let i = 0; i < n; i++) F.tri(tip[i + 1], tip[i], h(CONE, TIP, 0), steel); s.rod(h(CONE, TIP - .4, 0), h(CONE, TIP + .8, 0), .03, steel, 5);
  // the round canopy: a flat glass ring on beams that taper down to a hub over the doors, held by thin cables
  const m = 22, rim = 4.2, c0 = .5, turn = (r) => Math.asin(Math.min(1, (c0 - .06) / r)), on = (r, i, y) => { const t = turn(r), w = -t + (Math.PI + 2 * t) * i / m; return h(CONE + Math.cos(w) * r, y, c0 + Math.sin(w) * r); }, glow = [];
  for (let i = 0; i < m; i++) { F.quad(on(1.7, i + 1, 29.62), on(1.7, i, 29.62), on(rim, i, 29.56), on(rim, i + 1, 29.56), clear); s.rod(on(rim, i, 29.55), on(rim, i + 1, 29.55), .1, steel, 7); s.rod(on(1.7, i, 28.9), on(1.7, i + 1, 28.9), .07, steel, 6); F.quad(on(1.7, i, 28.9), on(1.7, i + 1, 28.9), on(1.7, i + 1, 29.62), on(1.7, i, 29.62), zinc); }
  for (let i = 0; i <= m; i += 2) { const p = on(1.7, i, 28.95), q = on(rim, i, 29.45), r = on(1.7, i, 29.55); s.rod(p, q, .05, steel, 5); s.rod(r, on(rim, i, 29.55), .035, steel, 4); if (i % 4 === 2) s.rod(on(rim, i, 29.62), h(CONE + (i < m / 2 ? .8 : -.8), 36.5, .9), .018, steel, 4); for (const t of [.35, .7]) { const b = p.map((v, k) => v + (q[k] - v) * t); s.kit.ball(.055, bulb, b[0], b[2] - .07, -b[1], 6); glow.push(b); } } s.sparks(glow, { c: '#ffe3b0', size: .6, power: .7 }); s.lamp(...h(CONE, 0, 2.4).slice(0, 2), z, 3, { reach: 10, power: 1, glow: false });
  // the plain cross high on the wall
  const x = 1.95, y = 42.1, cross = { c: '#f2f6f8', r: .4, glow: 1.1 }; F.block(h, x - .13, y, x + .13, y + 1.95, .08, .2, cross, { back: false }).block(h, x - .62, y + 1.2, x - .13, y + 1.46, .08, .2, cross, { back: false }).block(h, x + .13, y + 1.2, x + .62, y + 1.46, .08, .2, cross, { back: false });
}

// an invented poster: a coloured sheet with a moon, a figure or waves
function poster(F, h, u0, z0, u1, z1, d, id, frameOf = steel) {
  const sheet = ['#e8c25a', '#2d5f7a', '#b5492f', '#3e6b52'][id % 4], ink = ['#7a2b22', '#f0d9a0', '#f4e6c8', '#f2c14e'][id % 4], g = { c: sheet, r: .6, glow: .34 }, k = { c: ink, r: .6, glow: .34 }, w = u1 - u0, l = z1 - z0, m = (u0 + u1) / 2;
  F.block(h, u0 - .08, z0 - .08, u1 + .08, z1 + .08, d - .06, d, frameOf, { back: false }).rect(h, u0, z0, u1, z1, d + .06, g); const disc = (x, y, r, st, e) => { for (let i = 0; i < 12; i++) F.tri(h(x, y, e), h(x + Math.cos(i / 6 * Math.PI) * r, y + Math.sin(i / 6 * Math.PI) * r, e), h(x + Math.cos((i + 1) / 6 * Math.PI) * r, y + Math.sin((i + 1) / 6 * Math.PI) * r, e), st); };
  if (id % 2) { disc(m, z0 + l * .66, w * .27, k, d + .12); for (let i = 0; i < 3; i++) F.quad(h(u0, z0 + l * (.08 + i * .1), d + .12), h(u1, z0 + l * (.14 + i * .1), d + .12), h(u1, z0 + l * (.18 + i * .1), d + .12), h(u0, z0 + l * (.12 + i * .1), d + .12), k); }
  else { disc(m, z0 + l * .7, w * .13, k, d + .12); F.tri(h(m - w * .3, z0 + l * .16, d + .12), h(m + w * .3, z0 + l * .16, d + .12), h(m, z0 + l * .68, d + .12), k); F.rect(h, u0 + w * .14, z0 + l * .05, u1 - w * .14, z0 + l * .1, d + .12, k); }
}

// the row of piers with dark glass between them, under a long glass canopy that climbs with the street
function arcade(s, F, h) {
  const u0 = 14.4, n = 16, e = (E - 1.2 - u0) / n, glow = [], can = (u) => 29.45 + (u - 14) * .032;
  for (let i = 0; i < n; i++) {
    const a = u0 + i * e, b = a + 1.45, c = a + e, y = Math.max(...[a, b].map((u) => s.height(h(u, 0, .5).slice(0, 2)))) + .04, top = can(a) - .3, door = i % 5 === 1; F.hole(h, a, y - 1.6, i === n - 1 ? E : c, BAND, [a, y, b, top], .9, { wall: granite, side: inner, pane: pick(panes, .45, i, 9) });
    if (door) { for (const u of [a + .04, (a + b) / 2, b - .04]) F.bar(h, u - .04, y, u + .04, y + 2.25, -.9, -.82, steel); F.bar(h, a, y + 2.2, b, y + 2.3, -.9, -.82, steel); for (const o of [-.12, .12]) s.rod(h((a + b) / 2 + o, y + .9, -.76), h((a + b) / 2 + o, y + 1.4, -.76), .02, steel, 5); } else { F.block(h, a, y, b, y + .5, -.9, -.8, dark, { back: false }); F.bar(h, a, y + 1.9, b, y + 1.98, -.9, -.83, dark); if (i % 5 === 3) poster(F, h, a + .25, y + .75, b - .25, y + 1.8, -.76, i); }
  }
  const D = 2.1, a = 14, b = E - 1, k = 32, q = (i, d, up = 0) => { const u = a + (b - a) * i / k; return h(u, can(u) + up, d); }; F.quad(q(0, .04, .1), q(0, D), q(k, D), q(k, .04, .1), clear); for (const [d, r] of [[D, .06], [.08, .05]]) s.rod(q(0, d, d === D ? 0 : .1), q(k, d, d === D ? 0 : .1), r, steel, 6);
  for (let i = 0; i <= k; i++) { s.rod(q(i, .04, i % 2 ? .06 : -.1), q(i, D, -.03), i % 2 ? .02 : .045, steel, 4); if (i % 2 === 0) s.rod(q(i, .04, 1.1), q(i, D - .3, .03), .014, steel, 4); const p = q(i, D - .06, -.09); s.kit.ball(.045, bulb, p[0], p[2], -p[1], 5); glow.push(p); } s.sparks(glow, { c: '#ffdca0', size: .55, power: .6 }); for (const u of [20, 32, 44, 54]) { const [x, y] = h(u, 0, 1.6); s.lamp(x, y, s.height([x, y]), 2.6, { reach: 8, power: .7, glow: false }); }
}

// the great arch at the north-east end with two tall posters and the name
function arch(s, F, h) {
  const a = 41.8, b = 52.2, m = (a + b) / 2, back = { c: '#4b4d50', r: .5, m: .35, finish: FINISH.ribs }; F.rect(h, R, BAND, a - 1.6, 44.6, 0, granite).arch(h, a - 1.6, BAND, E, 44.6, [a, 31.95, b, 38.3], .6, { wall: granite, side: plain, pane: back, n: 18 }); slots(F, h, R, E, 44.6, EDGE);
  poster(F, h, m - 3.6, 32.9, m - .75, 38, -.42, 3, plain); poster(F, h, m + .75, 32.9, m + 3.6, 38, -.42, 2, plain); const name = 'THE CENTRE', st = { c: '#d5dadc', r: .35, m: .3, glow: .12 }; letters(F, h, name, m - textWidth(name, .85) / 2, 39.7, .85, -.45, st, 1.4);
  const w = wall([39.8, -13.2], [E, -13.2]); letters(F, w, name, 1.4, 52.4, 1.5, .1, st, 1.4);
}

// the narrow strip of glass between the hotel and the granite
function corner(s, F) {
  const g = wall([W, S + 1], [0, S + 1]), h = wall([0, S + 1], [0, S]), foot = s.height(g(1, 0, .6).slice(0, 2)) - 1, z = [27, 30.4, 34.3, 38.2, 42.1, 46]; F.rect(frame(pt(0, S), pt(0, S + 1)), 0, foot, 0, 0, 0, plain).quad(pt(0, S + 1, foot), pt(0, S, foot), pt(0, S, EDGE), pt(0, S + 1, EDGE), granite); F.rect(g, 0, foot, g.l, z[0], 0, plain);
  for (let i = 0; i < 5; i++) { F.block(g, 0, z[i], g.l, z[i] + .95, -.1, .06, white, { back: false }); F.rect(g, 0, z[i] + .95, g.l, z[i + 1], 0, pick(strip, .5, i, 4)); F.bar(g, 0, z[i + 1] - .06, g.l, z[i + 1], 0, .08, steel); } for (const u of [.05, g.l - .05]) F.bar(g, u - .05, z[0], u + .05, z[5], 0, .08, steel); F.flat([pt(W, S + 1, 46), pt(0, S + 1, 46), pt(0, -12.6, 46), pt(W, -12.6, 46)], zinc);
}

function body(s, F) {
  // flat roofs over the lobby
  const lane = Math.min(...[0, 20, 40, 57].map((u) => s.height(pt(u, N + .8)))) - 1.2, H = 47.5, G = 10.2; F.flat([[0, S], [L, S], [L, -12.6], [0, -12.6]].map((p) => pt(...p, 45.7)), roof).quad(pt(L, S, 45.7), pt(0, S, 45.7), pt(0, S, EDGE), pt(CONE - .3, S, EDGE), plain);
  const inside = wall([L, S + .35], [0, S + .35]); F.rect(inside, 0, 45.7, inside.l, EDGE, 0, plain).quad(pt(0, S, EDGE), pt(L, S, EDGE), pt(L, S + .35, EDGE), pt(0, S + .35, EDGE), plain); F.box(box(W, -12.6, G, N - .6), 45, H, cast, roof).prism(box(-1.6, 2, 3.2, 9), H, H + 1.3, slat, slat); F.flat(box(G, S + .4, L + .3, N).map((p) => [...p, 44.6]), roof);
  const sw = wall([W, N], [W, S + 1]); F.rect(sw, 0, 34, sw.l, 46, 0, cast);
  // the stage house: its walls rise above the roofs round it
  const T = box(39.8, -13.2, E, N), top = 58.4, P = wall([39.8, -13.2], [E, -13.2]); F.rect(P, 0, 45, P.l, 56.2, 0, granite); slots(F, P, 0, P.l, 56.2, top, { pitch: .92, h: .55, at: .8 }); F.rect(wall([39.8, N], [39.8, -13.2]), 0, 44, N + 13.2, top, 0, cast).rect(wall([E, S], [E, N]), 0, 17, N - S, 45.6, 0, cast).rect(wall([E, -13.2], [E, N]), 0, 45.6, N + 13.2, top, 0, cast);
  F.flat(box(40.2, -12.8, E - .4, N - .4).map((p) => [...p, 57.3]), roof).parapet(T, 57.3, top, plain, plain, { t: .4 }); F.flat(box(R, S + .35, E - .35, -13.2).map((p) => [...p, 45.65]), roof); for (const [a, b] of [[[R, S], [E, S]], [[E, S], [E, -13.2]]]) { const f = wall(a, b); F.quad(f(0, EDGE, 0), f(f.l, EDGE, 0), f(f.l, EDGE, -.35), f(0, EDGE, -.35), plain).rect(frame(f(f.l, 0, -.35), f(0, 0, -.35)), 0, 45.65, f.l, EDGE, 0, plain); }
  // the open arch of slats over its roof
  const mid = 1.35, r = 36.9, up = (t) => 61.35 - r + Math.sqrt(r * r - (t - mid) ** 2), rows = 27; near(s, pt(49, 1), 900, (d) => { const D = new Front(d); for (let i = 0; i <= rows; i++) { const t = -12.9 + i * 28.5 / rows, f = wall([40, t], [E - .2, t]), z = up(t); D.block(f, 0, z - .22, f.l, z, -.06, .06, slat, { back: true }); } D.done(); for (const a of [40.6, 45.1, 49.5, 53.5, 57.4]) for (let i = 0; i < 10; i++) { const [p, q] = [i, i + 1].map((k) => -13 + k * 2.87); d.rod(pt(a, p, up(p) - .32), pt(a, q, up(q) - .32), .09, dark, 4); if (i % 3 === 1) d.rod(pt(a, p, 57.3), pt(a, p, up(p) - .3), .07, dark, 4); } }); F.prism(box(43, 4, 50, 11), 57.3, 58.9, slat, slat);
  // the lane: cast concrete, big doors for the trucks, small ones between them
  const n = wall([E, N], [W, N]), x = (a) => E - a, wide = (a, b, z1) => F.rect(n, x(b), lane, x(a), z1, 0, cast); wide(W, L, 46.1); F.rect(n, x(39.8), lane, x(L), 44, 0, cast); wide(39.8, E, top); const k = 20; for (let i = 0; i < k; i++) { const [a, b] = [L + i * 28.5 / k, L + (i + 1) * 28.5 / k]; F.quad(n(x(b), 44), n(x(a), 44), n(x(a), arc(a) + .12), n(x(b), arc(b) + .12), cast); }
  const land = (a) => s.height(n(x(a), 0, .8).slice(0, 2)); for (const a of [42, 47, 52]) { const z = land(a + 2); F.block(n, x(a + 3.8), z, x(a), z + 4.2, 0, .12, dark, { back: false }); for (let y = z + .3; y < z + 4; y += .5) F.bar(n, x(a + 3.7), y, x(a + .1), y + .04, .12, .17, slat); } for (const a of [2, 14, 25, 36.5]) { const z = land(a); F.block(n, x(a + 1.1), z, x(a), z + 2.2, 0, .1, zinc, { back: false }).block(n, x(a + 1.4), z + 2.6, x(a - .3), z + 2.75, 0, .7, zinc); } for (let i = 0; i < 4; i++) F.block(n, x(17 + i * 5 + 2), 38, x(17 + i * 5), 39.6, 0, .12, zinc, { back: false });
  s.solid(box(W, S, E, N), EDGE); s.solid(box(L, S + .5, 39.7, N), 49); s.solid(T, top);
}
