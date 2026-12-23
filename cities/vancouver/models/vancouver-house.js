// Vancouver House (2020), 1480 Howe Street: a tower that stands on a triangle beside the ramps of the Granville Bridge and grows into
// a full rectangle higher up, with three wedge-shaped low buildings between the ramps.
// Outlines and 49 floors: OpenStreetMap. 497 ft (151.5 m), brushed stainless steel, darker steel in the hollow side: archpaper.com, 2021.
// Homes stay 30 m away from the bridge, box after box stands out from the long side of the triangle, low buildings of six floors with
// green roofs tilted towards the traffic, copper-coloured undersides: architecturalrecord.com. All read 2026-12-23. The tower is newer
// than the open laser scan. From photos of 2020 and 2024: boxes 8.2 m wide, shifted by half from floor to floor, an open top floor, and
// that the fourth corner is only full about 130 m up. Estimated: the curve in between, heights and fronts of the low buildings.
// 3D made with: Claude Opus 5.6
import { FINISH } from '../../../src/world/site.js';
import { Front, frame, inset, pick, walls } from '../../../src/world/front.js';

const steel = { c: '#b9b8b4', r: .42, m: .35 }, reveal = { c: '#a3a29e', r: .5, m: .3 }, hollow = { c: '#6f7276', r: .38, m: .5 }, hollowSide = { c: '#85888b', r: .42, m: .45 }, copper = { c: '#a8745a', r: .5, m: .3, glow: .05 }, rail = { c: '#8d979b', r: .3, m: .5 }, line = { c: '#4d5256', r: .45, m: .5 }, roofing = { c: '#8b8a86', r: .95 }, lawn = { c: '#5f7444', r: 1 }, slabEdge = { c: '#c4c3bf', r: .5, m: .25 };
const panes = [{ c: '#5c666b', r: .08, m: .5, glow: .95 }, { c: '#55636c', r: .06, m: .62 }, { c: '#5b6a73', r: .07, m: .6 }, { c: '#4f5d67', r: .06, m: .64 }, { c: '#62707a', r: .08, m: .56 }], blue = [{ c: '#4c6170', r: .06, m: .6, glow: .9 }, { c: '#4a6273', r: .05, m: .68 }, { c: '#54707f', r: .05, m: .66 }, { c: '#425968', r: .05, m: .7 }], shop = [{ c: '#4d4a42', r: .08, m: .35, glow: 1.2 }, { c: '#30383d', r: .07, m: .5 }, { c: '#384146', r: .07, m: .5 }];

// The tower's own grid: a from the western corner along the south-west front, b along Howe Street, in half boxes
const W = [-755.3, -1079.2], NA = 7, NB = 10, A = [20.7 / NA, -20 / NA], B = [30.2 / NB, 31.1 / NB], at2 = (a, b) => [W[0] + A[0] * a + B[0] * b, W[1] + A[1] * a + B[1] * b];
const FOOT = 19, TOP = 163.5, FLOORS = 48, H = (TOP - FOOT) / FLOORS, GROW = [57, 143];
// How far the fourth corner has come out at a height: 0 a triangle, 1 the full rectangle
const grown = (z) => Math.min(1, Math.max(0, (z - GROW[0]) / (GROW[1] - GROW[0]))) ** 1.6;
const has = (k, i, j) => { if (i < 0 || j < 0 || i >= NA || j >= NB || k < 0) return false; const x = (i + .5) / NA, y = (j + .5) / NB; if (x + y <= 1.02) return true; const m = .5 + .5 * grown(FOOT + k * H); return Math.max(x, y) <= 1 - Math.min(x, y) * (1 - m) / m + .02; };

export const at = { x: -715, y: -1085, radius: 110 };

export function build(s) { const F = new Front(s); tower(s, F); homes(s, F); for (const [p, z] of [[[[-642.3, -1064.1], [-667.6, -1039.9], [-687.9, -1111.7], [-663.2, -1085.9]], [40.5, 40.5, 34, 37]], [[[-591.2, -1115.6], [-615.1, -1091.9], [-664.5, -1141.3]], [37, 40, 40]]]) prism(s, F, p, z); F.done(); }

