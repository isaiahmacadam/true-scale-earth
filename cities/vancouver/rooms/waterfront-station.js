// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Inside Waterfront Station: the great hall of 1914 behind the white columns, a lobby at each end, the long corridor from end to end, and
// the hall over the tracks at the back, where the ways to the trains and to the ferries part.
// Known: the plan (see waterfront-station-plan.js); in the hall Ionic columns and pilasters, a deep coffered ceiling, terrazzo floors, a clock
// at each end and landscape paintings of 1916 above the columns (the City's heritage statement); its colours, the three arches at each end
// and dark wooden shop fronts under them (a photo of 2010, looked at on 2026-12-24).
// Guessed: heights (read from that photo), which shop is where, benches, plants and signs, all of the hall over the tracks, fare gates.
// The paintings are by Adelaide Langford. Ours are simple mountain views of our own in their place, not copies. Shops have plain words, no real
// names. The stairs to the trains end at closed gates: there is no platform below yet.
// 3D made with: Claude Opus 5.6
import * as THREE from 'three';
import { Inside, OWN } from '../../../src/world/inside.js';
import { slim } from '../../../src/world/slim.js'; import { Kit } from '../../../src/world/kit.js';
import { rnd } from '../../../src/world/front.js';
import { FINISH } from '../../../src/world/site.js';
import { A, ANNEX, BAYS, DOOR, DOORS, E0, EAST, FLOOR as Z, GAP, HEAD, SILL, THROUGH, TOP, TURN, W1, back } from './parts/waterfront-station-plan.js';

const { PI, hypot, cos, sin, atan2, max, min } = Math, ALONG = PI / 2, DAY = [5.5, 24.5];
const cream = { c: '#eadcb8', r: .8 }, lime = { c: '#eee3c8', r: .85 }, rose = { c: '#b55f4b', r: .9 }, gold = { c: '#a98738', r: .6, m: .2 }, relief = { c: '#d6b868', r: .7 }, iron = { c: '#2c2a26', r: .5, m: .3 }, stone = { c: '#b5aa96', r: .3, finish: OWN.terrazzo }, base = { c: '#5b534a', r: .5 }, edge = { c: '#8d8578', r: .6 };
const oak = { c: '#4b2c1f', r: .45, finish: OWN.wood }, seatwood = { c: '#7a4a2b', r: .5, finish: OWN.wood }, brass = { c: '#b08d4a', r: .3, m: .8 }, steel = { c: '#9da3a4', r: .35, m: .7 }, black = { c: '#1f2224', r: .5 }, white = { c: '#f1ead9', r: .6, glow: .3 }, clear = { c: '#9db4b4' }, bulb = { c: '#ffe2b0', glow: 2 }, cove = { c: '#ffcf87', glow: 1.7 }, leaf = ['#3f5f36', '#567a45'].map((c) => ({ c, r: .85 })), clay = { c: '#a4583a', r: .9 }, soil = { c: '#3a3029', r: 1 };
const pale = { c: '#cfcabd', r: .85 }, tile = { c: '#98948a', r: .5, finish: OWN.terrazzo }, panel = { c: '#dcd6c6', r: .8, finish: OWN.tiles }, blue = { c: '#21425e', r: .5 }, step = { c: '#77736b', r: .8, finish: FINISH.concrete }, dim = { c: '#2a2b2c', r: .8, finish: FINISH.ribs }, screen = { c: '#1d252c', r: .3, finish: OWN.screen }, warm = { c: '#d8b887', r: .8, glow: .35 };
const goods = ['#b5482f', '#d6a13b', '#50703f', '#3c6580', '#d9cfb8', '#8a4a63'].map((c) => ({ c, r: .7 }));

// the great hall, between the faces of its walls; the heights of its columns, of the beam over them, of the painted band and of the ceiling
const U0 = W1 + .55, U1 = E0 - .55, V0 = 1.36, V1 = 17.9, COLUMN = 7.1, BEAM = 8.5, BAND = 10.35, LID = 11.1;
const ENDS = [4.87, 9.62, 14.37], POSTS = [2.5, 7.25, 12, 16.75], LOW = 7.4, WAY = 11.4;       // middles of the arches in the end walls and the columns between them; the ceiling of the lobbies; the corridor's near side
const NORTH = [53.3, 65.1];                                   // the lobby at the back
// the hall over the tracks has a direction of its own, along the back wall
const BETA = Math.atan(.2295), loc = (p, q) => [44 + p * cos(BETA) - q * sin(BETA), back(44) + p * sin(BETA) + q * cos(BETA)];
const OVER = [loc(-3.6, .35), [63.7, 35.75], [62.75, 39.65], [60.35, 39.15], [56.35, 56.3], [46.75, 54.05], [48.35, 48.0], [45.5, 47.45], [42.35, 49.4], [42.5, 41.4], loc(-3.6, 10.6)], FARE = [loc(4.6, .35), loc(4.6, 10.6), [45.6, 47.4]];
const AREAS = [[[1, WAY], [25.2, WAY], [25.2, V1], [1, V1]], [[25.2, 2], [37.2, 2], [37.2, V1], [25.2, V1]], [[37.2, 1], [81.2, 1], [81.2, V1], [37.2, V1]], [[81.2, 2], [93.6, 2], [93.6, V1], [81.2, V1]], [[93.6, WAY], [EAST.u, WAY], [EAST.u, V1], [93.6, V1]], [[NORTH[0], V1], [NORTH[1], V1], [NORTH[1], 35.2], [63.4, back(63.4) + .35], [NORTH[0], back(NORTH[0]) + .35]], OVER];
const within = (P, u, v) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > v) !== (P[j][1] > v) && u < (P[j][0] - P[i][0]) * (v - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; };

// Lamps hang low in the lobbies and at the back; in the great hall the light comes from the windows and from behind the cornice
export const light = { warm: [1, .84, .62], day: 2.9, lamps: .66 };

