// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// 3D made with: Claude Opus 5.6
// The walk that leaves the sidewalk of Granville Street, stays level while the street falls beside it, passes the way into Sinclair Centre and crosses
// West Cordova Street to Granville Square. Below it the sidewalk of the street goes on. Beside the old post office a stair leads down to the lower
// doors, and five steps lead up to the landing in front of the upper ones.
// Measured in the federal laser scan (Lower Mainland 2016, this tile flown in August 2018): heights and widths of the walk, every step in the top of the
// wall beside the street, both walls of the bridge, the three flights and landings beside it, the stair down and the landing. That the sidewalk goes on
// below the walk follows from the scan too, which sees that ground up to 1.7 m inside the edge and no wall there. The steps in the wall and its plain
// concrete: also a photo of 2007. That the walk still stands: the federal project brief for Sinclair Centre of 2021. Links: docs/OLD-BUILDINGS.md.
// Estimated: how thick the deck is, the supports and where they stand, the pier in the street, railings except beside the bridge, the finish of the
// concrete, all lamps, and how much room the bridge leaves over the roadway: 4.2 m here. The scan puts the ledge on which it rests 3.9 m above the road, so
// it is not less than that.
// The three flights beside the bridge: a photo of 2012 shows an open railing with several rails, its top about 1.06 m above the steps, and on the upper flight
// an edge that reaches only 25 to 30 cm below the steps. Estimated: that the two lower flights, whose underside the photo doesn't show, are as thin and open
// below too, the plate of .3 m, the kerbs, the distance of the posts, what the ground below is paved with, and that the side along the
// wall of the square, which the photo doesn't show, has a railing.
// Along the right edge of the bridge the scan also sees something level 3.4 m above the road. What it is is unknown, so it is left out.
import { FINISH } from '../../../src/world/site.js';
import { visited } from '../../../src/world/later.js';

export const at = { x: 566, y: 139, radius: 62 }, overGround = true;
// u along the walk towards the square, v to its left, away from Granville Street
export const P = (u, v, z) => [527 + u * .70153 - v * .71264, 100 + u * .71264 + v * .70153, z];
const mix = (a, b, t) => a + (b - a) * t, along = (list) => (u) => { let i = 1; while (i < list.length - 1 && list[i][0] < u) i++; const [a, b] = [list[i - 1], list[i]]; return mix(a[1], b[1], Math.max(0, Math.min(1, (u - a[0]) / (b[0] - a[0])))); };

export const deck = along([[-4, 19], [-2, 19.06], [0, 19.11], [2, 19.16], [6, 19.2], [10, 19.2], [20, 19.13], [30, 19.13], [40, 19.18], [56, 19.22], [70.9, 19.26], [84, 19.14], [92, 19.02], [100, 18.92], [106, 18.86], [112, 18.87]]);
const inner = along([[3, -1.05], [8, -1.05], [30, -1.9], [96, -1.95]]), WIDE = .9, END = 99.2, JOIN = 100.5, BRIDGE = 70.9, OPEN = 22.4, STAND = 27.6, WALL = 5.65, FACE = 3.05, SOFFIT = .55;
// from OPEN on the wall no longer reaches the ground, from STAND on there is room below to walk, 2.2 m or more
// the wall beside the street: from, to, height of its top
const TOPS = [[3, 8.1, 20.65], [8.1, 20.6, 20.4], [20.6, 30.2, 20.16], [30.2, 41, 20.32], [41, 54.2, 20.15], [54.2, 72.4, 20.41], [72.4, 81, 20.04], [81, 95.8, 20.24]], LEFT = along([[BRIDGE, 20.34], [84, 20.34], [95, 20.27], [END, 20.21]]);
const STAIR = { top: 20.4, mid: [24.35, 26.8, 16.54], low: 28.74, floor: 15.57, v0: 2.96, v1: 5.05 }, UP = { u0: 28.74, u1: 33.95, v0: 2.72, v1: 4.16, z: 19.97, back: 10.95 }, POST = 29.76;

const concrete = { c: '#a19c92', r: .93, finish: FINISH.concrete }, smooth = { c: '#a8a399', r: .92 }, under = { c: '#8e897f', r: .96, finish: FINISH.formwork }, paving = { c: '#aba69c', r: .94, finish: FINISH.slabs }, sidewalk = { c: '#9b978f', r: .95, finish: FINISH.slabs }, tread = { c: '#a5a096', r: .94 }, nose = { c: '#5b5852', r: .9 }, joint = { c: '#67635c', r: 1 }, steel = { c: '#3b4144', r: .45, m: .5 }, light = { c: '#fff0d4', r: .4, glow: 1 }, housing = { c: '#54585a', r: .5, m: .4 };

