// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Museum of Vancouver with the planetarium in Vanier Park (Gerald Hamilton, 1968): a white cone roof on a saucer of concrete that four
// broad pillars carry in front, a curved bridge over the pool, low wings of patterned concrete round a garden court, the glass
// entrance to the pond on the north side, and the small observatory with its dome beside it.
// Measured in the 2016 federal laser scan: the cone (22.5 m high at 20 m from the middle, 32 m at 4.9 m, lip at 36 m), its edge at 21.6 m,
// roofs of the wings (17.3 m) with two raised halls (19.7 m), the court, the bridge and its two arms (11.4 down to 10.6 m), the dome.
// Photos on Wikimedia Commons, looked at 2026-12-24: "Museum of Vancouver.jpg", Ɑ, 2019, "Museum of Vancouver and H.R. MacMillan Space Centre
// WLM2012.JPG", MRDXII, 2012, and "Museum of Vancouver back.jpg", Jeff Hitchcock, 2017 (glass entrance): saucer with its coffers, pillars with
// arches, window band, patterned panels. Outlines: OpenStreetMap. Architect and year:
// Wikipedia, Museum of Vancouver and H. R. MacMillan Space Centre (read 2026-12-23).
// Guessed: heights inside the saucer, number of coffers, hall behind the glass, corners of the wings, doors, lamps.
// The Crab and its pool are in the-crab.js. 3D made with: Claude Opus 5.6
import * as THREE from 'three';
import { FINISH } from '../../../src/world/site.js';
import { Front, frame, near, pick, rnd, walls } from '../../../src/world/front.js';
import { canopy, openLobby, room } from '../../../src/world/lobby.js';
import { vines } from '../../../src/world/vines.js';

const cream = { c: '#e2ded2', r: .85 }, cone = { c: '#dfe2e2', r: .5, m: .1 }, leg = { c: '#e2ded2', r: .85, glow: .03 }, rib = { c: '#edf0f0', r: .5, m: .1 }, coffer = { c: '#d6d1c4', r: .9, glow: .05 }, belly = { c: '#dbd6c9', r: .9, glow: .035, finish: FINISH.concrete }, edge = { c: '#c9c8c2', r: .7 }, hollow = { c: '#b1ab9d', r: .95 }, groove = { c: '#a8a292', r: .95 }, roof = { c: '#a9a498', r: .95 }, hall = { c: '#c5bda9', r: .9 }, dark = { c: '#26282b', r: .4, m: .5 }, base = { c: '#c4bdac', r: .9 }, blind = { c: '#9fa294', r: .6 };
const glass = [{ c: '#5a4c36', r: .12, m: .3, glow: .6 }, { c: '#2b3236', r: .07, m: .5 }, { c: '#333b3f', r: .07, m: .5 }, { c: '#262c30', r: .07, m: .5 }], metal = { c: '#d3d6d6', r: .35, m: .4 }, paving = { c: '#8f8a80', r: .95, finish: FINISH.pavers, run: 1.2 }, wall0 = { c: '#e2dfd5', r: .8 }, water = { c: '#3a5450', r: .08 }, floorIn = { c: '#a79f90', r: .8 }, dome = { c: '#dcdedd', r: .4, m: .25 }, seam = { c: '#b7baba', r: .5, m: .3 }, ivy = { c: '#364527', r: 1 }, bulb = { c: '#fff1d0', r: .5, glow: 1 };

