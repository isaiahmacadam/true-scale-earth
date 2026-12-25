// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The water side of the convention centre: the shops and the slatted ceiling over the seawall, the leaning columns, the
// terraces above, and the service level under the promenade with its wall at the waterline.
// Measured in the federal LiDAR 2016: the promenade, the wall at the water and the ledges below it (within about 20 cm).
// Heights of the terraces and of the bands of glass: read from a photo of 2022 taken at Canada Place, between the promenade
// and the roof (within about half a metre). Looks: photos of 2012 and 2022 from Wikimedia Commons, video stills of 2025.
// Guesses: what stands inside the shops, the doors and vents under the promenade, the stones on the north side.
// 3D made with: Claude Opus 5.6
import { FINISH } from '../../../src/world/site.js';
import { shoreRocks } from '../../../src/world/shorerocks.js';
import { black, bollards, edge, lampglow, post, steel, tube, white } from './convention-centre-finishes.js';

const metal = { c: '#5d6265', r: .5, m: .4, finish: FINISH.ribs }, slats = { c: '#4b443f', r: .75, finish: FINISH.slats, run: .55 }, floor = { c: '#6d6a65', r: .8, finish: FINISH.slabs }, column = { c: '#868d91', r: .38, m: .55 };
const pane = { c: '#8fa9a6', r: .05, finish: FINISH.hall, glow: .15 }, bars = { c: '#4f575a', r: .5, m: .4 }, line = { c: '#d3d7d6', r: .5 }, louvre = { c: '#8b9294', r: .5, m: .4 };
const rough = { c: '#a8a297', r: .95, finish: FINISH.formwork }, beam = { c: '#3a332c', r: 1, finish: FINISH.strips }, stones = { c: '#6f6c64', r: 1, finish: FINISH.stone }, back = { c: '#77766f', r: .85, glow: .32, finish: FINISH.panels }, bay = { c: '#6b6a64', r: .9, glow: .14 }, girder = { c: '#8b8982', r: .9 };
const lamp = { c: '#fff4de', r: .4, glow: 1 }, shade = [{ c: '#2f4f7c', r: .85 }, { c: '#d79a32', r: .85 }, { c: '#36588a', r: .85 }], INSIDE = ['#8a5a3a', '#6d7f86', '#b08a55', '#74503e', '#8f8a7c', '#a0623e'];

const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), up = (p, z) => [p[0], p[1], z];
// A line moved to its left by `d`, one number or one for every corner.
export function shift(l, d) {
  return l.map((p, i) => { const n = (a, b) => { const k = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(a[1] - b[1]) / k, (b[0] - a[0]) / k]; }, m = n(l[Math.max(0, i - 1)], l[Math.max(1, i)]), q = n(l[Math.min(i, l.length - 2)], l[Math.min(i + 1, l.length - 1)]), k = (Array.isArray(d) ? d[i] : d) / Math.max(.4, 1 + m[0] * q[0] + m[1] * q[1]); return [p[0] + (m[0] + q[0]) * k, p[1] + (m[1] + q[1]) * k, ...p.slice(2)]; });
}
// Points every `gap` metres along a line: [x, y, z, direction x, direction y]
function along(l, gap, from = .5) { const o = []; let rest = gap * from; for (let i = 0; i < l.length - 1; i++) { const [a, b] = [l[i], l[i + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]); let t = rest; for (; t <= L; t += gap) o.push([...mix(a, b, t / L), (b[0] - a[0]) / L, (b[1] - a[1]) / L]); rest = t - L; } return o; }

// The east wall runs from the north corner to Burrard Street: t metres along it, o metres out from it.
export const EAST = (t, o, z) => [486 - .606 * t + .796 * o, 525 - .796 * t - .606 * o, z];
export const A = 18.05, B = 25.3, C = 33.5;            // the terrace at the west doors runs on over the seawall; two more terraces above it
// outer edges of the three, from the west to the north corner and round it to the south
export const RIM_A = [[343.5, 583.3], [349.8, 590.2], [408.5, 566.6], [429.8, 557.9], EAST(-7.5, .5), EAST(97, .5)], RIM_B = [[430.2, 558.9], EAST(-9.5, .5)], RIM_C = [[430.8, 560.1], EAST(-11, .5)];
const SHOPS = [[343.5, 583.3, 9.46], [375, 570.4, 9.42], [407, 557.5, 9.42], [428, 549, 9.42], [457, 537, 9.42], [475.5, 529.3, 9.42], EAST(6, -2.7, 9.6), EAST(16.8, -2.7, 9.6), EAST(33.4, -2.7, 9.55), EAST(51.3, -2.7, 10.4), EAST(72.7, -2.7, 11.35), EAST(96, -2.7, 12.5)];

