// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The hall itself behind the wings on Beatty Street: its big shingled roof, and the two gables towards Dunsmuir Street and the park,
// each with five tall arches that hold a round-headed window over a barred one.
// Measured: roof, gables and copings in the laser scan (each roof plane within 4 cm), arches, windows and the door in photos with solved cameras.
// Estimated: the whole back wall, which no photo shows, how the windows are divided, the lights at night.
// 3D made with: Claude Opus 5.6
import { rnd } from '../../../src/world/front.js';
import { fill, mould, octagon, ogive, segment, taper } from '../../../src/world/gothic.js';
import { NO, belt, black, blocks, door, dunsmuir, face, foot, green, leafed, lit, make, paint, park, pt, rear, roof, rough, shade, smooth, stone, street } from './drill-hall-parts.js';
import { END, HALL, LOW } from './drill-hall-front.js';

const U = 28.275, V0 = -16.05, TOPV = -3.635, RIDGE = 35.35, FALL = .5811, on = (v) => RIDGE - FALL * Math.abs(v - TOPV), LIP = .4;      // half the length of the hall, its back wall, the ridge: place, height, fall of the roof; how far the gable stands over the roof
const ARCH = [[5.3, 1.02], [1.05, 1], [-3.68, 1.47], [-8.35, 1], [-12.5, 1]], SPRING = 26.98, DEEP = .32, white = { c: '#d9d8d2', r: .7 }, clay = { c: '#7a3d2c', r: .7 }, lead = { c: '#b9bab4', r: .6 };