const steps = (a, b, d) => { const n = Math.max(1, Math.ceil((b - a) / d - 1e-6)); return Array.from({ length: n + 1 }, (_, i) => mix(a, b, i / n)); };
// a face that runs along the walk, seen from the side of the street (right) or from the other side
function face(s, us, v, low, high, style, right = true) { for (let i = 1; i < us.length; i++) { const [a, b] = right ? [us[i - 1], us[i]] : [us[i], us[i - 1]], q = (u, h) => P(u, v(u), h(u)); s.panel(q(a, low), q(b, low), q(b, high), q(a, high), style); } }
function level(s, us, v0, v1, z, style, up = true) { for (let i = 1; i < us.length; i++) { const [a, b] = up ? [us[i - 1], us[i]] : [us[i], us[i - 1]], q = (u, v) => P(u, v(u), z(u)); s.panel(q(a, v0), q(b, v0), q(b, v1), q(a, v1), style); } }
function across(s, u, v0, v1, z0, z1, style, front) { const q = (v, z) => P(u, v, z); if (front) s.panel(q(v1, z0), q(v0, z0), q(v0, z1), q(v1, z1), style); else s.panel(q(v0, z0), q(v1, z0), q(v1, z1), q(v0, z1), style); }      // front: seen from where the walk begins
const flat = (z) => () => z;

// a thick wall with a flat top whose edges are broken, from u0 to u1. v0 is its side towards the street. low: how far its two sides reach down
function barrier(s, u0, u1, v0, v1, top, low0, low1, ends = [true, true]) {
  const us = steps(u0, u1, 6), e = .03, t = (u) => top(u), t0 = (u) => top(u) - e, bev = (v, k, z) => (u) => [v(u) + k, z(u)];
  face(s, us, v0, low0, t0, concrete); face(s, us, v1, low1, t0, concrete, false); level(s, us, (u) => v0(u) + e, (u) => v1(u) - e, t, smooth);
  for (let i = 1; i < us.length; i++) { const [a, b] = [us[i - 1], us[i]], q = (u, f) => P(u, ...f(u)); s.panel(q(a, bev(v0, 0, t0)), q(b, bev(v0, 0, t0)), q(b, bev(v0, e, t)), q(a, bev(v0, e, t)), smooth).panel(q(b, bev(v1, 0, t0)), q(a, bev(v1, 0, t0)), q(a, bev(v1, -e, t)), q(b, bev(v1, -e, t)), smooth); }
  if (ends[0]) across(s, u0, v0(u0), v1(u0), Math.min(low0(u0), low1(u0)), top(u0) - .004, concrete, true); if (ends[1]) across(s, u1, v0(u1), v1(u1), Math.min(low0(u1), low1(u1)), top(u1) - .004, concrete, false);
  for (let i = 1; i < us.length; i++) for (const v of [v0, v1]) { const a = P(us[i - 1], v(us[i - 1])), b = P(us[i], v(us[i])); s.rails.push(a[0], a[1], b[0], b[1], Math.max(top(us[i - 1]), top(us[i])), Math.min(deck(us[i - 1]), deck(us[i])) - .7); }
}
const ground = (s, u, v) => s.terrain.level(...P(u, v).slice(0, 2)) + .15;

export function build(s) {
  walk(s); entrance(s); bridge(s); beside(s);
  visited(s, [at.x, at.y], 150, [fine]);
}