export function harbour(s, under) { ceilings(s); shops(s); terraces(s, under); columns(s, under); patio(s); ends(s); }

// at both ends the side wall of the service level goes on to the wall of the quay beside it: through the opening one saw the open water behind
function ends(s) { for (const [a, b, top] of [[[350.33, 591.53], [351.5, 594.4], 9.2], [[443.29, 440.14], [444.3, 439.5], 12.28]]) s.panel(up(a, -2), up(b, -2), up(b, top), up(a, top), rough).panel(up(b, -2), up(a, -2), up(a, top), up(b, top), rough); }

function plate(s, rim, inner, z, thick, look) { s.face([...rim, ...inner].map((p) => up(p, z)), floor); s.face([...rim, ...inner].map((p) => up(p, z - thick)), look, false); }
// the metal edge of a terrace with a glass rail behind it
function lip(s, rim, z, low, { rail = true } = {}) {
  s.coping(rim.map((p) => up(p, z + .3)), 0, .22, metal, { solid: false, sink: z + .3 - low });
  if (!rail) return; const r = shift(rim, -.25);
  for (let i = 0; i < r.length - 1; i++) { const [a, b] = [r[i], r[i + 1]], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1.6)); s.panel(up(a, z + .3), up(b, z + .3), up(b, z + 1.1), up(a, z + 1.1), pane, s.glass); s.rod(up(a, z + 1.12), up(b, z + 1.12), .03, tube, 5); for (let k = 0; k <= n; k++) { const p = mix(a, b, k / n); s.rod(up(p, z), up(p, z + 1.1), .018, tube, 3); } s.rails.push(a[0], a[1], b[0], b[1], z + 1.1, z - .3); }
}

function ceilings(s) {
  // the lowest terrace: ground to walk on, open towards the west doors, and the dark slatted ceiling over the seawall
  const wall = [[428, 549], EAST(-4, -.3), EAST(0, -1.2)], north = [[347.6, 581.17], [407, 557.5], ...wall.slice(0, 2)], out = RIM_A.slice(0, 5);
  s.ground([up(out[0], A), up(out[1], A), up(north[0], A)], floor, { under: 1.1 }); s.run(north.map((p, i) => [up(p, A), up(out[i + 1], A)]), floor, { under: 1.1 });
  s.face([...out, EAST(97, .5), EAST(97, -9), EAST(8, -9), [474, 521], [428, 540], [407, 549], [343, 574]].map((p) => up(p, A - 1.1)), slats, false);
  s.tri([428, 549, A], EAST(-4, -.3, A), EAST(0, -1.2, A), floor, 1.1); s.railing([EAST(-7.5, .4, A), EAST(-4, -.3, A), EAST(-.2, -1.2, A)], 1.1, tube, 1.6);      // the terrace reaches the glass and ends at the corner
  s.face([EAST(-7.5, .4), EAST(97, .4), EAST(97, -9), EAST(8, -9), EAST(-4, -.3)].map((p) => up(p, A)), floor); lip(s, out, A, A - 1.15); lip(s, RIM_A.slice(4), A, A - 1.15, { rail: false });
  // small lights in two rows
  for (const [d, gap] of [[-2.2, 4.5], [-6, 4.5]]) for (const [x, y] of along(shift(RIM_A.slice(1), d), gap)) s.box(x, y, A - 1.13, .2, .2, .04, lamp);
}