// --- things, each standing at 0, 0 and looking along x
const column = (k) => { k.box(1.12, .34, 1.12, base, 0, .17, 0).cyl(.55, .52, .2, 18, cream, 0, .44, 0).cyl(.43, .365, 6.1, 18, cream, 0, 3.59, 0).cyl(.41, .41, .08, 18, cream, 0, 6.5, 0).box(.78, .26, .74, cream, 0, 6.8, 0).box(.98, .15, 1.02, cream, 0, COLUMN - .075, 0); for (const z of [-.41, .41]) k.cyl(.185, .185, .82, 12, cream, 0, 6.76, z, 0, 0, PI / 2).cyl(.07, .07, .86, 8, edge, 0, 6.76, z, 0, 0, PI / 2); };
// what stands forward over a column: a piece of the beam, and above it a post with an ornament of dark metal
const crown = (k) => { k.box(.95, .5, 1.0, cream, -.02, COLUMN + .25, 0).box(.92, .42, .96, cream, -.04, COLUMN + .7, 0).box(1.12, .14, 1.2, cream, 0, COLUMN + 1.0, 0).box(1.3, .32, 1.36, cream, .05, BEAM - .16, 0).box(.3, BAND - BEAM, .84, cream, -.35, (BAND + BEAM) / 2, 0); k.cyl(.2, .2, .05, 14, iron, -.17, 9.45, 0, 0, 0, PI / 2); for (const d of [-1, 1]) { k.box(.04, .5, .05, iron, -.18, 9.45 + d * .42, 0).cyl(.08, .08, .05, 10, iron, -.17, 9.45 + d * .72, 0, 0, 0, PI / 2); for (const z of [-1, 1]) k.torus(.11, .022, iron, -.17, 9.45 + d * .42, z * .14, 0, PI / 2, PI * 2, 10); } };
const bench = (k) => { for (const z of [-.98, 0, .98]) { k.box(.5, .05, .06, seatwood, 0, .62, z).box(.05, .62, .06, seatwood, .22, .31, z).box(.05, .92, .06, seatwood, -.24, .46, z); } for (let i = 0; i < 5; i++) k.box(.085, .025, 2.0, seatwood, -.17 + i * .095, .44, 0); for (let i = 0; i < 4; i++) k.box(.022, .075, 2.0, seatwood, -.24, .56 + i * .1, 0); };
const tree = (k) => { k.cyl(.27, .4, .62, 16, clay, 0, .31, 0).cyl(.43, .43, .08, 16, clay, 0, .62, 0).cyl(.36, .36, .02, 14, soil, 0, .65, 0); for (const [x, z] of [[.05, .02], [-.05, -.03]]) k.rod([x, .6, z], [x * 3, 1.9, z * 4], .025, seatwood, 5); for (let i = 0; i < 70; i++) { const a = i * 2.4, r = .18 + .55 * rnd(i, 3), y = 1.55 + rnd(i, 5) * 1.35, g = new THREE.SphereGeometry(1, 4, 3); g.scale(.13, .02, .06); k.add(g, leaf[i % 2], cos(a) * r, y, sin(a) * r, 0, -a, .7 - rnd(i, 8) * 1.4); } };
const pendant = (k) => { k.cyl(.012, .012, 1.0, 5, black, 0, .5, 0).cyl(.12, .12, .03, 12, brass, 0, 0, 0); const g = new THREE.SphereGeometry(.19, 14, 10); k.add(g, bulb, 0, -.17, 0); };
const board = (k) => { k.box(.08, 1.5, 1.15, black, 0, 1.45, 0).box(.01, 1.3, 1.0, screen, .045, 1.45, 0).box(.01, 1.3, 1.0, screen, -.045, 1.45, 0); for (const z of [-.5, .5]) k.box(.05, .8, .05, black, 0, .4, z); };
const ticket = (k) => { k.box(.55, 1.75, .8, blue, 0, .875, 0).box(.02, .36, .46, screen, .28, 1.38, 0).box(.03, .12, .5, steel, .28, .98, 0).box(.02, .1, .8, white, .28, 1.66, 0); };
const gate = (k) => { k.box(1.7, 1.0, .22, steel, 0, .5, 0).box(1.72, .04, .24, black, 0, 1.02, 0).box(.02, .1, .1, { c: '#7fd08c', glow: .8 }, -.86, .9, 0); };
const dentil = (k) => { k.box(.12, .12, .15, cream, .06, .06, 0); };

export async function build(rest = async () => {}, { bare = false } = {}) {
  const b = new Inside({ x: A[0], y: A[1], a: TURN, levels: [Z, Z + 11.6] }, { bare }), S = b.k[0], F = S.F;
  b.gate = [[-1, 10.6], [24, 10.6], [24, .5], [95, .5], [95, 10.6], [119, 10.6], [119, 18.6], [66, 18.6], [65.5, 41], [61.5, 41], [58, 58], [45, 55.6]];
  b.level = (u, v, z) => z > Z - .6 && z < Z + 4 && AREAS.some((p) => within(p, u, v)) ? 0 : -1;
  floors(b); await rest(); hall(b); await rest(); ceiling(b); await rest(); shops(b); await rest(); lobbies(b); await rest(); corridors(b); await rest(); north(b); over(b); await rest(); furnish(b); clocks(b);
  b.walk = [[59.2, -7], [59.2, -3.6], [59.2, 0], [59.2, 3.4, 0], [57, 9.6, 0], [46, 9.6, 0], [35.4, 9.62, 0], [35, 14.4, 0], [28, 14.6, 0], [3, 14.6, 0], [28, 14.6, 0], [35, 14.4, 0], [46, 14.4, 0], [57, 14.4, 0], [70, 14.4, 0], [84, 14.4, 0], [92, 14.6, 0], [114, 14.2, 0], [116.4, 13.07, 0], [120.6, 13.07], [116.4, 13.07, 0], [114, 14.2, 0], [92, 14.6, 0], [84, 14.4, 0], [66, 14.4, 0], [59.2, 15, 0], [59.2, 20, 0], [58.5, 31, 0], [56.5, 38, 0], [53.6, 45, 0], [50.6, 53, 0]];
  return b;
}

// --- walls with arches. f runs along the wall, its near side looks into the room; m: the middles of the arches between p0 and p1
const ARCH = { w: 3.65, spring: 4.95 };
function arches(b, f, m, p0, p1, { w = ARCH.w, spring = ARCH.spring, top = COLUMN, deep = .3, wall = cream, ring = true } = {}) {
  if (b.bare) return; const F = b.k[0].F, r = w / 2; m.forEach((c, i) => {
    const a = i ? (m[i - 1] + c) / 2 : p0, e = i < m.length - 1 ? (m[i + 1] + c) / 2 : p1; F.arch(f, a, Z, e, Z + top, [c - r, Z, c + r, Z + spring], deep, { wall, n: 14 }); if (!ring) return;
    for (let k = 0; k < 14; k++) { const p = [k, k + 1].map((j) => { const t = PI * (1 - j / 14); return [cos(t), sin(t)]; }), at = ([x, y], R, d) => f(c + x * R, Z + spring + y * R, d), [q, s] = p; F.quad(at(q, r, .07), at(s, r, .07), at(s, r + .3, .07), at(q, r + .3, .07), lime).quad(at(q, r + .3, .07), at(s, r + .3, .07), at(s, r + .3, 0), at(q, r + .3, 0), lime); }
    for (const s of [-1, 1]) { const u = c + s * (r + .16); F.block(f, u - .2, Z, u + .2, Z + .34, 0, .1, base).block(f, u - .19, Z + spring - .22, u + .19, Z + spring, -.02, .12, lime); }
  });
}
// a run of walls that you bump into, leaving out the openings [from, to] along each
const line = (b, a, e, gaps = [], high = 11, low = -.2) => { const l = hypot(e[0] - a[0], e[1] - a[1]), at = (t) => [a[0] + (e[0] - a[0]) * t / l, a[1] + (e[1] - a[1]) * t / l]; let t = 0; for (const [p, q] of [...gaps, [l, l]]) { if (p > t + .01) b.stop(0, ...at(t), ...at(p), high, low); t = q; } };
const rect = (b, a, e, h0, h1, st, d = 0) => { if (b.bare) return null; const f = b.k[0].frame(a, e); b.k[0].F.rect(f, 0, Z + h0, f.l, Z + h1, d, st); return f; };

