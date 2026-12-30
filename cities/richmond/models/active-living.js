// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Minoru Centre for Active Living, 7191 Granville Avenue: pools, a fitness and a seniors' centre under seven waved roofs, by HCMA Architecture +
// Design, with the raised terraces around it. 3D made with: Claude Opus 5.6
// Measured in the provincial laser scan of 2024 (1 m grids of surface and ground): the edge and the wave of every roof, the plant yard to
// the west, the terraces and the banks and steps down from them. Outline: OpenStreetMap by way of Overture Maps, release 2026-12-16.
// Seen on the architects' photo of the whole side to the park (link in ../landmarks.json), and on six photos that a contributor sent, of the
// south-east corner, the west court, the east entrance and the side to the field, whose photographers and dates aren't known yet: white
// edges, timber beams and slender white posts, pale panels in two greys, where the tall windows are, dark frames, the balcony, the block
// wall below it, the name in two places, the house number, the metal fence in the west court. Nothing was taken from Google's pictures.
// Judged by eye from them: how far the walls stand back below the roofs, the width of windows and panels, all colours.
// Guesses: the shape of the machines in the plant yard, the kinds of shrub. The sign has small letters in reality.
// Not seen on any photo, so left as plain panels: the western two thirds of the south wall, the west wall south of the court, the east end
// of the north hall, and the back of the plant yard.
import { FINISH } from '../../../src/world/site.js';
import { letters, textWidth } from '../../../src/world/oldfront.js';
import { every, mix } from '../../../src/world/station.js';

export const at = { x: -520, y: -234, radius: 80 };

const white = { c: '#d9dbda', r: .55 }, under = { c: '#cfcfca', r: .8 }, roofing = { c: '#c9c8c6', r: .9 }, timber = { c: '#c0a27c', r: .75 }, pale = { c: '#cfcfc9', r: .7 }, cool = { c: '#b3b7be', r: .7 }, warm = { c: '#c3c3bd', r: .7 }, joint = { c: '#8b8e90', r: .7 };
const frame = { c: '#24292b', r: .45, m: .3 }, pane = { c: '#4d6562', r: .1, m: .1 }, milk = { c: '#8fb3a6', r: .35 }, glow = new Map([pane, milk].map((m) => [m, { ...m, glow: .32 }])), block = { c: '#8f8a82', r: .92, finish: FINISH.blocks }, metal = { c: '#6d757c', r: .55, m: .35, finish: FINISH.ribs }, door = { c: '#a9acad', r: .6 }, grey = { c: '#4a4e52', r: .5, m: .3 };
const paving = { c: '#c0bdb5', r: .9, finish: FINISH.slabs }, step = { c: '#b1aea6', r: .92, finish: FINISH.concrete }, curb = { c: '#b5b2aa', r: .92, finish: FINISH.concrete }, lawn = { c: '#5c7434', r: 1, finish: FINISH.meadow }, bed = { c: '#4e5c2c', r: 1, finish: FINISH.meadow }, steel = { c: '#a4a9ab', r: .4, m: .6 };

// ---- the roofs: height of the top along x, every few metres, and where each one ends to the south and north
const on = (P, x) => { if (x <= P[0][0]) return P[0][1]; for (let i = 1; i < P.length; i++) if (x <= P[i][0]) return mix(P[i - 1][1], P[i][1], (x - P[i - 1][0]) / (P[i][0] - P[i - 1][0])); return P.at(-1)[1]; };
const EAST = -481.3, POOL = [[-554, 15.7], [-551, 15.2], [-545, 14.4], [-539, 13.7], [-533, 13.15], [-527, 12.75], [-521, 12.35], [-515, 12], [-509, 11.6], [-503, 11.4], [-497, 11.55], [-488, 11.7], [EAST, 11.85]];
const HALL = [[-557, 13.45], [-548, 13.1], [-539, 12.8], [-530, 12.4], [-524, 12.2], [-518, 11.75], [-512, 11.3], [-506, 11.1], [-498.5, 11.2]], MAIN = [[-566, 12.1], [-560, 12.6], [-554, 12.95], [-545, 13.1], [-536, 13.05], [-527, 12.7], [-518, 12.25], [-509, 11.55], [-503, 11.4], [-497, 11.55], [-488, 11.7], [EAST, 11.85]];
const LOW = [[-554, 10.1], [-545, 10.4], [-536, 10.8], [-530, 10.7], [-524, 10.2], [-518, 9.1], [-513, 8.7]], MIDDLE = [[-554, 10.15], [-545, 10.45], [-536, 10.85], [-530, 11.1], [-521, 11.5], [-512, 11.5], [-506, 11.3], [-500, 11], [-491, 10.85], [EAST, 10.9]];
const PARK = [[-530.9, 11.6], [-526, 11.45], [-518, 11.9], [-512, 11.75], [-506, 11.5], [-500, 11.7], [-494, 12], [-488, 12.3], [-479.3, 12.6]], SENIORS = [[0, 11.6], [.08, 11.45], [.3, 11.9], [.38, 11.9], [.52, 11.5], [.65, 11.3], [.8, 11.4], [.92, 11.6], [1, 11.75]];
const hallS = [[-557, -187], [-533, -187], [-513, -191.6], [-498.5, -190.4]], poolS = [[-554, -253.8], [-512, -253.8], [-506, -247.6], [EAST, -247.6]], hallN = (x) => -170.9 + (x + 557) / 58.5 * 2.9;
const DEEP = .75, F = 6.2;