// Shops along the seawall: tall panes in dark frames, a band of grey louvres above the doors, panes again up to the ceiling
function shops(s) {
  const top = A - 1.1, deep = shift(SHOPS, -5);
  for (let i = 0; i < SHOPS.length - 1; i++) {
    const [a, b] = [SHOPS[i], SHOPS[i + 1]], [c, d] = [deep[i], deep[i + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / 1.55)), ang = Math.atan2(b[1] - a[1], b[0] - a[0]), ux = (b[0] - a[0]) / L, uy = (b[1] - a[1]) / L, at = (t, z, o = 0) => { const p = mix(a, b, t); return [p[0] - uy * o, p[1] + ux * o, z === undefined ? p[2] : z]; }, mid = (t, h) => at(t)[2] + h, louv = 3.35;
    s.panel(a, b, up(b, top), up(a, top), pane, s.glass); s.panel(c, d, up(d, top), up(c, top), { c: INSIDE[i % 6], r: .8, glow: .10 }); s.face([a, b, d, c].map((p) => [p[0], p[1], p[2] + .02]), floor);
    for (let k = 0; k <= n; k++) s.rod(at(k / n), at(k / n, top), k % 3 ? .03 : .055, bars, 4);
    for (const h of [.12, 2.5, louv, louv + 1]) s.rod(at(0, a[2] + h, .02), at(1, b[2] + h, .02), .045, bars, 4);
    for (let k = 0; k < 5; k++) { const h = louv + .12 + k * .19; s.panel(at(0, a[2] + h, .04), at(1, b[2] + h, .04), at(1, b[2] + h + .13, .16), at(0, a[2] + h + .13, .16), louvre); }
    // what one sees behind the glass: partitions, counters, shelves and lights, each shop in its own colours
    const m = Math.max(1, Math.round(L / 9)); for (let k = 0; k < m; k++) { const t = (k + .5) / m, look = { c: INSIDE[(i * 2 + k) % 6], r: .8, glow: .16 }, z = mid(t, 0), w = L / m;
      const p = at(t, z, -4.6), q = at(t, z, -2.8), e = at(k / m, z, -2.6); s.box(p[0], p[1], z + 1.1, w * .7, .3, 1.9, look, ang); s.box(q[0], q[1], z, w * .42, .7, 1.05, { c: '#4a3a2e', r: .7 }, ang); if (k) s.box(e[0], e[1], z, .2, 4.6, top - z, { c: '#8f8c86', r: .85 }, ang);
      for (const o of [-1.5, -3.6]) for (const f of [-.3, 0, .3]) { const l = at(t + f / m, z, o); s.box(l[0], l[1], z + 3.3, .3, .3, .06, lamp, ang); }
      // the doors: a pair in a pale frame, with long handles
      const g = at(t, z, .06); s.box(g[0], g[1], z, 1.9, .1, .1, line, ang); s.box(g[0], g[1], z + 2.3, 1.9, .14, .12, line, ang); for (const f of [-.95, 0, .95]) s.box(g[0] + ux * f, g[1] + uy * f, z, .08, .14, 2.35, line, ang); for (const f of [-.12, .12]) s.rod([g[0] + ux * f - uy * .1, g[1] + uy * f + ux * .1, z + .8], [g[0] + ux * f - uy * .1, g[1] + uy * f + ux * .1, z + 1.5], .02, tube, 5);
      if (i > 5) for (const f of [-1.7, 1.7]) { const v = [g[0] + ux * f - uy * .5, g[1] + uy * f + ux * .5]; s.box(v[0], v[1], z, .55, .55, .6, black, ang); s.kit.ball(.42, { c: '#3f5f34', r: 1 }, v[0], z + .95, -v[1], 7); } }
  }
  // the seawall's paving runs on under the edge of the building up to the shops
  const land = [[478, 528.3, 9.42], [486, 525, 9.2], [484, 522.4, 9.6], [481.5, 519, 9.65], [476, 511.9, 9.6], [466, 498.7, 9.55], [455, 484.3, 10.4], [442, 467.2, 11.35], [428, 448.8, 12.5]], shop = [SHOPS[5], EAST(6, -2.7, 9.6), EAST(8, -2.7, 9.6), ...SHOPS.slice(7)];
  const inner = [...shop.slice(0, 3), shop[2].map((v, k) => v + (shop[3][k] - v) * .3), ...shop.slice(3, 8)]; s.run(land.map((p, i) => [p, inner[i]]), { c: '#6b6866', r: .92, finish: FINISH.pavers }); s.ground([EAST(96, -2.7, 12.5), land[8], EAST(108, .2, 12.9), EAST(108, -2.7, 12.9)], { c: '#6b6866', r: .92, finish: FINISH.pavers });
  s.solid(SHOPS, A - .2, false);
}

