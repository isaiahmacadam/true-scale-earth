// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The fourth tower of the Bentall Centre (1981) and the sunken plaza in front of it at 1055 Dunsmuir Street, called the Bear Pit:
// black steps lead from the street to a dark floor four metres below, with shops around it and a net of lights above.
// Measured in the 2016 federal laser scan: outline and roof of the tower (159.5 m, a low pyramid to 164.3 m), floor of the plaza (21 m),
// its edges, the raised beds, the terrace and the steps to Dunsmuir Street. From westcoastmodern.org/place/bentall-centre-plaza (read
// 2026-12-23): Don Vaughan, 1981, black onyx paving, benches and beds of white concrete; the waterfall was covered with a cascade of
// cedar in 2021 (Hapa Collaborative) under a canopy of lights (Tangible Interaction). From dailyhive.com, Bentall Centre bear pit (read
// 2026-12-23): 55 strings of lights, five umbrellas like flowers. Photos on Wikimedia Commons, looked at 2026-12-24:
// "Bentall Centre Sunken Plaza 2018.jpg", Wpcpey (steps, landing, dark walls, white beds, where the water ran, three flags), and "Bentall
// Centre 2018.jpg", Wpcpey (tower and its crown). The steps' edges and landing agree with the scan.
// Guessed: tiers and width of the cedar, fronts and names of the shops, height of the lights, umbrellas. 3D made with: Claude Opus 5.6
import { raise } from '../../../src/world/flags.js';
import { FINISH } from '../../../src/world/site.js';
import { Front, frame, near, rnd, walls } from '../../../src/world/front.js';
import { row } from '../../../src/world/groundfloor.js';
import { Show } from '../../../src/world/show.js';
import { darkTower } from './white-columns.js';

const white = { c: '#dedbd3', r: .75 }, onyx = { c: '#323437', r: .5, finish: FINISH.slabs }, plinth = { c: '#1f2021', r: .8 }, cedar = { c: '#a9764a', r: .75, finish: FINISH.boards }, riser = { c: '#8a5d39', r: .8 }, soil = { c: '#4a3b2c', r: 1 }, stair = { c: '#34363a', r: .6 }, stone = { c: '#4b4c50', r: .42, finish: FINISH.slabs }, rail = { c: '#a9acad', r: .35, m: .6 }, dark = { c: '#2a2c2e', r: .5, m: .5 }, wire = { c: '#8f9294', r: .6 }, bar = { c: '#5b574f', r: .4, m: .5 }, petal = ['#e58aa5', '#f0b45e', '#7fb7c9', '#c79bd6', '#9cc27a'].map((c) => ({ c, r: .6, glow: .22 }));

const bloom = [[.42, .03, .04], [.5, .09, .12], [.15, .18, .15], [.16, .03, .06]];      // red begonias, silver leaves, dark grass; the rest is green

// s runs along the tower to the north-east, t to the north-west, from the corner of the tower at the plaza
const O = [-21.2, 181], A = 45.2 * Math.PI / 180, [CO, SI] = [Math.cos(A), Math.sin(A)], pt = (s, t, z) => { const p = [O[0] + s * CO - t * SI, O[1] + s * SI + t * CO]; if (z !== undefined) p.push(z); return p; }, box = (s0, t0, s1, t1) => [pt(s0, t0), pt(s1, t0), pt(s1, t1), pt(s0, t1)], wall = (a, b) => frame(pt(...a), pt(...b));
const RISE = .165, FL = 21.02, HEAD = 24.9, EDGE = 26.4;
export const at = { x: 0, y: 190, radius: 60 };

export function build(s) {
  const F = new Front(s), lines = []; tower(s, F, lines); pit(s, F); beds(s, F); lights(s); F.done();
  near(s, pt(22, -1), 300, (d) => { const E = new Front(d); for (const [w, z0, z1, n, m, a, b, o] of lines) { for (let i = 1; i < n; i++) { const u = a + (b - a) * i / n; E.bar(w, u - .04, z0, u + .04, z1, o - .01, o + .09, bar); } for (let k = 1; k < m; k++) { const z = z0 + (z1 - z0) * k / m; E.bar(w, a, z - .04, b, z + .04, o - .01, o + .07, bar); } } E.done(); });
}

