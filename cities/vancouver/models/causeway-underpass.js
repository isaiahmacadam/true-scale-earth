// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The underpass below the Stanley Park Causeway beside Lost Lagoon: a walk, a bike path and a raised strip side by side, 13 m wide,
// between walls of rough stone with a band of light under the ceiling. The bridge's sides are drawn here too.
// Measures: the City's report of 15 May 2001 (strips of 4 m, 3 m of room, 2.5 m over the raised strip, light from the sides,
// council.vancouver.ca/010515/tt3.htm). Lines of the three ways: OpenStreetMap. Heights, edges of the bridge and of its parapets: the
// 2018 laser scan. Stone, light band, steel rails, panels in the parapet: seen in street photos of May 2026 on Mapillary.
// Guesses: the planting between the walk and the bike path, the stones' size and how high the walls beside the ramps are.
// 3D made with: Claude Opus 5.6
import { FINISH } from '../../../src/world/site.js';

export const at = { x: -1143, y: 1140, radius: 60 };

const asphalt = { c: '#5b5a58', r: .95, finish: FINISH.pebble }, paver = { c: '#8f8d89', r: .88, finish: FINISH.pavers }, border = { c: '#5f5e5d', r: .88, finish: FINISH.pavers }, band = { c: '#a9a69e', r: .9, finish: FINISH.concrete };
const stone = { c: '#8d8a84', r: .95, finish: FINISH.rubble }, cast = { c: '#b3b0a7', r: .9, finish: FINISH.concrete }, worn = { c: '#a5a299', r: .92, finish: FINISH.formwork }, shade = { c: '#8f8c84', r: .95, finish: FINISH.concrete };
const steel = { c: '#a4a9ab', r: .35, m: .75 }, dark = { c: '#2c2f31', r: .5, m: .5 }, light = { c: '#f4f1e2', r: .5, glow: .62 }, soil = { c: '#46402f', r: 1, finish: FINISH.meadow }, paint = { c: '#e9e8e2', r: .8 };

// the middle lines of the three ways from the crossing by the lagoon to the one by the park's entrance, and their heights
const WALK = [[-1175.6, 1097.6], [-1173.3, 1102.6], [-1169.6, 1109.9], [-1165, 1117.1], [-1157.3, 1128], [-1131.8, 1152.8], [-1123.1, 1158.8], [-1112, 1165.1], [-1105.6, 1167.5], [-1098.8, 1168.2]];
const BIKE = [[-1180.2, 1096], [-1177.7, 1103.4], [-1174.6, 1109.7], [-1164.2, 1125.6], [-1159.7, 1131.2], [-1131.7, 1158.2], [-1122.2, 1164.8], [-1110.2, 1171.5], [-1097.3, 1176.9]];
const HIGH = [[-1183.9, 1095.4], [-1181.6, 1104.3], [-1178.5, 1111.9], [-1170, 1125.4], [-1161.7, 1135.8], [-1145.6, 1151], [-1131.8, 1163.7], [-1124.1, 1167.8], [-1120.5, 1170.4], [-1104.8, 1178.8], [-1093.3, 1183.4]];
const LOW_Z = [[-1177, 2.88], [-1174, 2.5], [-1169, 2.1], [-1163, 1.6], [-1159.5, 1.4], [-1131, 1.2], [-1127, 1.35], [-1121, 1.72], [-1114, 2], [-1107, 2.23], [-1104, 2.35]], HIGH_Z = [[-1181, 2.99], [-1176, 2.62], [-1169, 2.27], [-1162, 1.95], [-1131, 1.72], [-1125, 1.77], [-1119, 1.95], [-1108, 2.31], [-1105, 2.46]];
// the outer edges of the bridge, from south to north
export const WEST = [[-1155.2, 1118.5], [-1157.2, 1125.2], [-1158.9, 1132.6], [-1160.1, 1141.1], [-1160.7, 1148], [-1160.8, 1154], [-1160.6, 1160]], EAST = [[-1130.45, 1140.2], [-1131.3, 1147], [-1131.9, 1153.4], [-1131.8, 1158], [-1131.4, 1162.7], [-1130.2, 1170.7]];

