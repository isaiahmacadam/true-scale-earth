// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The Law Courts (Arthur Erickson, 1979): a great hall below one sloping sheet of glass on a white steel lattice, courtrooms
// stacked in stepped concrete galleries behind it, planted terraces at both ends, and the decks that carry the garden of Robson
// Square over Smithe Street.
// Measured in the 2016 federal laser scan to about 10 cm: the foot of the glass (42.2 m above sea level) and its slope (33 degrees),
// the lattice lines, the flat roof (64.3 m) with its long skylight groove, the steps of the Howe Street side (62.2, 59.2 and
// 56.8 m), the end terraces (54.1, 48.2 and 42.5 m), the decks over the street. Outline: OpenStreetMap. Read from photos: brown
// board-marked concrete, trailing plants, open frame above the car entrance. Estimated: the galleries inside, the lattice's
// depth, windows, the Howe Street columns, all of the street level (doors, halls, car park gate, signs), how thick the plants hang. 3D made with: Claude Opus 5.6
import { FINISH } from '../../../src/world/site.js';
import { Front, frame, rnd } from '../../../src/world/front.js';
import { room } from '../../../src/world/lobby.js';
import { letters, textWidth } from '../../../src/world/oldfront.js';
import { vines } from '../../../src/world/vines.js';
import { visited } from '../../../src/world/later.js';
import { bench, garden, pt } from './robson-square.js';

const concrete = { c: '#a4967f', r: .9, finish: FINISH.concrete }, smooth = { c: '#a99b84', r: .88 }, shade = { c: '#857862', r: .9 }, roofing = { c: '#9a958a', r: .95 }, paving = { c: '#a8968a', r: .88, finish: FINISH.slabs }, glazed = { c: '#7fa396', r: .04 }, groove = { c: '#5d7c78', r: .08, m: .6, glow: .15 };
const white = { c: '#e2e5e2', r: .45, m: .2, glow: .02 }, bar = { c: '#3a3632', r: .5, m: .4 }, warm = { c: '#a4967f', r: .85, glow: .1 }, hall = { c: '#8a5f45', r: .8, glow: .12 }, leaf = { c: '#4c6236', r: 1 }, lamp = { c: '#ffe6bd', r: .5, glow: .9 };
const panes = [{ c: '#332c22', r: .08, m: .5, glow: 1.4 }, { c: '#23292b', r: .06, m: .5 }, { c: '#2b3335', r: .06, m: .5 }, { c: '#1e2425', r: .06, m: .5 }], inner = [{ c: '#6b5a3d', r: .3, glow: .9 }, { c: '#4b4538', r: .3, glow: .25 }, { c: '#3f3c33', r: .3, glow: .2 }];
const rect = (u0, v0, u1, v1, z) => [pt(u0, v0, z), pt(u1, v0, z), pt(u1, v1, z), pt(u0, v1, z)], line = (a, b) => frame(pt(...a), pt(...b));
// the plane of the glass, and where the hall ends north and south
const FOOT = -26.5, RIDGE = 7.6, slope = (u) => 42.2 + (u - FOOT) * .648, N = -286.6, S = -395, STREET = 29;

export const at = { x: -170, y: -415, radius: 95 };
export const overGround = true;

export function build(s) { const F = new Front(s).glass(glazed), g = garden(s, F); decks(s, F, g); roof(s, F); galleries(s, F, g); block(s, F); ends(s, F, g); hornby(s, F, g); howe(s, F); smithe(s, F); nelson(s, F); s.ledges(concrete); g.done(); F.done(); visited(s, pt(0, -340), 260, [(d) => { const N = new Front(d); hanging(N); N.done(); }]); }