function tower(s, F, lines) {
  const plan = box(.3, -1.9, 43.8, 41.3), LOW = 30.4, foot = Math.min(...plan.map((p) => s.height(p))) - .8; darkTower(s, F, lines, plan, { LOW, HEAD: 154.2, TOP: 159.5, floors: 32, id: 500, up: box(13, 10.5, 31.5, 28.5).map((p) => [...p, 164.3]) });
  walls(plan).forEach((w, k) => { if (k === 0) row(F, s, w, LOW, ['Paperclip Museum Shop', '', 'Second Monitor'], { wall: white, ends: 1.4, high: 4 }); else if (k === 3) row(F, s, w, LOW, ['Lost Lanyards', '', 'Lunch at Ten'], { wall: white, ends: 1.4, high: 4 }); else F.rect(w, 0, foot, w.l, LOW, 0, white); });
}

function pit(s, F) {
  const p = (q, z) => pt(q[0], q[1], z), rim = [[25.5, -15], [38.5, -15], [40.5, -18.5], [40.5, -41], [34.9, -41], [34.9, -37.4], [30.5, -37.4], [30.5, -35.8], [28, -33], [25.5, -28.5], [25.5, -22]];
  s.ground(rim.map((q) => p(q, FL)), onyx);
  // black steps all along Dunsmuir Street, bent twice like the edge of the floor: six up to a landing, the rest up to the sidewalk, which climbs
  const L0 = [[20.6, -22], [20.6, -28.5], [23.2, -34.2], [28.3, -38.8]], L5 = [[25.5, -22], [25.5, -28.5], [28, -33], [30.5, -35.8]], mix = (k, i) => [0, 1].map((d) => L5[i][d] + (L0[i][d] - L5[i][d]) * k), LAND = FL + 6 * RISE, top = L0.map((q) => s.height(pt(...q)));
  const tread = (k0, k1, i, z0, z1) => s.ground([p(mix(k0, i), z0), p(mix(k1, i), z0), p(mix(k1, i + 1), z1), p(mix(k0, i + 1), z1)], onyx), rise = (k, i, a, b) => { const w = wall(mix(k, i), mix(k, i + 1)); F.quad(w(w.l, a[1], 0), w(0, a[0], 0), w(0, b[0], 0), w(w.l, b[1], 0), stair); };
  for (let i = 0; i < 3; i++) {
    for (let k = 0; k < 6; k++) { rise(k * .07, i, [FL + k * RISE, FL + k * RISE], [FL + (k + 1) * RISE, FL + (k + 1) * RISE]); if (k < 5) tread(k * .07, (k + 1) * .07, i, FL + (k + 1) * RISE, FL + (k + 1) * RISE); }
    tread(.35, .56, i, LAND, LAND); const n = Math.max(1, Math.round((Math.max(top[i], top[i + 1]) - LAND) / RISE)), e = (j, m) => LAND + (top[j] - LAND) * m / n;
    for (let m = 0; m < n; m++) { const k0 = .56 + .44 * m / n, k1 = .56 + .44 * (m + 1) / n; rise(k0, i, [e(i, m), e(i + 1, m)], [e(i, m + 1), e(i + 1, m + 1)]); tread(k0, k1, i, e(i, m + 1), e(i + 1, m + 1)); }
  }
  for (const [i, u] of [[0, .5], [1, .5], [2, .4]]) { const q = (k, z) => { const [a, b] = [mix(k, i), mix(k, i + 1)]; return pt(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, z); }, h = top[i] + (top[i + 1] - top[i]) * u; for (const [a, b, z0, z1] of [[-.03, .38, FL, LAND], [.53, 1.02, LAND, h]]) { s.rod(q(a, z0), q(a, z0 + .92), .025, rail, 6).rod(q(b, z1), q(b, z1 + .92), .025, rail, 6).rod(q(a, z0 + .92), q(b, z1 + .92), .025, rail, 6); } }
  // where water ran down from the street until 2021: a cascade of cedar to sit on, five tiers between dark walls
  const C = [[-37.4, 21.5], [-39.6, 21.98], [-41.7, 22.46], [-43.7, 22.94], [-45.5, 23.3], [-47.2, null]];
  C.slice(0, 5).forEach(([t, z], i) => { const w = wall([34.9, t], [30.5, t]); F.rect(w, 0, (C[i - 1]?.[1] ?? FL) - .05, w.l, z - .02, .05, riser); s.ground([pt(30.5, t, z), pt(34.9, t, z), pt(34.9, C[i + 1][0], i < 4 ? z : null), pt(30.5, C[i + 1][0], i < 4 ? z : null)], cedar); });
  F.rect(wall([34.9, -47.2], [34.9, -37.4]), 0, FL - .2, 9.8, 25.25, 0, stone).rect(wall([30.5, -35.8], [30.5, -47.2]), 0, FL - .2, 11.4, 24.15, 0, stone);
  // walls of dark stone around it, shops below the edge, a round black awning over those in the east
  row(F, s, wall([25.5, -15], [38.5, -15]), HEAD, ['Downstairs Dumplings', 'The Low Down'], { wall: stone, high: 3.1, deep: 3, floor: FL, id: 61 }); F.rect(wall([38.5, -15], [40.5, -18.5]), 0, FL - .3, 4.05, HEAD, 0, stone);
  const E = wall([40.5, -18.5], [40.5, -41]); row(F, s, E, HEAD, ['Noon Noodles', 'Shoe Rescue', 'Soup Below', 'Copy That'], { wall: stone, high: 3.1, deep: 3, floor: FL, id: 65, ends: [.8, 3.4] }); row(F, s, wall([40.5, -41], [34.9, -41]), HEAD, [''], { wall: stone, high: 3.1, deep: 2.6, floor: FL, id: 70, ends: [2.8, .5] });
  // the terrace above the way into the mall, with three flags
  const T = box(34.9, -46.4, 46.6, -41); F.prism(T, 20.6, 25.25, stone, onyx); s.solid(T, 25.25); F.rect(wall([40.5, -41], [34.9, -41]), 0, HEAD, 5.6, 25.25, .02, white); s.railing([pt(35.1, -46.2, 25.25), pt(35.1, -41.2, 25.25), pt(42, -41.2, 25.25)], 1.05, dark, 1.8);
  for (const [a, b, h, design] of [[40.6, -41.9, 7.6, 'canada'], [39.4, -41.9, 8.8, 'canada'], [36.8, -41.9, 6.6, 'bc']]) raise(s, design, pt(a, b, 25.25), h, { long: 1.9 });
}

