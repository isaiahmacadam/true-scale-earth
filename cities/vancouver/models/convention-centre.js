// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Vancouver Convention Centre West (2009), with its promenade over the harbour.
// Measured: every roof plane was fitted to the 2016 federal LiDAR (median error 7 to 27 cm).
// Seen in photos: glass leaning out over the water, timber ceilings, planted roof, white concrete promenade.
import { FINISH } from '../../../src/world/site.js';
import { A, below, EAST, harbour, shift } from './convention-centre-harbour.js';

const meadow = { c: '#76803f', r: 1, finish: 2 }, metal = { c: '#66686a', r: .6, m: .3, finish: 4 }, lip = { c: '#75777a', r: .55, m: .3 }, timber = { c: '#b87f42', r: .7, glow: .03, finish: 1, run: .55 };
// finish numbers are listed in src/world/site.js
// 3D made with: Claude Opus 5.6, GPT-6.3 Astra
const frame = { c: '#5d6669', r: .5, m: .4 }, band = { c: '#aab0b0', r: .5 }, glass = { c: '#8fa9a6', r: .05, finish: FINISH.hall }, dark = { c: '#23282a', r: .9 }, steel = { c: '#868d91', r: .38, m: .55 }, floor = { c: '#80705c', r: .7, glow: .10 }, pillar = { c: '#4d5254', r: .5, glow: .05 }, woven = { c: '#d99a3c', r: .6, glow: .95 };

