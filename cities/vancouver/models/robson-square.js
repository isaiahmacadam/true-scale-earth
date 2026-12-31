// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Robson Square: the garden that climbs three blocks from the Art Gallery to the Law Courts (Arthur Erickson with the landscape
// architect Cornelia Hahn Oberlander, 1979). A sunken plaza on both sides of Robson Street with two glass domes over the skating
// rink, a grass mound, steps with ramps cut through them, pools that spill from terrace to terrace, and planted decks.
// Measured in the 2016 federal laser scan to about 10 cm: the plaza floor (25.45 m above sea level, five metres below the street),
// the mound (37 m), the terraces (34.0 and 38.0 m), the upper garden (42.5 m), all pools, beds and the taller trees.
// Outlines of the block: OpenStreetMap. Materials and planting: The Cultural Landscape Foundation (concrete, pink granite paving,
// pines, magnolias and maples in boxes). Estimated: the glass fronts below street level, windows under the terraces, the
// lines of the ramps. The sculptures on the square are artworks and are left out. 3D made with: Claude Opus 5.6
import { IcosahedronGeometry } from 'three';
import { FINISH } from '../../../src/world/site.js';
import { Kit } from '../../../src/world/kit.js';
import { Front, frame, pick, rnd } from '../../../src/world/front.js';
import { shrubBody } from '../../../src/world/vines.js';

const concrete = { c: '#a4967f', r: .9, finish: FINISH.concrete }, cap = { c: '#b0a28b', r: .88 }, paving = { c: '#a8968a', r: .88, finish: FINISH.slabs }, stair = { c: '#ab9d87', r: .9 }, ramp = { c: '#b9ab94', r: .88 }, floor = { c: '#9b9186', r: .8, finish: FINISH.slabs }, soil = { c: '#54663a', r: 1, finish: FINISH.meadow }, grass = { c: '#5d7a35', r: 1, finish: FINISH.meadow };
const water = { water: true, c: '#2f4a4c', r: .03, m: .55 }, falls = ['#8fa5a8', '#a7babc', '#c3d0d0', '#7c9396'].map((c) => ({ c, r: .12, m: .15 })), steel = { c: '#d9dbd8', r: .45, m: .3 }, bar = { c: '#3a3632', r: .5, m: .4 }, lamp = { c: '#ffe2b0', r: .5, glow: .5 }, dome = { c: '#8fa39d', r: .05 };
const panes = [{ c: '#332c22', r: .08, m: .5, glow: 1.7 }, { c: '#23292b', r: .06, m: .5 }, { c: '#2b3335', r: .06, m: .5 }], rink = [{ c: '#3d3529', r: .08, m: .4, glow: 1.7 }, { c: '#3a3d3c', r: .08, m: .4 }];

// plan: u runs south-east towards Howe Street, v north-east towards the Art Gallery, from the middle of its dome
const C = [43, -186.2], K = Math.SQRT1_2; export const pt = (u, v, z) => { const p = [C[0] + (u + v) * K, C[1] + (v - u) * K]; if (z !== undefined) p.push(z); return p; };
const rect = (u0, v0, u1, v1, z) => [pt(u0, v0, z), pt(u1, v0, z), pt(u1, v1, z), pt(u0, v1, z)], line = (a, b) => frame(pt(...a), pt(...b));
const PIT = 25.45, DECK = 34, HIGH = 38, TOP = 42.5;

export const at = { x: -88, y: -317, radius: 120 };

export function build(s) { const F = new Front(s).glass(dome), g = garden(s, F); pit(s, F, g); mound(s, g); street(s, F, g); terraces(s, F, g); upper(s, F, g); s.ledges(concrete); g.done(); F.done(); }