// a bed of white concrete on a dark foot, as all over the centre; `top` above the ground around it, plants inside
function trough(s, F, poly, top, base, { tall = .5, blocks = true, id = 1 } = {}) {
  const c = [0, 1].map((k) => poly.reduce((n, q) => n + q[k], 0) / poly.length), pull = (d) => poly.map((q) => { const l = Math.hypot(q[0] - c[0], q[1] - c[1]); return [q[0] + (c[0] - q[0]) * d / l, q[1] + (c[1] - q[1]) * d / l]; });
  F.prism(pull(.16), base - 1.6, base + .13, plinth, plinth).prism(poly, base + .12, top, white, white, true).flat(pull(.42).map((q) => [...q, top + .05]), soil); s.solid(poly, top + .05);
  const xs = poly.map((q) => q[0]), ys = poly.map((q) => q[1]), fs = walls(pull(.6)), inside = (q) => fs.every((f) => { const a = f(0, 0, 0), b = f(0, 0, 1); return (q[0] - a[0]) * (b[0] - a[0]) + (q[1] - a[1]) * (b[1] - a[1]) < 0; });
  for (let x = Math.min(...xs), i = 0; x < Math.max(...xs); x += .62) for (let y = Math.min(...ys); y < Math.max(...ys); y += .62, i++) { const q = [x + rnd(i, id) * .4, y + rnd(i, id, 2) * .4]; if (inside(q) && rnd(i, id, 5) < .85) s.shrub(...q, top, .3 + rnd(i, id, 3) * .18, tall * (.6 + rnd(i, id, 4) * .8), bloom[Math.floor(rnd(i, id, 6) * 9)]); }
  if (blocks) for (const f of walls(poly)) for (let u = .9; u < f.l - .8; u += 2.7) F.block(f, u, top - .01, u + .62, top + .13, -.42, .04, white, { back: true });
}

