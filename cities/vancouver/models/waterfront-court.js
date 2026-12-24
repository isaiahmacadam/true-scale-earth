// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The sunken court between the office tower and the hotel at Burrard and Canada Place: a floor five metres below the street,
// stairs at both ends, planted terraces on the street side, white walls with a steel rail along the rim.
// Outline and heights: federal LiDAR 2016, read every 2 m. Stairs: OpenStreetMap. Finishes: seen in video stills from 2025.
// What grows on the terraces and the glass front at the bottom of the tower are guesses, and so is the rail beside the planted strip. The painted steps are an artwork, so ours are plain.
// 3D made with: Claude Opus 5.6
import { FINISH } from '../../../src/world/site.js';

const white = { c: '#cfccc4', r: .85, finish: FINISH.concrete }, floor = { c: '#56575a', r: .8, finish: FINISH.slabs }, tread = { c: '#66666a', r: .9, finish: FINISH.concrete }, soil = { c: '#3f3a2c', r: 1 }, steel = { c: '#a9afb2', r: .35, m: .7 };
const ivy = { c: '#35562b', r: 1, finish: FINISH.meadow }, hedge = { c: '#46683a', r: 1, finish: FINISH.meadow }, cover = { c: '#5a7440', r: 1, finish: FINISH.meadow }, pane = { c: '#41555c', r: .08, m: .35 }, frame = { c: '#d5d6d2', r: .5 }, tile = { c: '#b9b8b2', r: .7 }, glow = { c: '#fff1d6', r: .4, glow: .8 };
const N = null, LOW = 11.2;                            // N: this corner takes the height of the street it joins
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), at2 = (p, z) => [p[0], p[1], z];

export const at = { x: 467, y: 340, radius: 45 };

// The tower's face runs from A over its corner B to C.
const A = [445.2, 311.8], B = [455.3, 335.3], C = [444.05, 364.2], OUT = [.932, .361];
const face = (y) => mix(C, B, (C[1] - y) / (C[1] - B[1])), side = (y) => { const [x, v] = face(y); return [x + OUT[0] * 4.5, v + OUT[1] * 4.5]; };      // the north-west stairs along it, 4.5 m wide
// the south stairs, between a planted strip beside the tower and the wall of the hotel's plaza
const west = (y) => [452.6 + (y - 316) * .262, y], east = (y) => { const v = y - 2.6, r = [[313, 459.1], [318, 459.8], [322, 461.4], [326, 463.1], [333.6, 464.7]]; for (let i = 1; i < r.length; i++) if (v <= r[i][0] || i === r.length - 1) return [r[i - 1][1] + (r[i][1] - r[i - 1][1]) * (v - r[i - 1][0]) / (r[i][0] - r[i - 1][0]), v]; };
// the planted terraces: metres in from the rim on the street side
const rim = (x) => [x, 358.6 - (x - 456) * .4143], IN = [-.383, -.924], END = 483.6;
const cut = (d) => { let lo = 344, hi = 361; for (let i = 0; i < 30; i++) { const y = (lo + hi) / 2, p = side(y); if ((p[0] - 456) * .383 + (p[1] - 358.6) * .924 > -d) hi = y; else lo = y; } return side(Math.min(lo, 357.5)); }, far = (d) => [END, rim(END)[1] - d / .924];
const STEP = [[.3, 14.1], [2.3, 13.45], [4.1, 12.8], [5.8, 12.25], [7.5, 11.7], [9.3, LOW]];