const box = (s, F, u0, v0, u1, v1, z0, z1, st = concrete, top = roofing) => { F.prism(rect(u0, v0, u1, v1), z0, z1, st, top, z0 > 30); s.solid(rect(u0, v0, u1, v1), z1); };
// floors of recessed glass between deep concrete bands on the wall from a to b
function bands(F, a, b, z0, z1, floor, { id = 0, deep = .9, band = 1.5, lit = .3 } = {}) {
  const f = line(a, b), n = Math.max(1, Math.round((z1 - z0) / floor)), h = (z1 - z0) / n; F.glazing(f, 0, f.l, z0, z1, { bay: 2.6, floor: h, list: panes, lit, id, line: bar, w: .05, d: .04 });
  for (let k = 0; k <= n; k++) F.block(f, 0, z0 + k * h - (k ? band * .6 : 0), f.l, Math.min(z1, z0 + k * h + band * .4), 0, deep, concrete); for (let u = 0; u <= f.l + .1; u += f.l / Math.max(1, Math.round(f.l / 9))) F.block(f, Math.max(0, u - .35), z0, Math.min(f.l, u + .35), z1, 0, deep * .75, smooth, { top: false, under: false });
}

// Over Smithe Street: the upper garden with its pool, the walkway beside it, and a planted ledge
function decks(s, F, g) {
  const q = 1.6, A = -238, B = -272; g.flat(-8.4, B, -6.2, A, 42.5, undefined, { under: q }).flat(7.4, B, 9.4, A, 42.5, undefined, { under: q }).flat(-6.2, -270.6, 7.4, A, 42.4, { c: '#2f4a4c', r: .03, m: .55 }, { under: q }).flat(-6.2, B, 7.4, -270.6, 42.5, undefined, { under: q }); g.edge(-6.2, -270.6, 7.4, A, 42.4, .22, .45);
  g.bed(-11.5, B, -8.4, A, 42.6, { n: 1.5, under: q }).bed(9.4, B, 13, A, 42.5, { n: 1.4, under: q }); g.flat(-22.6, -277, -18, A, 38, undefined, { under: 1 }).flat(13, B, 16.6, A, 37.6, smooth, { under: .8 });
  g.rail(42.5, [-11.3, B + .25], [12.8, B + .25]).rail(37.6, [16.4, B + .2], [16.4, A - .2]);
  for (const u of [-22.5, -18.1]) s.railing([pt(u, -276, 38), pt(u, A, 38)], 1.05, bar, 2.2);
  // the undersides and the long beams
  for (const [u0, u1, z] of [[-11.5, 13, 40.8], [-22.6, -18, 36.9], [13, 16.6, 36.7]]) { const p = rect(u0, B, u1, A, z); F.quad(p[3], p[2], p[1], p[0], shade); } for (const [u, z0, z1] of [[-11.5, 39.6, 42.9], [13, 39.6, 42.9], [16.6, 36.2, 38.2], [-22.6, 36.4, 38.2], [-18, 36.4, 38.2]]) { const f = line([u + .2, B], [u + .2, A]); F.block(f, 0, z0, f.l, z1, -.4, 0, concrete).rect(line([u - .2, A], [u - .2, B]), 0, z0, f.l, z1, 0, concrete); }
  for (let v = -268; v < A; v += 5) for (const u of [-5, 0, 5]) { const p = pt(u, v); s.kit.cyl(.16, .16, .05, 8, lamp, p[0], 40.77, -p[1]); }
}