// stations: [south, north, height]; `side` says how far the edge to the south and to the north reaches down, `slant` cuts the eastern edge back from below
function roof(s, S, { south = () => [DEEP, white], north = south, slant = 1.15 } = {}) {
  const p = (q, z) => [q[0], q[1], z], n = S.length - 1, last = S[n], k = slant / Math.hypot(last[0][0] - S[n - 1][0][0], last[0][1] - S[n - 1][0][1]), in_ = (i) => [0, 1].map((e) => [mix(last[e][0], S[n - 1][e][0], k), mix(last[e][1], S[n - 1][e][1], k)][i]), low = [...S.slice(0, n), [in_(0) && [in_(0)[0], in_(1)[0]], [in_(0)[1], in_(1)[1]], last[2] - .2]];
  for (let i = 0; i < n; i++) {
    const [a, b, z] = S[i], [c, d, w] = S[i + 1], so = south((a[0] + c[0]) / 2), no = north((b[0] + d[0]) / 2), [a1, b1, z1] = low[i], [c1, d1, w1] = low[i + 1]; s.panel(p(a, z), p(c, w), p(d, w), p(b, z), roofing); s.panel(p(b1, z1 - DEEP), p(d1, w1 - DEEP), p(c1, w1 - DEEP), p(a1, z1 - DEEP), under);
    s.panel(p(a1, z1 - so[0]), p(c1, w1 - so[0]), p(c, w), p(a, z), so[1]); s.panel(p(d1, w1 - no[0]), p(b1, z1 - no[0]), p(b, z), p(d, w), no[1]);
  }
  const [a, b, z] = S[0], [c, d, w] = last, [c1, d1, w1] = low[n]; s.panel(p(b, z - DEEP), p(a, z - DEEP), p(a, z), p(b, z), white); s.panel(p(c1, w1 - DEEP), p(d1, w1 - DEEP), p(d, w), p(c, w), white);
}
const cut = (P, x0, x1, S, N, more = []) => [...new Set([x0, x1, ...P.map((q) => q[0]), ...more])].filter((x) => x >= x0 && x <= x1).sort((a, b) => a - b).map((x) => [[x, S(x)], [x, N(x)], on(P, x)]);
const seniors = SENIORS.map(([t, z]) => [[mix(-534.3, -492.2, t), mix(-296.8, -301.6, t)], [mix(-531.2, -487, t), -270.2], z]);
const seniorsZ = (x, y) => { const v = (y + 270.2) / -29, a = mix(-531.2, -534.3, v), b = mix(-487, -492.2, v); return on(SENIORS, (x - a) / (b - a)); };

export function build(s) { roofs(s); hall(s); yard(s); court(s); west(s); south(s); lounge(s); entrance(s); balcony(s); ground(s); planting(s); }

function roofs(s) {
  // where a roof rises above its neighbour there is a band of glass, as long as there are rooms below
  const edge = () => [DEEP, white], sky = (d, x0, x1, st = pane) => (x) => (x > x0 && x < x1 ? [d, st] : edge());
  roof(s, cut(HALL, -557, -498.5, (x) => on(hallS, x), hallN, [-533, -514.5, -513]), { south: sky(2.7, -554, -514.5), north: edge }); roof(s, cut(LOW, -554, -513, () => -206, (x) => on(hallS, x), [-533]), { slant: .5 });
  roof(s, cut(MIDDLE, -554, -506, () => -213, () => -206, [-514.5]), { south: edge, north: sky(2.9, -554, -514.5), slant: .01 }); roof(s, cut(MIDDLE, -506, EAST, () => -220, () => -205.7));
  roof(s, cut(MAIN, -566, -506, () => -233.5, () => -213), { south: edge, north: sky(2.9, -554, -506), slant: .01 }); roof(s, cut(MAIN, -506, EAST, () => -233.5, () => -220), { south: edge, north: sky(1.2, -506, -487, white) });
  roof(s, cut(POOL, -554, EAST, (x) => on(poolS, x), () => -233.5, [-512, -506])); roof(s, cut(PARK, -530.9, -479.3, () => -270.2, (x) => on(poolS, x), [-512, -490]), { north: sky(1.2, -506, -490), south: sky(1.3, -530, -487, white) }); roof(s, seniors);
  s.box(-513.5, -278.5, 11.4, 5, 11, 1.5, white, 0, { top: roofing });
}