const TONES = ['#34452a', '#3c5030', '#2f3f27', '#435531', '#485532'];
// What all parts share: level pieces of ground, planted beds with a raised edge, pools, trees and shrubs
export function garden(s, F) {
  const shrubs = [], o = {
    flat(u0, v0, u1, v1, z, st = paving, q) { s.ground(rect(u0, v0, u1, v1, z ?? null), st, q); return o; },
    steps(a, b, c, d, st = stair, rise = .165, q) { s.steps(pt(...a), pt(...b), pt(...c), pt(...d), st, { rise, ...q }); return o; },
    edge(u0, v0, u1, v1, z, h = .4, w = .3) { F.cornice(rect(u0, v0, u1, v1).map((p) => p), [[0, z - .3], [0, z + h], [-w, z + h], [-w, z - .1]], cap); s.solid([...rect(u0, v0, u1, v1), pt(u0, v0)], z + h, false); return o; },
    bed(u0, v0, u1, v1, z, { h = .35, n = 1, size = 1, under } = {}) { o.flat(u0, v0, u1, v1, z, soil, under === undefined ? undefined : { under }); o.edge(u0, v0, u1, v1, z, h); const m = Math.round((u1 - u0) * (v1 - v0) / 3 * n); for (let i = 0; i < m; i++) o.shrub(u0 + .7 + rnd(u0, v0, i, 1) * (u1 - u0 - 1.4), v0 + .7 + rnd(u0, v0, i, 2) * (v1 - v0 - 1.4), z, (.5 + rnd(u0, v0, i, 3) * .6) * size); return o; },
    shrub(u, v, z, r) { const [x, y] = pt(u, v); shrubs.push({ x, y, z: z + r * .3, r, low: z, a: u * 3, s: r * .72, tone: TONES[Math.floor(rnd(Math.round(u * 9), Math.round(v * 9)) * 5)] }); return o; },
    pool(u0, v0, u1, v1, z) { o.flat(u0, v0, u1, v1, z, water); o.edge(u0, v0, u1, v1, z, .22, .45); return o; },
    trees(list) { for (const [u, v, h, r, k, z] of list) s.tree(...pt(u, v), h, r ?? h * .33, k ?? 0, z); return o; },      // z: the soil of a planter that isn't ground
    // a slim railing along an open edge, through points in plan
    rail(z, ...line) { s.railing(line.map(([u, v, h]) => pt(u, v, h ?? z)), 1.05, bar, 2.2); return o; },
    // a sheet of water running down a wall, from u0 to u1 in front of the wall at v
    fall(u0, u1, v, z0, z1) { const f = line([u1, v], [u0, v]); const n = Math.round(f.l / .3); for (let i = 0; i < n; i++) F.rect(f, i / n * f.l, z0, (i + 1) / n * f.l, z1, .1 + rnd(i, z0) * .08, falls[Math.floor(rnd(i, u0, z1) * 4)]); F.rect(f, 0, z1, f.l, z1 + .05, .2, water); return o; },
    // glass between concrete bands on a wall from a to b
    windows(a, b, z0, z1, { list = panes, lit = .35, bay = 2.4, d = .08, id = 0 } = {}) { F.glazing(line(a, b), .4, line(a, b).l - .4, z0, z1, { bay, floor: z1 - z0, list, lit, id, line: bar, w: .05, d }); return o; },
    done() { const k = new Kit(); k.add(shrubBody(.85), { c: '#fff', r: 1, paint: 1 }); if (shrubs.length) s.instances(k.build(), shrubs).simpler(new Kit().add(new IcosahedronGeometry(1.08, 0).scale(1, .85, 1), { c: '#fff', r: 1, paint: 1 }).build(), [at.x, at.y]); for (const q of shrubs) s.shrub(q.x, q.y, q.low - .06, q.r * 1.1, q.r * 1.15);
    },
  }; return o;
}