// one box of the front: a frame with a deep opening, glass at the back and a handrail across
function box(F, f, u0, z0, u1, z1, side, skin, inner, ids, open) {
  const x0 = u0 + side, x1 = u1 - side, y0 = z0 + .42, y1 = z1 - .42; F.hole(f, u0, z0, u1, z1, [x0, y0, x1, y1], .9, { wall: skin, side: inner, pane: open ? null : pick(panes, .3, ...ids) });
  if (!open) for (let i = 1, n = x1 - x0 > 4 ? 3 : 2; i < n; i++) { const u = x0 + (x1 - x0) * i / n; F.rect(f, u - .05, y0, u + .05, y1, -.84, line); } F.rect(f, x0, y0 + .95, x1, y0 + 1.02, -.12, rail);
}

// Walls of one floor: every stretch along the grid lines between a cell that is there and one that isn't
const SIDES = [[0, -1, NA, NB, (l, u) => at2(u, l)], [1, 0, NB, NA, (l, u) => at2(l + 1, u)], [0, 1, NA, NB, (l, u) => at2(NA - u, l + 1)], [-1, 0, NB, NA, (l, u) => at2(l, NB - u)]];
function tower(s, F) {
  for (let k = 0; k < FLOORS; k++) {
    const z0 = FOOT + k * H, z1 = z0 + H, top = k === FLOORS - 1;
    SIDES.forEach(([di, dj, n, lines, put], q) => {
      const cell = (l, u) => dj ? [q === 2 ? NA - 1 - u : u, l] : [l, q === 3 ? NB - 1 - u : u];
      for (let l = 0; l < lines; l++) { let u = 0; while (u < n) { const [i, j] = cell(l, u); if (!has(k, i, j) || has(k, i + di, j + dj)) { u++; continue; } let e = u + 1; while (e < n && has(k, ...cell(l, e)) && !has(k, cell(l, e)[0] + di, cell(l, e)[1] + dj)) e++;
        const f = frame(put(l, u), put(l, e)), one = f.l / (e - u), outer = q === 0 || q === 3 || (q === 1 ? l === NA - 1 : l === NB - 1);
        for (let a = u; a < e;) { const b = Math.min(e, a + ((a + k) % 2 ? 1 : 2)); box(F, f, (a - u) * one, z0, (b - u) * one, z1, .93, outer ? steel : hollow, outer ? reveal : hollowSide, [q, l, a, k], top); if (top) { const g = frame(put(l, e), put(l, u)), x = f.l - (b - u) * one; F.hole(g, x, z0, x + (b - a) * one, z1, [x + .93, z0 + .42, x + (b - a) * one - .93, z1 - .42], 0, { wall: reveal, d: .9 }); } a = b; }
        u = e; } }
    });
    for (let i = 0; i < NA; i++) for (let j = 0; j < NB; j++) if (has(k, i, j) && !has(k - 1, i, j)) F.quad([...at2(i, j), z0], [...at2(i, j + 1), z0], [...at2(i + 1, j + 1), z0], [...at2(i + 1, j), z0], k ? copper : slabEdge);
  }
  const all = [at2(0, 0), at2(NA, 0), at2(NA, NB), at2(0, NB)]; F.flat(inset(all, .85).map((p) => [...p, TOP - H + .3]), roofing); F.prism(inset(all, 9), TOP - H, TOP - .4, hollow, roofing);
  // the tall lobby on the triangle
  const foot = inset([at2(0, 0), at2(NA, 0), at2(0, NB)], 1.3); for (const f of walls(foot)) F.glazing(f, 0, f.l, 14, FOOT, { bay: 2.6, floor: 5, list: shop, lit: .6, id: 5, line, foot: 5 }); s.solid(foot, FOOT); s.solid(all, TOP);
}