// s and t run along the walls of the wings, from the middle of the round roof; the front looks to where both are negative
const O = [-1705.4, -922.9], A = 25.2 * Math.PI / 180, [CO, SI] = [Math.cos(A), Math.sin(A)], pt = (s, t, z) => { const p = [O[0] + s * CO - t * SI, O[1] + s * SI + t * CO]; if (z !== undefined) p.push(z); return p; };
const rad = Math.PI / 180, FRONT = 225 * rad, on = (a, r, z) => pt(Math.cos(a) * r, Math.sin(a) * r, z), box = (s0, t0, s1, t1) => [pt(s0, t0), pt(s1, t0), pt(s1, t1), pt(s0, t1)], arc = (a, b, n, r) => Array.from({ length: n + 1 }, (_, i) => on(a + (b - a) * i / n, r));
const FL = 11.4, TOP = 17.3, LOW = 10.95, WATER = 10.36, DECK = 21.9;
// the wings, against the clock from the pillar at the south wing to the pillar at the west wing
const WING = [[5.9, -13], [8.6, -13], [8.6, -36.7], [12.4, -36.7], [12.4, -40.5], [16, -40.5], [16, -45.3], [34.8, -45.3], [34.8, -40.7], [39.3, -40.7], [39.3, -36.7], [43.7, -36.7], [43.7, -17.9], [38.4, -17.9], [38.4, -14.1], [34.7, -14.1], [34.7, -8.8], [29.4, -8.8], [29.4, 6.3], [34.7, 6.3], [34.7, 10.5], [39.3, 10.5], [39.3, 15.2], [43.7, 15.2], [43.7, 33.8], [39.2, 33.8], [39.2, 38.2], [34.7, 38.2], [34.7, 43.5], [15.8, 43.5], [15.8, 37.8], [12, 37.8], [12, 33.9], [7.3, 33.9], [7.3, 43.5], [-9, 43.5], [-9, 34.2], [-13.3, 34.2], [-13.3, 38.2], [-17.4, 38.2], [-17.4, 43.3], [-35.8, 43.3], [-35.8, 37.8], [-39.9, 37.8], [-39.9, 33.9], [-45, 33.9], [-45, 15.2], [-39.9, 15.2], [-39.9, 11], [-35.9, 11], [-35.9, 6], [-12.9, 6]];
const COURT = [[17.1, 16.8], [33.2, 16.8], [33.2, 33], [17.1, 33]];
export const at = { x: -1690, y: -935, radius: 105 }, overGround = true;

export function build(s) {
  const F = new Front(s), panels = []; saucer(s, F); pillars(s, F); wings(s, F, panels); entrance(s, F); bridge(s, F); observatory(s, F); F.done();
  near(s, pt(4, 6), 200, (d) => { const E = new Front(d); for (const p of panels) lattice(E, ...p); E.done(); });
}

// A surface turned round the middle: `line` runs from outside to inside as [radius, height]; seen from above unless `up` is false
function turned(F, line, st, { n = 72, from = 0, to = 2 * Math.PI, up = true } = {}) {
  for (let i = 0; i < n; i++) { const a = from + (to - from) * i / n, b = from + (to - from) * (i + 1) / n; for (let k = 0; k < line.length - 1; k++) { const [[r0, z0], [r1, z1]] = [line[k], line[k + 1]], q = [on(a, r0, z0), on(b, r0, z0), on(b, r1, z1), on(a, r1, z1)]; if (r1 < .01) F.tri(...(up ? q.slice(0, 3) : [q[2], q[1], q[0]]), st); else F.quad(...(up ? q : q.reverse()), st); } }
}