// roof planes: corners as [east, north, height]
const ROOF = [
  [[252, 496, 26.4], [287, 462, 33.3], [298, 487, 33.2], [312, 518, 33.35], [327, 549, 33.5], [344, 587, 33.7]],
  [[327, 549, 36.2], [396, 533, 35.7], [410, 570, 33.7], [344, 587, 34.0]],
  [[312, 518, 39.6], [386, 506, 38.9], [396, 533, 35.8], [327, 549, 36.3]],
  [[298, 487, 41.0], [370, 464, 41.0], [386, 506, 39.0], [312, 518, 39.6]],
  [[287, 462, 34.3], [298, 450, 34.7], [317, 443, 35.4], [323, 457, 35.4], [330, 477, 35.4], [298, 487, 34.7]],
  [[323, 457, 35.2], [386, 433, 33.7], [390, 455, 33.8], [370, 464, 34.3], [330, 477, 35.2]],
  [[386, 433, 33.6], [380, 416, 33.6], [400, 408, 33.1], [419, 437, 33.4], [390, 455, 33.8]],
  [[317, 443, 32.6], [340, 434, 27.8], [345, 448.6, 27.9], [323, 457, 32.6]],
  [[340, 434, 27.0], [380, 416, 25.4], [386, 433, 25.2], [345, 448.6, 26.6]],
  [[400, 534, 32.6], [420, 528, 32.5], [428, 549, 31.3], [408, 556, 31.3]],
  [[377, 475, 33.6], [394, 469, 33.2], [420, 528, 32.8], [400, 534, 33.2]],
  [[420, 520, 38.9], [470, 505, 41.5], [504, 549.5, 43.8], [433, 562, 40.0]],
  [[400, 480, 34.6], [440, 466, 36.8], [470, 505, 41.4], [420, 520, 38.6]],
  [[390, 455, 33.4], [419, 437, 33.6], [440, 466, 36.8], [400, 480, 34.5]],
  // the strips on both sides of the roof between the two halls, up to the halls' walls, and the recess south of it, which rises to it like a ramp
  [[370, 464, 33.5], [377, 475, 33.6], [400, 534, 33.2], [396, 533, 33.2], [386, 506, 33.4]],
  [[396, 533, 32.7], [400, 534, 32.6], [408, 556, 31.3], [404.8, 556.2, 31.4]],
  [[394, 469, 33.2], [400, 480, 33.1], [420, 520, 32.85], [420, 528, 32.8]],
  [[420, 528, 32.5], [420, 520, 32.6], [429, 549, 31.3], [428, 549, 31.3]],
  [[370, 464, 24.85], [390, 455, 24.6], [394, 469, 31.2], [377, 475, 30.8]], [[390, 455, 24.6], [400, 480, 32.8], [394, 469, 31.2]],
];
// The glass stands well back under the roof. Going round from the north corner: [east, north, floor]. Read in the LiDAR, which
// looks in under the roof from the side, and in the city's plans; `floor` is the ground in front of it.
const EAST_SILL = 16.9, DOOR = EAST(95.8, -1.2);
const GLASS = [[...EAST(0, -1.2), 18.05], [...EAST(100, -1.2), 12.7], [419, 437, 13], [417.16, 438.2, 14.05], [407.2, 423, 14.05], [404.69, 424.64, 14.05], [397.42, 413.55, 13.1], [381.64, 419.87, 13.62], [341.6, 437.9, 14.5], [296.88, 454.92, 15.12], [288.8, 463.73, 15.36], [257.99, 494.55, 16.02], [277.34, 513.26, 16.6], [300, 535.17, 17.97], [347.6, 581.17, 18.05], [407, 557.5, 18.05], [428, 549, 18.05]].map((p) => p.length > 3 ? [p[0], p[1], p[3]] : p);
// how thick the edge of the roof is: an estimate from photos, by the height of people and storeys beside it
const THICK = 1.7, CANOPY = 24.4;      // and the height of the low roof in the gap between the two halls
// every part of the roof in triangles, however many corners it has, and which part each belongs to
const TRI = ROOF.flatMap((p) => p.slice(2).map((c, i) => [p[0], p[i + 1], c])), PART = ROOF.flatMap((p, k) => p.slice(2).map(() => k));
// Which part of the roof is the lowest one above a point, and how high its ceiling is there
function lowest(x, y, spare = .002) { let z = 99, at = -1; TRI.forEach(([a, b, c], i) => { const d = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]), u = ((x - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (y - a[1])) / d, v = ((b[0] - a[0]) * (y - a[1]) - (x - a[0]) * (b[1] - a[1])) / d; if (u < -spare || v < -spare || u + v > 1 + spare) return; const h = a[2] + (b[2] - a[2]) * u + (c[2] - a[2]) * v - THICK; if (h < z) { z = h; at = PART[i]; } }); return [z, at]; }
export const under = (x, y) => lowest(x, y)[0];
// A wall from the floor to the ceiling above it, cut wherever another part of the roof begins (just outside the roof, its nearest part counts): calls make(a, b, height at a, height at b)
function tall(a, b, make) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(2, Math.ceil(L / .75)), p = (i) => [0, 1, 2].map((k) => a[k] + (b[k] - a[k]) * i / n), look = (i) => { const [x, y] = p(i); for (const spare of [.002, .05, .2, .6]) { const q = lowest(x, y, spare); if (q[1] >= 0) return q; } return [CANOPY - .7, 99]; }; let from = 0, seen = look(0);
  for (let i = 1; i <= n; i++) { const q = look(i); if (q[1] === seen[1] && i < n) continue; const z0 = look(from)[0], z1 = q[1] === seen[1] ? q[0] : look(i - 1)[0]; if (z0 < 99 && z1 < 99) make(p(from), p(i), z0, z1); from = i; seen = q; }
}

const RAILS = [15.4, 18.2, 20.4, 22.6, 25.4, 27.8, 30.2, 32.6, 35, 37.4, 39.8], FOOT = [[428, 549], [475.5, 529.3], EAST(6, -2.7), EAST(100, -2.7), ...GLASS.slice(2, 15).map(([x, y]) => [x, y])].map(([x, y]) => [x, y]);
const wood = { c: '#a8692a', r: .7, glow: .25, finish: 15 }, sofa = { c: '#4a4d50', r: .9 }, lit = { c: '#ffdcae', r: .6, glow: .13 }, spot = { c: '#fff1da', r: .4, glow: 1 };
const move = (l, d) => shift(l.map(([x, y]) => [x, y]), -d);