// The sloping glass roof on its lattice of white tubes
function roof(s, F) {
  const lower = (v) => v > -303 ? -13.2 : FOOT, L = (u0, u1, v0, v1) => F.quad(pt(u0, v1, slope(u0)), pt(u0, v0, slope(u0)), pt(u1, v0, slope(u1)), pt(u1, v1, slope(u1)), glazed); L(FOOT, RIDGE, S, -303); L(-13.2, RIDGE, -303, N);
  const every = 4.12, ribs = Math.round((N - S) / every), D = 1.7;
  for (let i = 0; i <= ribs; i++) {
    const v = S + (N - S) * i / ribs, u0 = lower(v), n = Math.round((RIDGE - u0) / 2.9), at = (k, d) => { const u = u0 + (RIDGE - u0) * k / n; return pt(u, v, slope(u) - d); }; s.rod(at(0, .12), at(n, .12), .11, white, 5).rod(at(.5, D), at(n - .5, D), .1, white, 5);
    for (let k = 0; k < n; k++) { s.rod(at(k, .12), at(k + .5, D), .055, white, 4).rod(at(k + .5, D), at(k + 1, .12), .055, white, 4); }
  }
  for (let u = RIDGE - .05; u > FOOT - .1; u -= 2.9) { s.rod(pt(u, S, slope(u) - .12), pt(u, u < -13.2 ? -303 : N, slope(u) - .12), .08, white, 5); if (u - 1.45 > FOOT) s.rod(pt(u - 1.45, S, slope(u - 1.45) - D), pt(u - 1.45, u - 1.45 < -13.2 ? -303 : N, slope(u - 1.45) - D), .07, white, 4); }
  // fine bars between the panes on the outside
  for (let v = S; v < N; v += 1.373) { const u0 = lower(v); F.quad(pt(u0, v + .03, slope(u0) + .03), pt(u0, v - .03, slope(u0) + .03), pt(RIDGE, v - .03, slope(RIDGE) + .03), pt(RIDGE, v + .03, slope(RIDGE) + .03), white); }
  for (let u = FOOT + 1.6; u < RIDGE; u += 1.6) { const v1 = u < -13.2 ? -303 : N; F.quad(pt(u - .03, v1, slope(u) + .03), pt(u - .03, S, slope(u) + .03), pt(u + .03, S, slope(u) + .03), pt(u + .03, v1, slope(u) + .03), white); }
  // the gutter, glass below it, and the glass triangles at both ends
  for (const [u, v0, v1] of [[FOOT, S, -303], [-13.2, -303, N]]) { const f = line([u, v1], [u, v0]), z = slope(u); F.block(f, 0, z - .5, f.l, z + .15, -.5, .5, concrete); F.rect(f, 0, 37.8, f.l, z - .5, 0, glazed); for (let k = 0; k <= f.l; k += 2.06) F.bar(f, k - .04, 37.8, k + .04, z - .5, -.05, .06, white); }
  const f = line([FOOT, -303], [-13.2, -303]), back = (f, u0, u1, low, z = slope, d = 0) => { const w = u1 - u0; F.quad(f(0, low, d), f(w, low, d), f(w, z(u1), d), f(0, z(u0), d), glazed); for (let k = 0; k <= w; k += 1.6) F.bar(f, k - .04, low, k + .04, z(u0 + k), d - .05, d + .06, white); }; back(line([FOOT, -303], [-13.2, -303]), FOOT, -13.2, 37.8); F.block(f, 5, 37.8, 9, 41, -.12, .25, bar, { back: true });
  for (const [v, k] of [[N, 1], [S, -1]]) for (const [a, b, low] of [[v === N ? -13.2 : -18, 1, 42.5], [1, RIDGE, 48.2]]) { const p = [pt(a, v, low), pt(b, v, low), pt(b, v, slope(b)), pt(a, v, slope(a))]; F.quad(...(k > 0 ? [p[1], p[0], p[3], p[2]] : p), glazed); for (let u = a; u <= b; u += 1.6) s.rod(pt(u, v, low), pt(u, v, slope(u)), .06, white, 4); }
  // solid in steps, with something to land on
  for (let k = 0; k < 6; k++) { const u0 = FOOT + (RIDGE - FOOT) * k / 6, u1 = FOOT + (RIDGE - FOOT) * (k + 1) / 6, v1 = u1 < -13 ? -303 : N; s.solid(rect(u0, S, u1, v1), slope(u0) + .3); }
}