function saucer(s, F) {
  // the roof: a cone that turns up into a chimney with a lip
  const line = [[21.6, 22], [20, 22.75], [14, 26.4], [9, 29.45], [6.4, 31], [5, 32], [4.1, 32.85], [3.55, 33.7], [3.4, 34.4], [3.55, 35], [3.95, 35.55], [4.35, 35.9]];
  turned(F, [[21.62, 21.72], [21.6, 22]], edge); turned(F, line, cone); turned(F, [[4.35, 35.9], [4.1, 36], [3.1, 35.95], [2.7, 34.45], [0, 34.4]], cone, { n: 36 });
  for (let k = 0; k < 24; k++) { const a = (k + .5) * 15 * rad, w = (i, u, o) => { const [r, z] = line[i], e = u * (i > 5 ? .09 : .13) / r; return on(a + e, r + (i > 5 ? o : 0), z + (i > 5 ? 0 : o)); }; for (let i = 0; i < line.length - 1; i++) for (const [u, o, v, p] of [[-1, 0, -1, .17], [-1, .17, 1, .17], [1, .17, 1, 0]]) F.quad(w(i, u, o), w(i, v, p), w(i + 1, v, p), w(i + 1, u, o), rib); }
  // below its edge a band of windows behind a round balcony, closed for a stretch on both sides of the front
  turned(F, [[21.62, 21.72], [18.6, 21.85]], coffer, { up: false }); turned(F, [[20.1, 20.35], [20.1, 20.2], [18.6, 20.2]], roof);
  for (let i = 0; i < 72; i++) { const a = i * 5 * rad, b = a + 5 * rad, off = Math.abs(((a - FRONT + 2.5 * rad) / rad + 540) % 360 - 180), w = frame(on(a, 18.6), on(b, 18.6)); if (off > 58 && off < 92) { F.rect(w, 0, 20.2, w.l, 21.85, 0, cream); continue; } F.rect(w, 0, 20.2, w.l, 20.35, 0, dark).rect(w, 0, 20.35, w.l, 21.85, 0, pick(glass, .22, i, 5)).bar(w, 0, 20.35, .08, 21.85, 0, .08, dark); }
  // the saucer: a smooth rim, coffers between fins, a flat cone below
  turned(F, [[19.9, 19.55], [20.42, 20.35], [20.1, 20.35]], cream); turned(F, [[19.9, 19.55], [18.35, 19.55]], coffer, { up: false }); turned(F, [[17.5, 18.2], [18.35, 19.55]], coffer); turned(F, [[17.5, 18.2], [17.1, 18.1], [14, 17], [10.2, 16.4]], belly, { up: false });
  for (let i = 0; i < 72; i++) { const a = (i + .5) * 5 * rad, w = .13, p = (r, z, e) => on(a + e * w / r, r, z), L = (e) => [p(19.95, 19.6, e), p(17.5, 18.18, e), p(18.4, 19.6, e)], l = L(-1), r = L(1); F.quad(l[1], r[1], r[0], l[0], cream).tri(l[1], l[0], l[2], cream).tri(r[0], r[1], r[2], cream); }
  s.roofs.push(TOP + 3, 1, 24, ...arc(0, 345 * rad, 23, 20.4).flat(), 0);
  // lamps on the lip and in the arches light it at night
  s.sparks([45, 135, 225, 315].map((a) => on(a * rad, 4, 36.2)), { c: '#eef4ff', size: 1.3, power: 1.2 });
}