// ---- walls. All run with the outside on the right hand
const len = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
const plane = (a, b, top) => { const L = len(a, b), o = [(b[1] - a[1]) / L, -(b[0] - a[0]) / L], q = (m, z, d = 0) => [mix(a[0], b[0], m / L) + o[0] * d, mix(a[1], b[1], m / L) + o[1] * d, z]; return { L, q, top: (m) => { const [x, y] = q(m, 0); return top(x, y) - DEEP + .1; } }; };
const sheet = (s, w, m0, m1, z0, z1, st, d = 0) => { const t = (m) => Math.min(z1, w.top(m)); s.panel(w.q(m0, z0, d), w.q(m1, z0, d), w.q(m1, t(m1), d), w.q(m0, t(m0), d), st); };
// upright panels of changing width in two greys, and a joint at the upper floor. Every storey has its own rhythm
const WIDE = [1.25, .7, 1.25, 1.0, .6, 1.4, .85, 1.1], TONE = [pale, cool, pale, pale, cool, warm, pale, cool];
function panels(s, w, z0, id = 0, m0 = 0, m1 = w.L, top = 99) {
  for (const [k, a, b] of [[0, z0, F], [1, F, top]]) { if (b <= a) continue; let i = id * 3 + k * 5; for (let m = m0; m < m1 - .01; i++) { let e = Math.min(m1, m + WIDE[i % 8]); if (m1 - e < .4) e = m1; sheet(s, w, m, e, Math.max(a, z0), b, TONE[i % 8]); m = e; } }
  if (top > F && z0 < F) { const a = w.q(m0, F - .05, .03), b = w.q(m1, F - .05, .03); s.rod(a, b, .05, joint, 4); }
}
// glass with dark bars: `rows` are the heights of the level ones, `share` how much of it is lit in the evening
function glass(s, w, m0, m1, z0, z1, { rows = [], d = .06, bay = 1.45, id = 0, share = .75, st = pane, thick = .045 } = {}) {
  const n = Math.max(1, Math.round((m1 - m0) / bay)), t = (m) => Math.min(z1, w.top(m)), M = Array.from({ length: n + 1 }, (_, i) => mix(m0, m1, i / n) + (i && i < n && n > 3 ? (i % 2 ? .28 : -.1) : 0));
  const K = [m0, ...every(m0, m1, 6).slice(1, -1), m1]; for (let i = 0; i < K.length - 1; i++) s.windows(w.q(K[i], z0, d), w.q(K[i + 1], z0, d), w.q(K[i + 1], t(K[i + 1]), d), w.q(K[i], t(K[i]), d), st, { lit: glow.get(st), share, bay: 3, id: id + i });
  for (const m of M) s.rod(w.q(m, z0, d + .02), w.q(m, t(m), d + .02), thick, frame, 4); for (const z of [z0 + .04, ...rows]) if (z < Math.min(t(m0), t(m1))) s.rod(w.q(m0, z, d + .02), w.q(m1, z, d + .02), thick, frame, 4);
  for (let i = 0; i < K.length - 1; i++) if (z1 > t(m0) || z1 > t(m1)) s.rod(w.q(K[i], t(K[i]) - .05, d + .02), w.q(K[i + 1], t(K[i + 1]) - .05, d + .02), thick, frame, 4); else s.rod(w.q(K[i], z1, d + .02), w.q(K[i + 1], z1, d + .02), thick, frame, 4);
}
const windowsAt = (s, w, list, z0, z1, id, st) => list.forEach(([a, b], i) => glass(s, w, a, b, z0, z1, { bay: .95, rows: z1 > 20 ? [w.top(a) - .95] : [], id: id + i, share: .4, st }));
const doors = (s, w, m0, m1, z, st = white) => { const m = (m0 + m1) / 2, h = z + 2.35; for (const k of m1 - m0 > 1.4 ? [m0, m, m1] : [m0, m1]) s.rod(w.q(k, z, .12), w.q(k, h, .12), .06, st, 4); s.rod(w.q(m0, h, .12), w.q(m1, h, .12), .06, st, 4); s.rod(w.q(m0, z + .1, .12), w.q(m1, z + .1, .12), .08, st, 4); };
const post = (s, x, y, z0, z1) => s.rod([x, y, z0 - .3], [x, y, z1], .125, white, 12);
// a timber beam below the roof, from p to q, `z` is its upper side
const beam = (s, [x0, y0, z0], [x1, y1, z1], h = .5, w = .1) => s.slab([[x0, y0 - w, z0], [x1, y1 - w, z1], [x1, y1 + w, z1], [x0, y0 + w, z0]], h, { top: timber });
const eaves = (s, y0, y1, gap, x0, x1, z) => { for (const y of every(y0, y1, gap)) { const a = x0(y), b = x1(y); beam(s, [a, y, z(a, y) - DEEP + .02], [b, y, z(b, y) - DEEP - .02]); } };
const zHall = (x) => on(HALL, x), zPool = (x) => on(POOL, x), zMain = (x) => on(MAIN, x), zMid = (x) => on(MIDDLE, x), zPark = (x) => on(PARK, x);

// the north hall: glass towards the field, a white wall at its western end that hangs over the bank
function hall(s) {
  const n = plane([-505.5, -170.5], [-556.3, -173.05], zHall), g = 18.6, e = plane([-505.5, -189.4], [-505.5, -170.5], zHall); panels(s, n, 2, 1, 0, g); sheet(s, n, 0, g, 2, 5.4, block, .04); glass(s, n, 8.8, g - .3, 4.2, 5.4, { d: .08, id: 5 });
  const c = [g - 11.2, g - 7.6]; sheet(s, n, ...c, 5.6, 99, { c: '#8c9195', r: .6, m: .2, finish: FINISH.strips }, .05); glass(s, n, g, n.L, 3.3, 99, { rows: [6, 9.2], id: 10, share: 1 }); doors(s, n, 23, 24.3, 3.62);
  panels(s, e, 2, 2); sheet(s, e, 0, e.L, 2, 5.4, block, .04); panels(s, plane([-514.5, -189.4], [-505.5, -189.4], zHall), 2, 3); s.solid([[-514.5, -189.4], [-505.5, -189.4], [-505.5, -170.5], [-556.3, -173.05], [-556.3, -187]], 11, false);
  const u = plane([-556.3, -173.05], [-556.3, -187], zHall); sheet(s, u, 0, u.L, 2, 6.2, block);
  fin(s, [-557, -170.75], [-557, -187], 6, zHall, -556.3); eaves(s, -189.2, -169.8, 1.4, () => -505.6, () => -499.8, zHall);
}
// a tall white wall under the high end of a roof. Its foot hangs free above the ground, with glass and blocks standing back below it
function fin(s, a, b, foot, z, x, thick = .7) {
  const w = plane(a, b, z), t = z(a[0]); s.panel([a[0], a[1], foot], [b[0], b[1], foot], [b[0], b[1], t], [a[0], a[1], t], { c: '#d4d6d6', r: .5, finish: FINISH.panels }, undefined);
  const [y0, y1] = [Math.max(a[1], b[1]), Math.min(a[1], b[1])], X = a[0] + thick, q = z(X) - DEEP + .1; s.panel([a[0], y1, foot], [X, y1, foot], [X, y1, q], [a[0], y1, q], white); s.panel([X, y0, foot], [a[0], y0, foot], [a[0], y0, q], [X, y0, q], white); s.panel([X, y1, foot], [X, y0, foot], [X, y0, q], [X, y1, q], white);
  s.panel([a[0], y0, foot], [X, y0, foot], [X, y1, foot], [a[0], y1, foot], under); return w;
}