function walk(s) {
  const z = deck, q = (u, v) => P(u, v, z(u)), out = (u) => inner(u) - WIDE;
  // out of the sidewalk, as wide as from the post office to the wall, then past the stair, past the landing and along the federal building
  s.run([[-6.5, null], [-3.4, 19.02], [0, 19.11], [3, 19.17], [8.1, 19.2], [14, 19.17], [STAIR.top, 19.13]].map(([u, h]) => [P(u, u < -3 ? -2.35 : inner(u), h), P(u, 2.6, h), P(u, WALL, h)]), paving);
  s.run([STAIR.top, 24.4, UP.u0].map((u) => [q(u, inner(u)), q(u, 2.6)]), paving, { under: SOFFIT }); s.run([UP.u0, UP.u1].map((u) => [q(u, inner(u)), q(u, UP.v0)]), paving, { under: SOFFIT }); s.run([UP.u1, 40, 48, 56, 63, BRIDGE].map((u) => [q(u, inner(u)), q(u, 2.45)]), paving, { under: SOFFIT });
  // the wide low block where the walk leaves the sidewalk, and the wall that follows it
  barrier(s, -3.4, 3, flat(-2.35), flat(-1.05), flat(19.85), (u) => ground(s, u, -3) - .4, (u) => z(u) - .1, [true, false]);
  TOPS.forEach(([a, b, top], i) => { const cuts = a < OPEN && b > OPEN ? [[a, OPEN], [OPEN, b]] : [[a, b]]; for (const [u0, u1] of cuts) barrier(s, u0, u1, out, inner, flat(top), u1 <= OPEN ? (u) => ground(s, u, -3) - .4 : u0 >= BRIDGE ? (u) => z(u) - .7 : (u) => z(u) - SOFFIT, (u) => z(u) - .1, [u0 === a && i > 0 && TOPS[i - 1][2] < top, u1 === b && (i === TOPS.length - 1 || TOPS[i + 1][2] < top)]); });
  across(s, 3, out(3), inner(3), 19.85, 20.646, concrete, true); across(s, 3, -2.35, out(3), ground(s, 3, -3) - .4, 19.846, concrete, false);
  // Below: the sidewalk of the street runs on, first to a wall close behind the edge, and to the wall of the building where one can stand. Before that it is too low, and nobody gets in
  const inside = [STAND, 31, 34, 36, 41, 46, 51, 56, 61, 66, 71.6], BACK = -1.75, floor = (u) => ground(s, u, -2.9); s.run([OPEN, 25, STAND].map((u) => [P(u, -2.85, null), P(u, BACK, floor(u) + .01)]), sidewalk); s.run(inside.map((u) => [P(u, -2.85, null), P(u, u < 34.2 ? 2.6 : FACE + .1, floor(u) + .01)]), sidewalk);
  const us = steps(OPEN, BRIDGE, 6), low = (u) => z(u) - SOFFIT; level(s, us, out, (u) => u < UP.u1 ? 2.96 : FACE, low, under, false); across(s, OPEN, out(OPEN), BACK, floor(OPEN) - .5, low(OPEN), concrete, false); face(s, [OPEN, STAND], flat(BACK), (u) => floor(u) - .3, low, concrete); across(s, STAND, BACK, 2.6, floor(STAND) - .5, low(STAND), concrete, false); face(s, [STAND, UP.u1], flat(2.6), (u) => floor(u) - .3, low, concrete);
  { const a = P(OPEN, out(OPEN) + .1), b = P(STAND, out(STAND) + .1); s.rails.push(a[0], a[1], b[0], b[1], low(STAND), floor(STAND) - .3); } across(s, BRIDGE, inner(BRIDGE), FACE, low(BRIDGE) - .2, low(BRIDGE), concrete, false);
  for (let u = 32.8; u < 70; u += 7.3) { const c = floor(u) - .3; s.box(...P(u, -.7, c), .6, .6, low(u) - .35 - c, concrete, Math.atan2(.71264, .70153)); const b = [P(u - .3, out(u) + .15), P(u + .3, out(u) + .15), P(u + .3, FACE), P(u - .3, FACE)]; s.prism(b, low(u) - .36, low(u) + .02, concrete); s.solid([[-.3, -1], [.3, -1], [.3, -.4], [-.3, -.4]].map(([a, v]) => P(u + a, v)), low(u) - .4); }
  for (const u of [29.3, 36.4, 43.7, 51, 58.3, 65.6]) { const c = P(u, -1.55, low(u) - .1); s.box(...c, 1.2, .16, .1, housing, Math.atan2(.71264, .70153)); s.box(c[0], c[1], c[2] - .015, 1.1, .11, .02, light, Math.atan2(.71264, .70153)); s.lamp(c[0], c[1], c[2] - .1, c[2] - floor(u), { reach: 9, power: .7, glow: false }); }
  for (const u of [4.7, 12.9, 20.6]) { const v = out(u) - .012, z0 = ground(s, u, -3) + .45, a = P(u - .16, v, z0), b = P(u + .16, v, z0); s.panel(a, b, [b[0], b[1], z0 + .16], [a[0], a[1], z0 + .16], light); const c = P(u, v - .5, z0); s.lamp(c[0], c[1], z0 + .3, .75, { reach: 5, power: .4, glow: false }); }
  // the ledge at the foot of the federal building
  const L = steps(34.15, 70.2, 9); face(s, L, flat(2.42), (u) => z(u) - .05, flat(19.93), concrete); level(s, L, flat(2.42), flat(FACE + .06), flat(19.97), smooth); face(s, L, flat(2.42), flat(19.93), flat(19.97), smooth); across(s, 34.15, 2.42, FACE + .06, 19, 19.97, concrete, true); across(s, 70.2, 2.42, FACE + .06, 19, 19.97, concrete, false);
  s.solid([P(34.15, 2.42), P(70.2, 2.42), P(70.2, 3.1), P(34.15, 3.1)].map((p) => p.slice(0, 2)), 19.97);
}