// Inside: galleries that step back under the glass, each with a planted edge and lit rooms behind
function galleries(s, F, g) {
  const base = 37.8, h = 4.35; F.flat(rect(FOOT, S, RIDGE, -303, base), hall).flat(rect(-13.2, -303, RIDGE, N, base), hall);
  for (let k = 1; k <= 5; k++) {
    const z = base + k * h, u = FOOT + (z - 42.2) / .648 + 9.5; if (u > RIDGE) break; const f = line([u, N - .4], [u, S + .4]); F.block(f, 0, z - .9, f.l, z + .75, -.4, 0, warm); F.flat(rect(u, S + .4, RIDGE, N - .4, z), hall).flat(rect(u, S + .4, RIDGE, N - .4, z - .9), warm, false);
    F.glazing(line([Math.min(RIDGE - .3, u + 3), N - .4], [Math.min(RIDGE - .3, u + 3), S + .4]), 0, f.l, z - h, z - .9, { bay: 4.1, floor: h - .9, list: inner, lit: .45, id: 60 + k, d: 0 });
    for (const [a, b] of [[[RIDGE, N - .42], [Math.min(RIDGE - .3, u + 3), N - .42]], [[Math.min(RIDGE - .3, u + 3), S + .42], [RIDGE, S + .42]]]) { const w = Math.abs(a[0] - b[0]), x = a[0] < b[0] ? 0 : w; F.rect(line(a, b), 0, z - h, w, z + .75, 0, warm).rect(line(a, b), x ? w : -3, z - .9, x ? w + 3 : 0, z + .75, 0, warm); }      // the rooms end in a wall, seen through the glass ends
    for (let i = 0; i < 26; i++) { const p = f(2 + i * 4.1, z + .75, -.25); s.kit.ball(.5 + rnd(i, k) * .25, leaf, p[0], z + .85, -p[1], 6); const q = f(4 + i * 4.1, z - .92, -1.6); if (i % 2) s.kit.cyl(.2, .2, .06, 8, lamp, q[0], q[2], -q[1]); }
  }
  F.glazing(line([RIDGE - .2, N - .4], [RIDGE - .2, S + .4]), 0, 107.6, 59, 63.4, { bay: 4.1, floor: 4.4, list: inner, lit: .5, id: 70, d: 0 });
}

// The courtroom block: flat roof with a skylight groove, and floors that step back towards Howe Street
function block(s, F) {
  const v0 = S + .6, v1 = N - .4; F.flat(rect(RIDGE, v0, 19, v1, 64.3), roofing).flat(rect(21.6, v0, 29.7, v1, 64.3), roofing).flat(rect(19, v0, 21.6, v1, 59.9), groove); F.rect(line([19, v0], [19, v1]), 0, 59.9, v1 - v0, 64.3, 0, concrete).rect(line([21.6, v1], [21.6, v0]), 0, 59.9, v1 - v0, 64.3, 0, concrete);
  F.rect(line([RIDGE + 2, v1], [RIDGE - .3, v1]), 0, 42, 2.3, 54.6, 0, concrete).rect(line([RIDGE - .3, v0], [RIDGE + 2, v0]), 0, 42, 2.3, 54.6, 0, concrete);
  for (const [u0, u1] of [[RIDGE, 19], [21.6, 29.7]]) F.cornice(rect(u0, v0, u1, v1), [[0, 64.2], [0, 64.65], [-.3, 64.65], [-.3, 64.2]], smooth);
  s.solid(rect(RIDGE, v0, 29.7, v1), 64.6); for (const [u0, u1, z, w] of [[29.7, 33.7, 62.2, 64.6], [33.7, 37.5, 59.2, 62.6]]) { F.flat(rect(u0, v0, u1, v1, z), roofing); bands(F, [u0, v0], [u0, v1], z, w - .3, 3, { id: 80 + z, deep: .3, band: .8, lit: .4 }); F.cornice(rect(u0, v0, u1, v1), [[0, z - .6], [0, z + .4], [-.4, z + .4], [-.4, z]], concrete); s.solid(rect(u0, v0, u1, v1), z + .4); for (let i = 0; i < 34; i++) { const p = pt(u1 - .8, v0 + 2 + i * 3.1); s.kit.ball(.45 + rnd(i, z) * .3, leaf, p[0], z + .55, -p[1], 6); } }
  bands(F, [37.5, v0], [37.5, v1], 33.4, 59.2, 5.16, { id: 90 }); const q = rect(34, v0, 37.5, v1, 33.4); F.quad(q[3], q[2], q[1], q[0], shade);
  // the ends of those floors towards Smithe and Nelson Streets
  for (const [v, n] of [[v1, 1], [v0, 0]]) { const end = (u0, u1, z0, z1, floor, id) => bands(F, n ? [u1, v] : [u0, v], n ? [u0, v] : [u1, v], z0, z1, floor, { id: id + n, deep: .3, band: .9 }); end(29.7, 37.5, 33.4, 59.4, 5.2, 84); end(29.7, 33.7, 59.4, 62.4, 3, 86); F.rect(line(n ? [34, v] : [29.7, v], n ? [29.7, v] : [34, v]), 0, 27, 4.3, 33.4, 0, shade); }
  // an open concrete frame in front, down to the sidewalk
  for (let i = 0; i <= 12; i++) { const v = v0 + 1 + (v1 - v0 - 2) * i / 12, f = line([37.5, v - .4], [37.5, v + .4]); F.block(f, 0, 27.5, .8, 57, 2.8, 3.8, smooth, { under: false }).block(f, .1, 56.2, .7, 57, 0, 2.8, smooth); s.solid([f(0, 0, 2.8), f(.8, 0, 2.8), f(.8, 0, 3.8), f(0, 0, 3.8)].map((p) => p.slice(0, 2)), 57); }
  const f = line([37.5, v0], [37.5, v1]); for (const z of [33.4, 43.8, 56.2]) F.block(f, .6, z, f.l - .6, z + .8, 2.9, 3.7, concrete); for (let i = 0; i < 60; i++) F.block(f, 1 + i * 1.77, 57, 1.2 + i * 1.77, 57.3, 0, 3.7, white, { ends: true }); s.solid(rect(34, v0, 37.5, v1), 59);
}