// four pillars: a leg in front, an arch, a leg at the glass; they widen into the saucer
function pillars(s, F) {
  const Z = [FL - .6, 13, 14.4, 15.2, 15.8, 16.3, 16.75, 17.15, 17.6, 18.05], front = (z) => 14.2 + (z < 14.4 ? 0 : 2.95 * Math.pow((z - 14.4) / 3.65, 1.9)), half = (z) => .5 + (z < 15.2 ? 0 : 1.5 * Math.pow((z - 15.2) / 2.85, 2)), under = (r) => r > 14 ? 17 + (r - 14) * .355 : 16.4 + (r - 10.2) * .158;
  const gap = (z) => { const h = z - 14.6; return h >= .95 ? 0 : h <= 0 ? .95 : Math.sqrt(.9025 - h * h); };
  for (const g of [-67.5, -22.5, 22.5, 67.5]) {
    const a = FRONT + g * rad, d = [Math.cos(a), Math.sin(a)], P = (r, h, z) => pt(d[0] * r - d[1] * h, d[1] * r + d[0] * h, z), mid = 12;
    const zs = [...Z, 14.6, 14.95, 15.4, 15.5, 15.55].sort((p, q) => p - q).filter((z, i, l) => !i || z - l[i - 1] > .01);
    for (let i = 0; i < zs.length - 1; i++) {
      const [z0, z1] = [zs[i], zs[i + 1]], [f0, f1, h0, h1, g0, g1] = [front(z0), front(z1), half(z0), half(z1), gap(z0), gap(z1)]; F.quad(P(f0, -h0, z0), P(f0, h0, z0), P(f1, h1, z1), P(f1, -h1, z1), leg);
      const inner = z0 > 16.35 ? null : 10.4;
      for (const e of [1, -1]) { const q = (r0, r1, r2, r3) => { const c = [P(r0, e * h0, z0), P(r1, e * h0, z0), P(r2, e * h1, z1), P(r3, e * h1, z1)]; F.quad(...(e > 0 ? [c[1], c[0], c[3], c[2]] : c), leg); }; if (g0 > 0 || g1 > 0) { q(mid + g0, f0, f1, mid + g1); q(10.4, mid - g0, mid - g1, 10.4); } else q(inner ?? 11, f0, f1, inner ?? 11); }
      if (g0 > 0) for (const e of [1, -1]) { const c = [P(mid + e * g0, -h0, z0), P(mid + e * g0, h0, z0), P(mid + e * g1, h1, z1), P(mid + e * g1, -h1, z1)]; F.quad(...(e < 0 ? c : c.reverse()), leg); }
    }
    for (const [r0, r1] of [[12.95, 14.2], [10.4, 11.05]]) s.solid([P(r0, -.5), P(r1, -.5), P(r1, .5), P(r0, .5)].map(([x, y]) => [x, y]), 16); s.lamp(...P(15.6, 0, FL + .3), .3, { reach: 9, power: .8, glow: false });
  }
  // the hall behind the pillars: glass on a curve, a thin round balcony half way up
  const [a0, a1] = [148 * rad, 302 * rad], ring = arc(a0, a1, 8, 10.4), c = on(FRONT, 3.4), k = FRONT + A, core = [[-4, -1.6], [4, -1.6], [4, 1.6], [-4, 1.6]].map(([u, v]) => [c[0] - Math.sin(k) * u + Math.cos(k) * v, c[1] + Math.cos(k) * u + Math.sin(k) * v]);
  openLobby(F, s, ring, FL + .02, 16.4, { doors: ring.map((_, i) => i === 4 || i === 3 ? [.6] : []), core, bay: 1.8, bar: dark, rail: 2.5, foot: .1, desk: [...on(FRONT + .5, 7.4), FRONT + A + Math.PI / 2 + .5], seats: [[...on(FRONT - .75, 8), FRONT + A + Math.PI / 2 - .75]], id: 4 }); s.solid(ring, 16.4);
  turned(F, [[12.3, 13.95], [10.3, 13.95]], cream, { n: 24, from: a0, to: a1 }); turned(F, [[12.3, 13.72], [12.3, 13.95]], cream, { n: 24, from: a0, to: a1 }); turned(F, [[12.3, 13.72], [10.3, 13.72]], coffer, { n: 24, from: a0, to: a1, up: false });
}