// The wedge with rental homes between tower and ramp: nine floors at Beach Avenue, lower towards Pacific Street
function homes(s, F) {
  const E = 3.05, p = [[-731.5, -1103.5], [-743.8, -1124.9], [-725.7, -1143.3], [-713, -1105]], q = [[-731.5, -1103.5], [-713, -1105], [-685.2, -1021.5], [-691.7, -1015.1], [-725.6, -1048.6]];
  for (const [poly, z0, n, back] of [[p, 15.2, 8, 3], [q, 24.35, 3, 4]]) {
    const z1 = z0 + n * E, high = 2.2; poly.forEach((a, i) => {
      const f = frame(a, poly[(i + 1) % poly.length]); if (poly === q && i === 0) return; if (poly === q && i === back) { F.rect(f, 0, 10, f.l, z1, 0, hollow); return; } if (poly === p && i === back) { F.rect(f, 0, 32, f.l, z1, 0, steel).rect(f, 0, 10, f.l, 32, 0, hollow); return; }
      const m = Math.max(1, Math.round(f.l / 3.1)), w = f.l / m, floors = Math.round((z0 - 10) / 4.4); F.glazing(f, 0, f.l, 10, z0, { bay: 3.1, floor: (z0 - 10) / floors, list: shop, lit: .5, id: i, line, d: -.5, out: -.3 }); F.quad(f(0, z0, -.5), f(f.l, z0, -.5), f(f.l, z0, 0), f(0, z0, 0), slabEdge);
      for (let k = 0; k < n; k++) for (let u = 0; u < m;) { const e = Math.min(m, u + ((u + k) % 2 ? 1 : 2)); box(F, f, u * w, z0 + k * E, e * w, z0 + k * E + E, .5, steel, reveal, [i, u, k, z0], false); u = e; }
    });
    F.flat(poly.map((v) => [...v, z1]), slabEdge); const g = inset(poly, 1), out = [.949, -.315], far = g.map(([x, y]) => x * out[0] + y * out[1]), a = Math.min(...far), b = Math.max(...far), r = g.map((v, i) => [...v, z1 + .12 + high * (b - far[i]) / (b - a)]);      // the lawn tilts down towards the ramp
    F.flat(r, lawn); g.forEach((v, i) => { const j = (i + 1) % g.length; F.quad([...v, z1], [...g[j], z1], r[j], r[i], steel); }); s.solid(poly, z1);
  }
}

// The two glass prisms of a university: folded glass, a steel edge at every floor, a tilted green roof
function prism(s, F, poly, tops) {
  if (poly.reduce((t, a, i) => { const b = poly[(i + 1) % poly.length]; return t + a[0] * b[1] - b[0] * a[1]; }, 0) < 0) { poly = [...poly].reverse(); tops = [...tops].reverse(); }
  const low = Math.min(...tops), base = 13, n = 6, h = (low - 17) / n;
  poly.forEach((a, i) => {
    const j = (i + 1) % poly.length, f = frame(a, poly[j]), m = Math.max(2, Math.round(f.l / 3.2)), w = f.l / m, out = .75, z = (u) => tops[i] + (tops[j] - tops[i]) * u / f.l;
    for (let u = 0; u < m; u++) { const x = u * w, y = x + w * .62, e = x + w; for (let k = -1; k < n + 1; k++) { const z0 = k < 0 ? base : 17 + k * h, cap = k === n, za = cap ? z(x) : z0 + h, zb = cap ? z(y) : z0 + h, zc = cap ? z(e) : z0 + h, t0 = z0, top = (v) => k < 0 ? 17 : v; if (cap && za - z0 < .4 && zc - z0 < .4) continue;
        F.quad(f(x, t0, -.3), f(y, t0, out - .3), f(y, Math.max(t0, top(zb)), out - .3), f(x, Math.max(t0, top(za)), -.3), pick(k < 0 ? shop : blue, .3, i, u, k)).quad(f(y, t0, out - .3), f(e, t0, -.3), f(e, Math.max(t0, top(zc)), -.3), f(y, Math.max(t0, top(zb)), out - .3), pick(k < 0 ? shop : blue, .3, i, u, k)); if (k >= 0) F.quad(f(x, z0, -.22), f(y, z0, out - .22), f(y, z0 + .3, out - .22), f(x, z0 + .3, -.22), steel).quad(f(y, z0, out - .22), f(e, z0, -.22), f(e, z0 + .3, -.22), f(y, z0 + .3, out - .22), steel); } }
    F.quad(f(0, z(0) - .1, .55), f(f.l, z(f.l) - .1, .55), f(f.l, z(f.l) + .55, .55), f(0, z(0) + .55, .55), steel).quad(f(0, z(0) + .55, .55), f(f.l, z(f.l) + .55, .55), f(f.l, z(f.l) + .55, 0), f(0, z(0) + .55, 0), steel).quad(f(0, z(0) - .1, -.4), f(f.l, z(f.l) - .1, -.4), f(f.l, z(f.l) - .1, .55), f(0, z(0) - .1, .55), hollowSide);
  });
  F.flat(poly.map((p, i) => [...p, tops[i] + .4]), lawn); s.solid(poly, low);
}