// The two halves of the sunken plaza, with the covered rink between them below Robson Street
function pit(s, F, g) {
  g.flat(5, -76, 31, -56, PIT, floor).flat(10.4, -84, 26.6, -76, PIT, floor); g.flat(5, -129.5, 31, -109, PIT, floor).flat(10.4, -109, 26.6, -102, PIT, floor).flat(5, -133, 10, -129.5, PIT, floor).flat(27, -133, 31, -129.5, PIT, floor);
  // level paving around the openings, out to where the mapped street takes over
  for (const [a, b, e] of [[-47, -80.5, -87], [-145, -104.5, -98]]) {
    const L = 30.7, q = (p, st = paving) => s.ground(p.map(([u, v, z]) => pt(u, v, z ?? null)), st); q([[-2.5, a], [5, a], [5, a, L], [5, b, L], [-2.5, b]].filter((_, i) => i !== 1)); q([[31, b, L], [31, a, L], [33, a, L], [33, b, L]]); q([[33, b, L], [33, a, L], [39.5, a], [39.5, b]]);
    q([[-2.5, b], [5, b, L], [10.4, b, L], [10.4, e], [-2.5, e]]); q([[26.6, b, L], [31, b, L], [33, b, L], [39.5, b], [39.5, e], [26.6, e]]); const c = e < -90 ? -102 : -84; q([[10.4, c, L], [26.6, c, L], [26.6, e], [10.4, e]]);
  }
  // broad steps to sit on, with a narrow flight in the middle
  g.steps([12, -56, PIT], [25, -56, PIT], [12, -46.6], [25, -46.6], stair, .42); g.steps([10, -129.5, PIT], [27, -129.5, PIT], [10, -145], [27, -145], stair, .42);
  for (const [v0, v1, z] of [[-56, -46.6, PIT], [-129.5, -145, PIT]]) for (let i = 0; i < 22; i++) { const t = i / 22, zz = z + (29.75 - z) * t, a = pt(17.6, v0 + (v1 - v0) * t), b = pt(20.4, v0 + (v1 - v0) * (t + 1 / 22)); F.prism([[17.4, t], [19.4, t], [19.4, t + 1 / 22], [17.4, t + 1 / 22]].map(([u, q]) => pt(u, v0 + (v1 - v0) * q)), zz - .3, zz + .2, ramp); }
  g.bed(5, -56, 12, -47, 30.6).bed(25, -56, 32, -47, 30.6).bed(5, -145, 10, -133, 30.5).bed(27, -145, 32.4, -133, 30.5); g.bed(5, -80.5, 10.4, -76, 29.85).bed(26.6, -80.5, 31, -76, 29.85).bed(5, -109, 10.4, -104.8, 29.85).bed(26.6, -109, 31, -104.8, 29.85);
  g.trees([[8, -51, 5, 2.4], [28.5, -51, 6, 2.6], [7.5, -139, 4.5, 2], [30, -139, 4.5, 2], [7.5, -136, 3.6, 1.6], [29.5, -142.5, 3.5, 1.6]]);
  // fronts below the street: glass between columns, a lit rink behind the domes
  for (const [a, b, id] of [[[5, -76], [5, -56], 1], [[31, -56], [31, -76], 2], [[5, -133], [5, -109], 3], [[31, -109], [31, -133], 4]]) { g.windows(a, b, PIT + .15, 28.9, { list: panes, lit: .6, id }); const f = line(a, b); F.block(f, 0, 29, f.l, 30.3, 0, 1.6, concrete); for (let u = 1; u < f.l; u += 6) { const p = f(u, 0, 1.2); s.kit.cyl(.32, .32, 3.6, 12, cap, p[0], PIT + 1.8, -p[1]); } }
  for (const [a, b, id] of [[[10.4, -84], [26.6, -84], 5], [[26.6, -102], [10.4, -102], 6]]) { g.windows(b, a, PIT + .1, 29.4, { list: rink, lit: .9, id, bay: 2 }); }
  // street edge: a low concrete wall around each opening
  for (const l of [[[4.4, -47], [4.4, -80.8], [10.2, -80.8]], [[26.8, -80.8], [31.6, -80.8], [31.6, -56]], [[10.2, -104.4], [4.4, -104.4], [4.4, -145]], [[31.6, -133], [31.6, -104.4], [26.8, -104.4]]]) { const p = l.map((q) => pt(...q, 30.7)); s.coping(p, .75, .5, concrete); s.railing(p.map((q) => [q[0], q[1], 31.45]), .45, bar, 2.6); }
  for (const v of [-101.8, -84.2]) s.coping([[10.2, v < -90 ? -104.4 : -80.8], [10.2, v], [26.8, v], [26.8, v < -90 ? -104.4 : -80.8]].map((q) => pt(...q, 30.7)), .75, .5, concrete);
  for (const u of [10.2, 26.8]) g.rail(0, [u, -129.6, PIT + .1], [u, -133, PIT + 1]).rail(0, [u, -56, PIT + .1], [u, -52.6, PIT + 1.6]); g.rail(30.7, [31.3, -144.8], [33.4, -144.8]);
  skating(s, F, 18.5, -76); skating(s, F, 18.5, -110);
  // the two glass stair houses on the Howe Street side
  for (const v of [-79.2, -105.2]) { const r = rect(33, v - 2, 37, v + 2), z = 30.6; for (const f of r.map((p, i) => frame(p, r[(i + 1) % 4]))) F.glazing(f, 0, f.l, z, z + 2.7, { bay: 1.35, floor: 2.7, list: panes, lit: .9, line: steel, w: .05, id: v | 0 }); F.prism(rect(32.7, v - 2.3, 37.3, v + 2.3), z + 2.7, z + 3, steel, steel, true); s.solid(r, z + 3); }
  // rows of trees along Howe Street
  g.bed(33, -75, 37, -56, 30.95, { n: .6 }).bed(33, -133, 37, -109.5, 30.75, { n: .6 });
}