// the plant yard and the rooms west of the pool: blocks below, ribbed metal above
function yard(s) {
  s.prism([[-570, -213], [-554, -213], [-554, -187], [-570, -187]], .9, 6.7, block, { solid: true, top: roofing }); for (const [a, b] of [[[-570, -187.1], [-570, -213]], [[-554, -187.1], [-570, -187.1]]]) { const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], L = len(a, b); s.box(...m, 6.65, a[0] === b[0] ? .3 : L, a[0] === b[0] ? L : .3, .45, white); }
  s.prism([[-571.8, -234.2], [-565.9, -234.2], [-565.9, -213], [-571.8, -213]], .9, 7, block, { solid: true, top: roofing }); s.box(-559.8, -199, 6.7, 3.6, 15, 4.7, { c: '#9aa0a3', r: .6, m: .3, finish: FINISH.strips }); s.box(-565.5, -196, 6.7, 3.4, 7, 1.3, { c: '#a4a9ab', r: .5, m: .5 });
  const z = zMain, W = plane([-565.8, -213], [-565.8, -233.83], z), S = plane([-565.8, -233.83], [-553.2, -233.83], z), N = plane([-554, -213.1], [-565.8, -213.1], z); for (const w of [W, S, N]) { sheet(s, w, 0, w.L, 5.2, 99, metal); sheet(s, w, 0, w.L, .9, 5.2, block); } doors(s, S, 5.4, 7.6, 2.05, door); s.solid([[-565.8, -233.83], [-553.2, -233.83]], 11, false);
  for (const [y0, y1, P] of [[-187, -206, LOW], [-206, -213.1, MIDDLE]]) sheet(s, plane([-554, y0], [-554, y1], (x) => on(P, x)), 0, y0 - y1, 6.6, 99, metal);
}

// the court to the west, with the tall glass of the pool below the highest roof
function court(s) {
  s.prism(Array.from({ length: 28 }, (_, i) => [-563.9 + 3.75 * Math.cos(i * Math.PI / 14), -247.9 + 3.75 * Math.sin(i * Math.PI / 14)]), 1.2, 5.35, { c: '#c4c7c8', r: .6, m: .15, finish: FINISH.panels }, { solid: true, top: roofing });      // the round enclosure beside the drive
  const w = plane([-553.3, -247.6], [-529.2, -247.6], zPool), e = plane([-529.2, -247.6], [-529.2, -255.4], zPool); fin(s, [-554, -233.4], [-554, -253.8], 4.4, zPool, -552.7); glass(s, plane([-552.9, -234], [-552.9, -247.6], zPool), 0, 13.6, 2, 4.5, { id: 30 });
  glass(s, w, 0, w.L, 2.2, 99, { rows: [4.7, 5.9, 10.2], id: 34, share: 1 }); glass(s, e, 0, 6.6, 2.2, 99, { rows: [4.9, 6.2, 9], id: 44, share: 1 }); doors(s, e, 2, 4.4, 2.42); doors(s, w, 2.6, 7.6, 2.42); s.solid([[-566, -234], [-553, -234], [-553, -247.6], [-529.2, -247.6], [-529.2, -255]], 11, false);
  for (const y of every(-253, -248.4, 1.15)) for (const [a, b] of [[-553.2, -545], [-545, -539], [-539, -533], [-533, -530]]) beam(s, [a, y, zPool(a) - DEEP + .02], [b, y, zPool(b) - DEEP + .02]);
  for (const x of [-547.6, -541, -534.4]) post(s, x, -252.7, 2.3, zPool(x) - DEEP);
  // the fence of upright metal in front of the pool
  const L = [[-552.6, -252.2], [-540.2, -252.2], [-540.2, -247.7]]; for (let i = 0; i < 2; i++) { const [a, b] = [L[i], L[i + 1]], l = len(a, b); for (const m of every(0, l, .17)) { const x = mix(a[0], b[0], m / l), y = mix(a[1], b[1], m / l); s.box(x, y, 2.42, .09, .09, 1.55, steel); } s.solid([a, b], 3.95, false); }
}

// the wall towards the parking lot, south of the court
function west(s) {
  const a = plane([-529.2, -254.4], [-530.95, -270.2], zPark), b = plane([-530.95, -270.2], [-532.6, -295], seniorsZ); panels(s, a, 1.6, 4); panels(s, b, 1.6, 6); windowsAt(s, a, [[2.2, 4], [5.2, 6.1]], F + .1, 99, 50); glass(s, a, 7.5, a.L - .05, 2.2, 99, { rows: [4.7, F, 9.6], id: 54, share: .8 }); doors(s, a, 9, 11, 2.35);
  for (const [m, n] of [[3.5, 4.8], [5.3, 6.9]]) { sheet(s, a, m, n, 2.3, 4.55, door, .05); doors(s, a, m, n, 2.3, joint); } number(s, a, .5, 5.2); s.solid([[-529.2, -254.4], [-530.95, -270.2], [-532.6, -295]], 11, false);
  for (const y of every(-269.5, -255.4, 1.7)) beam(s, [-530, y, zPark(-530) - DEEP + .02], [-529, y, zPark(-529) - DEEP + .02]); for (const y of every(-294, -272, 1.7)) { const x = mix(-531, -532.5, (y + 270) / -25); beam(s, [x - .75, y, seniorsZ(x, y) - DEEP + .02], [x + .1, y, seniorsZ(x, y) - DEEP + .02]); }
}
const number = (s, w, m, z) => letters({ quad: (a, b, c, d, st) => s.panel(a, b, c, d, st) }, (u, v, d) => w.q(u, v, d), '7191', m, z, .42, .05, grey);
const name = (s, w, m, z, wide) => { const T = [...'MINORU CENTRE FOR ACTIVE LIVING'], h = .47, F = { quad: (a, b, c, d, st) => s.panel(a, b, c, d, st) }, W = T.map((c) => (c === ' ' ? .22 : textWidth(c, h))), gap = (wide - W.reduce((a, b) => a + b, 0)) / (T.length - 1); s.rod(w.q(m, z + h + .1, .1), w.q(m + wide, z + h + .1, .1), .05, white, 4); let u = m; T.forEach((c, i) => { if (c !== ' ') letters(F, (a, v, d) => w.q(a, v, d + .1), c, u, z, h, .06, grey); u += W[i] + gap; }); };