function floors(b) {
  const hole = [[[26.4, 2.8], [32.6, 2.8], [32.6, 8.2], [26.4, 8.2]]], down = [[loc(-3.4, 4.2), loc(3, 4.2), loc(3, 7.4), loc(-3.4, 7.4)]];
  AREAS.forEach((p, i) => b.deck(0, p, i === 1 ? hole : i === 6 ? down : [], { top: i === 6 ? tile : stone, edge: pale })); const S = b.k[0];
  stairs(b, (p, q) => [32.6 - p, 2.8 + q], 6.2, 5.4, 'metro'); stairs(b, (p, q) => loc(3 - p, 4.2 + q), 6.4, 3.2, 'trains');
  // bands of darker stone round the great hall
  if (!b.bare) for (const [u0, v0, u1, v1] of [[U0 + 1.1, V0 + 1.2, U1 - 1.1, V0 + 1.45], [U0 + 1.1, V1 - 1.45, U1 - 1.1, V1 - 1.2], [U0 + 1.1, V0 + 1.45, U0 + 1.35, V1 - 1.45], [U1 - 1.35, V0 + 1.45, U1 - 1.1, V1 - 1.45]]) S.box(u0, v0, -.05, u1, v1, .006, edge);
}
// Stairs down to a closed gate: `at` turns metres down the stairs and across them into a place
function stairs(b, at, l, w) {
  const S = b.k[0], n = 18, deep = 3.3, t = l * .8 / n; b.rail(0, [at(0, 0), at(l, 0), at(l, w), at(0, w)], { glass: clear, steel, posts: 1.8 }); b.stop(0, ...at(0, 0), ...at(0, w), 1.1); if (b.bare) return; const F = S.F, q = (p, x, h) => S.frame(at(p, x), at(p + .1, x))(0, Z + h, 0);
  for (let i = 0; i < n; i++) { const h = -(i + 1) * deep / n; F.quad(q(i * t, 0, h), q(i * t + t, 0, h), q(i * t + t, w, h), q(i * t, w, h), step).quad(q(i * t, 0, h), q(i * t, w, h), q(i * t, w, h + deep / n), q(i * t, 0, h + deep / n), edge); }
  F.quad(q(l * .8, 0, -deep), q(l, 0, -deep), q(l, w, -deep), q(l * .8, w, -deep), tile).quad(q(l - .02, 0, -deep), q(l - .02, w, -deep), q(l - .02, w, 0), q(l - .02, 0, 0), dim); for (const x of [0, w]) F.quad(q(0, x, -deep), q(l, x, -deep), q(l, x, 0), q(0, x, 0), pale); for (const x of [.08, w / 2, w - .08]) S.rod([...at(.1, x), .9], [...at(l * .8, x), .9 - deep], .03, steel, 6);
  for (const x of [w * .25, w * .75]) S.rod([...at(l - .1, x - .8), -.5], [...at(l - .1, x + .8), -.5], .04, bulb, 5); for (let i = 0; i <= 4; i++) S.rod([...at(-.02, w * i / 4), 0], [...at(-.02, w * i / 4), 1.1], .025, steel, 5); S.rod([...at(-.02, 0), 1.1], [...at(-.02, w), 1.1], .03, steel, 6); b.pane(0, ...at(-.02, 0), ...at(-.02, w), .1, 1.05, clear);
}