// A shallow glass dome on a concrete ring: ribs and two hoops of white steel, open to walk below
function skating(s, F, cu, cv) {
  const N = 24, R = 7.1, on = (r, a, z) => pt(cu + Math.cos(a) * r, cv + Math.sin(a) * r, z), a = (i) => i / N * Math.PI * 2, ring = (r) => Array.from({ length: N }, (_, i) => on(r, a(i))), H = (r) => 30.55 + 1.75 * (1 - (r / R) ** 2);
  F.cornice(ring(8), [[-1, 29.75], [0, 29.75], [0, 31.25], [-.5, 31.25], [-.5, 30.5], [-1, 30.5], [-1, 29.75]], concrete);
  for (let i = 0; i < N; i++) { const p = [R, R * .66, R * .33, .3]; for (let k = 0; k < 3; k++) F.quad(on(p[k], a(i), H(p[k])), on(p[k], a(i + 1), H(p[k])), on(p[k + 1], a(i + 1), H(p[k + 1])), on(p[k + 1], a(i), H(p[k + 1])), dome); for (let k = 0; k < 3; k++) { if (k < 2 || i % 2 === 0) s.rod(on(p[k], a(i), H(p[k]) - .06), on(p[k + 1], a(i), H(p[k + 1]) - .06), .055, steel, 4); s.rod(on(p[k], a(i), H(p[k]) - .06), on(p[k], a(i + 1), H(p[k]) - .06), .05, steel, 4); } }
  for (let i = 0; i < 8; i++) { const p = on(7.4, a(i * 3)), t = s.terrain.ground(...p); s.kit.cyl(.3, .3, 4, 12, cap, p[0], PIT + 2, -p[1]); const q = on(7, a(i * 3 + 1.5)); s.kit.cyl(.14, .14, .06, 8, lamp, q[0], 29.73, -q[1]); }
  const o = ring(8).filter((_, i) => i % 2 === 0); o.forEach((p, i) => { const q = o[(i + 1) % o.length]; s.rails.push(p[0], p[1], q[0], q[1], 31.3, 29.35); }); s.roofs.push(31.6, 1, o.length, ...o.flat(), 0);
}

// The grass mound beside the sunken plaza, held by low curved walls
function mound(s, g) {
  const N = 48, c = [-18, -117], rings = [[15.6, null], [15.5, 31.55], [15.1, 31.55], [12.9, 32.6], [12.8, 33.15], [12.4, 33.15], [9.6, 34.9], [6, 36.3], [2.5, 37], [.05, 37.1]];
  const spot = (a, r) => { const w = r > 3 ? 1 + .04 * Math.sin(a * 3 + 1) : 1; return [c[0] + Math.cos(a) * r * w, c[1] + Math.sin(a) * r * w]; }, below = ([u, v]) => u < -20.5 && v < -128.5;
  // its outer edge follows the land, but where it runs in under the terrace it stays below that floor: it stood out of it by up to 45 cm. One more cut right where it comes out
  let a0 = Math.PI * 1.3, a1 = Math.PI * 1.5; while (a1 - a0 > 1e-5) { const a = (a0 + a1) / 2; if (below(spot(a, 15.6))) a0 = a; else a1 = a; }
  const turns = [...Array.from({ length: N + 1 }, (_, i) => i / N * Math.PI * 2), a0, a1].sort((a, b) => a - b);
  s.run(turns.map((a) => rings.map(([r, z]) => { const q = spot(a, r); return pt(...q, z ?? (below(q) ? Math.min(DECK - .03, s.height(pt(...q))) : null)); })), [cap, cap, grass, cap, cap, grass, grass, grass, grass], { step: 9 });
}