// the long wall towards Granville Avenue, its eastern end with the name, seen on photos
function south(s) {
  const w = plane([-532.6, -295], [-498.7, -298.85], seniorsZ), L = w.L, back = (l) => l.map(([a, b]) => [L - b, L - a]); panels(s, w, 1.4, 8); windowsAt(s, w, back([[3.3, 4.1], [8.3, 10.3], [11.5, 12.8]]), F + .1, 99, 60); windowsAt(s, w, back([[1.1, 2.1], [2.5, 3.3], [6.7, 7.7], [12.6, 13.9]]), 2.3, F - .1, 66);
  glass(s, w, L - 2.6, L, F + .1, 99, { rows: [10], bay: .9, id: 70 }); name(s, w, L - 8.8, F - .78, 8.4); s.solid([[-532.6, -295], [-498.7, -298.85]], 11, false);
}

// the seniors' lounge: tall glass that stands out below the wide roof towards the park
const edge = (y) => -487 + (y + 270) * .1646, back = (y) => edge(y) - 7, bay = (y) => edge(y) - 4.6;
function lounge(s) {
  const Y = [-298.85, -291.6, -274.1, -269.5], z = seniorsZ, a = plane([back(Y[0]), Y[0]], [back(Y[1]), Y[1]], z), g0 = plane([back(Y[1]), Y[1]], [bay(Y[1]), Y[1]], z), g = plane([bay(Y[1]), Y[1]], [bay(Y[2]), Y[2]], z), g1 = plane([bay(Y[2]), Y[2]], [back(Y[2]), Y[2]], z), b = plane([back(Y[2]), Y[2]], [back(Y[3]), Y[3]], z);
  panels(s, a, 1.4, 11); glass(s, a, 0, 1.4, F + .1, 99, { rows: [10], bay: .9, id: 72 }); windowsAt(s, a, [[5.2, 6.1]], F + .1, 99, 74); windowsAt(s, a, [[1.6, 2.7]], 4.7, F - .1, 75); windowsAt(s, a, [[4.6, 5.4]], 2.3, F - .1, 76); glass(s, a, 1.6, 2.7, 2.2, 4.6, { id: 77 }); doors(s, a, 1.6, 2.7, 2.2);
  for (const [w, i] of [[g0, 0], [g, 4], [g1, 12]]) { glass(s, w, 0, w.L, 1.7, F, { rows: [], id: 80 + i, st: w === g ? milk : pane, bay: 1.1 }); glass(s, w, 0, w.L, F, 99, { rows: [10], id: 90 + i, bay: 1.1 }); s.rod(w.q(0, F, .06), w.q(w.L, F, .06), .09, frame, 4); } doors(s, g, 13.6, 15.6, 2.45);
  panels(s, b, 1.6, 12); s.solid([a.q(0, 0), a.q(a.L, 0), g.q(0, 0), g.q(g.L, 0), b.q(0, 0), b.q(b.L, 0)].map((q) => q.slice(0, 2)), 11, false); eaves(s, -299.4, -270.8, 1.13, (y) => (y < -291.6 || y > -274.1 ? back(y) : bay(y)) - .1, (y) => edge(y) - 1.25, z); for (const y of [-299.4, -293.1, -286.7, -280.2, -273.6]) post(s, edge(y) - 1.35, y, 2, z(edge(y) - 1.35, y) - DEEP); post(s, back(-299.4) + 2.4, -299.9, 2, z(back(-299.4) + 2.4, -299.9) - DEEP);
}

// the wall with the house number and the main entrance beside it
function entrance(s) {
  const X = -486.1, y0 = -269.5, y1 = -254.2, z = zPark, w = plane([X, y0], [X, y1], z), c = plane([-494.2, y0], [X, y0], z), r = plane([X, y1], [-490, y1], z), g = plane([-490, y1], [-490, -247.4], zPark), k = plane([-490, -247.4], [-483.2, -247.4], zPool), at_ = (l) => l.map(([a, b]) => [a - y0, b - y0]);
  panels(s, c, 1.6, 13); panels(s, w, 1.6, 14); panels(s, r, 1.6, 15); panels(s, k, 1.6, 16); glass(s, c, 0, 2, 2, 99, { rows: [F], id: 100 }); windowsAt(s, w, at_([[-266.2, -265.2], [-264.1, -263.2], [-259.9, -258], [-256.8, -255.9]]), F + .1, 99, 102); windowsAt(s, w, at_([[-267.9, -267.1], [-265.5, -264.7], [-263.3, -262.7], [-261.3, -260.5]]), 2.8, F - .1, 108, milk); glass(s, w, 12, 13.9, 2.8, F - .1, { id: 112, bay: .95, st: milk }); number(s, w, 14, F - .65);
  glass(s, g, 0, g.L, 2.6, 99, { rows: [5.2, F + .2, 9.5], id: 114, share: 1, bay: 1.1 }); doors(s, g, .9, 5.6, 2.74); doors(s, g, 2.1, 4.4, 2.74); s.solid([[-494.2, y0], [X, y0], [X, y1], [-490, y1], [-490, -247.4], [-483.2, -247.4]], 11, false);
  eaves(s, -269.6, -248.2, 1.13, (y) => (y < y1 ? X : -490) - .1, () => -480.6, z); for (const y of [-265.9, -258.7, -251.5]) post(s, -480.7, y, 2.7, z(-480.7) - DEEP); for (const y of [-266, -258, -251]) s.lamp(-483.5, y, 2.72, 5, { reach: 10, power: .7, glow: false });
}