function beds(s, F) {
  // along the edges of the pit
  const G = (q) => s.height(pt(...q)); trough(s, F, box(25.6, -15, 38.5, -12.7), EDGE, 25.8, { id: 2 }); F.rect(wall([25.5, -15], [38.5, -15]), 0, HEAD, 13, EDGE - .1, .02, stone); trough(s, F, [pt(40.5, -41), pt(43.2, -41), pt(43.2, -17.5), pt(40.5, -18.5)], EDGE, 25.7, { id: 3 }); F.rect(wall([40.5, -18.5], [40.5, -41]), 0, HEAD, 22.5, EDGE - .1, .02, stone);
  const nook = [[38.5, -15], [40.5, -18.5], [43.2, -17.5], [38.5, -12.7]].map((q) => pt(...q)); F.prism(nook, HEAD, EDGE - .12, stone, soil); s.solid(nook, EDGE); for (let i = 0; i < 9; i++) s.shrub(...pt(39.2 + rnd(i, 7) * 2, -16.6 + rnd(i, 8) * 1.8), EDGE - .12, .4, .5 + rnd(i, 9) * .4);
  F.prism(box(20.6, -22, 25.5, -15), 20.8, 25.6, stone, soil); s.solid(box(20.6, -22, 25.5, -15), 25.6); F.prism([[28.5, -38.5], [30.5, -35.8], [30.5, -47.2], [27.6, -47.2]].map((q) => pt(...q)), 20.8, 24.15, stone, soil); s.solid([[28.5, -38.5], [30.5, -35.8], [30.5, -47.2], [27.6, -47.2]].map((q) => pt(...q)), 24.15);
  for (let i = 0; i < 26; i++) s.shrub(...pt(22 + rnd(i, 1) * 3, -21.5 + rnd(i, 2) * 6), 25.55, .4, .6 + rnd(i, 3) * .4); for (let i = 0; i < 26; i++) s.shrub(...pt(28.7 + rnd(i, 4) * 1.4, -46.8 + i * .4), 24.1, .38, .5 + rnd(i, 6) * .4);
  for (const [a, b, h, r, z] of [[23.6, -16.9, 7.4, 2.6, 25.6], [23.4, -20.4, 6.4, 2.3, 25.6], [41.9, -20.5, 4.6, 1.9, EDGE], [41.8, -25.4, 4.3, 1.8, EDGE], [41.9, -30.3, 4.5, 1.9, EDGE], [41.8, -36, 4.8, 2, EDGE], [29.4, -43.5, 3.6, 1.4, 24.1]]) s.tree(...pt(a, b), h, r, 0, z);
  // on the street side and on the floor below
  for (const [a, b, c, d, i] of [[15.8, -24.4, 20.6, -21, 5], [19.8, -42.6, 23.4, -40.2, 6], [9.8, -22.4, 13.2, -20.4, 7]]) { const q = box(a, b, c, d), g = Math.max(...q.map((v) => s.height(v))); trough(s, F, q, g + .62, g, { id: i }); }
  const ring = Array.from({ length: 16 }, (_, i) => pt(38.4 + Math.cos(i * Math.PI / 8) * 1.7, -43.8 + Math.sin(i * Math.PI / 8) * 1.7)); trough(s, F, ring, 26, 25.25, { id: 8, blocks: false, tall: .8 });
  for (const [a, b, c, d, i] of [[35.4, -29.4, 37.4, -24.6, 9], [28.6, -20.4, 32.4, -18.8, 10], [33.2, -37, 36.8, -35.6, 11]]) trough(s, F, box(a, b, c, d), FL + .62, FL, { id: i }); s.tree(...pt(36.4, -27), 2.6, 1, 0, FL + .6);
  for (const [a, b, l] of [[35.2, -20.6, 3], [31.8, -24.4, 2.4], [33.2, -31.6, 2.6]]) { F.prism(box(a, b, a + l, b + .62), FL + .12, FL + .5, white, white, true).prism(box(a + .15, b + .1, a + l - .15, b + .52), FL - .02, FL + .13, plinth); s.solid(box(a, b, a + l, b + .62), FL + .5); }
}