// a round-headed window with a strong green frame, upright posts and a cross bar where the arch is half way down
function tall(F, f, o, e, lights, id) {
  fill(F, f, o, e, green); const w = o.w * 2, a = o.m - o.w, g = .1, b = .07, step = w / lights, bar = SPRING - .32, in_ = { ...o, w: o.w - g, R: o.R - g, h: o.h - g }, top = (x) => o.spring + Math.sqrt(Math.max(0, (o.w - g) ** 2 - (x - o.m) ** 2));
  if (F.far) return fill(F, f, { ...in_, sill: o.sill + g }, e + .03, { c: '#2d3a40', r: .11, m: .12 });
  for (let i = 0; i < lights; i++) { const x0 = a + step * i + (i ? b : g), x1 = a + step * (i + 1) - (i < lights - 1 ? b : g), st = lit(id, i), n = 5; F.rect(f, x0, o.sill + g, x1, bar - .06, e + .03, st); F.shape(f, [[x0, bar + .06], [x1, bar + .06], ...Array.from({ length: n + 1 }, (_, k) => { const x = x1 + (x0 - x1) * k / n; return [x, Math.max(bar + .07, top(x))]; })], e, e + .03, st); if (i) F.bar(f, x0 - 2 * b, o.sill, x0, top(x0 - b) + .03, e, e + .09, green); }
  F.bar(f, a, bar - .06, a + w, bar + .06, e, e + .1, green); F.fine(() => { const n = lights * 2; for (let i = 1; i < n; i += 2) { const x = a + w * i / n; F.rect(f, x - .014, o.sill + g, x + .014, top(x), e + .045, green); } for (const z of [o.sill + .85, o.sill + 1.6]) F.rect(f, a + g, z - .014, a + w - g, z + .014, e + .045, green); });
}
function gable(F, s, side) {      // side: 1 the park, -1 Dunsmuir Street
  const f = side > 0 ? park(-U) : dunsmuir(U), k = -side, x0 = side > 0 ? -HALL : V0, x1 = side > 0 ? -V0 : HALL, top = (x) => on(k * x) + LIP, A = ARCH.map(([v, r], i) => ({ ...ogive(k * v, r, 20.12, SPRING - (i === 2 ? .05 : 0), r, 5), id: i })), big = side < 0;
  const holes = A.map((o) => big && o.id === 2 ? { ...o, sill: 24.45 } : o); face(F, f, x0, x1, LOW, [[x0, top(x0)], [k * TOPV, top(k * TOPV)], [x1, top(x1)]], [], { more: big ? [...holes, segment(k * -3.68, 1.5, LOW, 21.72, .85, 6)] : holes });
  for (const o of A) {
    const { m, w, id } = o, only = big && id === 2, up = { ...o, sill: 24.45 }, e = -.5; mould(F, f, up, [[0, 0], [0, e]], paint); tall(F, f, up, e, id === 2 ? (big ? 3 : 2) : 2, id + (big ? 0 : 10)); F.block(f, m - w, 24.17, m + w, 24.45, only ? -.5 : -DEEP, only ? .06 : -DEEP + .1, smooth, { back: false, ends: only }); F.quad(f(m - w, 24.45, -DEEP), f(m + w, 24.45, -DEEP), f(m + w, 24.45, e), f(m - w, 24.45, e), smooth); if (only) continue;
    blocks(F, f, m - w, m + w, 24.18, 24.44, -DEEP + .1, .25, .8, .05, id * 5); for (const x of [-1, 1]) { const q = [f(m + x * w, 20.12, 0), f(m + x * w, 20.12, -DEEP), f(m + x * w, 24.45, -DEEP), f(m + x * w, 24.45, 0)]; F.quad(...(x < 0 ? q : q.reverse()), paint); }
    const list = id === 2 ? [-.7, .7].map((x) => ({ m: m + x, w: .84, lo: 20.52, hi: 22.55, low: .1, k: 'b', deep: .18 })) : [{ m, w: 1.4, lo: 20.52, hi: 22.62, low: .2, k: 'b', deep: .18 }]; face(F, f, m - w, m + w, 20.12, 24.2, list, { d: -DEEP }); if (!F.far) for (const q of list) F.block(f, q.m - q.w / 2 - .1, 20.34, q.m + q.w / 2 + .1, 20.5, -DEEP, -DEEP + .1, smooth, NO); F.quad(f(m - w, 20.06, .1), f(m + w, 20.06, .1), f(m + w, 20.3, -DEEP), f(m - w, 20.3, -DEEP), smooth);
  }
  const runs = big ? [[x0, k * -3.68 - 1.52], [k * -3.68 + 1.52, x1]] : [[x0, x1]]; for (const [i, [a, b]] of runs.entries()) foot(F, f, a, b, LOW, { top: 20.12, seed: 100 + i + side }); if (big) hallDoor(F, f, k * -3.68);
  // the edge of the gable: its back over the roof, a sloping coping, and rough stones at both ends
  const line = [[x0 - .1, top(x0 - .1)], [k * TOPV, top(k * TOPV)], [x1 + .1, top(x1 + .1)]]; for (let i = 0; i < 2; i++) { const [a, b] = [line[i], line[i + 1]], q = (p, z, d) => f(p[0], p[1] + z, d); F.quad(q(b, -LIP - .05, -.5), q(a, -LIP - .05, -.5), q(a, 0, -.5), q(b, 0, -.5), stone).quad(q(a, -.02, .1), q(b, -.02, .1), q(b, .16, .12), q(a, .16, .12), smooth).quad(q(a, .16, .12), q(b, .16, .12), q(b, .2, -.56), q(a, .2, -.56), stone).quad(q(b, 0, -.56), q(a, 0, -.56), q(a, .2, -.56), q(b, .2, -.56), smooth).quad(q(a, -.02, 0), q(b, -.02, 0), q(b, -.02, .1), q(a, -.02, .1), shade); if (!F.far) F.quad(q(a, -.02, -.56), q(b, -.02, -.56), q(b, -.02, -.5), q(a, -.02, -.5), shade); }
  for (const [x, y] of [[x0, 1], [x1, -1]]) { const w = .75, a = y > 0 ? x : x - w, b = a + w, z0 = 27.45, z1 = top(x) - .02; blocks(F, f, a, b, z0, z1, 0, .36, .6, .12, 120 + x); const q = [f(x - y * .1, line[y > 0 ? 0 : 2][1] - .5, .12), f(x - y * .1, line[y > 0 ? 0 : 2][1] - .5, -.56), f(x - y * .1, line[y > 0 ? 0 : 2][1] + .18, -.56), f(x - y * .1, line[y > 0 ? 0 : 2][1] + .16, .12)]; F.quad(...(y > 0 ? q.reverse() : q), smooth); }
  // the short piece of wall between this gable and the end of the wing, and its stones over the wing's roof
  const g = street(HALL), [a, b] = side > 0 ? [END, U] : [-U, -END], c = side > 0 ? U : -U; F.rect(g, a, LOW, b, 27.48, 0, paint); F.quad(g(Math.min(c, c - side * .5), 27.48, 0), g(Math.max(c, c - side * .5), 27.48, 0), g(Math.max(c, c - side * .5), top(k * HALL) + .02, 0), g(Math.min(c, c - side * .5), top(k * HALL) + .02, 0), stone); F.rect(g, a, 27.48, b, top(k * HALL), 0, stone); blocks(F, g, a, b, 27.5, top(k * HALL) - .02, 0, .36, .7, .11, 130 + side); foot(F, g, a - .1, b, LOW, { seed: 133 + side });
  const r = rear(V0); F.quad(...(side > 0 ? [[-U, 28.1], [-U + .5, 28.1], [-U + .5, top(k * V0)], [-U, top(k * V0)]] : [[U - .5, 28.1], [U, 28.1], [U, top(k * V0)], [U - .5, top(k * V0)]]).map(([x, z]) => r(x, z, 0)), stone);
}
// the door of the hall on Dunsmuir Street: a low arch with long rough stones, and stones of uneven length down both sides
function hallDoor(F, f, m) {
  const o = segment(m, 1.5, LOW, 21.72, .85, 6), e = -.45, z = o.spring + o.h - o.R; mould(F, f, o, [[0, 0], [0, e]], stone); fill(F, f, o, e, leafed); if (F.far) return;
  const q = Math.asin(1.5 / o.R), n = 15, at = (a, r) => [m + Math.sin(a) * r, z + Math.cos(a) * r]; for (let i = 0; i < n; i++) { const a = -q + 2 * q * i / n + .012, b = -q + 2 * q * (i + 1) / n - .012, r = o.R + .5 + (i % 2) * .1 + rnd(i, 71) * .06; F.shape(f, [at(a, o.R), at(b, o.R), at(b, r), at(a, r)], 0, .1 + .06 * rnd(i, 73), rough); }
  for (const x of [-1, 1]) { for (let i = 0, y = 19.2; y < 21.7; i++, y += .4) { const w = i % 2 ? .55 : .32, a = x < 0 ? m - 1.5 - w : m + 1.5; F.block(f, a, y + .01, a + w, y + .39, 0, .12 + .05 * rnd(i, x + 5), rough, NO); } F.shape(f, [[m + x * 1.52, 21.72], [m + x * 2.1, 21.72], [m + x * 2.1, 22.42], [m + x * 1.72, 22.46]], 0, .17, rough); }
  F.block(f, m - 1.5, 21.3, m + 1.5, 21.38, e, e + .05, green, NO); F.bar(f, m - .03, 21.38, m + .03, 22.55, e, e + .05, green); F.block(f, m - 1, LOW, m + 1, 21.02, e, e + .06, green, NO); F.fine(() => { F.rect(f, m - .012, LOW, m + .012, 21, e + .065, black); for (const x of [-.12, .06]) F.rect(f, m + x, 20.2, m + x + .06, 20.4, e + .07, lead); for (const y of [19.7, 20.8]) for (const x of [-1, .84]) F.rect(f, m + x, y, m + x + .16, y + .06, e + .07, black); });
  // a board without words, in the colours of the one that hangs there
  F.block(f, m - 1.5, 23.28, m + 1.5, 23.92, .04, .1, black, NO).rect(f, m - 1.47, 23.31, m + 1.47, 23.89, .102, white); F.fine(() => { F.rect(f, m - 1.46, 23.32, m - .75, 23.88, .105, { c: '#1d2030', r: .6 }); for (const [i, c] of ['#1f5a41', '#e3e2dc', '#a8262b'].entries()) F.shape(f, [[m - .98 + i * .09, 23.32], [m - .89 + i * .09, 23.32], [m - .49 + i * .09, 23.88], [m - .58 + i * .09, 23.88]], .105, .108, { c, r: .6 }); });
}