// the main block towards the track: the name, then a balcony along the fitness hall
function balcony(s) {
  const top = (x, y) => y < -220 ? zMain(x) : zMid(x), w = plane([-483.2, -247.4], [-483.2, -239.9], zPool), r = plane([-483.2, -239.9], [-487.5, -239.9], zPool), g = plane([-487.5, -239.9], [-487.5, -220], top), h = plane([-487.5, -220], [-487.5, -207.6], (x) => zMid(x)), n = plane([-487.5, -207.6], [-514.5, -207.6], (x) => zMid(x)), e = plane([-514.5, -207.6], [-514.5, -189.4], (x) => on(LOW, x) + .2);
  panels(s, w, 1.6, 17); panels(s, r, 1.6, 18); name(s, w, .4, F - .72, 6.7); glass(s, g, 0, g.L, 2.6, 6.2, { id: 120, bay: 1.2 }); glass(s, g, 0, g.L, 6.4, 99, { rows: [9.6], id: 126, bay: 1.2 }); glass(s, h, 0, h.L, 6.4, 99, { rows: [9.2], id: 134, bay: 1.2 }); sheet(s, h, 0, h.L, 1.6, 6.3, block); doors(s, h, 2.6, 3.8, 2.72); for (const [q, m] of [[g, 3], [g, 16.2], [h, 1.4]]) doors(s, q, m, m + 1, 6.5);
  panels(s, n, 1.6, 19, 0, n.L); glass(s, n, 0, 9, 6.4, 99, { rows: [9.2], id: 140 }); glass(s, e, 0, e.L, 2.6, 99, { rows: [5.4], id: 144, share: 1 }); s.solid([[-483.2, -247.4], [-483.2, -239.9], [-487.5, -239.9], [-487.5, -207.6], [-514.5, -207.6], [-514.5, -189.4]], 11, false);
  s.prism([[-487.6, -239.9], [-482.2, -239.9], [-482.2, -204.6], [-487.6, -204.6]], 6.1, 6.5, white, { top: paving }); const line = [[-482.3, -239.8, 6.5], [-482.3, -204.7, 6.5], [-487.5, -204.7, 6.5], [-487.5, -207.6, 6.5]]; s.railing(line, 1.08, steel, 1.7); for (let i = 0; i < 2; i++) { const [a, b] = [line[i], line[i + 1]]; for (const [p, q] of [[a, b], [b, a]]) s.panel([p[0], p[1], 6.58], [q[0], q[1], 6.58], [q[0], q[1], 7.5], [p[0], p[1], 7.5], { c: '#b9cfcb', r: .1 }, s.glass); }
  eaves(s, -247, -240.6, 1.13, () => -483.3, () => -482.5, zPool); eaves(s, -239.4, -220.7, 1.13, () => -487.6, () => -482.6, zMain); eaves(s, -219.4, -206.6, 1.13, () => -487.6, () => -482.6, zMid); for (const y of [-236.9, -230.2, -223.4, -216.7, -209.9]) post(s, -482.75, y, 2.7, top(-482.75, y) - DEEP);
}

