// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// First Baptist Church at Burrard and Nelson (1911, Burke, Horwood and White): a grey granite church in the Gothic Revival style with
// a square tower at the corner, and the hall of 1931 with its gable to Burrard Street.
// Measured in the 2016 federal laser scan: outline (OpenStreetMap agrees), every ridge and eave, the tower's roof (63.5 m above sea
// level) and battlements (65.2 m). From the Canadian Register of Historic Places (10919): granite, grouped pointed lancet windows, the
// tower at the corner, a white cross in the stained glass of the middle window to Nelson Street. Seen on a photo of 2025: the
// battlements. Estimated: number and size of the windows, the doors to the yard, buttresses, doors, the colours of the glass, which is our own pattern.
// 3D made with: Claude Opus 5.6
import { FINISH } from '../../../src/world/site.js';
import { Front, frame, pick, rnd } from '../../../src/world/front.js';

const stone = { c: '#8d8b86', r: .92, finish: FINISH.stone }, dressed = { c: '#aca79c', r: .85 }, slate = { c: '#4f5254', r: .8, finish: FINISH.tiles }, tar = { c: '#8a8884', r: 1 }, wood = { c: '#5a3b26', r: .6 }, iron = { c: '#2c2c2d', r: .6 }, lead = { c: '#3a3c3e', r: .6, m: .3 }, louvre = { c: '#4b4a47', r: .8 }, dark = { c: '#1c1d1f', r: .9 }, cross = { c: '#d9d8d0', r: .2, glow: .5 };
const stained = ['#3b4a6e', '#5e3340', '#6d5a34', '#3d5a4c', '#4a4060', '#50606e'].map((c) => ({ c, r: .15, m: .1, glow: .42 })), plainGlass = [{ c: '#7a725c', r: .15, glow: .7 }, { c: '#3c4448', r: .1, m: .35 }, { c: '#465055', r: .1, m: .3 }];

// plan: u runs along Nelson Street towards Burrard Street, v away from Nelson Street, from the western corner
const O = [-394.1, -331.3], U = [.7186, -.6954], V = [.6954, .7186], pt = (u, v, z) => { const p = [O[0] + u * U[0] + v * V[0], O[1] + u * U[1] + v * V[1]]; if (z !== undefined) p.push(z); return p; };
const rect = (u0, v0, u1, v1) => [pt(u0, v0), pt(u1, v0), pt(u1, v1), pt(u0, v1)], wall = (a, b) => frame(pt(...a), pt(...b));
const W = 2.3, E = 23.2, MID = 12.4, RIDGE = 58.5, EAVE = 49.6, BACK = 27, LOW = 34.5;

export const at = { x: -366, y: -329, radius: 40 };

export function build(s) { const F = new Front(s); church(s, F); hall(s, F); tower(s, F); F.done(); }

// the outline of a pointed arch, half as wide as `w`, from the left foot over the top to the right foot
const point = (m, w, z, n = 5) => { const p = []; for (let i = 0; i <= n; i++) { const x = -w + w * i / n; p.push([m + x, z + Math.sqrt(4 * w * w - (x - w) ** 2)]); } return [...p, ...p.slice(0, -1).reverse().map(([x, y]) => [2 * m - x, y])]; };