// Around the street-level court south of the sunken plaza: the stepped slope with its ramps, and the lowest pool
function street(s, F, g) {
  g.steps([-7, -148.6], [11, -148.6], [-7, -163.5, DECK], [11, -163.5, DECK]);
  // the ramps cut across the steps in a zigzag
  const zig = [[-6.2, -148.8], [9.6, -152.4], [-5.6, -156], [9.8, -159.6], [-4, -163.3]].map((p) => pt(...p)); s.overlay(zig, 1.5, ramp, .13); for (let i = 0; i < 4; i++) { const [a, b] = [zig[i], zig[i + 1]].map((p, k) => { const q = k ? zig[i] : zig[i + 1], l = Math.hypot(q[0] - p[0], q[1] - p[1]), t = 2.4 / l; return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]; }), z = (p) => s.land.at(...p) + .95; s.rod([...a, z(a)], [...b, z(b)], .03, bar, 5); for (let k = 0; k <= 6; k++) { const p = [a[0] + (b[0] - a[0]) * k / 6, a[1] + (b[1] - a[1]) * k / 6]; s.rod([...p, z(p) - .95], [...p, z(p)], .022, bar, 4); } }
  g.bed(-12.5, -163.5, -7, -151.5, 34.3).bed(11, -163.5, 16, -151.5, 34.3); g.trees([[-9.8, -154, 5.6, 2.6], [-9.6, -159.5, 5, 2.3], [13.4, -154.5, 5, 2.5], [13.2, -160, 5.5, 2.6]]);
  g.pool(16, -161, 30, -149.2, 29.8); g.bed(16, -166, 31, -161, 33.8, { n: 1.4 }); g.fall(17, 29.5, -161 + .02, 29.85, 34); g.windows([31, -166.1], [31, -161], 30.3, 33, { id: 8 });
}