function hall(b) {
  const S = b.k[0], F = S.F, mids = BAYS.map((u) => U1 - u), corners = [[U0, V0], [U0, V1], [U1, V1], [U1, V0]];
  // towards the street: a tall window in every bay, doors in the middle three
  if (!b.bare) { const f = S.frame([U1, V0], [U0, V0]); mids.forEach((m, i) => { const door = DOORS.includes(i), w = door ? 1.3 : 1, a = i ? (mids[i - 1] + m) / 2 : f.l, e = i < 10 ? (mids[i + 1] + m) / 2 : 0, lo = door ? 0 : .7; F.hole(f, e, Z, a, Z + COLUMN, [m - w, Z + lo, m + w, Z + 5.8], .36, { wall: cream }); for (const s of [-1, 1]) F.bar(f, m + s * (w + .12) - .1, Z + lo, m + s * (w + .12) + .1, Z + 5.8, 0, .07, lime); F.block(f, m - w - .22, Z + 5.8, m + w + .22, Z + 6.05, 0, .14, lime); if (!door) F.block(f, m - w - .2, Z + .55, m + w + .2, Z + .7, 0, .2, lime); const u = BAYS[i]; if (!door) b.pane(0, u - w, 1.08, u + w, 1.08, .7, 5.8, clear); else { b.pane(0, u - w, 1.08, u + w, 1.08, 2.7, 5.8, clear); for (const s of [-1, 1]) { b.pane(0, u + s * (w - .05), 1.1, u + s * (w - .12), 2.3, .1, 2.6, clear); S.box(u + s * (w - .04), 1.1, .02, u + s * (w - .1), 2.3, .22, oak).box(u + s * (w - .04), 1.1, 2.5, u + s * (w - .1), 2.3, 2.62, oak).box(u + s * (w - .04), 2.2, .02, u + s * (w - .1), 2.3, 2.62, oak); } } }); F.block(f, 0, Z, mids[6] - 1.3, Z + .34, 0, .06, base).block(f, mids[4] + 1.3, Z, f.l, Z + .34, 0, .06, base); }
  line(b, [U0, V0], [U1, V0], DOORS.map((i) => [BAYS[i] - 1.3 - U0, BAYS[i] + 1.3 - U0])); for (const i of DOORS) { b.door(0, BAYS[i] - 1.3, 1, BAYS[i] + 1.3, 1); for (const s of [-1, 1]) b.stop(0, BAYS[i] + s * 1.3, .8, BAYS[i] + s * 1.24, 2.3); } b.stop(0, W1, 1, BAYS[4] - 1.3, 1, 11, -14); b.stop(0, BAYS[4] + 1.3, 1, BAYS[5] - 1.3, 1, 11, -14).stop(0, BAYS[5] + 1.3, 1, BAYS[6] - 1.3, 1, 11, -14).stop(0, BAYS[6] + 1.3, 1, E0, 1, 11, -14);
  // towards the tracks: an arch in every bay, the middle three lead on
  if (!b.bare) arches(b, S.frame([U0, V1], [U1, V1]), BAYS.map((u) => u - U0), 0, U1 - U0, { w: 3.0, spring: 4.6 }); const gaps = DOORS.map((i) => [BAYS[i] - 1.5 - U0, BAYS[i] + 1.5 - U0]); line(b, [U0, V1], [U1, V1], gaps);
  // both ends: three arches, the engaged columns between them
  for (const [u, o, a, e] of [[U0, W1 - .2, [U0, V0], [U0, V1]], [U1, E0 + .2, [U1, V1], [U1, V0]]]) { const m = a[1] < e[1] ? ENDS.map((v) => v - V0) : ENDS.map((v) => V1 - v).reverse(); if (!b.bare) arches(b, S.frame(a, e), m, 0, V1 - V0, { deep: abs(o - u) }); for (const x of [u, o]) line(b, [x, V0], [x, V1], ENDS.map((v) => [v - ARCH.w / 2 - V0, v + ARCH.w / 2 - V0])); for (const v of ENDS) for (const s of [-1, 1]) b.stop(0, u, v + s * ARCH.w / 2, o, v + s * ARCH.w / 2, 7); }
  const stand = (u, v, way) => { b.put(0, 'column', column, u + cos(way) * .42, v + sin(way) * .42, way).put(0, 'crown', crown, u + cos(way) * .42, v + sin(way) * .42, way); const x = u + cos(way) * .42, y = v + sin(way) * .42; b.solid(0, x - .52, y - .52, x + .52, y + .52); };
  for (const v of POSTS) { stand(U0, v, 0); stand(U1, v, PI); } for (let i = 1; i < 11; i++) { stand(W1 + i * GAP, V0, ALONG); stand(W1 + i * GAP, V1, -ALONG); }
  if (b.bare) return;
  // the beam on the columns, the painted band above it, the cornice under the ceiling
  const L = corners.map((p) => b.at(...p)), ring = [...L, L[0], L[1]].slice(0, 5), mould = (p, st) => F.cornice([L[0], L[1], L[2], L[3]].reverse(), p.map(([d, h]) => [-d, Z + h]), st);
  mould([[0, COLUMN], [.14, COLUMN], [.14, COLUMN + .48], [.2, COLUMN + .5], [.2, COLUMN + .92], [.34, COLUMN + 1.0], [.34, COLUMN + 1.08], [.62, COLUMN + 1.2], [.66, BEAM - .06], [.66, BEAM], [0, BEAM]], cream); mould([[0, BEAM], [0, BAND]], rose); mould([[0, BAND - .28], [.08, BAND - .24], [.12, BAND - .02], [.34, BAND + .12], [.4, BAND + .3], [.4, LID]], cream); mould([[.3, BEAM + .01], [.42, BEAM + .01], [.42, BEAM + .05]], cove); void ring; for (let u = U0 + 1; u < U1; u += 1.75) for (const v of [V0 + .5, V1 - .5]) b.lamp(0, u, v, BEAM + .25, 1.5); for (const v of [4, 7.25, 12, 15]) for (const u of [U0 + .5, U1 - .5]) b.lamp(0, u, v, BEAM + .25, 1.5);
  for (const [a, e] of [[[U0, V0], [U0, V1]], [[U0, V1], [U1, V1]], [[U1, V1], [U1, V0]], [[U1, V0], [U0, V0]]]) { const l = hypot(e[0] - a[0], e[1] - a[1]), n = Math.round(l / .34), w = atan2(e[1] - a[1], e[0] - a[0]) - ALONG; for (let i = 0; i < n; i++) { const t = (i + .5) / n; b.put(0, 'dentil', dentil, a[0] + (e[0] - a[0]) * t + cos(w) * .33, a[1] + (e[1] - a[1]) * t + sin(w) * .33, w, COLUMN + 1.05); } }
  // pictures along both long walls, gilded reliefs at the ends
  const north = S.frame([U0, V1], [U1, V1]), south = S.frame([U1, V0], [U0, V0]); BAYS.forEach((u, i) => { picture(F, north, u - U0, i); picture(F, south, U1 - u, i + 11); });
  for (const f of [S.frame([U0, V0], [U0, V1]), S.frame([U1, V1], [U1, V0])]) for (const [k, v] of [4.87, 9.62, 14.37].entries()) garland(F, f, f.l - (v - V0) > 0 ? (f === f && k >= 0 ? v - V0 : 0) : 0, k === 1);
}
const abs = Math.abs;
// A framed view of mountains: sky, a far range with snow, a nearer one, woods or a lake
function picture(F, f, m, id) {
  const w = .92, h0 = Z + 9.0, h1 = Z + 9.86, d = .05, at = (x, y, e = d) => f(m + (x * 2 - 1) * w, h0 + y * (h1 - h0), e), col = (c) => ({ c, r: .8 }), r = (k) => rnd(id, k), dusk = r(1) < .35, sky = dusk ? ['#d8b48c', '#c9b3a4', '#8f9cab'] : ['#cfd3c4', '#b3c3c8', '#8aa5b5'];
  F.block(f, m - w - .1, h0 - .1, m + w + .1, h1 + .1, 0, .04, cream); F.block(f, m - w - .1, h1, m + w + .1, h1 + .1, .03, .1, gold).block(f, m - w - .1, h0 - .1, m + w + .1, h0, .03, .1, gold).block(f, m - w - .1, h0, m - w, h1, .03, .1, gold).block(f, m + w, h0, m + w + .1, h1, .03, .1, gold);
  sky.forEach((c, i) => F.quad(at(0, .3 + i * .235), at(1, .3 + i * .235), at(1, .3 + (i + 1) * .234), at(0, .3 + (i + 1) * .234), col(c)));
  const range = (n, lo, up, c, e, snow) => { for (let i = 0; i < n; i++) { const x = (i + .5 + (r(i + n) - .5) * .5) / n, y = lo + (up - lo) * (.55 + .45 * r(i * 3 + n)), g = .75 / n, a = max(0, x - g), z = min(1, x + g), foot = (t) => y - (y - .2) * abs(t - x) / g; F.quad(at(a, .2, e), at(x, .2, e), at(x, y, e), at(a, foot(a), e), col(c[0])).quad(at(x, .2, e), at(z, .2, e), at(z, foot(z), e), at(x, y, e), col(c[1])); if (snow) { const s = .32 * (y - .2); F.tri(at(x - g * .32 * .9, y - s, e + .004), at(x + g * .08, y - s * .7, e + .004), at(x, y, e + .004), col('#e9e6dc')).tri(at(x + g * .08, y - s * .7, e + .004), at(x + g * .28, y - s * .95, e + .004), at(x, y, e + .004), col('#c7cbd0')); } } };
  range(3 + (id % 2), .42, .92, ['#7d8792', '#626d7c'], d + .006, true); range(5, .28, .52, ['#5d6f63', '#4a5a55'], d + .014, false); const lake = r(9) < .55; F.quad(at(0, 0, d + .02), at(1, 0, d + .02), at(1, .26, d + .02), at(0, .24, d + .02), col(lake ? '#6f8d95' : '#6e7350')); if (lake) F.quad(at(.2, .1, d + .024), at(.75, .1, d + .024), at(.7, .14, d + .024), at(.25, .14, d + .024), col('#9db3b4'));
  for (let i = 0; i < 9; i++) { const x = r(i + 20) < .5 ? r(i + 31) * .3 : 1 - r(i + 31) * .3, y = .02 + r(i + 40) * .12, t = .26 + r(i + 50) * .26; F.tri(at(max(0, x - .025), y, d + .03), at(min(1, x + .025), y, d + .03), at(min(.99, max(.01, x)), y + t, d + .03), col(i % 2 ? '#2f4233' : '#3b4f39')); }
}
// a gilded relief: a garland between two rosettes. With the clock in the middle bay only its ends show
function garland(F, f, m, clock) {
  const h = Z + 9.42, r = (u0, z0, u1, z1, d0, d1, st) => F.block(f, m + u0, h + z0, m + u1, h + z1, d0, d1, st); r(-1.55, -.42, 1.55, .42, 0, .04, cream); r(-1.45, -.33, 1.45, .33, .03, .055, relief); const n = 16; for (let i = 0; i < n; i++) { const x = -1.1 + 2.2 * i / (n - 1), y = .16 - .34 * (1 - (x / 1.1) ** 2), s = .055 + .03 * rnd(i, 2); if (clock && abs(x) < .95) continue; r(x - s, y - s, x + s, y + s, .05, .1, gold); }
  for (const x of [-1.22, 1.22]) for (let k = 0; k < 5; k++) { const a = k * 1.257; r(x + cos(a) * .12 - .05, sin(a) * .12 - .05, x + cos(a) * .12 + .05, sin(a) * .12 + .05, .05, .1, gold); }
}