// the stair down to the lower doors, and the way up to the landing above them
function entrance(s) {
  const { top, mid: [m0, m1, mz], low, floor, v0, v1 } = STAIR, back = UP.back, q = (u, v, z) => P(u, v, z);
  s.steps(q(m0, v0, mz), q(m0, v1, mz), q(top, v0, deck(top)), q(top, v1, deck(top)), tread, { rise: .164 }); s.ground([q(m0, v0, mz), q(m1, v0, mz), q(m1, v1, mz), q(m0, v1, mz)], paving); s.ground([q(24.35, v1, mz), q(26.66, v1, mz), q(26.66, 6.9, mz), q(24.35, 6.9, mz)], paving);
  s.steps(q(low, v0, floor), q(low, v1, floor), q(m1, v0, mz), q(m1, v1, mz), tread, { rise: .163 });
  s.ground([q(low, v0, floor), q(UP.u1, v0, floor), q(UP.u1, v1, floor), q(low, v1, floor)], paving); s.ground([q(POST, v1, floor), q(UP.u1, v1, floor), q(UP.u1, back, 15.35), q(POST, back, 15.35)], paving);
  // walls of the stair: along the walk, along the old post office, and below the walk behind it
  const us = steps(top, UP.u1, 5); face(s, us, flat(v0), flat(15.2), (u) => deck(u), concrete, false); level(s, steps(top, low, 5), flat(2.6), flat(v0), deck, smooth);
  for (const [a, b] of [[top, 23.92], [26.68, POST]]) face(s, [a, b], flat(v1), flat(15.2), flat(19.4), concrete); s.panel(q(POST, v1, 15.2), q(POST, back, 15.2), q(POST, back, 19.4), q(POST, v1, 19.4), concrete);
  // five steps up, and the landing between the two buildings
  const d = deck(31); s.steps(q(UP.u1, UP.v0, d), q(UP.u0, UP.v0, d), q(UP.u1, UP.v1, UP.z), q(UP.u0, UP.v1, UP.z), tread, { rise: .166, under: .3 });
  s.ground([q(UP.u0, UP.v1, UP.z), q(UP.u1, UP.v1, UP.z), q(UP.u1, v1, UP.z), q(UP.u0, v1, UP.z)], paving, { under: .3 }); s.ground([q(POST, v1, UP.z), q(UP.u1, v1, UP.z), q(UP.u1, back, UP.z), q(POST, back, UP.z)], paving, { under: .3 });
  const l = UP.z - .32; s.panel(q(UP.u1, v0, l), q(UP.u0, v0, l), q(UP.u0, v1, l), q(UP.u1, v1, l), under).panel(q(UP.u1, v1, l), q(POST, v1, l), q(POST, back, l), q(UP.u1, back, l), under);
  s.panel(q(UP.u0, v1, l), q(UP.u0, UP.v1, l), q(UP.u0, UP.v1, UP.z), q(UP.u0, v1, UP.z), concrete); s.panel(q(UP.u0, UP.v1, l - .5), q(UP.u0, UP.v0, d - .3), q(UP.u0, UP.v0, d), q(UP.u0, UP.v1, UP.z), concrete);
}