function terraces(s, under) {
  const wall = [[428, 549], EAST(0, -1.2)];
  // the second and third terrace at the north corner, with leaning glass between them
  plate(s, RIM_B, [EAST(0, -1.2), [428, 549]], B, 1, slats); s.face([EAST(-9.5, .5), EAST(12, .5), EAST(12, -1.2), EAST(0, -1.2)].map((p) => up(p, B)), floor); lip(s, [...RIM_B, EAST(0, .5)], B, B - 1.05);
  plate(s, RIM_C, [EAST(0, -1.2), [428, 549]], C, 1.1, slats); lip(s, RIM_C, C, C - 1.15); lip(s, [RIM_C[1], EAST(30, .5)], C, C - 1.15, { rail: false });
  const [a, b] = shift(RIM_B, -.6), [c, d] = shift(RIM_C, -.6); s.curtain(up(a, B), up(b, B), up(c, C - 1.1), up(d, C - 1.1), { bay: 1.6, row: 1.9, glass: pane, frame: bars, band: line }); s.curtain(up(b, B), EAST(0, -1.2, B), up(d, C - 1.1), EAST(0, -1.2, C - 1.1), { bay: 1.6, row: 1.9, glass: pane, frame: bars, band: line }); s.curtain([428, 549, B], up(a, B), [428, 549, C - 1.1], up(c, C - 1.1), { bay: 1.6, row: 1.9, glass: pane, frame: bars, band: line });
  for (const [p, q] of [[wall[0], wall[1]]]) s.rails.push(p[0], p[1], q[0], q[1], B, A - .5);
}

// Thick steel columns between the bike path and the walk. They lean out over the walk, through the terraces up to the roof.
function columns(s, under) {
  const foot = [[347.2, 588.6], [377.2, 576.3], [409.2, 563.3], [430.3, 554.8], EAST(-4.5, -.2)];
  for (const [x, y, , ux, uy] of along(foot.map((p) => [...p, 9.4]), 9, .35)) {
    const nx = -uy, ny = ux, at = (z) => [x + nx * (z - 9.4) * .256, y + ny * (z - 9.4) * .256, z]; let top = A - 1.1; for (let z = 24; z < 43; z += .5) { const [u, v] = at(z), r = under(u, v); if (r < 99 && z <= r) top = z; }
    s.rod(at(9.2), at(top), .5, column, 14); s.box(x, y, 9.38, 1.5, 1.5, .06, steel, Math.atan2(uy, ux)); s.solid([[x - .4, y - .4], [x + .4, y - .4], [x + .4, y + .4], [x - .4, y + .4]], 13, false);
  }
  // straight ones along the promenade on the east side
  for (let t = 3; t < 100; t += 9) { const [x, y] = EAST(t, -1.95), z = 9.4 + Math.max(0, t - 34) * .05; s.rod([x, y, z - .2], [x, y, Math.min(under(x, y), 43)], .42, column, 14); s.solid([[x - .4, y], [x + .4, y]], z + 3, false); }
}

// tables under umbrellas on the promenade, at the restaurant by the north corner
function patio(s) {
  for (let i = 0; i < 9; i++) for (const o of [.6, 3.4]) { const t = 9 + i * 3.3 + (o > 1 ? 1 : 0), [x, y] = EAST(t, o), z = 9.58, c = shade[(i + (o > 1 ? 1 : 0)) % 3], ring = Array.from({ length: 8 }, (_, k) => [x + Math.cos(k * .7854) * 1.35, y + Math.sin(k * .7854) * 1.35, z + 2.25]);
    s.rod([x, y, z], [x, y, z + 2.75], .03, steel, 5); ring.forEach((p, k) => s.raw([p, ring[(k + 1) % 8], [x, y, z + 2.8]].flatMap(([a, b, h]) => [a, h, -b]), c)); s.kit.cyl(.4, .4, .05, 10, { c: '#4a4c4d', r: .6 }, x, z + .73, -y); for (let k = 0; k < 3; k++) { const [u, v] = [x + Math.cos(k * 2.1 + i) * .85, y + Math.sin(k * 2.1 + i) * .85]; s.box(u, v, z, .42, .42, .45, black, k); s.box(u + Math.cos(k * 2.1 + i) * .2, v + Math.sin(k * 2.1 + i) * .2, z + .45, .06, .42, .42, black, k * 2.1 + i); } s.solid([[x - .4, y], [x + .4, y]], z + .8, false); }
}

