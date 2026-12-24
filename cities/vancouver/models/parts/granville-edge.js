// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Both edges of Granville Bridge: the steel girder with its upright ribs, the railing with a round tube on top, the tall lamps with
// their curved arm, and on the west side the wide path for walking and cycling of 2025 behind a low concrete wall.
// Source of the places: 2016 federal laser scan (edges, curbs, sidewalks, all 38 lamps and their height). Girder, railing, lamps,
// banners: photos on Wikimedia Commons, looked at 2026-12-24: "Granville Crossing (3605683534).jpg", Kenny Louie, 2009, "Granville Bridge
// (7037234567).jpg", GoToVan, 2012, "Granville Street Bridge from the south.jpg", Ymblanter, 2019. The path and both low walls: City of Vancouver and Daily Hive, July 2025 (side, two
// lanes wide, concrete walls). Guessed: where the lines on the path run, the shape of the low walls. 3D made with: Claude Opus 5.6
import { FINISH } from '../../../../src/world/site.js';
import { Front } from '../../../../src/world/front.js';
import { EDGE } from './granville-steel.js';

const plate = { c: '#98a19f', r: .6, finish: FINISH.steel }, rib = { c: '#a2aaa7', r: .6 }, tube = { c: '#c3c5bb', r: .4, m: .3 }, flat = { c: '#8f9b9f', r: .55 }, veil = { c: '#98a3a5', r: .55, finish: FINISH.bars }, walk = { c: '#8b8678', r: .93, finish: FINISH.concrete }, kerb = { c: '#a5a194', r: .9, finish: FINISH.concrete };
const soffit = { c: '#45474a', r: .97 }, path = { c: '#505254', r: .95 }, wall = { c: '#c4c2b8', r: .9, finish: FINISH.concrete }, white = { c: '#e9e8e0', r: .7 }, yellow = { c: '#dfb02c', r: .7 }, pole = { c: '#a4abab', r: .4, m: .5 }, shell = { c: '#7f8787', r: .45, m: .4 }, lens = { c: '#fff1d6', r: .3, glow: .9 };
const BANNERS = [{ c: '#2c7f92', r: .85 }, { c: '#e08a2e', r: .85 }, { c: '#4f8a4a', r: .85 }, { c: '#b8433a', r: .85 }];
export const LAMPS = [58.9, 87.5, 116.5, 145.1, 173.6, 199.1, 231.2, 256.8, 285.3, 313.8, 342.9, 371.5, 399.7, 432.3, 464.2, 495.4, 524.8, 556.8, 582.5];
const CURB = { '-1': 13.7, 1: 13.25 }, BARRIER = { '-1': 7.6, 1: 12.6 }, POSTS = 2.42, STEP = .05, OVER = .32;      // metres from the middle; a post every POSTS; how far the walk lies above the road