// ---- the ground: raised terraces, higher to the north, with planted banks down to the paths and the field around them
const TREAD = [-262, -244];
function ground(s) {
  // south and west, a little above the lot: wall, edge of the paving, foot
  const W = [[[-565.8, -233.8], [-565.8, -235.4], [-566, -238.6]], [[-553.2, -233.8, 2.2], [-554.6, -235.4, 2.2], [-557, -239]], [[-553.2, -247.4, 2.35], [-554.6, -247.4, 2.3], [-557.6, -247.4]], [[-553.2, -253, 2.4], [-554.4, -254.6, 2.35], [-557, -258]], [[-541, -253, 2.42], [-541, -255.4, 2.4], [-542, -259.6]], [[-534, -253, 2.42], [-535, -256.4, 2.4], [-538, -260.4]], [[-529.4, -258, 2.35], [-534.2, -262, 2.35], [-537.2, -264.5]], [[-530.8, -270.2, 2.3], [-534.4, -270.2, 2.3], [-537.6, -270.4]], [[-532.5, -294.9, 2.2], [-536, -295.6, 2.15], [-539, -297.4]]];
  s.run(W.slice(0, 2), [paving, paving]); s.run(W.slice(1, 4), [bed, bed]); s.run(W.slice(3), [paving, paving]); s.box(-541.6, -258.3, 1.6, 8.6, 2.6, 1.1, curb, 0, { top: bed }); s.solid([[-545.9, -259.6], [-537.3, -259.6], [-537.3, -257], [-545.9, -257]], 2.7); s.ground([[-553.2, -247.4, 2.35], [-553.2, -253, 2.4], [-541, -253, 2.42], [-534, -253, 2.42], [-529.4, -258, 2.35], [-529, -247.4, 2.42]], paving);
  const S = [W.at(-1), [[-528, -295.4, 2.2], [-528, -298, 2.15], [-528.6, -301.4]], [[-513, -297.1, 2.2], [-513, -299.7, 2.15], [-512.6, -303.2]], [[-498.8, -298.7, 2.15], [-498.2, -301.4, 2.1], [-497.6, -305.4]]]; s.run(S, [bed, bed]);
  // the walk up to the entrance: wall, below the roof, lawn, walk, lawn, bank
  const E = [[[-498.8, -298.7, 2.15], [-491.6, -300.6, 2.05], [-485.6, -300.6], [-480.8, -300.6], [-473.6, -300.6], [-471.4, -300.6]], [[-498, -291.6, 2.2], [-490, -291.6, 2.15], [-485.6, -291.6, 1.95], [-480.8, -291.6, 1.95], [-473.4, -291.6, 2.1], [-470.4, -291.6]], [[-495.6, -280, 2.45], [-487.8, -280, 2.4], [-485.6, -280, 2.35], [-480.8, -280, 2.35], [-473.4, -280, 2.4], [-470.4, -280]], [[-494.4, -270.2, 2.7], [-486.2, -270.2, 2.7], [-485.6, -270.2, 2.68], [-480.8, -270.2, 2.68], [-473.6, -270.2, 2.68], [-470.8, -270.2]]];
  s.run(E, [paving, lawn, paving, lawn, bed]); const X = [-490.4, -486.2, -485.6, -480.8, -473.8], line = (y) => X.map((x) => [x, y, 2.72]); s.run([E.at(-1), [...line(TREAD[0]), [-471, TREAD[0]]]], [paving, paving, paving, paving, bed]);
  s.run([line(TREAD[0]), line(TREAD[1])], [paving, paving, paving, paving]); s.steps([-471, TREAD[0]], [-471, TREAD[1]], [-473.8, TREAD[0], 2.72], [-473.8, TREAD[1], 2.72], step);
  s.run([[...line(TREAD[1]), [-471, TREAD[1]]], [[-488, -222, 2.72], [-486.2, -222, 2.72], [-485.6, -222, 2.72], [-479, -222, 2.72], [-475, -222, 2.72], [-471, -222]], [[-488, -205.4, 2.72], [-486.2, -205.4, 2.72], [-485.6, -205.4, 2.72], [-479, -205.4, 2.72], [-476.6, -205.4, 2.72], [-471.6, -205.4]]], [paving, paving, paving, paving, bed]);
  s.ground([[-498.8, -298.7, 2.15], [-498.2, -301.4, 2.1], [-491.6, -300.6, 2.05]], bed); s.run([[[-498.2, -301.4, 2.1], [-497.6, -305.4]], [[-491.6, -300.6, 2.05], [-490.4, -305.4]], [[-485.6, -300.6], [-485.6, -305.2]]], [bed]);
  // the corner between the main block and the north hall
  s.ground([[-515, -208, 2.72], [-488, -208, 2.72], [-488, -205.4, 2.72], [-486.2, -205.4, 2.72], [-485.6, -205.4, 2.72], [-479, -205.4, 2.72], [-476.6, -205.4, 2.72], [-484, -199, 2.72], [-494.5, -195, 2.72], [-497.6, -188, 2.72], [-497.6, -170, 2.72], [-505.7, -170, 2.72], [-505.7, -189.2, 2.72], [-515, -189.2, 2.72]], paving);
  s.run([[[-476.6, -205.4, 2.72], [-471.6, -205.4]], [[-484, -199, 2.72], [-481, -195]], [[-494.5, -195, 2.72], [-491.4, -191.8]], [[-497.6, -188, 2.72], [-493.6, -187]], [[-497.6, -170, 2.72], [-493.6, -169]]], [lawn]);
  // the high terrace towards the field, with five wide ledges to sit on
  const N = [[[-497.6, -170, 2.72], [-497.6, -166.6, 2.72], [-497.6, -163]], [[-505.7, -170, 2.72], [-505.7, -166.4, 2.8], [-505.7, -162.8]], [[-529, -171.4, 3.55], [-529, -166.2, 3.55], [-529, -162.4]]]; s.run(N, [paving, bed]); s.ground([[-497.6, -170, 2.72], [-497.6, -166.6, 2.72], [-497.6, -163], [-493.6, -164.4], [-493.6, -169]], lawn);
  s.run([[[-529, -171.4, 3.55], [-529, -166.2, 3.55]], [[-553, -172.6, 3.62], [-553, -166.2, 3.62]]], [paving]); s.steps([-529, -162.4], [-553, -162.4], [-529, -166.2, 3.55], [-553, -166.2, 3.62], step, { rise: .42 });
  s.run([[[-553, -172.6, 3.62], [-553, -166.2, 3.62], [-553, -162.4]], [[-556.5, -172.8, 3.62], [-560.5, -166.4, 3.55], [-562.5, -162.6]], [[-556.5, -174, 3.6], [-562, -168, 3.5], [-568, -165]], [[-556.5, -187, 3.4], [-562.4, -187, 3.3], [-568.6, -187.2]]], [paving, bed]); s.panel([-568.6, -187.05, 1], [-556.5, -187.05, 1], [-556.5, -187.05, 3.4], [-568.6, -187.05, 1.6], block);
  // the ground ends below the walls: closed there down to the soil
  const skirt = [[-565.8, -233.8, 1.7], ...W.slice(1, 3).map((q) => q[0]), [-529, -247.4, 2.42], ...W.slice(6).map((q) => q[0]), ...S.slice(1).map((q) => q[0]), ...E.slice(1).map((q) => q[0]), [-490.4, TREAD[0], 2.72], [-490.4, TREAD[1], 2.72], [-488, -222, 2.72], [-488, -208, 2.72], [-515, -208, 2.72], [-515, -189.2, 2.72], [-505.7, -189.2, 2.72], [-505.7, -170, 2.72], [-529, -171.4, 3.55], [-553, -172.6, 3.62], [-556.5, -172.8, 3.62], [-556.5, -174, 3.6], [-556.5, -187, 3.4]];
  for (let i = 1; i < skirt.length; i++) { const [a, b] = [skirt[i - 1], skirt[i]]; s.panel([a[0], a[1], .8], [b[0], b[1], .8], b, a, curb); s.panel([b[0], b[1], .8], [a[0], a[1], .8], a, b, curb); }
  // low walls along the foot of the planted banks, rails beside the steps
  const low = (L, h = .42) => { for (let i = 0; i < L.length - 1; i++) { const [a, b] = [L[i], L[i + 1]], n = Math.ceil(len(a, b) / 6); for (let k = 0; k < n; k++) { const p = [0, 1].map((e) => [mix(a[0], b[0], (k + e) / n), mix(a[1], b[1], (k + e) / n)]), l = len(...p), o = [(p[1][1] - p[0][1]) / l * .15, -(p[1][0] - p[0][0]) / l * .15], z = p.map((q) => (s.land.at(...q, 20) ?? s.height(q)) + h); s.slab([[p[0][0] + o[0], p[0][1] + o[1], z[0]], [p[1][0] + o[0], p[1][1] + o[1], z[1]], [p[1][0] - o[0], p[1][1] - o[1], z[1]], [p[0][0] - o[0], p[0][1] - o[1], z[0]]], h + .6, { top: curb }); s.solid(p, Math.max(...z), false); } } };
  low([[-539, -297.4], [-528.6, -301.4], [-512.6, -303.2], [-497.6, -305.2], [-486.2, -305]]); low([[-485.9, -300], [-485.9, -271.4]], .3); low([[-480.5, -271.4], [-480.5, -300]], .3); low([[-471.4, -300.4], [-470.4, -291.6], [-470.4, -280], [-470.8, -270.2], [-471, -262.2]]); low([[-554.8, -238.6], [-557.3, -240.5], [-557.6, -247.4], [-557, -257.6]]); low([[-471, -243.8], [-471, -222], [-471.6, -205.4]]); low([[-493.8, -163.6], [-505.7, -162.8], [-528.8, -162.4]]); low([[-553.2, -162.4], [-562.5, -162.6], [-568, -165], [-568.6, -186.9]]);
  const rail = (a, b, za, zb) => { for (const h of [.5, .92]) s.rod([...a, za + h], [...b, zb + h], h > .6 ? .03 : .018, steel, 6); for (const t of [0, .5, 1]) s.rod([mix(a[0], b[0], t), mix(a[1], b[1], t), mix(za, zb, t) - .05], [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(za, zb, t) + .92], .025, steel, 6); };
  for (const y of [-261.6, -253, -244.4]) rail([-471.05, y], [-473.8, y], s.height([-471.05, y]), 2.72);
}