// A piece of wall with one pointed opening: m middle, w half its width, sill and the height where the arch begins
function pointed(F, f, [u0, z0, u1, z1], [m, w, sill, spring], { pane, deep = .45, trim = .22, wallStyle = stone, d = 0 }) {
  const p = point(m, w, spring), q = point(m, w + trim, spring - .02), e = d - deep, a = m - w, b = m + w;
  F.rect(f, u0, z0, a, z1, d, wallStyle).rect(f, b, z0, u1, z1, d, wallStyle).rect(f, a, z0, b, sill, d, wallStyle);
  F.quad(f(a, sill, d), f(a, sill, e), f(a, spring, e), f(a, spring, d), dressed).quad(f(b, sill, e), f(b, sill, d), f(b, spring, d), f(b, spring, e), dressed).quad(f(a, sill, d), f(b, sill, d), f(b, sill, e), f(a, sill, e), dressed);
  if (pane) F.rect(f, a, sill, b, spring, e, pane); for (let i = 0; i < p.length - 1; i++) { const [g, h] = [p[i], p[i + 1]]; F.quad(f(...g, d), f(...h, d), f(h[0], z1, d), f(g[0], z1, d), wallStyle).quad(f(...g, e), f(...h, e), f(...h, d), f(...g, d), dressed); if (pane) F.tri(f(m, spring, e), f(...h, e), f(...g, e), pane); }
  for (let i = 0; i < q.length - 1; i++) F.quad(f(...p[i], d + .06), f(...p[i + 1], d + .06), f(...q[i + 1], d + .06), f(...q[i], d + .06), dressed); for (const [x0, x1] of [[a - trim, a], [b, b + trim]]) F.rect(f, x0, sill, x1, spring, d + .06, dressed); F.block(f, a - trim - .08, sill - .2, b + trim + .08, sill, 0, .16, dressed);
}
const buttress = (F, f, u, z0, z1, w = .75, d = .7) => { F.block(f, u - w / 2, z0, u + w / 2, z1, 0, d, stone, { top: false, under: false }); F.quad(f(u - w / 2 - .05, z1, d + .05), f(u + w / 2 + .05, z1, d + .05), f(u + w / 2 + .05, z1 + d * 1.1, 0), f(u - w / 2 - .05, z1 + d * 1.1, 0), dressed).tri(f(u - w / 2, z1, 0), f(u - w / 2, z1, d), f(u - w / 2, z1 + d * 1.1, 0), stone).tri(f(u + w / 2, z1, d), f(u + w / 2, z1, 0), f(u + w / 2, z1 + d * 1.1, 0), stone); };
// three lancets under one stretch of wall
const group = (F, f, u0, u1, z0, z1, sill, spring, id, list = stained, n = 3) => { const m = (u0 + u1) / 2, w = n === 1 ? .55 : .42, g = 1.25; F.rect(f, u0, z0, m - n * g / 2, z1, 0, stone).rect(f, m + n * g / 2, z0, u1, z1, 0, stone); for (let i = 0; i < n; i++) { const c = m + (i - (n - 1) / 2) * g; pointed(F, f, [c - g / 2, z0, c + g / 2, z1], [c, w, sill, spring + (n === 3 && i === 1 ? .55 : 0)], { pane: pick([list[0], ...list], .2, id, i), trim: .13, deep: .35 }); for (let z = sill + .7; z < spring + .3; z += .7) F.rect(f, c - w, z, c + w, z + .04, -.33, lead); } };

function gableCap(F, f, a, b, m, z0, z1, over = .35) {        // stone coping up both sides of a gable
  for (const [u, v] of [[a, m], [m, b]]) { const x = u === a ? z0 : z1, y = u === a ? z1 : z0; F.quad(f(u, x - .12, .1), f(v, y - .12, .1), f(v, y + over, .1), f(u, x + over, .1), dressed).quad(f(u, x + over, .1), f(v, y + over, .1), f(v, y + over, -.5), f(u, x + over, -.5), dressed).quad(f(v, y - .3, -.5), f(u, x - .3, -.5), f(u, x + over, -.5), f(v, y + over, -.5), dressed); }
}