function wings(s, F, panels) {
  const P = WING.map(([a, b]) => pt(a, b)), n = WING.length, sharp = (i) => { const [a, b, c] = [WING[(i + n - 1) % n], WING[i], WING[(i + 1) % n]]; return (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]) > 0; }, long = (i) => { const a = WING[(i + n) % n], b = WING[(i + 1 + n) % n]; return Math.hypot(b[0] - a[0], b[1] - a[1]) > 12; };
  for (let i = 0; i < n - 1; i++) {
    if (WING[i][1] > 34 && WING[i + 1][1] > 34 && Math.max(WING[i][0], WING[i + 1][0]) < 7.4 && Math.min(WING[i][0], WING[i + 1][0]) > -9.1) continue;      // the glass entrance
    const w = frame(P[i], P[i + 1]), foot = Math.min(...[0, .25, .5, .75, 1].map((t) => s.height(w(w.l * t, 0, .3).slice(0, 2)))) - .5, m = Math.max(1, Math.round(w.l / 1.57)), D = -1, [e0, e1] = [sharp(i), sharp(i + 1)];
    if (i < 1 || long(i) || long(i - 1) || long(i + 1)) {
      F.rect(w, 0, LOW, w.l, TOP, 0, cream); for (let k = 1; k < m; k++) F.rect(w, k * w.l / m - .03, LOW, k * w.l / m + .03, TOP, .05, groove); panels.push([w, m]);
      // the panels hang in front of a set-back foot with blind arches
      const u0 = e0 ? 1 : 0, u1 = w.l - (e1 ? 1 : 0); F.rect(w, u0, foot, u1, LOW, D, base).quad(w(0, LOW, D), w(w.l, LOW, D), w(w.l, LOW, 0), w(0, LOW, 0), belly); if (!e0) F.quad(w(0, foot, D), w(0, foot, 0), w(0, LOW, 0), w(0, LOW, D), base); if (!e1) F.quad(w(w.l, foot, 0), w(w.l, foot, D), w(w.l, LOW, D), w(w.l, LOW, 0), base);
      if (foot < 9.2 && w.l > 8) { const b = Math.round(w.l / 3.14); for (let k = 0; k <= b; k++) { const u = Math.min(Math.max(k * w.l / b, u0 + .2), u1 - .2); F.block(w, u - .17, foot, u + .17, LOW, D, D + .5, cream, { top: false, under: false }).block(w, u - .17, LOW - .45, u + .17, LOW, D + .5, -.02, cream, { top: false }); if (k < b) { const x = (k + .5) * w.l / b, r = 1.05, H = LOW - .5 - r; F.shape(w, [[x - r, foot + .8], [x + r, foot + .8], ...Array.from({ length: 9 }, (_, j) => [x + Math.cos(j * Math.PI / 8) * r, H + Math.sin(j * Math.PI / 8) * r])], D, D + .06, blind); } } }
    } else {
      // the corners between the panels: a white block above, dark glass between posts below
      F.glazing(w, 0, w.l, foot + .9, 14.9, { bay: 1.3, floor: 3.2, list: glass, lit: .2, id: i, line: dark, d: -.2 }).rect(w, 0, foot, w.l, foot + .9, -.1, base); const q = w.l / 3; for (let k = 0; k <= 3; k++) { const u = Math.min(Math.max(k * q, .17), w.l - .17); F.block(w, u - .17, foot, u + .17, 14.9, -.2, .12, cream, { top: false, under: false }); }
      F.block(w, 0, 14.9, w.l, TOP, -.2, .3, cream).rect(w, .5, 15.3, w.l - .5, TOP - .4, .35, wall0);
    }
  }
  // roof with the garden court cut out, two raised halls, boxes for the air
  const h = COURT.map(([a, b]) => pt(a, b)), v = (l) => l.map(([x, y]) => new THREE.Vector2(x, y)), all = [...P, pt(0, 0), ...h]; for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(v([...P, pt(0, 0)]), [v(h)])) { const [p, q, r] = [a, b, c].map((i) => [...all[i], TOP - .15]), up = (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]) > 0; F.tri(...(up ? [p, q, r] : [p, r, q]), roof); }
  F.parapet([...P, pt(0, 0)], TOP - .15, TOP + .15, cream, cream, { skip: [n - 1, n] }); for (const f of walls(h)) { const g = frame(f(f.l, 0, 0), f(0, 0, 0)); F.rect(g, 0, s.height(f(f.l / 2, 0, -2).slice(0, 2)) - .5, g.l, TOP + .15, 0, cream).glazing(g, .8, g.l - .8, 12, 15.4, { bay: 1.5, floor: 3.4, list: glass, lit: .25, id: 70, line: dark, d: .06 }); }
  for (const q of [[-35.4, 15.7, -17, 34.2], [16.9, -36.2, 35.5, -17.6]]) F.prism(box(...q), TOP - .2, 19.55, hall, roof); for (const [x, y] of [[-32, 40], [-24, 10], [28, 40], [33, 10], [12.6, -28], [39.6, -27]]) F.prism(box(x - 1.4, y - .9, x + 1.4, y + .9), TOP - .2, 18.8, metal, metal);
  s.solid([...P, pt(0, 0)], TOP);
}

