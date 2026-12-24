// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Lights and the evening gun on the Stanley Park seawall. Positions, heights and outlines: federal laser scan 2018 and
// OpenStreetMap. Looks: photos on Wikimedia Commons, 2006 to 2024. Heights also from the Coast Guard's list of lights.
// Inner details that no photo shows are guesses.
const white = { c: '#e9e8e2', r: .62, finish: 7 }, red = { c: '#b3271f', r: .45 }, dark = { c: '#2b2f31', r: .6 }, glow = { c: '#ffe9c4', r: .3, glow: 1 }, pane = { c: '#b9cfd4', r: .08, m: .2 };
const mossy = { c: '#6f7164', r: .95, finish: 7 }, pale = { c: '#aca89d', r: .9, finish: 7 }, rust = { c: '#6b4634', r: .75 }, pipe = { c: '#9aa0a2', r: .4, m: .6 }, roof = { c: '#3f6d57', r: .5, m: .3, finish: 4 }, mesh = { c: '#6d7577', r: .5, m: .6 }, iron = { c: '#22282a', r: .5, m: .5 }, bronze = { c: '#5c4c33', r: .5, m: .5 };

export const at = { x: -590, y: 2300, radius: 1300 };

// corners of a square of half size r, turned by a; or of any regular outline with n sides
const sq = (x, y, r, a, rx = r) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => [x + u * rx * Math.cos(a) - v * r * Math.sin(a), y + u * rx * Math.sin(a) + v * r * Math.cos(a)]);
const ngon = (x, y, r, n, a = 0) => Array.from({ length: n }, (_, k) => [x + Math.cos(a + k / n * 2 * Math.PI) * r, y + Math.sin(a + k / n * 2 * Math.PI) * r]);
// walls between two outlines at two heights
function skin(s, p, z0, q, z1, style) { p.forEach((a, i) => { const j = (i + 1) % p.length; s.panel([...a, z0], [...p[j], z0], [...q[j], z1], [...q[i], z1], style); }); }

// eight-sided lantern with a gallery rail, a red cap and a ball on top; returns nothing, z is the gallery floor
function lantern(s, x, y, z, r, a) {
  s.prism(sq(x, y, r * 1.75, a), z - .18, z, white); for (const h of [.5, 1]) { const p = sq(x, y, r * 1.65, a); p.forEach((c, i) => s.rod([...c, z + h], [...p[(i + 1) % 4], z + h], .025, red, 5)); } for (const c of sq(x, y, r * 1.65, a)) s.rod([...c, z], [...c, z + 1.02], .03, red, 5);
  s.prism(ngon(x, y, r, 8, a), z, z + .55, red); s.prism(ngon(x, y, r * .5, 8, a), z + .55, z + 1.3, glow); const p = ngon(x, y, r * .94, 8, a), t = ngon(x, y, r * 1.12, 8, a); skin(s, p, z + .55, p, z + 1.5, pane); for (const c of p) s.rod([...c, z + .5], [...c, z + 1.5], .035, red, 4);
  s.prism(t, z + 1.5, z + 1.6, red); skin(s, t, z + 1.6, ngon(x, y, .1, 8, a), z + 2.15, red); s.rod([x, y, z + 2.1], [x, y, z + 2.55], .07, red, 6); s.lamp(x, y, z + .95, 6, { reach: 4, power: 0 });
}

function brockton(s) {                                 // square white tower over the path; walkers pass through its foot
  const x = 295.6, y = 1811.4, a = Math.atan2(-1.1, 4.2), g = s.height([x, y]), r = 2.1, c = Math.cos(a), n = Math.sin(a), at = (u, v) => [x + u * c - v * n, y + u * n + v * c], P = (u0, u1, v0, v1) => [at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v1)], base = { c: '#4d4f49', r: .95, finish: 7 };
  // the arch runs along the path: two piers and a curved head
  for (const v of [-1, 1]) s.prism(P(-r, r, v > 0 ? 1.35 : -r, v > 0 ? r : -1.35), g - .5, g + 3.1, base, { solid: true });
  const N = 8, arch = (k) => { const t = Math.PI * k / N; return [-Math.cos(t) * 1.35, g + 1.85 + Math.sin(t) * 1.15]; };
  for (let k = 0; k < N; k++) { const [v0, z0] = arch(k), [v1, z1] = arch(k + 1); s.panel([...at(-r, v0), z0], [...at(r, v0), z0], [...at(r, v1), z1], [...at(-r, v1), z1], base); for (const u of [-r, r]) s.panel([...at(u, v0), z0], [...at(u, v1), z1], [...at(u, v1), g + 3.1], [...at(u, v0), g + 3.1], base); }
  s.prism(sq(x, y, r + .12, a), g + 3.1, g + 3.3, white);
  const lo = sq(x, y, 1.75, a), hi = sq(x, y, 1.5, a), k = (t) => lo.map((p, i) => [p[0] + (hi[i][0] - p[0]) * t, p[1] + (hi[i][1] - p[1]) * t]); skin(s, k(0), g + 3.3, k(.42), g + 5.3, white); skin(s, k(.42), g + 5.3, k(.66), g + 6.5, red); skin(s, k(.66), g + 6.5, k(1), g + 8.1, white);
  for (const [u, z] of [[1.72, 4.5], [1.6, 7.1]]) s.panel([...at(u, -.3), g + z], [...at(u, .3), g + z], [...at(u - .02, .3), g + z + .8], [...at(u - .02, -.3), g + z + .8], dark); lantern(s, x, y, g + 8.2, .82, a);
}