function church(s, F) {
  const f = wall([0, 0], [23.3, 0]), g0 = LOW, sill = 44.5, big = 3.25, spring = 48.75, top = 55;
  // Nelson Street: door, one great window, a pair of lancets on each side, the gable
  group(F, f, W, 8.5, g0, EAVE, 42.6, 45.6, 1, stained, 2); group(F, f, 16.3, 22.5, g0, EAVE, 42.6, 45.6, 2, stained, 2); F.rect(f, 22.5, g0, 23.3, EAVE, 0, stone);
  const ground = Math.max(s.terrain.ground(...pt(MID, -.5)), 39.4) + .05; pointed(F, f, [8.5, g0, 16.3, 43.7], [MID, 1.15, ground, 41.35], { pane: wood, deep: .7, trim: .35 }); F.rect(f, MID - .03, ground, MID + .03, 42.9, -.68, dark); for (const z of [ground + .5, 41.2]) F.rect(f, MID - 1.1, z, MID + 1.1, z + .09, -.68, iron); s.ground([pt(MID - 2, -1.2, null), pt(MID + 2, -1.2, null), pt(MID + 1.6, 0, ground), pt(MID - 1.6, 0, ground)], dressed);
  pointed(F, f, [8.5, 43.7, 16.3, top], [MID, big, sill, spring], { pane: stained[5], deep: .55, trim: .38 });
  for (let i = 0; i < 3; i++) { const c = MID + (i - 1) * 2.17, w = .98, peak = i === 1 ? spring + 1.5 : spring - .35, h = point(c, w, peak, 4), D = -.5; for (let k = 0; k < h.length - 1; k++) { const o = point(c, w + .13, peak, 4); F.quad(f(...h[k], D + .1), f(...h[k + 1], D + .1), f(...o[k + 1], D + .1), f(...o[k], D + .1), dressed); }
    F.bar(f, c - w - .13, sill, c - w, peak, D, D + .12, dressed).bar(f, c + w, sill, c + w + .13, peak, D, D + .12, dressed); const m = Math.round((peak - sill) / .62), hh = (peak - sill) / m; for (let r = 0; r < m; r++) for (let q = 0; q < 3; q++) { const u = c - w + q * w * 2 / 3; F.rect(f, u + .03, sill + r * hh + .03, u + w * 2 / 3 - .03, sill + r * hh + hh - .03, D, stained[Math.floor(rnd(i, r, Math.abs(q - 1), 3) * 6)]); }
    if (i === 1) F.rect(f, c - .14, sill + 1.1, c + .14, spring + 1.2, D + .02, cross).rect(f, c - .72, spring - .85, c + .72, spring - .57, D + .02, cross); }
  const gable = (x) => EAVE + (RIDGE + .4 - EAVE) * (1 - Math.abs(x - MID) / (x < MID ? MID - W : E - MID)); F.tri(f(W, EAVE, 0), f(8.5, EAVE, 0), f(8.5, gable(8.5), 0), stone).tri(f(16.3, EAVE, 0), f(E, EAVE, 0), f(16.3, gable(16.3), 0), stone); if (gable(8.5) > top) F.quad(f(8.5, top, 0), f(16.3, top, 0), f(16.3, gable(16.3), 0), f(8.5, gable(8.5), 0), stone); F.tri(f(8.5, gable(8.5), 0), f(16.3, gable(16.3), 0), f(MID, RIDGE + .4, 0), stone); gableCap(F, f, W, E, MID, EAVE, RIDGE + .4);
  for (const u of [8.1, 16.7]) buttress(F, f, u, g0, 47.4, .8, .75); F.block(f, W, 43.72, 7.6, 43.9, 0, .09, dressed).block(f, 17.2, 43.72, 23.3, 43.9, 0, .09, dressed);
  // the low turret at the western corner
  const T = rect(0, .2, W + .4, 6.1); for (let i = 0; i < 4; i++) { const t = frame(T[i], T[(i + 1) % 4]); if (i === 0 || i === 3) group(F, t, 0, t.l, g0, 51.2, i ? 45.5 : 45.8, 48, 9 + i, stained, 1); else F.rect(t, 0, g0, t.l, 51.2, 0, stone); for (const u of [.1, t.l / 2 - .35, t.l - .8]) F.block(t, u, 51.2, u + .7, 51.95, -.35, .02, dressed); } F.flat(T.map((p) => [...p, 51.2]), tar); F.cornice(T, [[0, 50.6], [.12, 50.7], [.12, 50.9], [0, 51]], dressed);
  // the long sides: buttresses, and three lancets in every bay
  for (const [a, b, n, k] of [[[W, 38.9], [W, 6.1], 8, 3], [[E, 7.5], [E, 19.8], 3, 4]]) { const w = wall(a, b), h = w.l / n; for (let i = 0; i < n; i++) { const far = k === 3 && (i + 1) * h <= 38.9 - BACK + .5, z = far ? 46.9 : EAVE; group(F, w, i * h, i * h + h, g0, z, 42, 45.1, k * 10 + i, far ? plainGlass : stained); if (i) buttress(F, w, i * h, g0, 46); } }
  const roof = (v0, v1) => { F.quad(pt(W - .3, v0, EAVE - .3), pt(W - .3, v1, EAVE - .3), pt(MID, v1, RIDGE), pt(MID, v0, RIDGE), slate).quad(pt(E + .3, v1, EAVE - .3), pt(E + .3, v0, EAVE - .3), pt(MID, v0, RIDGE), pt(MID, v1, RIDGE), slate); F.quad(pt(W - .3, v1, EAVE - .3), pt(W - .3, v0, EAVE - .3), pt(W, v0, EAVE - .45), pt(W, v1, EAVE - .45), dressed).quad(pt(E + .3, v0, EAVE - .3), pt(E + .3, v1, EAVE - .3), pt(E, v1, EAVE - .45), pt(E, v0, EAVE - .45), dressed); };
  roof(.1, BACK); F.rect(wall([E, 19.8], [E, BACK]), 0, 46, BACK - 19.8, EAVE, 0, stone);
  // behind: the gable with its two chimneys, a lower roof, and the flat part
  const n = wall([E, BACK], [W, BACK]), M = E - MID; F.tri(n(0, EAVE, 0), n(E - W, EAVE, 0), n(M, RIDGE + .3, 0), stone).rect(n, 0, 45, E - W, EAVE, 0, stone); gableCap(F, n, 0, E - W, M, EAVE, RIDGE + .3); for (const u of [4.2, 18]) { F.prism(rect(u - .8, BACK - 1.4, u + .8, BACK + .2), 46, 59.2, stone, dressed); }
  const R = 31.4, lo = [5.5, 19.3]; F.quad(pt(lo[0], BACK, 48.4), pt(lo[0], R, 48.4), pt(MID, R, 54.2), pt(MID, BACK, 54.2), slate).quad(pt(lo[1], R, 48.4), pt(lo[1], BACK, 48.4), pt(MID, BACK, 54.2), pt(MID, R, 54.2), slate); const r = wall([lo[1], R], [lo[0], R]); F.rect(r, 0, 46.8, r.l, 48.4, 0, stone).tri(r(0, 48.4), r(r.l, 48.4), r(r.l / 2, 54.2), stone); for (const [a, b] of [[[lo[1], BACK], [lo[1], R]], [[lo[0], R], [lo[0], BACK]]]) F.rect(wall(a, b), 0, 46.8, R - BACK, 48.4, 0, stone);
  F.flat(rect(W, BACK, E, 38.9).map((p) => [...p, 46.8]), tar); const back = wall([39, 38.6], [W, 38.9]), bays = 9, w = back.l / bays; for (let i = 0; i < bays; i++) {      // on the yard: classrooms above, small windows and two doors at the ground
    const u = i * w, v = u + w, c = u + w / 2, g = Math.max(...[u, c, v].map((q) => s.terrain.ground(...back(q, 0, .5).slice(0, 2)))) + .08, belt = 41.3; group(F, back, u, v, belt, 46.9, 41.9, 44.4, 60 + i, plainGlass, 2); F.rect(back, u, 33, v, g, 0, stone);
    if (i === 2 || i === 6) { pointed(F, back, [u, g, v, belt], [c, .95, g, Math.min(g + 1.9, belt - 1.95)], { pane: wood, deep: .4 }); F.rect(back, c - .02, g, c + .02, g + 2.6, -.38, dark); s.lamp(...back(c + 1.6, 0, .4).slice(0, 2), g, 2.6, { reach: 6, power: .4, glow: false }); }
    else { const y = Math.min(g + 2.7, belt - .35), b = [c - .95, Math.max(g + .5, y - 1.5), c + .95, y]; F.hole(back, u, g, v, belt, b, .28, { wall: stone, side: dressed, pane: pick(plainGlass, .45, i, 7) }); F.bars(back, b, 3, 2, -.28, .06, dressed).block(back, b[0] - .15, b[1] - .16, b[2] + .15, b[1], 0, .1, dressed); }
  } F.block(back, 0, 41.24, back.l, 41.42, 0, .09, dressed);
  s.solid(rect(0, 0, E, 38.9), 58);
}