// --- below the promenade ------------------------------------------------------------------------------------------------
// `rim`: the edge of the promenade from west to east and south, with its height; the water is on its left.
export function below(s, rim) {
  const n = rim.length, out = rim.map((_, i) => (i < 5 ? -1.9 : i === 5 ? -1.2 : 0)), L = (o) => shift(rim, out.map((d) => d + o)), at = (o, z) => L(o).map((p) => up(p, z)), FLOOR = 3.5;
  // the wall at the water: rough concrete with a ledge, below it dark timbers that keep boats off
  s.coping(at(-.8, 4.6), 0, .8, rough, { solid: false, sink: 2.6 }); s.coping(at(.05, 2.25), 0, .95, rough, { solid: false, sink: .7 });
  const e = 5, line_ = (o, z) => at(o, z).slice(e); s.coping(line_(1.2, 1.85), 0, 1.5, beam, { solid: false, sink: .38 }); s.coping(line_(1.2, 1.25), 0, 1.3, beam, { solid: false, sink: .34 }); s.coping(line_(1.85, .9), 0, .9, beam, { solid: false, sink: .4 }); s.coping(line_(.45, 1.6), 0, .2, { c: '#17191a', r: 1 }, { solid: false, sink: 3 });
  for (const [x, y, , ux, uy] of along(line_(1.9, 0), 3.1)) s.rod([x, y, -3], [x, y, 1.9], .17, beam, 6);
  // stones at its foot on the north side, and round the corner
  const a = at(.45, 2), b = at(1.7, .9).map((p, i) => up(p, .9 + .25 * Math.sin(i * 5))), c = at(4.2, -1.2); for (let i = 0; i < e; i++) { s.panel(a[i], b[i], b[i + 1], a[i + 1], stones); s.panel(b[i], c[i], c[i + 1], b[i + 1], stones); }
  shoreRocks(s, along(at(1.9, 0).slice(0, e + 2), .8).map(([x, y, , ux, uy]) => { const k = Math.abs(Math.sin(x * 12.9 + y * 78.2) * 43758.5) % 1, o = (k * 7 % 1 - .5) * 2.4; return [x - uy * o, y + ux * o, .75 - o * .55, .5 + k * .9]; }));
  // the service level: floor, wall at the back with doors, vents and lamps
  const f0 = at(-1.2, FLOOR), f1 = at(-11.5, FLOOR); for (let i = 0; i < n - 1; i++) { s.face([f0[i], f0[i + 1], f1[i + 1], f1[i]], bay); const h = (j) => rim[j][2] - 1.1; s.panel(f1[i], f1[i + 1], up(f1[i + 1], h(i + 1)), up(f1[i], h(i)), back); }
  along(f1, 7.5).forEach(([x, y, z, ux, uy], i) => { const q = Math.atan2(uy, ux), p = [x - uy * .12, y + ux * .12], put = (d, h, l, k, look, o = 0) => s.box(p[0] + ux * d - uy * o, p[1] + uy * d + ux * o, z + h, l, .12, k, look, q);
    if (i % 3 === 0) put(0, 0, 3.4, 3.2, { c: '#8f9496', r: .6, finish: FINISH.ribs }); else if (i % 3 === 1) { put(-1.5, 0, 1, 2.1, { c: '#6f7577', r: .6 }); put(1, 1.6, 1.8, .9, louvre); } else put(0, 0, 1.1, 2.1, { c: '#b9bcb8', r: .6 }); put(2.8, 2.7, .5, .22, lamp, .1); });
  for (const i of [0, n - 1]) { const p = L(-1.2)[i], q = L(-11.5)[i], h = rim[i][2] - 1.05; s.panel(up(p, FLOOR), up(q, FLOOR), up(q, h), up(p, h), back); }
  // pale columns on the wall, each with a wider foot, darker ones further in, and a beam over each pair
  for (const [x, y, z, ux, uy] of along(L(-.8), 9)) { const q = Math.atan2(uy, ux), h = z - 1.1; s.box(x, y, 4.5, 1.25, .95, .85, edge, q); s.box(x, y, 5.3, .8, .7, h - 5.3, edge, q); const p = [x + uy * 6.6, y - ux * 6.6]; s.rod([...p, FLOOR], [...p, h], .4, { c: '#8f8d86', r: .85 }, 10); s.box(x + uy * 5, y - ux * 5, h - .55, .7, 11, .55, girder, q); s.box(p[0] - uy * 2.2, p[1] + ux * 2.2, h - .12, 1.3, .16, .1, lamp, q); }
  // a rounded concrete edge along the promenade, and towards Burrard Street a lower ceiling: grey panels, then dark glass
  for (let i = 0; i < n - 1; i++) s.rod(up(rim[i], rim[i][2] - .55), up(rim[i + 1], rim[i + 1][2] - .55), .5, edge, 8);
  const k = shift(rim, -.7); s.panel(up(k[n - 3], 8.6), up(k[n - 2], 8.6), up(k[n - 2], rim[n - 2][2] - 1), up(k[n - 3], rim[n - 3][2] - 1), { c: '#a7a9a7', r: .7, finish: FINISH.panels }); s.panel(up(k[n - 2], 8.6), up(k[n - 1], 8.6), up(k[n - 1], rim[n - 1][2] - 1), up(k[n - 2], rim[n - 2][2] - 1), { c: '#39474b', r: .1, m: .3 }); s.coping([k[n - 3], k[n - 2], k[n - 1]].map((p) => up(p, 8.2)), .42, .5, line, { solid: false, sink: 0 });
  for (const [x, y] of along([k[n - 2], k[n - 1]].map((p) => [...p.slice(0, 2), 0]), 1.6)) s.rod([x, y, 8.6], [x, y, 10.4], .05, line, 4);
}