// deep coffers: broad beams from column to column, and six small fields between them
function ceiling(b) {
  if (b.bare) return; const S = b.k[0], n = 9, w = (U1 - U0) / n, V = [V0, ...POSTS, V1], fill = { c: '#cfd0cc', r: .9 }; S.box(U0, V0, LID, U1, V1, LID + .1, fill);
  for (let i = 1; i < n; i++) S.box(U0 + i * w - .36, V0, BAND + .06, U0 + i * w + .36, V1, LID, cream).box(U0 + i * w - .46, V0, BAND + .3, U0 + i * w + .46, V1, BAND + .42, lime); for (const v of POSTS) S.box(U0, v - .36, BAND + .06, U1, v + .36, LID, cream).box(U0, v - .46, BAND + .3, U1, v + .46, BAND + .42, lime);
  for (let i = 0; i < n; i++) for (let j = 1; j < 4; j++) { const u = U0 + i * w, v0 = V[j] + .36, v1 = V[j + 1] - .36; for (const t of [1 / 3, 2 / 3]) S.box(u + .36 + (w - .72) * t - .15, v0, LID - .3, u + .36 + (w - .72) * t + .15, v1, LID, lime); S.box(u + .36, (v0 + v1) / 2 - .15, LID - .3, u + w - .36, (v0 + v1) / 2 + .15, LID, lime); }
}

// --- shops: a front of dark wood under an arch, and a small lit room behind it that nobody can enter
function shop(b, a, e, name, id, { high = 2.65, deep = 2.4, top = 4.3, wood = oak } = {}) {
  b.stop(0, ...a, ...e, 7); if (b.bare) return; const S = b.k[0], f = S.frame(a, e), F = S.F, l = f.l, way = atan2(e[1] - a[1], e[0] - a[0]) - ALONG, n = max(3, Math.round(l / 1.05)), w = l / n, door = n >> 1, glass = (u0, u1, h0, h1) => b.G.quad(f(u0, Z + h0, .02), f(u1, Z + h0, .02), f(u1, Z + h1, .02), f(u0, Z + h1, .02), clear);
  for (let i = 0; i < n; i++) if (i !== door) F.block(f, i * w, Z, i * w + w, Z + .85, -.04, .06, wood).block(f, i * w + .14, Z + .16, i * w + w - .14, Z + .7, .05, .09, wood); else F.block(f, i * w + .05, Z, i * w + w - .05, Z + .25, -.02, .05, wood).block(f, i * w + w - .22, Z + .95, i * w + w - .17, Z + 1.3, .05, .13, brass);
  for (let i = 0; i <= n; i++) F.block(f, max(0, i * w - .06), Z, min(l, i * w + .06), Z + high, -.05, .09, wood); F.block(f, 0, Z + high, l, Z + high + .5, -.06, .16, wood).block(f, 0, Z + high + .5, l, Z + high + .58, -.06, .22, wood); glass(0, l, .2, high); if (top > high + .7) glass(0, l, high + .58, top);
  const m = [(a[0] + e[0]) / 2 + cos(way) * .17, (a[1] + e[1]) / 2 + sin(way) * .17]; b.words(0, name, ...m, high + .13, min(.26, (l - .4) / (name.length * .84)), way, white);
  const box = (h0, h1, d0, d1, u0, u1, st) => F.block(f, u0, Z + h0, u1, Z + h1, -d1, -d0, st, { back: true }); F.rect(f, 0, Z, l, Z + top, -deep, warm).quad(f(0, Z + top, 0), f(l, Z + top, 0), f(l, Z + top, -deep), f(0, Z + top, -deep), lime).quad(f(0, Z + .01, 0), f(l, Z + .01, 0), f(l, Z + .01, -deep), f(0, Z + .01, -deep), tile); for (const u of [0, l]) F.quad(f(u, Z, 0), f(u, Z, -deep), f(u, Z + top, -deep), f(u, Z + top, 0), pale);
  box(0, 1.05, 1.0, 1.5, .4, l - .4, wood); box(1.05, 1.1, .95, 1.55, .3, l - .3, edge); for (const h of [1.35, 1.8, 2.25]) { box(h, h + .035, deep - .32, deep - .02, .3, l - .3, wood); for (let i = 0; i < l * 3.4; i++) if (rnd(id, i, h * 20) < .85) { const u = .36 + i * .29; if (u + .2 < l - .3) box(h + .035, h + .14 + rnd(i, id, h * 9) * .2, deep - .28, deep - .08, u, u + .2, goods[Math.floor(rnd(id + 3, i, h * 7) * 6)]); } }
  for (let i = 0; i < 3; i++) { const c = f(l * (i + .5) / 3, 0, -1.2), [u, v] = b.own(c[0], c[1]); b.put(0, 'lamp', (k) => { k.cyl(.01, .01, 1.3, 4, black, 0, .75, 0).cyl(.17, .05, .16, 12, brass, 0, .08, 0).cyl(.06, .06, .05, 8, bulb, 0, .02, 0); }, u, v, 0, 2.3); } b.person({ k: 0, u: m[0] - cos(way) * 2.05, v: m[1] - sin(way) * 2.05, way, clip: 'stand', hours: [6.5, 20], role: 'gather', top: ['#2f4a3a', '#5a2d2a', '#34435a'][id % 3] });
}
function shops(b) { const N = ['COFFEE', 'NEWS', 'BAKERY', 'SANDWICHES', '', '', '', 'FLOWERS', 'JUICE', 'TICKETS', 'INFORMATION']; BAYS.forEach((u, i) => { if (N[i]) shop(b, [u - 1.5, V1 + .3], [u + 1.5, V1 + .3], N[i], i, { top: 6.1 }); }); }