// shrubs on the banks and in the beds: [from, to, how wide, how high]
function planting(s) {
  const some = (i, k) => { const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); }, TONES = [[.07, .13, .035, 1], [.10, .15, .04, 1], [.05, .10, .035, 1], [.16, .15, .05, 1]]; let i = 0;
  const row = (a, b, wide, h) => { const L = len(a, b), o = [(b[1] - a[1]) / L, -(b[0] - a[0]) / L]; for (let m = .5; m < L; m += 1.15) for (let k = 0; k < 2; k++, i++) { const d = (some(i, 1) - .5) * wide, x = mix(a[0], b[0], m / L) + o[0] * d, y = mix(a[1], b[1], m / L) + o[1] * d, q = h * (.65 + some(i, 2) * .7); s.shrub(x, y, s.land.at(x, y, 20) ?? s.height([x, y]), .4 + some(i, 3) * .3, q, TONES[Math.floor(some(i, 4) * 4)]); } };
  row([-535.5, -297], [-528, -299.6], 2, .9); row([-528, -299.4], [-499, -302.6], 2.6, .9); row([-472.6, -243], [-472.8, -207], 1.8, .7); row([-507, -164.6], [-528, -164.4], 2, .9); row([-555, -164.6], [-561, -165], 2, 1.1); row([-565.5, -168], [-565.5, -186], 3, 1.2); row([-472, -298], [-472, -263], 1.8, .7); row([-555.4, -240], [-555.4, -254], 2.4, .9); row([-545.4, -258.3], [-537.8, -258.3], 1.8, .8);
  // the trees that the scan of 2024 shows and the map doesn't: east, north, height, on what
  for (const [x, y, h, z] of [[-476.5, -297.5, 4.1], [-478.5, -294.5, 6.7], [-473, -292.5, 2.9], [-479, -289.5, 8.1], [-472.5, -288.5, 5.5], [-479, -284.5, 6.4], [-473, -283.5, 3.2], [-472.6, -266.5, 7.4], [-472.4, -272.2, 5.5], [-544.5, -258.4, 7.4, 2.7], [-538.6, -258, 4.6, 2.7], [-556.2, -247.5, 6], [-556, -243.4, 5.4], [-560.5, -177.5, 3.3], [-560, -172.6, 3.1], [-565.5, -169.5, 2.4], [-562.5, -167, 2.2], [-555.5, -164.9, 4.7], [-492.8, -192.2, 3], [-472.8, -211.5, 2]]) s.tree(x, y, h, Math.min(2.2, h * .24), 0, z ?? s.land.at(x, y, 20) ?? s.height([x, y]));
}