// The planted terraces at both ends, stepping down from the courtrooms towards the west
function ends(s, F, g) {
  for (const [v0, v1, side] of [[N, -274.6, 1], [-408, S, -1]]) {
    for (const [u0, u1, z] of [[8.2, 29.7, 54.1], [1, 8.2, 48.2], [side > 0 ? -12 : -14, 1, 42.5]]) {
      box(s, F, u0, v0, u1, v1, 27, z, concrete, paving); const a = side > 0 ? [u1, v1] : [u0, v0], b = side > 0 ? [u0, v1] : [u1, v0]; bands(F, a, b, 33, z - .3, 5.2, { id: 100 + u0 + side, deep: .7 }); F.cornice(rect(u0, v0, u1, v1), [[0, z - .9], [.35, z - .9], [.35, z + .75], [-.2, z + .75], [-.2, z]], concrete);
      const e = side > 0 ? v1 - 2.6 : v0 + .3; g.edge(u0 + .3, e, u1 - .3, e + 2.3, z, .6); F.flat(rect(u0 + .3, e, u1 - .3, e + 2.3, z + .5), leaf); for (let i = 0; i < (u1 - u0) * 1.1; i++) g.shrub(u0 + 1 + rnd(i, u0, 1) * (u1 - u0 - 2), e + .5 + rnd(i, u0, 2) * 1.3, z + .45, .55 + rnd(i, u0, 3) * .5);
      // plants that hang over the edge
      const f = line(a, b); for (let i = 0; i < f.l / 1.3; i++) { const l = .7 + rnd(i, u0, side, 5) * 2.2, x = .6 + i * 1.3; for (let k = 0; k < l / .5; k++) { const p = f(x + (rnd(i, k, u0) - .5) * .7, z + .5 - k * .5, .5); g.shrub((p[0] - 43 - p[1] - 186.2) * Math.SQRT1_2, (p[0] - 43 + p[1] + 186.2) * Math.SQRT1_2, p[2] - .3, .42 - k * .04); } }
    }
    bands(F, [29.7, v0], [29.7, v1], 33, 53.8, 5.2, { id: 120 + side, deep: .7 }); if (side > 0) bands(F, [-12, v1], [-12, v0], 33, 42.2, 4.6, { id: 122, deep: .4 }); else bands(F, [-14, v1], [-14, v0], 33, 42.2, 4.6, { id: 123, deep: .4 });
  }
  F.rect(line([29.7, S + .6], [29.7, S]), 0, 54, .6, 64.3, 0, concrete); for (const [v, a, b] of [[N - .38, [29.7, N - .38], [RIDGE, N - .38]], [S + .58, [RIDGE, S + .58], [29.7, S + .58]]]) { bands(F, a, b, 54.3, 64.2, 4.9, { id: 130 + (v | 0), deep: .3, band: 1.8 }); }
  // the lower ledge along Nelson Street
  box(s, F, -14, -411, 28, -408, 28, 34.7, concrete, paving); g.edge(-14, -410.8, 28, -408.2, 34.7, .5); for (let i = 0; i < 46; i++) g.shrub(-13 + i * .88, -409.5 + rnd(i, 7) - .5, 34.8, .6 + rnd(i, 8) * .5); 
}