// --- a lobby at each end. The west one has the stairs to the metro, in the east one a restaurant stands behind two of the arches
const crossing = (b, u, u2, deep = .5) => { const f = (p, q) => b.k[0].frame(p, q); if (!b.bare) { arches(b, f([u, WAY], [u, V1]), [3.25], 0, V1 - WAY, { w: 4.6, spring: 2.75, top: LOW, deep, ring: false }); arches(b, f([u2, V1], [u2, WAY]), [3.25], 0, V1 - WAY, { w: 4.6, spring: 2.75, top: LOW, deep: .01, ring: false }); } for (const v of [WAY + .95, V1 - .95]) b.stop(0, min(u, u2), v, max(u, u2), v); for (const x of [u, u2]) b.stop(0, x, WAY - .02, x, WAY + .95).stop(0, x, V1 - .95, x, V1); };
function lobbies(b) {
  const S = b.k[0];
  for (const [u0, u1, o] of [[25.2, W1 - .2, 1], [E0 + .2, 93.6, 0]]) {
    line(b, [u0, 2], [u1, 2]); line(b, [u0, V1], [u1, V1]); const x = o ? u0 : u1; line(b, [x, 2], [x, WAY]); if (b.bare) continue;
    rect(b, [u1, 2], [u0, 2], 0, LOW, lime); rect(b, [u0, V1], [u1, V1], 0, LOW, lime); rect(b, ...(o ? [[x, 2], [x, WAY]] : [[x, WAY], [x, 2]]), 0, LOW, lime); const y = o ? u1 : u0; arches(b, S.frame(...(o ? [[y, V1], [y, V0]] : [[y, V0], [y, V1]])), o ? ENDS.map((v) => V1 - v).reverse() : ENDS.map((v) => v - V0), 0, V1 - V0, { deep: .01, top: LOW, wall: lime });
    S.box(u0, 2, LOW, u1, V1, LOW + .1, cream); for (const v of [2.2, 7.25, 12, V1 - .2]) S.box(u0, v - .25, LOW - .45, u1, v + .25, LOW, cream); for (let i = 0; i < 4; i++) { const u = u0 + (u1 - u0) * i / 3; S.box(max(u0, u - .25), 2, LOW - .45, min(u1, u + .25), V1, LOW, cream); }
    for (const i of [.5, 1.5, 2.5]) for (const v of [4.7, 9.6, 14.9]) b.put(0, 'pendant', pendant, u0 + (u1 - u0) * i / 3, v, 0, LOW - 1.0);
  }
  if (!b.bare) { b.words(0, 'METRO', 25.24, 5.5, 3.3, .5, 0, base); b.words(0, 'AIRPORT TRAINS', 25.24, 5.5, 2.75, .26, 0, base); }
  shop(b, [82.6, 11.7], [82.6, 2.1], 'RESTAURANT', 21, { deep: 3.4, top: 4.4 }); line(b, [82.6, 11.7], [93.6, 11.7]); if (!b.bare) { rect(b, [93.6, 11.7], [82.6, 11.7], 0, LOW, oak, 0); rect(b, [82.6, 11.7], [82.6, 2], 4.4, LOW, lime); const f = S.frame([93.6, 11.7], [82.6, 11.7]); for (let i = 0; i < 8; i++) S.F.block(f, i * 1.37 + .15, Z + .3, i * 1.37 + 1.22, Z + 2.5, 0, .05, seatwood); S.F.block(f, 0, Z + 2.8, f.l, Z + 2.95, 0, .1, brass); }
}

// --- the corridor from one end of the building to the other: a row of arches, shops on the street side
function corridors(b) {
  const S = b.k[0], H = 5.9;
  for (const [u0, u1, west] of [[1, 25.2, 1], [93.6, EAST.u, 0]]) {
    crossing(b, west ? u0 + 24.2 : u0, west ? u0 + 23.7 : u0 + .5); const n = 5, w = (u1 - u0) / n; for (let i = 1; i < n; i++) crossing(b, u0 + i * w + .2, u0 + i * w - .2, .4); line(b, [u0, V1], [u1, V1]);
    if (!b.bare) { const e = west ? u1 : 117.2; rect(b, [u0, V1], [e, V1], 0, H, lime); S.box(u0, WAY, H, e, V1, H + .1, cream); for (let i = 0; i < n; i++) { b.put(0, 'pendant', pendant, u0 + (i + .5) * w, 14.65, 0, H - 1.0); const f = S.frame([u0, V1], [u1, V1]), m = (i + .5) * w; S.F.block(f, m - 1.5, Z + .9, m + 1.5, Z + 2.6, 0, .04, cream).block(f, m - 1.4, Z + 1.0, m + 1.4, Z + 2.5, .03, .06, rnd(i, west) < .5 ? { c: '#7f8f94', r: .7 } : { c: '#a08a6b', r: .7 }); } }
    const names = west ? ['SHOE REPAIR', 'BOOKS', 'NOODLES', 'KEYS', 'HAIRDRESSER'] : ['CHOCOLATE', 'SOUP', 'GIFTS', 'SALADS', 'POSTCARDS']; for (let i = 0; i < n; i++) { const a = u0 + i * w + .9, e = u0 + i * w + w - .9; shop(b, [e, WAY], [a, WAY], names[i], 30 + i + west * 7, { top: 4.2, deep: 2.0 }); if (!b.bare) { rect(b, [e, WAY], [a, WAY], 4.2, H, lime); rect(b, [a, WAY], [u0 + i * w, WAY], 0, H, lime); rect(b, [u0 + i * w + w, WAY], [e, WAY], 0, H, lime); } b.stop(0, u0 + i * w, WAY, a, WAY).stop(0, e, WAY, u0 + i * w + w, WAY); }
  }
  // the west end is a closed door, the east end leads out to the bronze angel
  b.stop(0, 1, WAY, 1, V1).stop(0, 117.2, WAY, 117.2, EAST.v0).stop(0, 117.2, EAST.v1, 117.2, V1).door(0, EAST.u, EAST.v0, EAST.u, EAST.v1).stop(0, 117, EAST.v0, 118, EAST.v0).stop(0, 117, EAST.v1, 118, EAST.v1).stop(0, EAST.u, 10.6, EAST.u, EAST.v0, 11, -14).stop(0, EAST.u, EAST.v1, EAST.u, V1, 11, -14); if (b.bare) return;
  rect(b, [1, WAY], [1, V1], 0, H, lime); const d = S.frame([1, WAY], [1, V1]); S.F.block(d, 2.0, Z, 4.5, Z + 2.5, 0, .06, oak).block(d, 3.22, Z, 3.28, Z + 2.5, .05, .08, black); const m = (EAST.v0 + EAST.v1) / 2, f = S.frame([117.2, V1], [117.2, WAY]), p = V1 - m; S.F.arch(f, 0, Z, f.l, Z + H, [p - 1.35, Z, p + 1.35, Z + 4.1], .2, { wall: lime, n: 12 }); b.pane(0, 117.1, EAST.v0, 117.1, EAST.v1, 2.6, 5.3, clear); b.words(0, 'STREET', 117.16, m, 5.55, .24, PI, base);
}