// The pattern of the panels, seen from close by: in every field a pointed arch hangs from above, another stands below, and small diamonds lie between
function lattice(F, w, m) {
  const rows = 6, H = (TOP - LOW) / rows, W = w.l / m, c = W / 4; for (let k = 1; k <= rows; k++) F.bar(w, 0, LOW + k * H - .05, w.l, LOW + k * H + .05, .02, .11, cream);
  for (let i = 0; i < m * 4; i++) {
    const u = (i + .5) * c, edgeU = i % 4 === 0; F.bar(w, u - .028, LOW - .12, u + .028, TOP + .2, .02, .11, cream); if (edgeU) F.bar(w, Math.max(0, i * c - .05), LOW, Math.min(w.l, i * c + .05), TOP, .02, .1, cream);
    for (let k = 0; k < rows; k++) { const z = LOW + k * H + .05, y = z + H - .1, h = H - .1, a = c * .4, p = (x, e) => w(u + x, e, .06); F.quad(p(-a, z), p(a, z), p(a * .78, z + h * .24), p(-a * .78, z + h * .24), hollow).tri(p(-a * .78, z + h * .24), p(a * .78, z + h * .24), p(0, z + h * .48), hollow).quad(p(-a * .78, y - h * .24), p(a * .78, y - h * .24), p(a, y), p(-a, y), hollow).tri(p(0, y - h * .48), p(a * .78, y - h * .24), p(-a * .78, y - h * .24), hollow); if (i % 4) { const b = c * .24, M = z + h / 2, x = -c / 2; F.quad(p(x, M - h * .2), p(x + b, M), p(x, M + h * .2), p(x - b, M), hollow); } }
  }
}

// the entrance to the pond: two storeys of glass under a white metal band
function entrance(s, F) {
  const plan = [[7.3, 33.9], [7.3, 43.5], [-9, 43.5], [-9, 34.2]].map((q) => pt(...q)), G = Math.max(...[[7, 44], [-1, 44], [-8.6, 44]].map((q) => s.height(pt(...q)))) + .05;
  for (let i = 0; i < 3; i++) {
    const w = frame(plan[i], plan[i + 1]), L = w.l, foot = Math.min(s.height(w(0, 0, .4).slice(0, 2)), s.height(w(L, 0, .4).slice(0, 2))) - .5, [a, b] = i === 1 ? [.35, L - .35] : i === 0 ? [L - 3.4, L - .35] : [.35, 3.4];
    F.rect(w, 0, 15.9, L, TOP + .15, .05, metal).block(w, Math.max(0, a - .35), 11, Math.min(L, b + .35), 11.9, -.15, .05, metal, { ends: false }).glazing(w, a, b, 11.9, 15.9, { bay: 2.2, floor: 2, list: glass, lit: .3, id: 80 + i, line: dark, d: -.12 });
    for (const [p, q] of [[0, a], [b, L]]) if (q - p > .01) { F.rect(w, p, foot, q, 15.9, .05, metal); if (q - p > 1) for (let z = 9.4; z < 15.9; z += 1.6) F.rect(w, p, z, q, z + .03, .1, seam); }
    if (i === 1) { room(F, s, w, a, b, G, 11, { deep: 5, d: -.2, id: 8, doors: [L / 2 - 1.15], bay: 2.2, bar: dark, land: (x, y) => s.height([x, y]) }); F.rect(w, a, foot, b, G, -.1, metal); canopy(F, s, w, L / 2 - 2, L / 2 + 2, G + 2.6, 1.7, metal, { thick: .12, hung: false }); } else F.glazing(w, a, b, G, 11, { bay: 2.2, floor: 3, list: glass, lit: .3, id: 90 + i, line: dark, d: -.12 }).rect(w, a, foot, b, G, -.1, metal);
  }
}