// The west side: the way in from the walkway, planted walls above Hornby Street
function hornby(s, F, g) {
  const z = 38, base = 27.5; box(s, F, -26.5, -303, -12, -275, base, z - .05, concrete, paving); box(s, F, FOOT - .4, S, -13, -303, base, z - .05, concrete, paving); g.flat(-26.5, -303, -12.2, -277, z, undefined, { under: .4 }).flat(-26.5, -277, -22.6, -275.2, z, undefined, { under: .4 }).flat(-18, -277, -12.2, -275.2, z, undefined, { under: .4 }); bands(F, [-12, -275], [-26.5, -275], 31, 37.6, 6, { id: 140, deep: .3, band: 1 });
  s.railing([pt(-12.4, -302.8, z), pt(-12.4, -275.4, z), pt(-18, -275.4, z)], 1.05, bar); s.railing([pt(-22.6, -275.4, z), pt(-26.2, -275.4, z), pt(-26.2, -302.6, z)], 1.05, bar);
  for (const [u0, u1, v0, v1, h] of [[-31, -26.9, -392, -276, 40], [-35.5, -31, -396, -272, 34.6]]) { box(s, F, u0, v0, u1, v1, base, h, concrete, leaf); g.edge(u0, v0, u1, v1, h, .45); const n = Math.round((v1 - v0) * .75); for (let i = 0; i < n; i++) g.shrub(u0 + .8 + rnd(i, h, 1) * (u1 - u0 - 1.6), v0 + 1 + rnd(i, h, 2) * (v1 - v0 - 2), h, .6 + rnd(i, h, 3) * .8); }
  // broad steps up from Nelson Street to the south door
  g.steps([-26.5, -408.5], [-14, -408.5], [-26.5, -402, 33.7], [-14, -402, 33.7], undefined, .165, { under: .3 }).flat(-26.5, -402, -14, S, 33.7, undefined, { under: .3 }); const f = line([-26.5, S], [-14, S]); F.glazing(f, .6, 11.9, 33.8, 37.2, { bay: 1.9, floor: 3.4, list: panes, lit: .9, id: 150, line: bar, w: .06, d: .08 }); F.block(f, 0, 37.2, 12.5, 38.2, 0, 2.4, concrete);
  // the long walls in sections: shallow piers and joints every eight metres
  for (const [u, v0, v1, h] of [[-35.5, -272, -396, 34.6], [-31, -276, -392, 40]]) { const f = line([u, v0], [u, v1]); for (let i = 0; i <= 15; i++) { const c = i * f.l / 15; F.block(f, Math.max(0, c - .35), base, Math.min(f.l, c + .35), h + .1, 0, .22, smooth); } F.block(f, 0, h - .35, f.l, h + .1, 0, .3, smooth); }
  for (const v of [-282, -290, -298]) bench(s, F, -24.6, v, 0);
  g.trees([[-29, -286, 4, 1.9], [-28.9, -300, 3.6, 1.7], [-29, -318, 3.4, 1.7], [-29, -341, 3.6, 1.8], [-29, -362, 3.5, 1.7], [-29, -381, 3.7, 1.8], [-33.3, -279, 6, 2.6], [-33.3, -309, 6.5, 2.8], [-33.3, -333, 6.6, 2.8], [-33.2, -357, 7, 2.9], [-33.3, -379, 6.8, 2.8]].map(([u, v, h, r]) => [u, v, h, r, 0, u > -31 ? 40 : 34.6]));      // on the soil of the two planters
}