// the bridge over West Cordova Street
function bridge(s) {
  const L0 = 3.17, L1 = 3.87, us = [BRIDGE, 77, 84, 92, END], on = [...us, JOIN], q = (u, v) => P(u, v, deck(u)), low = (u) => deck(u) - .7, belly = (u) => deck(u) - 1.5;
  s.run(on.map((u) => [q(u, u > 95.8 ? -2.42 : inner(u)), q(u, L0)]), paving, { under: 1.5 }); barrier(s, BRIDGE, END, flat(L0), flat(L1), LEFT, (u) => deck(u) - .1, low);
  // the slab reaches out on both sides over one broad beam, which rests on a pier in the street
  level(s, us, (u) => inner(u) - WIDE, flat(L1), low, under, false); const v0 = -1.5, v1 = 2.5; face(s, us, flat(v0), belly, low, concrete); face(s, us, flat(v1), belly, low, concrete, false); level(s, us, flat(v0), flat(v1), belly, under, false);
  const c = 82.6, z0 = 12.6; s.prism([P(c - 1.6, -1.6), P(c + 1.6, -1.6), P(c + 1.6, 3.2), P(c - 1.6, 3.2)], 16.9, belly(c) + .02, concrete); const col = [P(c - .7, -.6), P(c + .7, -.6), P(c + .7, 2), P(c - .7, 2)]; s.prism(col, z0, 16.92, concrete, { solid: true });
}

// three flights with two landings beside the end of the bridge, up from West Cordova Street
function beside(s) {
  const A = [600.3, 165.9], B = [598.1, 168.1], k = [.70153, .71264], at = (p, d, z) => [p[0] + k[0] * d, p[1] + k[1] * d, z], THICK = .3, rows = [[0, 13.26], [2.07, 14.45], [3.45, 14.45], [6.95, 16.66], [8.25, 16.66], [11.95, 18.87], [13.4, 18.87]], f = (p, d) => at(p, d, null);
  // every sidewalk stands a kerb higher than the scanned land, so the lowest of the eight steps, from 13.14 m, lies in it: drawn from there, the foot stood in a pit with open sides
  const slabs = { ...sidewalk, run: Math.atan2(k[1], k[0]) }; s.ground([f(A, -1.6), f(B, -1.6), f(B, 0), f(A, 0)], slabs);
  // The map has no ground where a stair hangs less than 2.2 m above it, so that piece is laid here. The paving on top hides its edges, the corner of lawn below the second flight and a darker strip
  // along the wall. From the first landing on its edge runs to the corner of the path of the map, and it ends below that path. It lies 24 mm higher, because the mapped sidewalk rises up to 18 mm
  // above the land, only 4 to 6 mm before the foot, where people walk on to it, and 10 mm where it goes under the path. In front it begins 25 cm before the piece below, or one sees the sea
  // through the joint
  s.ground([f(A, .3), f(B, .3), f(B, 3.45), f(A, 3.45)], slabs); s.ground([f(A, 3.45), f(B, 3.45), f(B, 6.95)], slabs);
  const edge = along([[3.45, -.04], [5.78, .885], [5.86, .95]]), lift = along([[-1.85, .004], [-1.2, .006], [0, .006], [2, .024], [5.1, .024], [5.78, .01]]), lay = (d, i) => { const w = mix(edge(d), 3.5, i / 3), x = A[0] + k[0] * d - k[1] * w, y = A[1] + k[1] * d + k[0] * w; return [x, y, s.height([x, y]) + lift(d)]; }, ds = [...steps(-1.85, 3.45, .72), ...steps(3.45, 5.78, .72).slice(1), 5.86];
  for (let n = 1; n < ds.length; n++) for (let i = 0; i < 3; i++) s.panel(lay(ds[n - 1], i), lay(ds[n], i), lay(ds[n], i + 1), lay(ds[n - 1], i + 1), slabs);
  for (let i = 1; i < rows.length; i++) { const [[a, za], [b, zb]] = [rows[i - 1], rows[i]]; if (zb > za) s.steps(at(A, a, za), at(B, a, za), at(A, b, zb), at(B, b, zb), tread, { rise: .164, under: THICK }); else s.ground([at(A, a, za), at(B, a, za), at(B, b, zb), at(A, b, zb)], paving, { under: THICK }); }
  // a plate of .3 m with a kerb and a railing on both sides, open below
  const e = [.71264, -.70153], off = (p, w) => [p[0] + e[0] * w, p[1] + e[1] * w]; for (const [p, w] of [[A, .15], [B, -.15]]) for (let i = 1; i < rows.length; i++) { const [[a, za], [b, zb]] = [rows[i - 1], rows[i]], q = off(p, w); s.coping([at(q, a, za), at(q, b, zb)], .28, .3, smooth, { sink: THICK, solid: false }); const ts = steps(0, 1, 1 / Math.round((b - a) / 1.2)), line = (p) => ts.map((t) => at(p, mix(a, b, t), mix(za, zb, t) + .28)), face = line(p); s.railing(line(q), .78, steel, 1.5);
    for (let n = 1; n < face.length; n++) s.rails.push(...face[n - 1].slice(0, 2), ...face[n].slice(0, 2), face[n][2] + .78, face[n - 1][2] - .4); }      // the railing stands on the middle of the kerb, 15 cm past the end of the steps: the kerb itself stops people, as high as the railing
  const C = off(A, .3), D = off(B, -.3), low = ([d, z]) => [at(C, d, z - THICK + .01), at(D, d, z - THICK + .01)]; for (let i = 1; i < rows.length; i++) { const [a, b] = low(rows[i - 1]), [c, d] = low(rows[i]); s.slab([a, b, d, c], .02, { top: null, edge: smooth, under }); }      // 1 cm below the kerbs, or their lower edges shine through
  // From the side of the bridge one can walk below. What stops people there hangs 30 cm below the second flight, at its open side and across, as below the covered ways of the station: only where the head would be in the concrete
  const z = (d) => mix(14.45, 16.66, (d - 3.45) / 3.5) - THICK, rail = (p, a, q, b, h) => s.rails.push(...at(p, a).slice(0, 2), ...at(q, b).slice(0, 2), z(a), h - .3); for (let d = 3.45; d < 6.9; d += .5) rail(C, d, C, d + .5, z(d)); for (let d = 6.2; d > 3.5; d -= .76) rail(C, d, D, d, z(d - .38));
}