// The hall of 1931: two floors with a gable to Burrard Street
function hall(s, F) {
  const A = 19.8, B = 38.6, M = 29.2, X = 39, top = 52.7, eave = 47.3, f = wall([X, A], [X, B]), m = M - A;
  // Burrard Street: door in the middle, a row of windows, a group of tall lancets in the gable
  const g = Math.max(...[1, 9, 18].map((u) => s.terrain.ground(...f(u, 0, .5).slice(0, 2)))) + .1; F.rect(f, 0, 33, f.l, g, 0, stone); pointed(F, f, [m - 2, g, m + 2, 41], [m, 1.05, g, 38.4], { pane: wood, deep: .6, trim: .3 }); F.rect(f, m - .03, g, m + .03, 39.9, -.58, dark);
  for (const [a, b] of [[0, m - 2], [m + 2, f.l]]) { const w = (b - a) / 2; for (let i = 0; i < 2; i++) { const u = a + i * w; F.hole(f, u, g, u + w, 41, [u + .75, g + 1.1, u + w - .75, 40.2], .3, { wall: stone, side: dressed, pane: pick(plainGlass, .4, i, a, 5) }); F.bars(f, [u + .75, g + 1.1, u + w - .75, 40.2], 3, 2, -.3, .07, dressed); } }
  F.block(f, 0, 40.95, f.l, 41.15, 0, .1, dressed); for (let i = 0; i < 3; i++) { const w = f.l / 3; i === 1 ? group(F, f, w, 2 * w, 41, eave, 42.2, 45, 71, stained) : group(F, f, i * w, i * w + w, 41, eave, 42.2, 44.6, 72 + i, stained, 2); }
  F.tri(f(0, eave, 0), f(f.l, eave, 0), f(m, top + .4, 0), stone); gableCap(F, f, 0, f.l, m, eave, top + .4); for (const u of [.4, f.l / 3, f.l * 2 / 3, f.l - .4]) buttress(F, f, u, 33, 45.4, .8, .7);
  F.quad(pt(E, A, eave), pt(X, A, eave), pt(X, M, top), pt(E, M, top), slate).quad(pt(X, B, eave), pt(E, B, eave), pt(E, M, top), pt(X, M, top), slate);
  F.rect(wall([X, B], [E, B]), 0, 46.8, X - E, eave, 0, stone); const c = wall([E, A], [X, A]); for (let i = 0; i < 4; i++) { const w = c.l / 4; group(F, c, i * w, i * w + w, 33, eave, 42, 44.7, 80 + i, stained, i === 3 ? 1 : 2); if (i) buttress(F, c, i * w, 33, 45); }
  const porch = rect(35, 13.4, X, A); F.prism(porch, 33, 40.9, stone, tar); F.cornice(porch, [[0, 40.6], [.12, 40.7], [.12, 41.1], [-.3, 41.1], [-.3, 40.9]], dressed); const p = wall([X, 13.4], [X, A]); F.rect(p, 1.8, 36.3, 4.6, 39.4, .03, dressed).rect(p, 2, 36.3, 4.4, 39.2, .05, plainGlass[1]);
  s.solid(rect(E, A, X, B), 50).solid(porch, 41); s.lamp(...pt(X + 1.2, M), g, 3.2, { reach: 8, power: .5, glow: false });
}