// The terraces at 34 and 38 metres, their steps, beds, pools and the wall of water between them
function terraces(s, F, g) {
  g.flat(-34, -168.5, -20.5, -128.5, DECK).flat(-20.5, -168.5, -12.5, -155, DECK).flat(-12.5, -168.5, 16, -163.5, DECK).flat(16, -168.5, 31, -166, DECK); g.bed(-20.5, -142, -12.5, -133.5, 34.7).bed(-20.5, -155, -19, -142, 34.7, { size: .6 }).bed(-14, -155, -12.5, -142, 34.7, { size: .6 }).bed(-36, -168.5, -34, -131, 34.4, { size: .7 });
  g.windows([-12.5, -155], [-12.5, -133.5], 30.2, 33.6, { id: 9 }).windows([-20.5, -142], [-20.5, -155], 30.2, 33.6, { id: 10 }).windows([-36, -133], [-36, -168], 31.2, 33.4, { id: 11 });
  // the lowest of the three upper pools, the steps beside it, and the next pool above
  g.pool(-6, -179.6, 13, -168.5, 33.85); g.fall(-5.4, 8, -180 + .3, 33.9, HIGH); g.flat(-6, -180, 13, -179.6, DECK); g.flat(-7, -180, -6, -168.5, DECK); g.flat(13, -180, 14.5, -168.5, DECK); g.pool(-6, -197, 8, -180, 37.95);
  g.steps([-23, -168.5, DECK], [-12, -168.5, DECK], [-23, -180, HIGH], [-12, -180, HIGH]); s.overlay([[-22, -168.8], [-13, -172], [-22, -175.4], [-13.2, -179.6]].map((p) => pt(...p)), 1.4, ramp, .13); g.bed(-34, -180, -23, -168.5, 37.4).bed(-12, -184, -7, -168.5, 38.1);
  g.flat(-34, -192, -12, -180, HIGH).flat(-12, -192, -6, -184, HIGH).flat(-12, -197, -6, -192, HIGH).flat(-23, -238, -18, -192, HIGH).flat(-34, -238, -23, -225, HIGH).flat(-18, -238, -11.5, -223, HIGH); g.bed(-34, -225, -23, -192, 38.6).bed(-18, -223, -11.5, -197, 38.9).flat(-18, -197, -12, -192, HIGH).bed(-36.4, -238, -34, -168.5, 34.3, { size: .7 });
  g.windows([-36.4, -170], [-36.4, -237], 31, 33.4, { id: 12 });
  // the long terrace on the Howe Street side
  g.flat(14.5, -238, 28, -168.5, DECK).flat(8, -180, 14.5, -178, DECK, soil); g.bed(28, -238, 31.4, -168.5, 34.5, { n: 1.3 }).bed(31.4, -238, 33.4, -161, 33.2, { size: .7 }); g.bed(8, -197.5, 14.5, -180, 38.2); for (const [u, v] of [[20, -177], [20.5, -201], [20, -221]]) g.bed(u - 2, v - 2, u + 2, v + 2, 34.55, { h: .2 });
  g.windows([33.4, -237], [33.4, -162], 30, 32.6, { id: 13 });
  g.trees([[-28, -173, 5.5, 2.7], [-31, -178, 4, 2], [-9.5, -171, 5, 2.3], [-9.4, -178.5, 5.5, 2.5], [11, -184, 4.5, 2.1], [11.4, -190.5, 4.8, 2.2], [-28, -196, 8.5, 3.6], [-27, -203, 8, 3.5], [-28.5, -210, 9, 3.6], [-28, -217, 7, 3.1], [-14.6, -200, 5, 2.4], [-14.8, -207, 7.5, 3], [-14.5, -213.5, 7.5, 3], [-14.7, -219.5, 7, 2.9], [20, -177, 3.6, 1.8], [20.5, -201, 4.4, 2.1], [20, -221, 4, 2], [29.7, -174, 4, 1.8], [29.7, -190, 3.6, 1.7], [29.7, -207, 4, 1.8], [29.7, -226, 4.2, 1.9]]);
  // every open end of the terraces has a railing
  g.rail(DECK, [-33.8, -168.3], [-33.8, -128.8], [-20.7, -128.8], [-20.7, -133.4]).rail(DECK, [-18.9, -155.2], [-14.1, -155.2]).rail(DECK, [14.6, -237.8], [28, -237.8]).rail(HIGH, [-33.8, -180.2], [-33.8, -191.8]).rail(HIGH, [-33.8, -225.2], [-33.8, -237.8], [-22.7, -237.8]).rail(HIGH, [-17.9, -237.8], [-11.6, -237.8]); g.flat(-7, -184, -6, -180, HIGH).rail(HIGH, [-6.9, -180.15], [7.9, -180.15]); for (const [u, v, a] of [[-27, -140, 0], [-27, -150, 0], [-5, -166, 1], [6, -166, 1], [22, -186, 0], [22, -211, 0], [-20.5, -186, 1]]) bench(s, F, u, v, a);
}
export function bench(s, F, u, v, a) { const z = s.land.at(...pt(u, v)), [l, w] = a ? [1.6, .3] : [.3, 1.6]; F.prism(rect(u - l, v - w, u + l, v + w), z + .3, z + .45, { c: '#8a6d4c', r: .8 }, undefined, true); for (const e of [-1, 1]) F.prism(rect(u + (a ? e * 1.1 : 0) - .2, v + (a ? 0 : e * 1.1) - .2, u + (a ? e * 1.1 : 0) + .2, v + (a ? 0 : e * 1.1) + .2), z, z + .3, cap); s.solid(rect(u - l, v - w, u + l, v + w), z + .45); }

// The upper garden: a long pool on the roof, clipped hedges on both sides, water running down its front
function upper(s, F, g) {
  g.pool(-6.2, -238, 7.4, -199.2, 42.4); g.flat(-11.5, -199.2, 13, -197.5, TOP, cap); g.flat(-8.4, -238, -6.2, -199.2, TOP).flat(7.4, -238, 9.4, -199.2, TOP); g.bed(-11.5, -238, -8.4, -199.2, 42.6, { n: 1.5 }).bed(9.4, -238, 13, -199.2, 42.5, { n: 1.4 }); g.bed(13, -238, 14.5, -197.5, 37.3, { size: .8 });
  g.rail(TOP, [-11.3, -197.7], [12.8, -197.7]); g.fall(-5.6, 7, -197.5 + .01, 38, TOP); F.block(line([13, -197.5], [-11.5, -197.5]), 0, 41.6, 24.5, TOP + .4, 0, .12, cap);
  g.windows([-11.5, -199], [-11.5, -238], 39.2, 41.4, { id: 14, lit: .5 }).windows([14.5, -238], [14.5, -198], 34.4, 36.7, { id: 15, lit: .5 }).windows([13, -238], [13, -198], 38.6, 41.3, { id: 16, lit: .5 });
}