// the way in: a floor below the saucer, a curved bridge in front of the pillars and two straight arms down to the plaza
function bridge(s, F) {
  const ends = (r) => [Math.PI - Math.asin(6 / r), 1.5 * Math.PI + Math.asin(8.6 / r)], P = (r, k, n) => { const [a, b] = ends(r); return on(a + (b - a) * k / n, r, FL); }, N = 30, rows = (r0, r1) => Array.from({ length: N + 1 }, (_, k) => [P(r0, k, N), P(r1, k, N)]);
  s.run(rows(10.3, 18.2), paving); s.run(rows(18.2, DECK), paving, { under: .45 }); const out = (t) => -Math.sqrt(DECK * DECK - t * t), W = [-7.2, -3.4], S = [-7.1, -2.8], [w0, w1] = W.map(out), [s0, s1] = S.map(out);
  s.run([[pt(w0, W[0], FL), pt(w1, W[1], FL)], [pt(-28, W[0], 11), pt(-28, W[1], 11)], [pt(-35.5, W[0], null), pt(-35.5, W[1], null)]], paving, { under: .45 }); s.run([[pt(S[0], s0, FL), pt(S[1], s1, FL)], [pt(S[0], -28, 11), pt(S[1], -28, 11)], [pt(S[0], -35.5, null), pt(S[1], -35.5, null)]], paving, { under: .45 }); s.ledges(wall0, 9.8);
  // white parapets with a dark rail on both sides
  const low = (l) => { for (let i = 0; i < l.length - 1; i++) { const [a, b] = [l[i], l[i + 1]], f = frame(a, b), z = (u) => a[2] + (b[2] - a[2]) * u, q = (u, h, d) => f(u * f.l, z(u) + h, d); for (const [d, e] of [[.14, 1], [-.14, -1]]) { const c = [q(0, -.45, d), q(1, -.45, d), q(1, .72, d), q(0, .72, d)]; F.quad(...(e > 0 ? c : c.reverse()), wall0); } F.quad(q(0, .72, .14), q(1, .72, .14), q(1, .72, -.14), q(0, .72, -.14), wall0); for (const [u, e] of [[0, 1], [1, -1]]) if (i === (u ? l.length - 2 : 0)) { const c = [q(u, -.45, -.14), q(u, -.45, .14), q(u, .72, .14), q(u, .72, -.14)]; F.quad(...(e > 0 ? c : c.reverse()), wall0); } s.rod(q(0, .98, 0), q(1, .98, 0), .035, dark, 6); for (let k = 0; k < f.l / 1.8; k++) { const u = Math.min(k * 1.8 / f.l, 1); s.rod(q(u, .7, 0), q(u, .98, 0), .02, dark, 5); } s.walls.push(a[0], a[1], b[0], b[1], Math.max(a[2], b[2]) + 1); } };
  const curve = (from, to, n) => Array.from({ length: n + 1 }, (_, i) => on(from + (to - from) * i / n, DECK - .15, FL)), ang = (p, q) => { const a = Math.atan2(q, p); return a < 0 ? a + 2 * Math.PI : a; }, arm = (pts) => pts.map((q) => { const p = pt(q[0], q[1]); return [...p, q[2] ?? s.height(p)]; });
  low(curve(ends(DECK)[0], ang(w1, W[1] + .15), 4)); low(curve(ang(w0, W[0] - .15), ang(S[0] - .15, s0), 18)); low(curve(ang(S[1] + .15, s1), ends(DECK)[1], 5));
  for (const t of [W[0] + .15, W[1] - .15]) low(arm([[out(t) + .1, t, FL], [-28, t, 11], [-34, t, 10.62]])); for (const t of [S[0] + .15, S[1] - .15]) low(arm([[t, out(t) + .1, FL], [t, -28, 11], [t, -34, 10.62]]));
  for (const g of [-30, -10, 10, 30]) s.lamp(...on(FRONT + g * rad, 20, FL + .25), .25, { reach: 6, power: .5, glow: false });
  // the pool goes on behind both arms up to the wings
  for (const l of [[[-20.7, -.6], [-27.1, -2.3], [-26.4, 1.5], [-25.2, 5.6], [-20.3, 5.6]], [[8.2, -20.6], [7.4, -22.6], [3.6, -25], [-1.6, -27.4], [-2, -20.9]]]) {
    const p = l.map((q) => pt(...q)); s.clear(p, 9.9); F.flat(p.map((q) => [...q, WATER]), water); s.solid(p, WATER + .2);
    walls(p).forEach((f, i) => { if (Math.hypot(...[0, 1].map((k) => f(f.l / 2, 0, 0)[k] - O[k])) > 21.6) F.block(f, -.1, 9.8, f.l + .1, WATER + .28, -.02, .36, wall0, { back: true }); });
  }
}