export const at = { x: 380, y: 500, radius: 160 };

// The edge of the roof seen from the street: a plain steel lip that stands out above the ribbed lower part and runs back a little over
// the planting. Only where a part of the roof ends in the open, not where the next one carries on at about the same height.
function eaves(s) {
  const out = .24, back = .5, up = .1, deep = .5; for (const r of ROOF) { const area = r.reduce((n, p, i) => { const q = r[(i + 1) % r.length]; return n + p[0] * q[1] - q[0] * p[1]; }, 0), p = area < 0 ? [...r].reverse() : r;
    p.forEach((a, i) => { const b = p[(i + 1) % p.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = (b[1] - a[1]) / L, ny = (a[0] - b[0]) / L, n = Math.max(1, Math.round(L / 1.5)), at = (t, o, z) => [a[0] + (b[0] - a[0]) * t + nx * o, a[1] + (b[1] - a[1]) * t + ny * o, a[2] + (b[2] - a[2]) * t + z];
      const open = (t) => { const [x, y, z] = at(t, .5, 0); return !TRI.some(([a, b, c]) => { const d = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]), u = ((x - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (y - a[1])) / d, v = ((b[0] - a[0]) * (y - a[1]) - (x - a[0]) * (b[1] - a[1])) / d; return u >= 0 && v >= 0 && u + v <= 1 && a[2] + (b[2] - a[2]) * u + (c[2] - a[2]) * v > z - .6; }); };
      for (let k = 0, from = -1; k <= n; k++) { const is = k < n && open((k + .5) / n); if (is && from < 0) from = k; if (is || from < 0) continue; const e = out / L, t0 = from / n - (from ? 0 : e), t1 = k / n + (k < n ? 0 : e); from = -1;
        s.panel(at(t0, out, -deep), at(t1, out, -deep), at(t1, out, up), at(t0, out, up), lip).panel(at(t0, out, up), at(t1, out, up), at(t1, -back, up), at(t0, -back, up), lip).panel(at(t0, 0, -deep), at(t1, 0, -deep), at(t1, out, -deep), at(t0, out, -deep), lip); for (const [t, w] of [[t0, 0], [t1, 1]]) s.panel(at(t, 0, -deep), at(t, out, -deep), at(t, out, up), at(t, 0, up), lip); } }); }
}