function tower(s, F) {
  const C = [[23.3, .1], [30.1, .1], [30.1, 7.6], [23.3, 7.6]], poly = C.map((p) => pt(...p)), TOP = 63.5;
  C.forEach((a, i) => {
    const f = wall(a, C[(i + 1) % 4]), m = f.l / 2, g = s.terrain.ground(...f(m, 0, .6).slice(0, 2)) + .08, door = i === 1;
    if (door) { F.rect(f, 0, 34, f.l, g, 0, stone); pointed(F, f, [0, g, f.l, 45], [m, 1.2, g, g + 2.5], { pane: wood, deep: .8, trim: .4 }); F.rect(f, m - .03, g, m + .03, g + 4.4, -.78, dark); s.lamp(...f(m, 0, 1.6).slice(0, 2), g, 3.4, { reach: 8, power: .55, glow: false }); } else if (i === 0) group(F, f, 0, f.l, 34, 45, 41, 42.8, 90, stained, 2); else F.rect(f, 0, 34, f.l, 45, 0, stone);
    group(F, f, 0, f.l, 45, 52.4, 46.6, 49.4, 91 + i, stained, i === 0 || i === 1 ? 2 : 1);
    // the bell chamber: two tall openings with slats
    for (const [u0, u1, c] of [[0, m, m - 1.15], [m, f.l, m + 1.15]]) { pointed(F, f, [u0, 52.4, u1, 61.3], [c, .72, 53.8, 58.6], { pane: dark, deep: .6, trim: .2 }); for (let z = 54; z < 59.4; z += .5) { const w = z > 58.6 ? .72 * (1 - (z - 58.6) / 1.4) : .72; F.quad(f(c - w, z, -.25), f(c + w, z, -.25), f(c + w, z + .36, -.55), f(c - w, z + .36, -.55), louvre); } }
    for (const z of [44.9, 52.3, 61.2]) F.block(f, -.1, z, f.l + .1, z + .25, 0, .16, dressed); F.rect(f, 0, 61.3, f.l, 64.1, 0, stone);
    for (const u of [.42, f.l - .42]) { buttress(F, f, u, 34, 50.6, .84, .85); buttress(F, f, u, 50, 59.6, .74, .42); }
    // battlements
    const n = 5, w = f.l / (n * 2 - 1); F.block(f, 0, 64.05, f.l, 64.2, -.45, .1, dressed); for (let k = 0; k < n; k++) { const u = k * 2 * w; F.block(f, u, 64.2, u + w, 65.05, -.4, .02, stone, { top: false }); F.block(f, u - .06, 65.05, u + w + .06, 65.2, -.46, .08, dressed); } F.quad(f(f.l, TOP, -.4), f(0, TOP, -.4), f(0, 64.1, -.4), f(f.l, 64.1, -.4), stone);
  });
  F.flat(poly.map((p) => [...p, TOP]), tar); s.solid(poly, 65.2);
}