export function build(s) {
  const south = [[464.6, 331], [467.2, 331.2], [475, 332.8], [481.2, 335], [END, 337.2]], foot = west(336.2), toe = east(336.2), end = cut(9.3), last = far(9.3);
  // the floor and the two stairs
  s.ground([[...B, LOW], at2(foot, LOW), at2(toe, LOW), ...south.map((p) => at2(p, LOW)), at2(last, LOW), at2(end, LOW), at2(side(344), LOW), at2(face(344), LOW)], floor);
  const up = [[336.2, LOW], [334.4, 12.2], [331.2, 12.2], [328.9, 13.15], [326.8, 13.15], [324.6, 14.5], [322.4, 14.5], [319.7, 15.85], [318.3, 15.85], [316, N]];
  for (let i = 0; i < up.length - 1; i++) { const [y, z] = up[i], [v, h] = up[i + 1], q = [at2(west(y), z), at2(east(y), z), at2(west(v), h), at2(east(v), h)]; if (z === h) s.ground([q[0], q[1], q[3], q[2]], tread); else s.steps(...q, tread); }
  const down = [[358, N], [356.5, N], [354.4, 13], [351.2, 13], [347.7, 11.75], [345.5, 11.75], [344, LOW]];
  for (let i = down.length - 1; i > 0; i--) { const [y, z] = down[i], [v, h] = down[i - 1], q = [at2(face(y), z), at2(side(y), z), at2(face(v), h), at2(side(v), h)]; if (z === h) s.ground([q[0], q[1], q[3], q[2]], tread); else s.steps(...q, tread); }
  // terraces with a white front each, and the planted strip between the south stairs and the tower
  STEP.slice(0, -1).forEach(([d, z], i) => { const e = STEP[i + 1][0], a = cut(d), b = far(d), c = far(e), f = cut(e); s.ground([at2(a, z), at2(b, z), at2(c, z), at2(f, z)], i % 2 ? cover : ivy); s.coping([at2(mix(f, c, 0), z), at2(c, z)], .12, .3, white, { solid: false, sink: z - STEP[i + 1][1] + .1 }); });
  const strip = [[453.2, 330.4], [450.9, 325], [447.4, 317]].map((p) => at2(p, 16.4)); s.ground([[...B, 16.4], ...strip, at2(west(316.4), 16.4), at2(west(326), 16.4), at2([foot[0], foot[1] - .3], 16.4)], soil);
  for (const [y, h] of [[333.4, 1.1], [330.4, 1.5], [327.4, 1.25], [324.4, 1.6], [321.4, 1.2], [318.6, 1]]) { const [x] = west(y); s.box(x - 1.45, y + .1, 16.35, 3.1, 2.1, h, hedge, 1.31); }
  s.ledges(white);

  // Walls from the floor to the street, a low parapet and a rail with thin bars on top. In a gap between them one can walk.
  const wall = (line, low, { sink = .3, bars = true } = {}) => { const p = line.map(([x, y]) => [x, y, s.height([x, y, N])]); for (let i = 0; i < p.length - 1; i++) s.panel(at2(p[i], low), at2(p[i + 1], low), p[i + 1], p[i], white); s.coping(p, .38, .34, white, { sink }); if (bars) rail(s, p.map(([x, y, z]) => [x, y, z + .38])); };
  wall([side(357.6), rim(456), rim(470), rim(END), [END, 341], [END, 337.2], ...south.slice(0, -1).reverse(), toe], LOW - .1);
  wall([[...toe], ...[331, 327, 323, 319, 316.4].map(east)], LOW - .1);
  s.coping([[...B, 16.4], at2(foot, 16.4), at2(west(326), 16.4), at2(west(316.4), 16.4)], .3, .34, white, { sink: 5.3 }); rail(s, [[...B, 16.74], at2(foot, 16.74), at2(west(326), 16.74), at2(west(316.4), 16.74)]); s.coping([at2(side(357.4), 14), at2(side(351.2), 13.35), at2(side(344), 12.1)], .35, .34, white, { sink: 1.3 });

  // the glass front of the shops below the tower, and handrails down the middle of the stairs
  const shop = (a, b, z1) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(L / 2.4), o = [(b[1] - a[1]) / L * .16, -(b[0] - a[0]) / L * .16], q = (t, z) => { const p = mix(a, b, t); return [p[0] + o[0], p[1] + o[1], z]; }; s.panel(q(0, LOW), q(1, LOW), q(1, z1), q(0, z1), pane); s.panel(q(0, z1), q(1, z1), q(1, z1 + .5), q(0, z1 + .5), frame); for (let i = 0; i <= n; i++) s.rod(q(i / n, LOW), q(i / n, z1), .05, frame, 4); s.solid([a, b], 16, false); }; shop([...B], face(343.4), 14);
  { const line = [343.4, 343.4, 347.7, 351.4, 358].map((y, i) => { const p = face(y), o = i ? .1 : .16; return [p[0] + OUT[0] * o, p[1] + OUT[1] * o]; }); for (let i = 0; i < 4; i++) s.panel(at2(line[i], LOW - .2), at2(line[i + 1], LOW - .2), at2(line[i + 1], 14), at2(line[i], 14), frame); }      // the tower's wall beside the stairs, from the end of the glass on
  const middle = (f, g, list) => { const p = list.map(([y, z]) => { const m = mix(f(y), g(y), .5); return z === N ? [m[0], m[1], s.height([m[0], m[1], N])] : [m[0], m[1], z]; }); for (let i = 0; i < p.length - 1; i++) if (p[i][2] !== p[i + 1][2]) handrail(s, p[i], p[i + 1]); }; middle(west, east, up); middle(face, side, down);
  // on the floor: small pale diamonds in the dark slabs, and lights low in the walls (a guess)
  for (const [x, y] of [[459, 339.5], [463.5, 337.7], [468, 335.9], [472.6, 336.6], [464.8, 342.2], [469.4, 340.4], [474, 338.6], [478.4, 337.2]]) s.box(x, y, LOW - .04, .22, .22, .045, tile, .4);
  for (const [x, y, z, h] of [[463, 334, 13.4, 2.2], [472, 333.2, 13.4, 2.2], [481, 336.2, 13.4, 2.2], [458.6, 344, 13.4, 2.2], [461, 326, 15.2, 2], [458.8, 319, 17.8, 2], [451, 352, 15.2, 2.2]]) s.lamp(x, y, z, h, { reach: 9, power: .6, glow: false });
}

function handrail(s, a, b) { const h = .92; s.rod([a[0], a[1], a[2] + h], [b[0], b[1], b[2] + h], .028, steel, 6); for (const p of [a, b]) s.rod(p, [p[0], p[1], p[2] + h], .024, steel, 5); s.rails.push(a[0], a[1], b[0], b[1], Math.max(a[2], b[2]) + h, Math.min(a[2], b[2]) - .3); }
function rail(s, line, h = .72) {
  for (let i = 0; i < line.length - 1; i++) { const [a, b] = [line[i], line[i + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < .3) continue; const n = Math.max(1, Math.round(L / 1.7)), q = (t, z) => { const p = mix(a, b, t); return [p[0], p[1], p[2] + z]; };
    s.rod(q(0, h), q(1, h), .035, steel, 6); for (const z of [.14, .28, .42, .56]) s.rod(q(0, z), q(1, z), .009, steel, 3); for (let k = i ? 1 : 0; k <= n; k++) s.rod(q(k / n, 0), q(k / n, h), .028, steel, 4); s.rails.push(a[0], a[1], b[0], b[1], Math.max(a[2], b[2]) + h, Math.min(a[2], b[2]) - .8); }
}