// ---- street level. The Law Courts' door on Smithe Street and the hall below the galleries are real, how they look up close is a guess ----
const lit = (F, s, f, us, z) => { const glow = []; for (const u of us) { const [x, y] = f(u, 0, 1.7); s.kit.cyl(.16, .16, .05, 10, lamp, x, z - .02, -y); glow.push([x, y, z - .06]); } s.sparks(glow, { c: '#ffe3b8', size: .8, power: .8 }); };

// Howe Street: behind the open concrete frame a row of glass bays between piers, offices and a hall with doors
function howe(s, F) {
  const v0 = S + .6, v1 = N - .4, f = line([34, v0], [34, v1]), z = 28.45, top = 32.3, n = 12, w = f.l / n, land = (x, y) => s.height([x, y]);
  F.block(f, 0, top, f.l, 33.4, -.6, 0, concrete, { back: true }); for (let i = 0; i <= n; i++) F.block(f, Math.max(0, i * w - .5), 27.4, Math.min(f.l, i * w + .5), top, -.6, .14, concrete, { back: true });
  for (let i = 0; i < n; i++) {
    const a = i * w + .5, b = (i + 1) * w - .5, hall = i === 5 || i === 6; if (i === 2 || i === 10) { F.rect(f, a, 27.4, b, top, -.35, shade); for (let k = 0; k < 14; k++) F.block(f, a + .4, z + .3 + k * .25, b - .4, z + .4 + k * .25, -.35, -.22, bar); continue; }      // louvres before the machine rooms
    F.block(f, a, 27.4, b, z + (hall ? 0 : .5), -.5, -.1, concrete); room(F, s, f, a, b, z + (hall ? 0 : .5), top, { kind: 'lobby', id: i, d: -.3, deep: 4.5, doors: hall ? [(a + b) / 2 - 1.15] : i === 8 ? [a + .5] : [], bar, land, rail: hall ? 2.6 : 2.1 });
  }
  lit(F, s, f, Array.from({ length: n }, (_, i) => (i + .5) * w), 33.38); const name = 'LAW COURTS'; F.block(f, 5 * w + .5, 32.35, 7 * w - .5, 33.2, 0, .12, bar); letters(F, f, name, 6 * w - textWidth(name, .5) / 2, 32.52, .5, .14, { c: '#e9e2d0', r: .4, glow: .6 });
}

// Smithe Street, below the garden deck: a glass porch with the main doors, a car park gate and windows further along
function smithe(s, F) {
  const land = (x, y) => s.height([x, y]), f = line([-12, -275], [-26.5, -275]), z = land(...pt(-19, -271.5)) + .03, top = z + 3.5, a = 1.6, b = f.l - 1.6;
  for (const u of [a - .5, b]) { F.block(f, u, z - 1, u + .5, top, 0, 3.3, concrete); s.solid([f(u, 0, 0), f(u + .5, 0, 0), f(u + .5, 0, 3.3), f(u, 0, 3.3)].map((p) => p.slice(0, 2)), top); }
  room(F, s, f, a, b, z, top, { kind: 'lobby', id: 2, d: 3, deep: 2.85, doors: [f.l / 2 - 2.6, f.l / 2 + .3], bar, land }); s.solid([f(a, 0, 0), f(b, 0, 0), f(b, 0, 3), f(a, 0, 3)].map((p) => p.slice(0, 2)), top + .7);
  F.block(f, a - .7, top, b + .7, top + .75, 0, 4.4, concrete); lit(F, s, (u, h) => f(u, h, 3.7), [a + 1.5, f.l / 2, b - 1.5], top); const name = 'LAW COURTS'; letters(F, f, name, (f.l - textWidth(name, .48)) / 2, top + .13, .48, 4.45, { c: '#e9e2d0', r: .4, glow: .6 });
  // the wall between the porch and Howe Street
  const w = line([29.7, -274.6], [-12, -274.6]), g = land(...pt(9, -272)); openings(F, w, [[1.6, 3.2, 1], [6, 3.2, 1], [10.4, 3.2, 1], [15.4, 6.4, 2], [23.4, 1.3, 3], [26.6, 3.2, 1], [31, 3.2, 1], [35.4, 3.2, 1]], g, 32.6, 40);
}