// --- the lobby at the back, and the opening in the old outer wall
function north(b) {
  const [u0, u1] = NORTH, S = b.k[0], H = 6.4, f0 = [u0, back(u0)], f1 = [u1, 35.2]; line(b, [u0, V1], [u0, back(u0) + .35]); line(b, [u1, V1], [u1, 35.6]); const a = [THROUGH[0], back(THROUGH[0])], e = [THROUGH[1], back(THROUGH[1])];
  b.stop(0, ...f0, ...a).stop(0, ...a, a[0] - .1, a[1] + .4).stop(0, ...e, ...f1).stop(0, ...e, e[0] - .1, e[1] + .4); if (b.bare) return;
  rect(b, [u0, V1], [u0, back(u0)], 0, H, lime); rect(b, [u1, 35.2], [u1, V1], 0, H, lime); rect(b, f0, a, 0, H, lime); rect(b, e, f1, 0, H, lime); rect(b, a, e, 3.6, H, lime); arches(b, S.frame([U1, V1 + .5], [U0, V1 + .5]), DOORS.map((i) => U1 - BAYS[i]).reverse(), U1 - u1, U1 - u0, { w: 3.0, spring: 4.6, top: H, deep: .2, wall: lime });
  S.F.flat([[u0, V1], [u1, V1], f1, f0].map((p) => [...b.at(...p), Z + H]), cream, false); for (let i = 0; i < 4; i++) S.box(u0, 21 + i * 3.4, H - .4, u1, 21.45 + i * 3.4, H, cream); for (const u of [56.2, 62.2]) for (const v of [19.8, 23, 26.4, 29.8]) b.put(0, 'pendant', pendant, u, v, 0, H - 1.0);
  const sign = S.frame(a, e), way = atan2(e[1] - a[1], e[0] - a[0]) - ALONG, m = [(a[0] + e[0]) / 2, (a[1] + e[1]) / 2]; S.F.block(sign, .4, Z + 3.72, sign.l - .4, Z + 4.4, 0, .12, blue); b.words(0, 'TRAINS   FERRY   COMMUTER TRAINS', m[0] + cos(way) * .13, m[1] + sin(way) * .13, 3.92, .26, way, white);
  for (const v of [22, 24.2, 26.4]) { b.put(0, 'board', board, u0 + .3, v, 0); b.solid(0, u0, v - .6, u0 + .4, v + .6, 2); } for (const v of [21, 22.1, 23.2, 24.3]) { b.put(0, 'ticket', ticket, u1 - .35, v, PI); b.solid(0, u1 - .65, v - .42, u1, v + .42, 2); } S.box(u1 - .1, 20.5, 2.05, u1, 24.8, 2.62, blue); b.words(0, 'TICKETS', u1 - .11, 22.65, 2.18, .32, PI, white);
}

// --- the hall over the tracks. Behind the fare gates the stairs go down to the trains; the way to the ferries is open
function over(b) {
  const S = b.k[0], F = S.F, H = 4.0, n = OVER.length, [f0, f1, f2] = FARE;
  // what you bump into: its walls, down to the ground outside too, and the end wall with the door to the walkway
  OVER.forEach((p, i) => { const q = OVER[(i + 1) % n], l = hypot(q[0] - p[0], q[1] - p[1]); if (!i) { const at = (u) => hypot(u - p[0], (u - p[0]) * .2295); line(b, p, q, [[at(THROUGH[0]), at(THROUGH[1])]], 4); return; } const end = i === 4; line(b, p, q, end ? [[DOOR[0] - .1, DOOR[1] - .5]] : [], 4); if (b.bare) return;
    const f = S.frame(q, p), open = [1, 2, 3, 5, 6, 7].includes(i), g = (t) => l - t; if (end) { const a = g(DOOR[1] - .5), e = g(DOOR[0] - .1); F.rect(f, 0, Z, a, Z + H, 0, panel).rect(f, e, Z, l, Z + H, 0, panel).rect(f, a, Z + 2.9, e, Z + H, 0, panel).block(f, a - .1, Z + 2.9, e + .1, Z + 3.4, 0, .1, blue); const w = atan2(p[1] - q[1], p[0] - q[0]) - ALONG, c = f((a + e) / 2, 0, .12), [u, v] = b.own(c[0], c[1]); b.words(0, 'FERRY', u, v, 3.02, .28, w, white); return; }
    if (!open) { F.rect(f, 0, Z, l, Z + H, 0, panel); return; } F.rect(f, 0, Z, l, Z + SILL, 0, panel).rect(f, 0, Z + HEAD, l, Z + H, 0, panel).block(f, 0, Z + SILL - .06, l, Z + SILL, 0, .16, steel); const m = max(1, Math.round(l / 2.5)); for (let k = 0; k <= m; k++) F.bar(f, max(0, k * l / m - .05), Z + SILL, min(l, k * l / m + .05), Z + HEAD, -.1, .04, steel); b.G.quad(f(0, Z + SILL, -.06), f(l, Z + SILL, -.06), f(l, Z + HEAD, -.06), f(0, Z + HEAD, -.06), clear); });
  for (const [i, [u, v]] of ANNEX.entries()) { if (i < 1 || i > 7) continue; const q = ANNEX[i + 1].slice(0, 2); b.stop(0, u, v, ...q, -.5, -30); if (b.bare) continue;
    // the outer wall stands a hand or two further out: a board closes the space between them below and above the windows, and all round the door
    const p = OVER[i], e = OVER[i + 1], on = (a, c, t) => { const l = hypot(c[0] - a[0], c[1] - a[1]); return b.at(a[0] + (c[0] - a[0]) * t / l, a[1] + (c[1] - a[1]) * t / l); }, ring = (l, z, up) => F.flat(l.map((k) => [...k, Z + z]), panel, up);
    if (i !== 4) { const l = [p, e, q, [u, v]].map((k) => b.at(...k)); ring(l, SILL, true); ring(l, HEAD, false); continue; }
    const [a, c, d, g] = [on(p, e, DOOR[0] - .1), on(p, e, DOOR[1] - .5), on([u, v], q, DOOR[1]), on([u, v], q, DOOR[0])]; ring([a, c, d, g], 2.9, false); for (const [m, n] of [[g, a], [c, d]]) F.quad([...m, Z], [...n, Z], [...n, Z + 2.9], [...m, Z + 2.9], panel); }
  line(b, f0, f1); line(b, f1, f2); for (let i = 0; i < 11; i++) { const p = loc(4.6, .9 + i * .93); b.put(0, 'gate', gate, ...p, BETA); if (i < 10) { const a = loc(4.6, 1.02 + i * .93), e = loc(4.6, 1.71 + i * .93); b.pane(0, ...a, ...e, .25, 1.35, clear); } }
  if (b.bare) return; b.pane(0, ...f1, ...f2, .1, 2.6, clear); S.rod([...f1, 2.62], [...f2, 2.62], .04, steel, 5).rod([...f1, 0], [...f1, 2.62], .04, steel, 5).rod([...f2, 0], [...f2, 2.62], .04, steel, 5);
  const P = OVER.map((p) => b.at(...p)); F.flat(P.map((p) => [...p, Z + H]), panel, false); const way = atan2(back(63) - back(55), 8) - ALONG; F.rect(S.frame([THROUGH[1], back(THROUGH[1]) + .4], [THROUGH[0], back(THROUGH[0]) + .4]), 0, Z + 3.6, 8.6, Z + H, 0, pale); F.rect(S.frame([THROUGH[0], back(THROUGH[0]) + .36], loc(-3.6, .36)), 0, Z, 15, Z + H, 0, { c: '#713f33', r: .9, finish: FINISH.brick }); void way;
  const strip = (a, e) => { const f = S.frame(a, e); F.block(f, 0, Z + H - .06, f.l, Z + H - .01, -.09, .09, { c: '#fff2dc', glow: .62 }); }; for (const q of [2.2, 5.4, 8.8]) strip(loc(-3.2, q), loc(17 - (q > 8 ? 2.4 : 0), q)); strip([54.6, 43], [52.4, 54.6]); strip([50.8, 43.6], [49.6, 53.6]);
  const hang = (text, u, v, w, size) => { const c = cos(w + ALONG), s = sin(w + ALONG), l = text.length * size * .43 + .3; for (const d of [0, PI]) b.words(0, text, u + cos(w + d) * .05, v + sin(w + d) * .05, 2.86, size, w + d, white); const f = S.frame([u - c * l, v - s * l], [u + c * l, v + s * l]); F.block(f, 0, Z + 2.74, f.l, Z + 3.3, -.04, .04, blue, { back: true }); for (const t of [.2, f.l - .2]) { const p = f(t, 0, 0), [x, y] = b.own(p[0], p[1]); S.rod([x, y, 3.3], [x, y, H], .012, steel, 4); } };
  hang('TRAINS', ...loc(5.6, 5.8), BETA, .3); hang('COMMUTER TRAINS', 46.9, 45.2, 0, .2); hang('TO THE FERRY', 53.7, 43.4, BETA + ALONG, .28);
  for (const [u, v, w] of [[59.6, 38.2, -PI + .23], [55.6, 50.6, PI + .23]]) { b.put(0, 'board', board, u, v, w); } b.solid(0, 59.2, 37.7, 60, 38.7, 2).solid(0, 55.2, 50, 56, 51.2, 2);
}