export function build(s) {
  for (const p of ROOF) s.slab(p, THICK, { top: meadow, edge: metal, under: timber });
  for (const t of TRI) s.roofs.push(Math.max(...t.map(p => p[2])), 1, 3, ...t.flatMap(([x, y]) => [x, y]), 1, ...t.flat());
  eaves(s);
  // where one roof plane stands above the next, the step is glazed
  // set back from the roof's edge, and as much longer at both ends, so that two of them meet at a corner
  const step = (a, b, low, set = .15, to = low) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), x = (a[1] - b[1]) / l * set, y = (b[0] - a[0]) / l * set, at = (p, z, e = p === a ? -1 : 1) => [p[0] + x + y * e, p[1] + y - x * e, z]; s.curtain(at(a, low), at(b, to), at(a, a[2] - THICK - .01), at(b, b[2] - THICK - .01), { bay: 3, row: 1.6, glass, frame, band }); };
  step([297.6, 487, 41], [370, 463.8, 41], 34, .6); step([370, 464, 41], [386, 506, 39], 33); step([386, 506, 39], [396, 533, 35.8], 32.6); step([396, 533, 35.8], [410, 570, 33.7], 24.2); step([344, 586.5, 34.1], [327, 549, 36.3], 33); step([327, 549, 36.3], [312, 518, 39.6], 33); step([312, 518, 39.6], [298, 487, 41], 33);
  step([433, 562, 40], [420, 520, 38.7], 24.2); step([420, 520, 38.6], [400, 480, 34.6], 32.6);
  // round the recess, above the low roof over the harbour side of the gap, and above the two lower roofs along the street
  step([390, 455, 33.8], [370, 464, 34.3], 24.2); step([370, 464, 33.5], [377, 475, 33.6], 24.2, .15, 30.3); step([377, 475, 33.6], [394, 469, 33.2], 30.3); step([400, 480, 34.5], [390, 455, 33.4], 32, .15, 24.2); step([428, 549, 31.3], [408, 556, 31.3], 24.2);
  step([317, 443, 35.4], [323, 457, 35.4], 31.2); step([323, 457, 35.2], [345, 448.6, 34.68], 31.2, .15, 26.4); step([345, 448.6, 34.68], [386, 433, 33.7], 25, .15, 24); step([386, 433, 33.6], [380, 416, 33.6], 24);
  // glass from the floor to the ceiling, with a pale rail at every third row and a darker one at the floors behind it
  const ring = [...GLASS, GLASS[0]];
  for (let i = 0; i < ring.length - 1; i++) tall(ring[i], ring[i + 1], (a, b, za, zb) => {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / 1.5)), on = (t, z) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, z], hi = (t) => za + (zb - za) * t, low = (t) => i === 0 ? EAST_SILL : a[2] + (b[2] - a[2]) * t;
    s.panel(on(0, low(0)), on(1, low(1)), on(1, zb), on(0, za), { ...glass, glow: (x, y, z) => Math.max(0, Math.min(1, ((za + zb) / 2 - z) / 25)) }, s.glass); for (let k = 0; k <= n; k++) s.rod(on(k / n, low(k / n)), on(k / n, hi(k / n)), k % 6 ? .035 : .06, frame, 4);
    for (const z of RAILS) { const t0 = za > z ? 0 : zb > z ? (z - za) / (zb - za) : 1, t1 = zb > z ? 1 : za > z ? (z - za) / (zb - za) : 0; if (t1 - t0 > .02 && z > Math.max(low(0), low(1)) + 1.2) s.rod(on(t0, z), on(t1, z), z === 25.4 || z === 18.2 ? .16 : .075, band, 4); }
  });
  // Over the promenade the shopfront below is set back. Bound the upper
  // wall by the bottom of its panes so the passage stays open underneath.
  for (let i = 0; i < GLASS.length; i++) {
    const a = ring[i], b = ring[i + 1];
    if (i === 0) {
      s.rails.push(a[0], a[1], DOOR[0], DOOR[1], 24, EAST_SILL);
      s.solid([DOOR, b], 24, false);      // the entrance panes reach the ground
    } else if (a[2] === A && b[2] === A) s.rails.push(a[0], a[1], b[0], b[1], 24, A);
    else s.solid([a, b], 24, false);
  }
  inside(s);
  // towards the streets a pair of white tubes stands off the glass at each floor, on short arms
  for (let i = 3; i < 10; i++) { const [a, b] = [GLASS[i], GLASS[i + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / 4.5)), on = (t, o, z) => [a[0] + (b[0] - a[0]) * t - (b[1] - a[1]) / L * o, a[1] + (b[1] - a[1]) * t + (b[0] - a[0]) / L * o, z];
    for (const z of [18.6, 22.6]) { if (z > Math.min(under(a[0], a[1]), under(b[0], b[1])) - .8) continue; for (const o of [.75, 1.05]) s.rod(on(0, o, z), on(1, o, z), .06, band, 6); for (let k = 0; k <= n; k++) s.rod(on(k / n, 0, z + .05), on(k / n, 1.05, z), .045, band, 4); } }
  // round columns under the edge of the roof: one at the corner of Burrard Street, then a row along the street and at the plaza
  for (const [a, b] of [[[401.6, 409.6], [398.4, 412.6]], [[399.4, 409.6], [341, 435.4]], [[341, 435.4], [298.6, 451.4]], [[298.6, 451.4], [254.6, 496]], [[254.6, 496], [343, 581.4]]]) { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / 9)); for (let k = 0; k < n; k++) { const x = a[0] + (b[0] - a[0]) * (k + .5) / n, y = a[1] + (b[1] - a[1]) * (k + .5) / n, top = under(x, y); if (top > 90) continue; s.rod([x, y, 12.6], [x, y, top], .45, steel, 20); const z = pavement(x, y), at = (r) => Array.from({ length: 12 }, (_, j) => [x + r * Math.cos(j * Math.PI / 6), y + r * Math.sin(j * Math.PI / 6)]); s.rod([x, y, z - .5], [x, y, z + .14], .5, dark, 20); s.foot(at(.5), z); s.solid([[x - .4, y], [x + .4, y]], 19, false); } }
  harbour(s, under);
  // low canopy over the gap between the two halls
  s.slab([[407.4, 563, CANOPY], [431, 555, CANOPY], [429, 548.2, CANOPY], [404.8, 556.2, CANOPY]], .7, { top: metal, under: timber });

  // at night the light of the halls falls through the glass onto the paving and the water
  for (let i = 0; i < ring.length - 1; i++) { const [a, b] = [ring[i], ring[i + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / 8)), nx = -(b[1] - a[1]) / L * 2.5, ny = (b[0] - a[0]) / L * 2.5; for (let k = 0; k < n; k++) { const t = (k + .5) / n, z = a[2] + (b[2] - a[2]) * t; s.lamp(a[0] + (b[0] - a[0]) * t + nx, a[1] + (b[1] - a[1]) * t + ny, (i ? z : 9.6 + Math.max(0, t * 100 - 34) * .05) + 5, 5, { reach: 12, power: .26, glow: false }); } }
  s.clear(FOOT);
  below(s, [[351.5, 594.4, 9.25], [378, 583.6, 9.3], [410, 570.3, 9.3], [431, 561.7, 9.3], [463, 551.3, 9.25], [486, 543.8, 9.1], [508, 536.5, 8.8], [501.5, 525, 8.82], [495, 515.3, 9.03], [489, 506.5, 9.35], [478.5, 489.2, 9.45], [466, 473, 10.3], [455, 456.3, 11.3], [444.3, 439.5, 12.3]]);
}