function prospect(s) {                                 // white tower that flares out at its foot, one red band
  const x = -1478.7, y = 3272.3, a = Math.atan2(-1.9, 4.8), g = s.height([x, y]), prof = [[2.75, -.4], [2.7, 3.1], [2.45, 3.3], [1.75, 3.9], [1.42, 4.8], [1.25, 6.2]];
  for (let i = 0; i < prof.length - 1; i++) skin(s, sq(x, y, prof[i][0], a), g + prof[i][1], sq(x, y, prof[i + 1][0], a), g + prof[i + 1][1], i === 1 ? red : white); s.solid(sq(x, y, 2.75, a), g + 3.2);
  skin(s, sq(x, y, 1.25, a), g + 6.2, sq(x, y, 1.18, a), g + 7.1, red); skin(s, sq(x, y, 1.18, a), g + 7.1, sq(x, y, 1.15, a), g + 7.9, white); lantern(s, x, y, g + 8, .74, a);
  const d = sq(x, y, 2.73, a), m = (p, q, t, z) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, z]; for (const [i, t0, t1, z0, z1] of [[2, .4, .6, 0, 2.1], [1, .3, .42, 1.3, 2.1], [1, .58, .7, 1.3, 2.1]]) { const p = d[i], q = d[(i + 1) % 4], o = [Math.sin(Math.atan2(q[1] - p[1], q[0] - p[0])) * .03, -Math.cos(Math.atan2(q[1] - p[1], q[0] - p[0])) * .03], f = (c) => [c[0] + o[0], c[1] + o[1], c[2]]; s.panel(f(m(p, q, t0, g + z0)), f(m(p, q, t1, g + z0)), f(m(p, q, t1, g + z1)), f(m(p, q, t0, g + z1)), i === 2 ? red : dark); }
}

// The Nine O'Clock Gun: a naval cannon from 1816 in a shelter of grid and clear panels under a green pitched roof.
function gun(s) {
  const x = 254.9, y = 1494.1, a = Math.atan2(-4.65, 2.7), g = s.height([x, y + 2]), c = Math.cos(a), n = Math.sin(a), at = (u, v, z = 0) => [x + u * c - v * n, y + u * n + v * c, g + z], L = 2.7, B = 1.35, H = 2.9;
  s.prism([at(-L, -B), at(L, -B), at(L, B), at(-L, B)].map((p) => p.slice(0, 2)), g - 3.6, g + .35, pale, { solid: true });
  for (const v of [-B, B]) { for (let k = 0; k <= 4; k++) s.rod(at(-L + k * L / 2, v, .3), at(-L + k * L / 2, v, H + .35), .05, mesh, 6); for (const z of [.4, 1.2, 2.05, 2.95]) s.rod(at(-L, v, z + .3), at(L, v, z + .3), .03, mesh, 5); s.panel(at(-L, v, .4), at(L, v, .4), at(L, v, H + .3), at(-L, v, H + .3), pane, s.glass); }
  for (const u of [-L, L]) { for (const v of [-B / 3, B / 3]) s.rod(at(u, v, .3), at(u, v, H + .35), .035, mesh, 5); for (const z of [.7, 1.5, 2.35, 3.25]) s.rod(at(u, -B, z), at(u, B, z), .03, mesh, 5); }
  const e = .35, top = H + 1.95; for (const v of [-1, 1]) s.slab([at(-L - e, v * (B + e), H + .2), at(L + e, v * (B + e), H + .2), at(L + e, 0, top), at(-L - e, 0, top)], .08, { top: roof, edge: roof }); for (const u of [-L, L]) s.raw([at(u, -B, H + .35), at(u, B, H + .35), at(u, 0, top - .15)].flatMap(([p, q, z]) => [p, z, -q]), roof);
  // the gun on its carriage, pointing over the harbour
  for (const v of [-.38, .38]) s.slab([at(-1.3, v - .07, 1.05), at(.5, v - .07, 1.25), at(.5, v + .07, 1.25), at(-1.3, v + .07, 1.05)], .6, { top: bronze }); for (const u of [-.95, .2]) s.rod(at(u, -.5, .55), at(u, .5, .55), .2, iron, 12);
  s.rod(at(-1.5, 0, 1.28), at(-.5, 0, 1.33), .24, iron, 14).rod(at(-.5, 0, 1.33), at(.5, 0, 1.38), .2, iron, 14).rod(at(.5, 0, 1.38), at(1.75, 0, 1.44), .16, iron, 14).rod(at(1.68, 0, 1.435), at(1.84, 0, 1.445), .2, iron, 14).rod(at(-1.72, 0, 1.27), at(-1.5, 0, 1.28), .09, iron, 8);
}

export function build(s) { brockton(s); prospect(s); gun(s); }