// windows (1), a car park gate (2) and doors (3) set in deep concrete frames on a wall that is closed behind them
function openings(F, f, list, z, top, id) {
  for (const [u, w, kind] of list) {
    const low = kind === 1 ? z + .9 : z - .3, h = kind === 3 ? z + 2.5 : kind === 2 ? z + 3 : top; for (const e of [u - .3, u + w]) F.block(f, e, low - .3, e + .3, h + .3, 0, .42, concrete); F.block(f, u, h, u + w, h + .3, 0, .42, concrete); if (kind === 1) F.block(f, u, low - .3, u + w, low, 0, .42, concrete);
    if (kind === 1) { F.rect(f, u, low, u + w, h, .05, panes[rnd(id, u) < .45 ? 0 : 1 + Math.floor(rnd(id, u, 2) * 3)]); F.bars(f, [u, low, u + w, h], 2, 2, .1, .07, bar); }
    else if (kind === 2) { F.rect(f, u, low, u + w, h, .05, bar); for (let k = 0; k < 11; k++) F.block(f, u + .05, z + .1 + k * .26, u + w - .05, z + .28 + k * .26, .05, .1, shade); const t = 'PARKING'; F.block(f, u, h + .35, u + w, h + .95, 0, .3, bar); letters(F, f, t, u + (w - textWidth(t, .4)) / 2, h + .45, .4, .32, { c: '#f1ead9', r: .4, glow: .5 }); }
    else F.rect(f, u, low, u + w, h, .05, { c: '#4a4f4e', r: .5, m: .3 }).block(f, u + w - .25, z + 1, u + w - .12, z + 1.15, .05, .12, white);
  }
}
const nelson = (s, F) => { const f = line([-14, -411], [28, -411]), z = s.height(pt(7, -413)); openings(F, f, [[1.6, 3.4, 1], [6, 3.4, 1], [10.4, 3.4, 1], [15, 1.4, 3], [17.6, 3.4, 1], [22, 3.4, 1], [26.4, 3.4, 1], [30.8, 3.4, 1], [35.2, 3.4, 1]], z, 33.8, 60); };

// plants hanging over the walls towards Hornby Street and over the terraces at both ends
function hanging(F) {
  vines(F, line([-35.5, -272], [-35.5, -396]), 0, 124, 35, { long: 3.4, cover: .85, id: 1 }); vines(F, line([-31, -276], [-31, -392]), 0, 116, 40.4, { long: 3, cover: .8, id: 2 }); vines(F, line([-31, -272], [-35.5, -272]), 0, 4.5, 35, { long: 2, id: 3 }); vines(F, line([-35.5, -396], [-31, -396]), 0, 4.5, 35, { long: 2, id: 4 });
  vines(F, line([-14, -411], [28, -411]), 0, 42, 35.1, { long: 1, id: 5 });
  for (const [u0, u1, z, k] of [[8.2, 29.7, 54.9, 0], [1, 8.2, 49, 1], [-12, 1, 43.3, 2]]) vines(F, line([u1, -274.6], [u0, -274.6]), 0, u1 - u0, z, { long: 2.2, id: 6 + k, d: .4 }); for (const [u0, u1, z, k] of [[8.2, 29.7, 54.9, 0], [1, 8.2, 49, 1], [-14, 1, 43.3, 2]]) vines(F, line([u0, -408], [u1, -408]), 0, u1 - u0, z, { long: 2.2, id: 9 + k, d: .4 });
}