function lights(s) {
  // five umbrellas like flowers, lit from below at night
  [[28.4, -17], [27.6, -25.4], [30.4, -30.2], [34, -22.6], [38.6, -32.4]].forEach(([a, b], i) => {
    const [x, y] = pt(a, b), z = FL + 2.7, st = petal[i], n = 7; s.rod([x, y, FL], [x, y, z], .04, dark, 8); s.kit.cyl(.3, .34, .08, 12, dark, x, FL + .04, -y);
    const F = new Front(s), q = (g, r, h) => [x + Math.cos(g) * r, y + Math.sin(g) * r, z + h]; for (let k = 0; k < n; k++) { const g = k * 2 * Math.PI / n, w = Math.PI / n; F.tri(q(g, .05, -.1), q(g - w * .97, .8, .12), q(g + w * .97, .8, .12), st).quad(q(g - w * .97, .8, .12), q(g - w * .8, 1.35, .3), q(g + w * .8, 1.35, .3), q(g + w * .97, .8, .12), st).tri(q(g - w * .8, 1.35, .3), q(g, 1.55, .33), q(g + w * .8, 1.35, .3), st); } F.done(); s.lamp(x, y, z - .3, 2.4, { reach: 5, power: .5 });
  });
  // 55 strings of small lamps, 27 along and 28 across, on a frame of cables between four masts. They change colour slowly
  const [s0, s1, t0, t1, z] = [25.6, 40.4, -41.4, -14.2, 28.8], bulbs = [], wires = [], line = (a, b) => { const at = (k) => { const u = k / 4; return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, z - .6 * (1 - (2 * u - 1) ** 2)]; }; for (let k = 0; k < 4; k++) wires.push([at(k), at(k + 1)]); const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(L / 1.9); for (let k = 0; k < n; k++) bulbs.push(at((k + .5) * 4 / n)); };
  for (let i = 0; i < 27; i++) line(pt(s0 + .5 * i + .5, t0), pt(s0 + .5 * i + .5, t1)); for (let i = 0; i < 28; i++) line(pt(s0, t0 + (i + .5) * (t1 - t0) / 28), pt(s1, t0 + (i + .5) * (t1 - t0) / 28));
  near(s, pt(33, -28), 60, (d) => { for (const [a, b] of wires) d.rod(a, b, .006, wire, 3); });
  const M = [[s0, t0, 24], [s1, t0, 25.2], [s1, t1, 26], [s0, t1, 25.6]]; M.forEach(([a, b, g], i) => { const n = M[(i + 1) % 4]; s.rod(pt(a, b, g - .5), pt(a, b, z + .15), .09, dark, 10); s.rod(pt(a, b, z), pt(n[0], n[1], z), .025, dark, 6); });
  const show = new Show({ colours: [[1, .72, .4], [.95, .45, .55], [.45, .6, 1], [.4, .85, .75]], hold: 9, fade: 5 }); let t = 0; s.sparks(bulbs, { c: show.now, size: .55 }); s.moving.push((dt) => { t += dt; show.update(t); });
}