// How high the pavement is at the nearest point of the glass
function pavement(x, y) {
  let best = 1e9, z = 0; for (let i = 1; i < 14; i++) { const [a, b, h] = GLASS[i], [c, d, k] = GLASS[i + 1], t = Math.max(0, Math.min(1, ((x - a) * (c - a) + (y - b) * (d - b)) / ((c - a) ** 2 + (d - b) ** 2))), e = Math.hypot(a + (c - a) * t - x, b + (d - b) * t - y); if (e < best) { best = e; z = h + (k - h) * t; } } return z;
}

// What one sees through the glass: the floors, the long wall of fir blocks that follows the glass, doors in it, stairs, sofas and
// small lights in the ceilings. Only as much as can be told from outside; what is known of the rooms is in cities/vancouver/INSIDE-CONVENTION-CENTRE.md.
function inside(s) {
  const street = (i) => i > 0 && i < 14, gallery = (i) => i < 8 || i > 13, foot = (i, t) => GLASS[i][2] + (GLASS[i + 1][2] - GLASS[i][2]) * t;      // where the glass starts at the pavement, the floor behind it is as high as the pavement; the level above it only where there is room below
  const ring = GLASS.map(([x, y]) => [x, y]), wall = move([...ring, ring[0], ring[1]], 9).slice(0, ring.length); wall[0] = move([ring.at(-1), ring[0], ring[1]], 9)[1];      // to the right of the way round: inwards
  for (let i = 0; i < wall.length; i++) { const low = street(i) ? 12.5 : 16.5, a = [...wall[i], low], b = [...wall[(i + 1) % wall.length], low]; tall(a, b, (p, q, z0, z1) => { s.panel(p, q, [q[0], q[1], z1], [p[0], p[1], z0], wood); });
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(L / 11), ang = Math.atan2(b[1] - a[1], b[0] - a[0]), ox = (b[1] - a[1]) / L, oy = -(b[0] - a[0]) / L; for (let k = 0; k < n; k++) for (const z of [...(street(i) ? [foot(i, (k + .5) / n)] : []), ...(gallery(i) ? [18.05] : []), 25.4]) { const t = (k + .5) / n, x = a[0] + (b[0] - a[0]) * t - ox * .12, y = a[1] + (b[1] - a[1]) * t - oy * .12; if (under(x, y) < z + 3.2 || gallery(i) && z < 18 && 17.35 < z + 2.9) continue; s.box(x, y, z, 2.6, .2, 2.7, k % 3 ? dark : lit, ang); s.box(x - ox * 5.5, y - oy * 5.5, z, 2.4, .9, .45, sofa, ang); s.box(x - ox * 5.9, y - oy * 5.9, z + .45, 2.4, .2, .4, sofa, ang); } }
  s.face(wall.map(([x, y]) => [x, y, 22.6]), floor);      // the halls behind the glass between the roofs: without a floor one looked through that glass down to the sea. Their real height is not known, this is just below the lowest ceiling
  const points = [], slab = move([...ring, ring[0], ring[1]], .14).slice(0, ring.length); slab[0] = move([ring.at(-1), ring[0], ring[1]], .14)[1];
  // the lobby at Burrard Street also has a piece of the east side, as far as the last shop
  const e0 = DOOR.slice(0, 2), e1 = GLASS[1], e2 = [...EAST(95.8, -8.9)].slice(0, 2), up = (p, z) => [p[0], p[1], z]; s.panel(up(e0, 12.55), up(e1, 12.65), up(e1, 17), up(e0, 17), glass, s.glass); s.face([up(e0, 12.6), up(e1, 12.72), up(slab[1], 12.72), up(wall[1], 12.72), up(e2, 12.6)], floor); s.panel(up(wall[1], 12.3), up(e2, 12.3), up(e2, 17.4), up(wall[1], 17.4), wood); s.panel(up(e0, 12.4), up(e2, 12.4), up(e2, 17.4), up(e0, 17.4), dark); for (const t of [0, .33, .67]) { const p = [0, 1].map((k) => e0[k] + (e1[k] - e0[k]) * t); s.rod(up(p, 12.5), up(p, 17), .05, frame, 4); }
  for (let i = 1; i < 14; i++) s.face([[...ring[i], foot(i, 0) + .01], [...ring[i + 1], foot(i, 1) + .01], [...slab[i + 1], foot(i, 1) + .01], [...slab[i], foot(i, 0) + .01]], dark);      // the sill between glass and floor
  for (let i = 1; i < 14; i++) s.panel([...ring[i], foot(i, 0) - .12], [...ring[i + 1], foot(i, 1) - .12], [...ring[i + 1], foot(i, 1) + .01], [...ring[i], foot(i, 0) + .01], dark);      // its face, where the terrace outside lies a few centimetres lower
  for (let i = 1; i < 14; i++) s.face([[...slab[i], foot(i, 0) + .02], [...slab[i + 1], foot(i, 1) + .02], [...wall[i + 1], foot(i, 1) + .02], [...wall[i], foot(i, 0) + .02]], floor);
  s.panel([...slab[8], 17.35], [...wall[8], 17.35], [...wall[8], 18.05], [...slab[8], 18.05], band); s.panel([...slab[8], 18.05], [...wall[8], 18.05], [...wall[8], 19.1], [...slab[8], 19.1], glass, s.glass);
  for (const z of [18.05, 25.4]) { const p = [...slab, slab[0]], q = [...wall, wall[0]]; for (let i = 0; i < p.length - 1; i++) { const f = [p[i], p[i + 1], q[i + 1], q[i]], open = z < 20 && !gallery(i); if (f.some(([x, y]) => under(x, y) < z + 2.4)) continue; if (!open) s.face(f.map(([x, y]) => [x, y, z]), floor); if (!open) s.face(f.map(([x, y]) => [x, y, z - .7]), timber, false); if (!open) s.panel([...p[i], z - .7], [...p[i + 1], z - .7], [...p[i + 1], z], [...p[i], z], band);
    const L = Math.hypot(p[i + 1][0] - p[i][0], p[i + 1][1] - p[i][1]); for (let t = 2.5; t < L; t += 5) for (const o of [2.5, 6]) { const x = p[i][0] + (p[i + 1][0] - p[i][0]) * t / L + (p[i + 1][1] - p[i][1]) / L * o * -1, y = p[i][1] + (p[i + 1][1] - p[i][1]) * t / L + (p[i + 1][0] - p[i][0]) / L * o; const u = 2 * p[i][0] + 2 * (p[i + 1][0] - p[i][0]) * t / L - x, v = 2 * p[i][1] + 2 * (p[i + 1][1] - p[i][1]) * t / L - y; for (const h of z < 20 ? [...(open ? [] : [z - .74]), 24.66] : [under(u, v) - .06]) if (h < 90) { s.box(u, v, h, .18, .18, .04, spot); points.push([u, v, h - .06]); } } } }
  s.sparks(points, { c: '#ffd9a0', size: .5, power: .8 });
  // dark round columns in a row behind the glass
  for (let i = 0; i < ring.length; i++) { const a = ring[i], b = ring[(i + 1) % ring.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.floor(L / 9), low = i ? GLASS[i][2] : 18.05, nx = (b[1] - a[1]) / L * 1.7, ny = (a[0] - b[0]) / L * 1.7; for (let k = 0; k < n; k++) { const t = (k + .5) / n, x = a[0] + (b[0] - a[0]) * t + nx, y = a[1] + (b[1] - a[1]) * t + ny, top = under(x, y); if (top < 90) s.rod([x, y, low], [x, y, top], .4, pillar, 12); } }
  // our own simple globes of woven bands, hung in the hall towards the plaza
  const { sin, cos, PI } = Math, small = []; for (const [t, d, z, R] of [[.52, 5.2, 27.6, 1.5], [.60, 6.4, 27.0, 1.75], [.68, 5.4, 26.2, 1.35]]) { const x = 300 + 47.6 * t + .695 * d, y = 535.2 + 46 * t - .719 * d; s.rod([x, y, z + R], [x, y, under(x, y)], .015, dark, 3);
    for (let k = 0; k < 13; k++) { const u = Math.acos(1 - (k + .5) / 6.5), v = k * 2.4, e = [cos(v) * cos(u), sin(v) * cos(u), -sin(u)], f = [-sin(v), cos(v), 0], q = (j) => { const w = j * PI / 9; return [0, 1, 2].map((m) => [x, y, z][m] + R * (e[m] * cos(w) + f[m] * sin(w))); }; for (let j = 0; j < 18; j += 1.5) s.rod(q(j), q(j + 1.5), .06, woven, 3, true); } small.push([x, y, z]); }
  s.sparks(small, { c: '#ffb555', size: 5, power: .5 });
  // stairs behind the east glass at the north corner and at the Burrard lobby
  for (const [t0, t1] of [[22, 10], [84, 72]]) { const a = EAST(t0, -3, 18.05), b = EAST(t1, -3, 25.4), c = EAST(t1, -5.4, 25.4), d = EAST(t0, -5.4, 18.05); s.steps(a, d, b, c, floor, { rise: .2 }); for (const [p, q] of [[a, b], [d, c]]) { s.panel([p[0], p[1], p[2] - .5], [q[0], q[1], q[2] - .5], q, p, band); s.panel(p, q, [q[0], q[1], q[2] + 1], [p[0], p[1], p[2] + 1], glass, s.glass); s.rod([p[0], p[1], p[2] + 1.02], [q[0], q[1], q[2] + 1.02], .04, band, 5); s.solid([p, q], 26.4, false); } }
}