export function edges(s, { P, D, U, W }, from, to) {
  const parts = [], lace = new Front(s), T = (t) => D(t) + STEP;
  // a strip along the bridge from p to q, each [metres from the middle, height above the walk]; it looks to the right of the way from p to q, seen with the back to the start on the east side
  const strip = (F, e, t0, t1, p, q, st) => { const a = P(t0, e * p[0], T(t0) + p[1]), b = P(t1, e * p[0], T(t1) + p[1]), c = P(t1, e * q[0], T(t1) + q[1]), d = P(t0, e * q[0], T(t0) + q[1]); e > 0 ? F.quad(b, a, d, c, st) : F.quad(a, b, c, d, st); };
  const rail = (F, e, t0, t1, o0, o1, z0, z1, st) => { strip(F, e, t0, t1, [o1, z0], [o1, z1], st); strip(F, e, t0, t1, [o1, z1], [o0, z1], st); strip(F, e, t0, t1, [o0, z1], [o0, z0], st); strip(F, e, t0, t1, [o0, z0], [o1, z0], st); };
  const post = (F, e, t, half, o0, o1, z0, z1, st) => { const c = (i, o, h) => P(t + i * half, e * o, T(t) + h), f = (a, b) => F.quad(c(...a, z0), c(...b, z0), c(...b, z1), c(...a, z1), st), r = [[-1, o0], [-1, o1], [1, o1], [1, o0]]; r.forEach((a, i) => { const b = r[(i + 1) % 4]; e > 0 ? f(a, b) : f(b, a); }); };
  const block = 4, m = Math.round((to - from) / POSTS / block), at = (i) => from + (to - from) * i / (m * block);

  for (let k = 0; k < m; k++) for (const e of [-1, 1]) {
    const a = at(k * block), b = at((k + 1) * block), c = (a + b) / 2, O = EDGE + OVER, low = BARRIER[e], curb = CURB[e];
    // railings and walls that nobody rides through
    for (const [o, h] of [[EDGE + .1, 2.2], [low, 1]]) s.rails.push(...P(a, e * o, 0).slice(0, 2), ...P(b, e * o, 0).slice(0, 2), D(c) + h, D(c) - 1.5);
    for (let i = 0; i < 1; i++) strip(lace, e, a, b, [EDGE + .12, .14], [EDGE + .12, .94], veil);
    const ground = (F) => {
      strip(F, e, a, b, [O, .02], [curb, .02], walk); strip(F, e, a, b, [curb, .02], [curb - .2, .02], kerb); strip(F, e, a, b, [curb - .2, .02], [curb - .2, -.06], kerb); if (e < 0) strip(F, e, a, b, [curb - .2, -.005], [low + .2, -.005], path);
      // the low concrete wall: broad at its foot, slender above
      for (const [p, q] of [[[low + .29, -.06], [low + .23, .16]], [[low + .23, .16], [low + .1, .42]], [[low + .1, .42], [low + .08, .8]], [[low + .08, .8], [low - .08, .8]], [[low - .08, .8], [low - .1, .42]], [[low - .1, .42], [low - .23, .16]], [[low - .23, .16], [low - .29, -.06]]]) strip(F, e, a, b, p, q, wall);
      strip(F, e, a, b, [O, -1.44], [O, .02], plate); strip(F, e, a, b, [EDGE - .3, -1.44], [O, -1.44], plate); strip(F, e, a, b, [0, -1.6], [EDGE - .02, -1.6], soffit); strip(F, e, a, b, [EDGE - .02, .02], [EDGE - .02, -1.44], plate);
    };
    const rails = (F) => { rail(F, e, a, b, EDGE + .05, EDGE + .19, .92, .97, flat); rail(F, e, a, b, EDGE + .09, EDGE + .15, .1, .15, flat); };
    parts.push({ t: c, far: (F) => { ground(F); rail(F, e, a, b, EDGE + .04, EDGE + .2, 1.02, 1.16, tube); }, near: (F) => {
      ground(F); rails(F); const n = 7, r = .075, ring = (i) => { const q = i / n * Math.PI * 2; return [EDGE + .12 + Math.sin(q) * r, 1.09 + Math.cos(q) * r]; }; for (let i = 0; i < n; i++) strip(F, e, a, b, ring(i + 1), ring(i), tube);
      for (const z of [-1.44, -.12]) rail(F, e, a, b, O - .01, O + .1, z, z + .035, rib);
      for (let i = 0; i < block; i++) { const u = at(k * block + i), v = at(k * block + i + .5); post(F, e, u, .035, EDGE + .02, EDGE + .22, .02, 1.05, flat); for (const [w, d] of [[u - .05, .1], [u + .05, .1], [v, .09]]) post(F, e, w, .012, O - .01, O + d, -1.41, -.12, rib); }
      if (e < 0) { strip(F, e, a, b, [12.05, .002], [11.93, .002], white); for (let i = 0; i < block; i += 2) { const u = at(k * block + i); strip(F, e, u, u + 2.2, [9.96, .002], [9.86, .002], yellow); } }
    } });
  }
  // the lamps: a slender pole in the line of the railing, a curved arm over the road and a flat head
  const lights = []; LAMPS.forEach((t, k) => { for (const e of [-1, 1]) {
    const z = T(t), o = EDGE - .16, q = (x, h) => P(t, e * (o - x), z + h), bend = Array.from({ length: 6 }, (_, i) => { const a = i / 5 * Math.PI / 2; return q(2.3 * (1 - Math.cos(a)), 7.7 + 1.25 * Math.sin(a)); }), end = q(2.95, 9.02); s.lamp(...end, 9, { reach: 24, power: 2 }); lights.push(end);
    const body = (site, sides) => { site.rod(q(0, 0), q(0, 7.75), .085, pole, sides); for (let i = 0; i < 5; i += sides > 4 ? 1 : 5) site.rod(bend[i], sides > 4 ? bend[i + 1] : bend[5], .045, pole, Math.max(3, sides - 2), true); };
    parts.push({ t, far: (F) => { body(F.s, 4); }, near: (F) => {
      body(F.s, 8); post(F, e, t, .13, o - .13, o + .13, .02, .3, shell); const h = (i, x, y) => P(t + i, e * (o - x), z + y), top = [h(-.1, 2.25, 9), h(.1, 2.25, 9), h(.16, 3.1, 9.02), h(-.16, 3.1, 9.02)], low = top.map((v) => add(v, -.1)), A = e > 0 ? top : top.toReversed(), B = e > 0 ? low : low.toReversed(); F.quad(...A, shell); F.quad(...B.toReversed(), lens); A.forEach((v, i) => { const j = (i + 1) % 4; F.quad(B[i], B[j], A[j], v, shell); });
      if (k % 2 === 0) for (const d of [-1, 1]) { const st = BANNERS[(k / 2 + (e > 0 ? 1 : 0) + (d > 0 ? 2 : 0)) % 4], g = (x, y) => P(t + d * x, e * o, z + y); for (const r of [false, true]) { const p = [g(.12, 4.3), g(.78, 4.3), g(.78, 6), g(.12, 6)]; F.quad(...(r ? p.toReversed() : p), st); } for (const y of [4.28, 6]) F.s.rod(g(0, y), g(.8, y), .015, pole, 3, true); }
    } });
  } });
  s.sparks(lights, { c: '#ffd9a0', size: .8, power: .9 }); for (const [st, pos] of lace.sets) s.raw(pos, st, s.lace);
  return parts.map((p) => ({ t: p.t, put: (site, how) => { const F = new Front(site, how === 'fine' ? 'fine' : 'main'); if (how !== 'fine') (how === 'far' ? p.far : p.near)(F); F.done(); } }));
}
const add = (v, h) => [v[0], v[1], v[2] + h];
