// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The ways down to the SkyTrain and Canada Line stations below the streets of downtown and False Creek: Burrard, Vancouver City
// Centre, Waterfront at Granville Street, Yaletown-Roundhouse and Olympic Village. 3D made with: Claude Opus 5.6
// Measured in the federal laser scan (2016): the height and slope of every roof, the sunken floor at Burrard (17.0 m above sea
// level, the street is at 22 to 24 m) and its glass ridges. Outlines and stairs: OpenStreetMap, 2026-12. From a photo of 2018:
// the glass box at Granville Street with its pale steel, blue band, moving stairs and tiled walls. Guesses: the insides, the
// colours and the doors of all other entrances, which side of Yaletown-Roundhouse is open, and how deep the stairs go (5.5 to
// 6 m, where a closed doorway stands). No names or operator's marks. The entrances of
// Granville station lie inside buildings: two doorways in the walls stand for them, the one on Granville Street where the stairs are mapped.
import { M, box, door, every, flight, frame, ground, mix, ring, shelter, well } from '../../../src/world/station.js';

const { clear, concrete, dark, floor, glow, light, roof, sign, steel, tile, under } = M;
export const at = { x: 150, y: -300, radius: 900 };

const line = (x0, y0, x1, y1) => frame([x0, y0], [x0, y0, x1, y1]);

export function build(s) {
  waterfront(s); cityCentre(s); yaletown(s); burrard(s); olympicVillage(s); granville(s);
}

// on the sidewalk of Granville Street near Hastings Street, open towards Hastings
function waterfront(s) {
  const f = line(484, 53.3, 494.5, 63.4), b = { S0: -.6, S1: 15.3, t0: -2.7, t1: 1.1 }; well(s, f, { ...b, drop: 6, lanes: [-1.95, -.6] }); shelter(s, f, { ...b, z: [24.4, 23.6, 23.6, 24.4], cover: clear });
}

// beside Granville Street, open towards Georgia Street, with a glass lift at the other end
function cityCentre(s) {
  const f = line(181.5, -231.2, 169.3, -243.1), b = { S0: 1, S1: 16.6, t0: -3.1, t1: 3.1 }; well(s, f, { ...b, drop: 6, lanes: [-2.3, 2.3] }); shelter(s, f, { ...b, z: [38.1, 37.35, 37.35, 38.1] });
  const g = line(167.6, -252.8, 172.1, -248.3), z = ground(s, g, 2, 0); for (const [a, b] of [[[0, -1.3], [3.4, -1.3]], [[3.4, -1.3], [3.4, 1.3]], [[3.4, 1.3], [0, 1.3]], [[0, 1.3], [0, -1.3]]]) { s.curtain(g(...a, z - .3), g(...b, z - .3), g(...a, 37.5), g(...b, 37.5), { bay: 1.3, row: 2.4, glass: clear, frame: steel }); s.solid([g(...a, 0), g(...b, 0)], 37.7, false); }
  box(s, g, -.2, 3.6, -1.5, 1.5, 37.5, 37.7, roof); box(s, g, 3.6, 6.3, -1.4, 1.4, 36.8, 37, roof); box(s, g, .9, 2.5, -.8, .8, z, z + 2.4, light); for (const t of [-1.2, 1.2]) s.rod(g(6.1, t, z - .2), g(6.1, t, 36.8), .07, steel, 6);
}

// on the open square at Mainland Street
function yaletown(s) {
  const f = line(-57, -1108, -68.8, -1119.6), b = { S0: .4, S1: 16.4, t0: -4.2, t1: 4.2 }; well(s, f, { ...b, drop: 6, lanes: [-3.3, 0, 3.3] }); shelter(s, f, { ...b, z: [12.95, 12.95, 12.35, 12.35] });
}