const { hypot, max, min, round } = Math, mix = (a, b, t) => a + (b - a) * t, mid = (p, q, t) => p.map((v, i) => mix(v, q[i], t));
const table = (T, x) => { let i = 1; while (i < T.length - 1 && T[i][0] < x) i++; const [a, b] = [T[i - 1], T[i]]; return mix(a[1], b[1], min(1, max(0, (x - a[0]) / (b[0] - a[0])))); };
const along = (line, step) => line.slice(1).flatMap((b, i) => { const a = line[i], n = max(1, round(hypot(b[0] - a[0], b[1] - a[1]) / step)); return Array.from({ length: n + (i === line.length - 2) }, (_, k) => mid(a, b, k / n)); });
// a line as somebody would build it: no corners, one point a metre
const soft = (line) => { let p = along(line, 1); for (let k = 0; k < 12; k++) p = p.map((q, i) => (i && i < p.length - 1 ? [0, 1].map((d) => (p[i - 1][d] + 2 * q[d] + p[i + 1][d]) / 4) : q)); return p; };
// where the line through p in direction n meets `line`: how far from p, m
const meet = (p, n, line) => { let best = null; for (let i = 1; i < line.length; i++) { const a = line[i - 1], b = line[i], dx = b[0] - a[0], dy = b[1] - a[1], w = n[0] * dy - n[1] * dx; if (Math.abs(w) < 1e-6) continue; const t = ((a[0] - p[0]) * dy - (a[1] - p[1]) * dx) / w, u = ((a[0] - p[0]) * n[1] - (a[1] - p[1]) * n[0]) / w; if (u >= -.001 && u <= 1.001 && Math.abs(t) < 9 && (best === null || Math.abs(t) < Math.abs(best))) best = t; } return best; };
// which side of a bridge's edge a place lies on: metres to the east of it
const past = (edge, [x, y]) => { let i = 1; while (i < edge.length - 1 && edge[i][1] < y) i++; const [a, b] = [edge[i - 1], edge[i]]; return x - mix(a[0], b[0], (y - a[1]) / (b[1] - a[1])); };
const covered = (p, out = 0) => past(WEST, p) > -out && past(EAST, p) < out;

// The cross-sections, one every 2.5 m: from the walk's outer edge to the outer edge of the raised strip
function sections() {
  const walk = soft(WALK), high = soft(HIGH), out = []; const line = soft(BIKE); for (let i = 7; i < line.length - 6; i += 2.5) {
    const k = Math.floor(i), p = mid(line[k], line[min(k + 1, line.length - 1)], i - k), a = line[max(0, k - 2)], b = line[min(line.length - 1, k + 3)], l = hypot(b[0] - a[0], b[1] - a[1]), n = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l], w = meet(p, n, walk), h = meet(p, n, high); if (w === null || h === null || p[0] > -1104.5) continue;
    out.push({ p, n, w, h, z: table(LOW_Z, p[0]), top: table(HIGH_Z, p[0] + n[0] * h) });
  }
  return out;
}