function hall(F, s) {
  const a = -U + .45, b = U - .45, n = V0 - .4, e = 9.2, slope = (v0, v1, u0, u1) => F.quad(pt(u0, v0, on(v0)), pt(u1, v0, on(v0)), pt(u1, v1, on(v1)), pt(u0, v1, on(v1)), roof);
  slope(n, TOPV, a, b); slope(TOPV, e, a, b); F.rect(rear(n), a, on(n) - .16, b, on(n), 0, white); F.quad(pt(a, V0, on(n) - .16), pt(b, V0, on(n) - .16), pt(b, n, on(n) - .16), pt(a, n, on(n) - .16), shade); if (!F.far) F.fine(() => { s.rod(pt(a, TOPV, RIDGE + .01), pt(b, TOPV, RIDGE + .01), .07, roof, 6); s.rod(pt(a, n - .07, on(n) - .06), pt(b, n - .07, on(n) - .06), .08, white, 6); });
  // the little roof that leads the rain round the back of the gatehouse
  const z = 31.55, v1 = TOPV + (RIDGE - z) / FALL, w = 4.9; for (const m of [-1, 1]) { const q = [pt(0, v1, z), pt(0, 7.78, z), pt(m * w, 7.78, on(7.78) + .02)]; F.tri(...(m > 0 ? q.reverse() : q), roof); }
  // two vents on the ridge
  for (const u of [-13.4, 13.4]) { const c = pt(u, TOPV), T = (z0, h0, z1, h1, st) => taper(F, c, [[z0, h0], [z1, h1]], st), q = (h) => [pt(u - h, TOPV - h), pt(u + h, TOPV - h), pt(u + h, TOPV + h), pt(u - h, TOPV + h)]; F.prism(q(.62), 34.7, 35.75, white); T(35.75, .42, 36.35, .36, white); T(36.35, .46, 36.5, .46, clay); T(36.5, .46, 36.62, .2, clay); T(36.62, .2, 36.95, .2, lead); F.flat(octagon(c, .2).map((p) => [...p, 36.95]), shade); }
}
function back(F, s) {
  const f = rear(V0), list = Array.from({ length: 11 }, (_, i) => -25 + i * 5).flatMap((m) => [{ m, w: 1.15, lo: 24.45, hi: 26.75, low: .2 }, { m, w: 1.15, lo: 20.7, hi: 22.6, low: .2, k: 'b' }]); face(F, f, -U, U, LOW, 28.1, list); foot(F, f, -U, U, LOW, { top: 20.3, seed: 140 }); belt(F, f, -U, U, 24.1, 24.42, { seed: 141 });
}
// floodlights on arms between the arches on the side of the park, with their cable
const LIGHTS = [6.9, 3.2, -1.4, -6.1, -10.4];
function floods(F, s) { const f = park(-U); F.fine(() => { s.rod(f(-LIGHTS[0], 28.36, .04), f(-LIGHTS.at(-1), 28.36, .04), .018, black, 4); for (const v of LIGHTS) { s.rod(f(-v, 28.3, 0), f(-v, 28.3, .45), .025, black, 5); F.block(f, -v - .2, 28.32, -v + .2, 28.62, .3, .62, black, { back: true }); F.rect(f, -v - .17, 28.35, -v + .17, 28.59, .625, { c: '#d9cba8', r: .3, glow: .7 }); } }); }

export function base(s) {
  s.solid([[-U, V0], [U, V0], [U, HALL], [-U, HALL]].map((p) => pt(...p)), 32); const f = park(-U); s.sparks(LIGHTS.map((v) => f(-v, 28.45, .8)), { c: '#ffd9a0', size: .7, power: .9 }); for (const v of [5, -4, -10.4]) s.lamp(...f(-v, 19.7, 2.5), 8, { reach: 13, power: .8, glow: false });
}
export const parts = [make([...pt(0, -4, 28)], 34, (F, s) => { hall(F, s); back(F, s); }), make([...pt(-28, -4, 26)], 14, (F, s) => { gable(F, s, 1); floods(F, s); }), make([...pt(28, -4, 26)], 14, (F, s) => gable(F, s, -1))];