// Two roofs that lean the same way on concrete and glass, over the hall and the stairs down, and a covered walk along the street
function olympicVillage(s) {
  const f = line(369.3, -2018.3, 394, -2001), g = (S, t) => ground(s, f, S, t), low = Math.min(g(0, -5), g(25, 0)) - .3;
  const cap = (S0, S1, t0, t1, a, b, c, d, m = roof) => s.slab([f(S0, t0, a), f(S1, t0, b), f(S1, t1, c), f(S0, t1, d)], .3, { top: m, edge: steel, under });
  cap(-1.8, 26.6, -6.2, .9, 14.5, 12.65, 11.95, 13.55); cap(.6, 29.6, 1, 5.2, 12.45, 10.4, 10.45, 12.7); cap(29.8, 38.4, -.4, 4.4, 10.95, 10.65, 10.65, 11.05);
  const z = (S, t) => mix(14.2, 12.35, (S + 1.8) / 28.4) - (t + 6.2) / 7.1 * .8 - .35, wall = (a, b, m = null) => { if (m) { const n = Math.hypot(b[0] - a[0], b[1] - a[1]); const e = b[1] === a[1] ? [0, .25] : [.25, 0]; box(s, f, Math.min(a[0], b[0]), Math.max(a[0], b[0]) + e[0], Math.min(a[1], b[1]), Math.max(a[1], b[1]) + e[1], low, Math.min(z(...a), z(...b)), m); } else s.curtain(f(...a, low), f(...b, low), f(...a, z(...a)), f(...b, z(...b)), { bay: 2.2, row: 2.5, glass: clear, frame: steel }); s.solid([f(...a, 0), f(...b, 0)], 12, false); };
  wall([0, -5.4], [25.8, -5.4]); wall([25.8, -5.4], [25.8, .4], concrete); wall([25.8, .4], [0, .4]); const h = g(0, -2) + 2.75; box(s, f, -.1, .06, -5.4, .4, h, h + .6, sign); for (const t of [-5.4, .4]) box(s, f, -.2, .2, t - .15, t + .15, low, z(0, t), light);
  for (const [a, b] of [[[1.4, 4.6], [28.8, 4.6]], [[28.8, 4.6], [28.8, 1.4]]]) { const top = (S) => mix(12.4, 10.35, S / 29.6) - .32; s.curtain(f(...a, low), f(...b, low), f(...a, top(a[0])), f(...b, top(b[0])), { bay: 2.2, row: 2.5, glass: clear, frame: steel }); s.solid([f(...a, 0), f(...b, 0)], 10.4, false); } s.solid([f(1.4, 4.6, 0), f(1.4, .4, 0)], 10.4, false); s.curtain(f(1.4, 4.6, low), f(1.4, .4, low), f(1.4, 4.6, 12), f(1.4, .4, 12), { bay: 2.1, row: 2.5, glass: clear, frame: steel });
  well(s, f, { S0: 8, S1: 24.6, t0: -4.8, t1: -.2, drop: 6, lanes: [-3.9, -1.1], lip: 1 }); for (const S of [31, 34.4, 37.8]) for (const t of [.2, 3.8]) s.rod(f(S, t, g(S, t) - .2), f(S, t, 10.45), .09, steel, 8);
  for (const S of [4, 12, 20]) box(s, f, S - 1.6, S + 1.6, -2.7, -2.55, z(S, -2.6) - .3, z(S, -2.6) - .2, glow); { const [x, y] = f(-1.5, -2.5, 0); s.lamp?.(x, y, g(-1.5, -2.5), 4, { reach: 15 }); }
}