function fine(s) {
  // joints in the wall beside the street, dark lips on the steps, railings and hand rails
  for (const [a, b, top] of TOPS) for (const u of steps(a, b, 3.6).slice(1, -1)) { const o = inner(u) - WIDE - .004, i = inner(u) + .004, w = .009, z = u < OPEN ? ground(s, u, -3) - .1 : deck(u) - (u > BRIDGE ? .7 : SOFFIT); s.panel(P(u - w, o, z), P(u + w, o, z), P(u + w, o, top - .03), P(u - w, o, top - .03), joint).panel(P(u + w, i, deck(u)), P(u - w, i, deck(u)), P(u - w, i, top - .03), P(u + w, i, top - .03), joint); }
  const rail = (line, h = 1.06, r = .024) => { for (let i = 1; i < line.length; i++) s.rod([...line[i - 1].slice(0, 2), line[i - 1][2] + h], [...line[i].slice(0, 2), line[i][2] + h], r, steel, 7); };
  const fence = (line) => { rail(line); rail(line, .1, .014); for (let i = 1; i < line.length; i++) { const [a, b] = [line[i - 1], line[i]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / 1.5)), m = Math.max(1, Math.round(L / .115)); for (let k = i > 1 ? 1 : 0; k <= n; k++) { const p = [0, 1, 2].map((d) => mix(a[d], b[d], k / n)); s.rod(p, [p[0], p[1], p[2] + 1.06], .022, steel, 6); } for (let k = 1; k < m; k++) { const p = [0, 1, 2].map((d) => mix(a[d], b[d], k / m)); s.lace.rod([p[0], p[2] + .1, -p[1]], [p[0], p[2] + 1.05, -p[1]], .007, steel, 3); } } };
  const { top, mid: [m0, m1, mz], low, floor, v0, v1 } = STAIR; fence([P(top, 2.78, deck(top)), P(low, 2.78, deck(low))]); fence([P(UP.u0 + .06, UP.v0, deck(low)), P(UP.u0 + .06, UP.v1, UP.z), P(UP.u0 + .06, v1, UP.z)]);
  for (const v of [v0 + .07, v1 - .07]) { rail([P(top, v, deck(top)), P(m0, v, mz), P(m1, v, mz), P(low, v, floor)], .92, .02); for (const [u, z] of [[top + .3, deck(top) - .2], [(top + m0) / 2, (deck(top) + mz) / 2], [m0 - .1, mz + .06], [m1 + .1, mz - .05], [low - .1, floor + .05]]) if (v < 4 || u < 23.9 || u > 26.7) s.rod(P(u, v, z + .9), P(u, v < 4 ? v0 : v1, z + .84), .012, steel, 5); }
}