// Gordon MacMillan Southam Observatory (1979): a white dome with a slit on a round foot, a low building grown over with ivy
function observatory(s, F) {
  const [x, y] = [-1643.2, -1020], R = 4.8, foot = s.height([x, y]) - .6, Z = 13.1, low = [[-1638.8, -1017.5], [-1632.8, -1014.8], [-1637.2, -1005.9], [-1636.1, -1002.9], [-1636.1, -1001.4], [-1636.9, -1000], [-1638.2, -999.2], [-1639.6, -999], [-1640.9, -999.4], [-1642, -1000.4], [-1647.5, -1016]], c = (a, r, z) => [x + Math.cos(a) * r, y + Math.sin(a) * r, z], ring = Array.from({ length: 24 }, (_, i) => c(i * 15 * rad, R, 0).slice(0, 2));
  F.prism(low, foot, 12.65, ivy, roof); F.prism(ring, foot, Z - .6, ivy, roof); F.prism(ring.map(([p, q]) => [x + (p - x) * 1.02, y + (q - y) * 1.02]), Z - .6, Z, dome, dome, true); s.solid(low, 12.65); s.solid(ring, Z);
  near(s, [x, y], 90, (d) => { const E = new Front(d); walls(low).forEach((f, i) => { for (const h of [0, 1.3]) vines(E, f, 0, f.l, 12.6 - h, { long: 2.4, cover: .97, id: i + h, every: .24 }); }); walls(ring).forEach((f, i) => { for (const h of [0, 1.3]) vines(E, f, 0, f.l, Z - .7 - h, { long: 2.4, cover: .97, id: 20 + i + h, every: .24 }); }); E.done(); });
  const n = 24, m = 8, q = (i, k, o = 0) => { const b = k * Math.PI / 2 / m; return c(i * 15 * rad, Math.cos(b) * (R + o), Z + Math.sin(b) * (R + o)); }; for (let i = 0; i < n; i++) for (let k = 0; k < m; k++) if (k === m - 1) F.tri(q(i, k), q(i + 1, k), q(i, m), dome); else F.quad(q(i, k), q(i + 1, k), q(i + 1, k + 1), q(i, k + 1), dome);
  const slit = Array.from({ length: 10 }, (_, k) => { const b = (4 + k * 11) * rad; return [Math.cos(b), Math.sin(b)]; }), u = [Math.cos(-1.9), Math.sin(-1.9)], g = (k, h, o) => { const [r, z] = slit[k]; return [x + u[0] * r * (R + o) - u[1] * h, y + u[1] * r * (R + o) + u[0] * h, Z + z * (R + o)]; };
  for (let k = 0; k < 9; k++) for (const [a, o, b, p] of [[-.75, 0, -.75, .22], [-.75, .22, .75, .22], [.75, .22, .75, 0]]) F.quad(g(k, a, o), g(k, b, p), g(k + 1, b, p), g(k + 1, a, o), a === b ? seam : dome);
}