// A hall one floor below the street under eight ridges of glass, with wide stairs coming down from the street
function burrard(s) {
  const f = line(42.5, 112.8, 65.9, 90.3), Z = 17.05, L = 32.5, N = 19, D = 26.7, C = 9.6, lo = 26.2, hi = 27.9, W = .3;
  s.ground([f(0, C, Z), f(0, 0, Z), f(N, 0, Z), f(N, C, Z), f(N, D, Z), f(0, D, Z)], floor); s.steps(f(N, C, Z), f(N, 0, Z), f(31.7, C, null), f(31.7, 0, null), floor, { rise: .17 });
  // walls below the street, glass above them
  const lip = (S, t) => Math.max(Z + .4, ground(s, f, S, t) + .5), sides = [[[0, 0], [L, 0], [0, -1]], [[L, C], [N, C], [0, 1]], [[N, C], [N, D], [1, 0]], [[N, D], [0, D], [0, 1]], [[0, D], [0, 0], [-1, 0]]];
  for (const [a, b, [o, p]] of sides) {
    const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 6.5)); for (let i = 0; i < n; i++) {
      const q = [0, 1].map((k) => [mix(a[0], b[0], (i + k) / n), mix(a[1], b[1], (i + k) / n)]), h = Math.max(lip(q[0][0] + o * 1.5, q[0][1] + p * 1.5), lip(q[1][0] + o * 1.5, q[1][1] + p * 1.5)), S = q.map((v) => v[0] + o * W), T = q.map((v) => v[1] + p * W);
      box(s, f, Math.min(q[0][0], q[1][0], ...S), Math.max(q[0][0], q[1][0], ...S), Math.min(q[0][1], q[1][1], ...T), Math.max(q[0][1], q[1][1], ...T), Z - .3, h, concrete); s.curtain(f(...q[0], h), f(...q[1], h), f(...q[0], lo), f(...q[1], lo), { bay: 3.3, row: 9, glass: clear, frame: steel });
    } s.solid([f(...a, 0), f(...b, 0)], lo, false);
  }
  // the ridges
  const n = 8, w = D / n; for (let k = 0; k < n; k++) {
    const a = k * w, m = a + w / 2, b = a + w, E = (b <= C + 1 ? L + .8 : N + .4), A = -.6; s.panel(f(A, a, lo), f(E, a, lo), f(E, m, hi), f(A, m, hi), clear, s.glass); s.panel(f(A, m, hi), f(E, m, hi), f(E, b, lo), f(A, b, lo), clear, s.glass);
    s.rod(f(A, m, hi), f(E, m, hi), .07, steel, 5); s.rod(f(A, a, lo), f(E, a, lo), .12, light, 6); if (k === n - 1) s.rod(f(A, b, lo), f(E, b, lo), .12, light, 6); for (const S of every(A, E, 3.3)) { s.rod(f(S, a, lo), f(S, m, hi), .045, steel, 4); s.rod(f(S, m, hi), f(S, b, lo), .045, steel, 4); }
    if (k && k % 2 === 0) for (const S of [5.5, 13]) { s.rod(f(S, a, Z), f(S, a, lo), .2, light, 10); s.solid(ring(f, S - .2, S + .2, a - .2, a + .2), lo); } if (k % 2) box(s, f, 2, E - 3, a - .07, a + .07, lo - .3, lo - .2, glow);
  }
  s.rod(f(L + .5, -.2, lo), f(L + .5, C + .2, lo), .14, light, 6); { const g = ground(s, f, L, C / 2); box(s, f, L - .2, L, 0, C, Math.min(g + 2.7, lo - .8), Math.min(g + 2.7, lo - .8) + .6, sign); for (const t of [.15, C - .15]) box(s, f, L - .25, L + .1, t - .15, t + .15, g - .3, lo, light); const [x, y] = f(L + 1.5, C / 2, 0); s.lamp?.(x, y, g, 3.6, { reach: 14 }); }
  for (const t of [1.5, 8.1]) flight(s, f, N, Z + .1, 31.4, ground(s, f, 31.7, t) + .1, t, 1.2); door(s, f, N, 13.5, 20, Z); for (const t of every(12, 25, 1.45)) box(s, f, 13.6, 15.2, t - .13, t + .13, Z, Z + 1.05, steel); { const [x, y] = f(9, 13, 0); s.lamp?.(x, y, Z, 7, { reach: 18 }); }
  // the glass house across the small square, over the way down to the platforms
  const o = [[79, 122.7], [75.2, 119], [86.6, 107.9], [90.3, 111.6], [83.5, 118.1], [84.4, 120.4], [82.4, 123.3]], g = Math.min(...o.map(([x, y]) => s.terrain.ground(x, y))) - .2, top = ([x, y]) => 25.2 + (x - 75) / 15 * 1.4;
  o.forEach((a, i) => { const b = o[(i + 1) % o.length]; s.curtain([...a, g], [...b, g], [...a, top(a) - .2], [...b, top(b) - .2], { bay: 2.4, row: 2.5, glass: clear, frame: steel }); }); s.solid(o, 26); s.slab(o.map((p) => [...p, top(p)]), .25, { top: roof, edge: steel, under }); s.face(o.map((p) => [...p, g + .4]), floor);
}

// Granville station has no roof of its own: its stairs start behind two doorways in the walls of the buildings above it
function granville(s) {
  for (const [f, S] of [[line(361.5, -149.5, 335, -123), 7], [line(371, -201.5, 393, -180), 14]]) {
    const z = Math.max(...[-2.6, 0, 2.6].map((q) => ground(s, f, S + q, -1))), g = Math.min(...[-2.6, 0, 2.6].map((q) => ground(s, f, S + q, -1))) - .3; for (const e of [-1, 1]) box(s, f, S + e * 2.85 - .25, S + e * 2.85 + .25, -.55, .1, g, z + 3.5, light);
    box(s, f, S - 3.1, S + 3.1, -.62, .1, z + 2.75, z + 3.55, sign); box(s, f, S - 3.4, S + 3.4, -2.2, .1, z + 3.6, z + 3.8, roof); box(s, f, S - 2.6, S + 2.6, -.3, .1, g, z + 2.75, dark); for (const q of [-1.95, -.65, .65, 1.95]) box(s, f, S + q - .56, S + q + .56, -.36, -.3, z + .12, z + 2.6, glow); box(s, f, S - 2.2, S + 2.2, -1.3, -1.2, z + 3.52, z + 3.6, glow);
  }
}