export function build(s) {
  const T = s.terrain, S = sections(), q = (r, d, z) => [r.p[0] + r.n[0] * d, r.p[1] + r.n[1] * d, z], last = S.length - 1;
  // --- floors. The ends lie as high as the paths that lead on
  const end = (i, x, y, z) => { const t = min(1, min(i, last - i) / 3), g = T.level(x, y) + .13; return mix(g, z, t); }, at_ = (i, d, z) => { const [x, y] = q(S[i], d); return [x, y, end(i, x, y, z)]; };
  const W0 = (r) => r.w - 1.9, W1 = (r) => max(r.w + 1.85, -1.95 - (hypot(r.w) > 5 ? .35 : .27) * 9), B0 = -1.9, B1 = 1.95, H1 = (r) => r.h + 2.05;
  // beside the ramps a floor ends as high as the land next to it, wherever the two are about level
  const side = (i, d, z, away) => { const p = at_(i, d, z), [x, y] = q(S[i], d + away * .5), g = T.level(x, y) + .13; return Math.abs(g - p[2]) < .3 && !covered(p, .6) ? [p[0], p[1], g] : p; };
  const rowsLow = S.map((r, i) => [W0(r), W0(r) + .4, min(W1(r), B0 - .22), B0, B1].map((d, k) => (k ? at_(i, d, r.z) : side(i, d, r.z, -1)))), rowsHigh = S.map((r, i) => [B1, B1 + .3, H1(r)].map((d, k) => (k < 2 ? at_(i, d, r.top) : side(i, d, r.top, 1))));
  // between the walk and the bikes: a flush band of concrete where they run side by side, a planted strip where they part
  const beds = []; for (let i = 0; i < last; i++) { const gap = min(...[i, i + 1].map((k) => rowsLow[k].slice(2, 4)).map(([a, b]) => hypot(a[0] - b[0], a[1] - b[1]))), planted = gap > .75; s.run([rowsLow[i], rowsLow[i + 1]], [border, paver, planted ? soil : band, asphalt]); if (planted) beds.push([rowsLow[i], rowsLow[i + 1]]); }
  s.run(rowsHigh, [band, asphalt]);
  s.ledges(cast);
  // the kerb round the planted strip, and what grows there
  for (const [a, b] of beds) for (const k of [2, 3]) s.coping([a[k], b[k]], .14, .14, cast, { solid: false }); for (const [j, [a, b]] of beds.entries()) for (let k = 0; k < 3; k++) { const e = mid(mid(a[2], a[3], .5), mid(b[2], b[3], .5), (k + .5) / 3), g = .5 + ((j * 7 + k * 5) % 5) * .05; s.shrub(e[0], e[1], e[2], g, .55 + ((j + k) % 3) * .12, [.055, .085, .03]); }

  // --- the wall between bikes and the raised strip, with a steel rail: from where the step is a hand high to where it ends
  const step = rowsHigh.map((r, i) => r[0][2] - rowsLow[i][4][2]); let run = [];
  const rail = () => { if (run.length > 2) { const l = run.map((i) => { const [a, b] = rowsHigh[i]; return mid(a, b, .4); }); for (let i = 1; i < l.length; i++) { const [a, b] = [l[i - 1], l[i]], up = (p, h) => [p[0], p[1], p[2] + h]; s.rod(up(a, 1.05), up(b, 1.05), .03, steel, 6, true).rod(up(a, .58), up(b, .58), .02, steel, 5, true); s.rails.push(a[0], a[1], b[0], b[1], max(a[2], b[2]) + 1.05, min(a[2], b[2]) - .6); } for (const p of along(l, 1.9)) s.rod(p, [p[0], p[1], p[2] + 1.05], .028, steel, 6, true); } run = []; };
  step.forEach((h, i) => { if (h > .3) run.push(i); else rail(); }); rail();

  // --- the walls at both sides: under the bridge up to the ceiling, with a ledge and the band of light, outside they hold the bank
  const roof = (p) => { const D = T.deck(p[0], p[1]) ?? 5; return D - .65; };
  for (const [side, edge] of [[-1, rowsLow.map((r) => r[0])], [1, rowsHigh.map((r) => r[2])]]) {
    const pts = along(edge, 1.25).map((p, i, all) => { const a = all[max(0, i - 1)], b = all[min(all.length - 1, i + 1)], l = hypot(b[0] - a[0], b[1] - a[1]) || 1; return { p, n: [(b[1] - a[1]) / l * -side, -(b[0] - a[0]) / l * -side] }; }), out = (e, d, z) => [e.p[0] + e.n[0] * d, e.p[1] + e.n[1] * d, z];
    const inside = pts.map((e) => covered(e.p, .3)), bank = pts.map((e) => max(...[.6, 1.4].map((d) => T.level(...out(e, d)) + .13)) + .12), tall = pts.map((e, i) => min(max(e.p[2] + .14, bank[i]), 5.4));
    for (let k = 0; k < 2; k++) for (let i = 1; i < tall.length - 1; i++) if (!inside[i]) tall[i] = max(e_(pts, i) + .14, (tall[i - 1] + 2 * tall[i] + tall[i + 1]) / 4);
    const quad = (a, b, d0, z0, d1, z1, style) => (side < 0 ? s.panel(out(b, d0, z0[1]), out(a, d0, z0[0]), out(a, d1, z1[0]), out(b, d1, z1[1]), style) : s.panel(out(a, d0, z0[0]), out(b, d0, z0[1]), out(b, d1, z1[1]), out(a, d1, z1[0]), style));
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i], z = [a.p[2], b.p[2]], up = (h) => z.map((v) => v + h);
      if (inside[i - 1] && inside[i]) {
        const c = [roof(out(a, -1, 0)), roof(out(b, -1, 0))].map((v) => v + .08), ledge = c.map((v) => v - .62), sill = c.map((v) => v - .5);
        quad(a, b, 0, up(-.2), 0, ledge, stone); quad(a, b, -.06, ledge, -.06, sill, cast); quad(a, b, -.06, sill, .3, sill, cast); quad(a, b, 0, ledge, -.06, ledge, cast); quad(a, b, .3, sill, .3, c, light);
        s.walls.push(a.p[0], a.p[1], b.p[0], b.p[1], max(...c));
      } else if (max(bank[i - 1] - z[0], bank[i] - z[1]) > .3) {
        const t = [tall[i - 1], tall[i]], high = max(t[0] - z[0], t[1] - z[1]) > .42, face = high ? stone : cast, cap = high ? .12 : 0; quad(a, b, 0, up(-.2), 0, t.map((v) => v - cap), face);
        if (cap) { quad(a, b, 0, t.map((v) => v - cap), -.05, t.map((v) => v - cap), cast); quad(a, b, -.05, t.map((v) => v - cap), -.05, t, cast); } quad(a, b, cap ? -.05 : 0, t, .38, t, cast); quad(b, a, .38, [t[1] - 1.2, t[0] - 1.2], .38, [t[1], t[0]], cast);
        if (high) s.walls.push(a.p[0], a.p[1], b.p[0], b.p[1], max(...t));
        if (min(t[0] - z[0], t[1] - z[1]) > .95) { const A = out(a, .17, t[0]), B = out(b, .17, t[1]), h = (p, k) => [p[0], p[1], p[2] + k]; for (const [k, r] of [[1, .03], [.55, .016], [.15, .016]]) s.rod(h(A, k), h(B, k), r, dark, 5, true); if (i % 2) s.rod(A, h(A, 1), .024, dark, 5, true); s.rails.push(A[0], A[1], B[0], B[1], max(A[2], B[2]) + 1, min(A[2], B[2]) - .2); }
      }
    }
    // the light that the bands throw on floor and wall after dark
    pts.forEach((e, i) => { if (inside[i] && i % 5 === 2) { const p = out(e, -.7, roof(e.p) - .3); s.lamp(...p, p[2] - e.p[2], { reach: 8, power: .55, glow: false }); } });
  }

  // --- the bridge's two sides: a parapet with upright panels and one dark rail on top, below it a plain face with a shallow arch
  for (const [edge, side] of [[WEST, -1], [EAST, 1]]) {
    const l = along(edge, 1.5), N = l.map((p, i) => { const a = l[max(0, i - 1)], b = l[min(l.length - 1, i + 1)], d = hypot(b[0] - a[0], b[1] - a[1]); return [(b[1] - a[1]) / d * side, -(b[0] - a[0]) / d * side]; }), deck = l.map((p, i) => T.deck(p[0] - N[i][0] * .8, p[1] - N[i][1] * .8) ?? 5);
    for (let k = 0; k < 3; k++) for (let i = 1; i < l.length - 1; i++) deck[i] = (deck[i - 1] + 2 * deck[i] + deck[i + 1]) / 4;
    const P = (i, d, z) => [l[i][0] + N[i][0] * d, l[i][1] + N[i][1] * d, deck[i] + z], face = (i, j, d0, z0, d1, z1, style) => (side > 0 ? s.panel(P(i, d0, z0), P(j, d0, z0), P(j, d1, z1), P(i, d1, z1), style) : s.panel(P(j, d0, z0), P(i, d0, z0), P(i, d1, z1), P(j, d1, z1), style));
    const open = l.map((p) => { const r = S.reduce((m, v) => (hypot(v.p[0] - p[0], v.p[1] - p[1]) < hypot(m.p[0] - p[0], m.p[1] - p[1]) ? v : m)), d = (p[0] - r.p[0]) * r.n[0] + (p[1] - r.p[1]) * r.n[1]; return d > W0(r) - .4 && d < H1(r) + .4; }), first = open.indexOf(true), final = open.lastIndexOf(true), arch = (i) => { const t = (i - first) / max(1, final - first); return t < 0 || t > 1 ? -.92 : -.92 + .62 * (1 - (2 * t - 1) ** 2); };
    for (let i = 1; i < l.length; i++) {
      const j = i - 1, foot = open[i] || open[j] ? -.8 : -1.6;
      face(j, i, .18, foot, .18, .2, worn); face(j, i, .12, .2, .12, .66, shade); face(j, i, .18, .66, .18, .8, cast); face(j, i, .12, .66, .18, .66, cast); face(j, i, .18, .2, .12, .2, cast);
      face(j, i, .18, .8, -.16, .8, cast); face(i, j, -.16, 0, -.16, .8, cast); face(i, j, -.4, foot, .18, foot, worn);
      s.rails.push(...P(j, .3, 0).slice(0, 2), ...P(i, .3, 0).slice(0, 2), max(deck[j], deck[i]) + 1.05, min(deck[j], deck[i]) + foot);      // with a lower end: whoever comes along below goes through
      // the bars between the panels, two to a length
      for (const t of [.25, .75]) { const c = mid(P(j, .15, 0), P(i, .15, 0), t); s.box(c[0], c[1], c[2] + .19, .13, .07, .48, cast, Math.atan2(l[i][1] - l[j][1], l[i][0] - l[j][0])); }
      const a = [P(j, .18, arch(j)), P(i, .18, arch(i))], up = (p, d, z) => [p[0] + N[i][0] * d, p[1] + N[i][1] * d, p[2] + z]; if (j >= first && i <= final) { const [A, B] = side > 0 ? a : [a[1], a[0]]; s.panel(up(A, .06, 0), up(B, .06, 0), up(B, .06, .13), up(A, .06, .13), cast).panel(up(A, .06, .13), up(B, .06, .13), up(B, 0, .13), up(A, 0, .13), cast).panel(up(A, 0, 0), up(B, 0, 0), up(B, .06, 0), up(A, .06, 0), cast); }
      s.rod(P(j, 0, 1.08), P(i, 0, 1.08), .035, dark, 6, true); if (i % 2) s.rod(P(i, 0, .8), P(i, 0, 1.08), .025, dark, 5, true);
    }
    for (const i of [0, l.length - 1]) { const p = P(i, 0, -1.2); s.box(p[0], p[1], p[2], .6, .55, 2.35, cast, Math.atan2(N[i][1], N[i][0])); }
  }

  // --- white crossings by both ends of the bike paths, arrows and an outline of a person on the floor
  const bars = (r0, d0, d1) => { for (let d = d0 + .3; d < d1 - .3; d += 1.05) { const a = S[r0], b = S[r0 + 1], p = q(a, d), v = q(b, d); s.overlay([mid(p.slice(0, 2), v.slice(0, 2), 0), mid(p.slice(0, 2), v.slice(0, 2), .95)], .5, paint); } };
  const near = (x) => S.reduce((m, r, i) => (Math.abs(r.p[0] - x) < Math.abs(S[m].p[0] - x) ? i : m), 0); for (const x of [-1120.5, -1175.5]) { const i = near(x); bars(min(i, last - 1), B0, B1); bars(min(i, last - 1), B1 + .4, H1(S[i])); }
}

const e_ = (pts, i) => pts[i].p[2];