// --- benches, plants and who is there
function furnish(b) {
  const take = (u, v, way, id) => { b.put(0, 'bench', bench, u, v, way); const c = cos(way), s = sin(way), w = abs(s) > .5 ? [1.02, .3] : [.3, 1.02]; b.solid(0, u - w[0], v - w[1], u + w[0], v + w[1], .9); for (const t of [-.5, .5]) { const p = [u - s * t, v + c * t], n = b.seat(0, p[0] + c * .05, p[1] + s * .05, .45, way, [p[0] + c * .85, p[1] + s * .85], .28); if (rnd(id, t * 4) < .48) b.person({ k: 0, u: p[0] + c * .05, v: p[1] + s * .05, way, seat: n, high: .45, clip: ['sit', 'sitPhone', 'sit'][id % 3], hours: DAY }); } };
  let id = 0; for (const u of [42.6, 46.6, 50.4, 68.0, 71.8, 75.8]) for (const v of [6.6, 12.4]) { take(u, v - .36, -ALONG, id++); take(u, v + .36, ALONG, id++); } for (const v of [44, 47.4]) { const p = [58.55 - (v - 44) * .2295, v]; take(p[0], p[1], PI + .2295, id++); }
  const pot = (u, v) => { b.put(0, 'tree', tree, u, v, u * 7); b.solid(0, u - .36, v - .36, u + .36, v + .36, 1.2); }; for (const [u, v] of [[40.2, 7.25], [40.2, 12], [78.2, 7.25], [78.2, 12], [55.2, 4.4], [63.2, 4.4], [54.3, 32.2], [36.3, 16.9], [82.2, 16.9]]) pot(u, v);
  for (const [u, way] of [[53.2, 0], [65.2, PI]]) { b.put(0, 'board', board, u, 12.6, way); b.solid(0, u - .2, 12, u + .2, 13.2, 2); }
  // people on their way or waiting, talking in pairs here and there
  for (let i = 0; i < 34; i++) { const [u0, u1, v0, v1] = [[43, 76, 8.4, 10.6], [54.5, 64, 3.6, 16.4], [55, 63.5, 20, 31], [4, 23, 13.6, 15.8], [96, 115, 13.6, 15.8], [54, 58, 38.5, 41], [51, 54, 44, 53]][i % 7], u = u0 + (u1 - u0) * rnd(i, 1), v = v0 + (v1 - v0) * rnd(i, 2), way = rnd(i, 3) * 6.28; if (b.people.some((p) => hypot(p.u - u, p.v - v) < 1.5)) continue; b.person({ k: 0, u, v, way, clip: 'stand', hours: [5.5 + rnd(i, 4) * 3, 18 + rnd(i, 5) * 6.5] }); if (i % 3 === 0) b.person({ k: 0, u: u + cos(way) * .85, v: v + sin(way) * .85, way: way + PI, clip: 'talk', hours: [7 + rnd(i, 6) * 2, 17 + rnd(i, 5) * 5] }); }
}

// A clock high on the wall at each end, which tells the time of the game
function clocks(b) {
  const S = b.k[0], h = 9.42, R = .86, v = ENDS[1], faces = [[U0 + .12, 0], [U1 - .12, PI]]; if (b.bare) return;
  for (const [u, way] of faces) { const c = cos(way), F = S.F, f = S.frame([u, v - c], [u, v + c]), at = (a, r, d) => f(1 + sin(a) * r, Z + h + cos(a) * r, d), n = 36, disc = (r0, r1, d0, d1, st) => { for (let i = 0; i < n; i++) { const a = i / n * 2 * PI, e = (i + 1) / n * 2 * PI; F.quad(at(a, r0, d0), at(e, r0, d0), at(e, r1, d1), at(a, r1, d1), st); } }; disc(R + .3, R + .3, -.1, .06, gold); disc(R + .3, R + .12, .06, .14, gold); disc(R + .12, R, .14, .05, brass); disc(R, 0, .05, .05, { c: '#f3ecd9', r: .5, glow: .25 }); for (let i = 0; i < 60; i++) { const a = i / 30 * PI, big = i % 5 === 0, w = big ? .022 : .006, r0 = big ? .62 : .74, p = (r, s) => f(1 + sin(a) * r + cos(a) * s, Z + h + cos(a) * r - sin(a) * s, .058); F.quad(p(r0, -w), p(r0, w), p(.79, w), p(.79, -w), black); } }
  let hands; const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'), size = new THREE.Vector3(), place = new THREE.Vector3(), set = (hour) => { faces.forEach(([u, way], i) => { const [x, y] = b.at(u + cos(way) * (.075 + 0), v); [[hour / 12, .52, 1.6], [hour % 1, .74, 1]].forEach(([t, long, wide], j) => { e.set(t * 2 * PI, TURN + way, 0); q.setFromEuler(e); hands.setMatrixAt(i * 2 + j, m.compose(place.set(x, Z + h, -y), q, size.set(1, long, wide))); }); }); hands.instanceMatrix.needsUpdate = true; };
  b.extra.push((material) => { const k = new Kit(); k.box(.012, 1.16, .045, black, 0, .42, 0); hands = new THREE.InstancedMesh(slim(k.build()), material, 4); set(10.15); hands.computeBoundingSphere(); return hands; });
  let was = -1; b.life = () => (dt, w) => { if (dt === null || !w) return; const t = Math.floor(w.hour * 60); if (t !== was) { was = t; set(w.hour); } };
}