// --- on the walk --------------------------------------------------------------------------------------------------------
// The low concrete wall between the bike path and the walk under the ceiling, in pieces that end in square blocks, with black
// bollards in the gaps; panels on the railing that explain the view. `at(i, t, u)`: a point on the walk, see WALK beside this file.
export function kerbs(s, at) {
  for (const [i, from, to] of [[19, .1, .42], [19, .62, .95], [20, .25, .62], [20, .8, .98], [21, .15, .85], [22, .12, .45], [22, .6, .9]]) {
    const a = at(i, from, .475).p, b = at(i, to, .475).p, q = Math.atan2(b[1] - a[1], b[0] - a[0]); s.coping([a, b], .46, .5, edge, { sink: .1 }); for (const p of [a, b]) { s.box(p[0], p[1], p[2], .6, .6, 1, edge, q); s.solid([[p[0] - .3, p[1]], [p[0] + .3, p[1]]], p[2] + 1, false); }
  }
  for (const [i, t, u] of [[19, .52, .52], [20, .7, .52], [22, .52, .52], [28, .2, .47]]) { const a = at(i, t - .06, u).p, b = at(i, t + .06, u).p; bollards(s, [a, b], 1.5); }
  for (const [i, t] of [[5, .4], [12, .5], [20, .5], [26, .5], [27, .5]]) { const { p, a } = at(i, t, .02), c = Math.cos(a), n = Math.sin(a), f = (x, y, z) => [p[0] + c * x + n * y, p[1] + n * x - c * y, p[2] + z]; s.panel(f(-.55, .12, .85), f(.55, .12, .85), f(.55, -.38, 1.16), f(-.55, -.38, 1.16), { c: '#35464e', r: .4 }); s.panel(f(-.47, .1, .875), f(.47, .1, .875), f(.47, -.34, 1.145), f(-.47, -.34, 1.145), { c: '#7f9097', r: .5 }); for (const x of [-.4, .4]) s.rod(f(x, .05, 0), f(x, -.1, .97), .025, post, 4); }
}
