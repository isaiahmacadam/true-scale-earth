// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The artworks round Jack Poole Plaza as they stand there: the Digital Orca, the Olympic Cauldron and The Drop.
// They belong to their artists and are not part of the open licence, see CREDITS.md. Titles, artists and years are
// in places.json. If an artist does not want a work shown, put its name into PLAIN: a plain pillar stands there instead at once.
// Places: federal LiDAR 2016 (snout, back and fins of the orca, the five burners of the cauldron) and the arms of the pool.
// Heights: LiDAR, 7.5 m for the orca, 8.2 and 10.1 m for the cauldron. Shapes, cube by cube and pane by pane: open photos on Wikimedia
// Commons of 2010 to 2025. Guesses: the cubes on the side of the orca that few photos show, where the seams in the glass run.
// 3D made with: Claude Opus 5.6
import { visited } from '../../../src/world/later.js';
import { fire } from '../../../src/world/fire.js';

export const PLAIN = [];                              // 'orca', 'cauldron', 'drop', 'pioneers'

const frost = { c: '#b4cbc9', r: .18, glow: .07 }, steel = { c: '#8b9295', r: .4, m: .6 }, stone = { c: '#8b8c88', r: .9 };

export const at = { x: 360, y: 550, radius: 200 };

const ring = (x, y, r, n = 8) => Array.from({ length: n }, (_, k) => [x + Math.cos((k + .5) / n * 2 * Math.PI) * r, y + Math.sin((k + .5) / n * 2 * Math.PI) * r]);
// a plain six-sided pillar of frosted glass on a low base, softly lit after dark: it says that something stands here and copies
// nothing. [x, y], ground height, height and radius of the work, radius of the base
function stand(s, [x, y], z, h, r, base) {
  s.prism(ring(x, y, base, 6), z - .3, z + .3, stone, { solid: true }); const low = ring(x, y, r, 6), high = ring(x, y, r * .72, 6), top = z + h; s.solid(low, top);
  low.forEach((p, i) => { const k = (i + 1) % 6, q = low[k], a = high[i], b = high[k]; s.panel([...p, z + .3], [...q, z + .3], [...b, top], [...a, top], frost); s.rod([...p, z + .3], [...a, top], .035, steel, 4); }); s.face(high.map((p) => [...p, top]), frost);
}

export function build(s) {
  if (PLAIN.includes('orca')) stand(s, [308.3, 576.3], 18.1, 7.5, 1, 2); else visited(s, [308, 576], 1300, [(d) => orca(d, 307.94, 576.3, 18.1)], { solid: true });          // Digital Orca, Douglas Coupland, 2009
  if (PLAIN.includes('cauldron')) stand(s, [243.4, 529.7], 16.35, 10.4, 1.5, 2.6); else cauldron(s);                   // Olympic Cauldron, 2010
  if (PLAIN.includes('drop')) stand(s, [495, 531.6], 8.95, 20, 1.5, 1.8); else drop(s);                                // The Drop, Inges Idee, 2009
}

const dice = (a, b = 0, c = 0) => { const v = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return v - Math.floor(v); };

// --- Digital Orca: cubes of 21 cm, clad in coated aluminium, 36 of them high. It leaps out of the plaza on its tail, belly to the west.
// Rows from the ground up: where the belly begins and the back ends, counted in cubes from the front of the tail, and the width.
const ROWS = [, , , [-4, 0, 5], [-3.2, 1.6, 5], [-2.2, 2.8, 5], [-1.2, 3.8, 5], [0, 4.8, 5], [0, 5.8, 5], [0, 6.6, 5.6], [0, 7.2, 6.4], [0, 7.8, 7], [0, 8.2, 7.6], [0, 8.4, 8.2], [0, 8.6, 8.6], [0, 8.8, 9], [-.3, 9, 9.2], [-.7, 9.1, 9.4], [-1, 9.2, 9.5], [-1.3, 9.2, 9.6], [-1.6, 9.2, 9.6], [-1.9, 9, 9.6], [-2.2, 8.9, 9.5], [-2.5, 8.7, 9.4],
  [-2.8, 8.4, 9.2], [-3, 8.1, 9], [-3.3, 7.7, 8.8], [-3.6, 7.3, 8.4], [-3.9, 6.8, 8], [-4.2, 6.2, 7.6], [-4.4, 5.6, 7.2], [-4.7, 4.8, 6.8], [-4.9, 3.8, 6], [-5, 2.4, 5.4], [-4.6, .8, 4.4], [-3.6, -.6, 3]];
const CUBE = .2085, INK = { white: { c: '#f6f6f3', r: .4 }, black: { c: '#15171a', r: .34 }, pale: { c: '#b3b9ba', r: .42 }, grey: { c: '#434c4a', r: .38 } };

function orca(s, X, Y, Z) {
  const cubes = new Map(), key = (f, q, r) => `${f},${q},${r}`, put = (f, q, r, ink) => cubes.set(key(f, q, r), [f, q, r, ink]);
  // the flukes lie on the ground, the tail grows out of them in steps
  for (let q = -6; q <= 6; q++) { const deep = Math.abs(q) > 5 ? 2 : Math.abs(q) > 3 ? 3 : 4; for (let f = 0; f < deep; f++) put(-8 + f, q, 0, 'black'); }
  for (let q = -3; q <= 3; q++) for (let f = -7; f < -2; f++) put(f, q, 1, 'black'); for (let q = -3; q <= 2; q++) for (let f = -5; f < -1; f++) put(f, q, 2, Math.abs(q) < 2 && f === -5 ? q ? 'pale' : 'white' : 'black');
  for (let r = 3; r < ROWS.length; r++) {
    const [a, b, w] = ROWS[r], mid = (a + b) / 2, half = (b - a) / 2, inside = (f, q) => Math.abs((f + .5 - mid) / half) ** 2.5 + Math.abs(q / (w / 2)) ** 2.5 <= 1; let first = 99; for (let f = -9; f < 12; f++) if (inside(f, 0)) { first = f; break; }
    for (let f = -9; f < 12; f++) for (let q = -6; q <= 6; q++) if (inside(f, q)) put(f, q, r, ink(r, f - first, f, Math.abs(q), !inside(f, q + Math.sign(q || 1)), q));
  }
  // one flipper is held out and up, the other hangs down; the back fin points straight behind
  for (const [side, rows] of [[1, [[25, 29], [26, 30], [27, 30], [28, 30], [28, 30], [28, 30], [29, 30], [29, 30]]], [-1, [[23, 27], [23, 27], [22, 26], [22, 25], [21, 25]]]]) rows.forEach(([lo, hi], i) => { for (let r = lo; r <= hi; r++) for (let f = -2 - (i > 1); f <= (i > 4 ? -2 : i > 1 ? -1 : 0); f++) put(f, side * (4 + i), r, i === 7 ? 'pale' : r === lo && dice(i, r) < .2 ? 'grey' : 'black'); });
  [[18, 26], [19, 25], [20, 25], [21, 25], [21, 24], [22, 24], [22, 24], [23, 24]].forEach(([lo, hi], i) => { for (let r = lo; r <= hi; r++) for (let q = i > 1 ? 0 : -1; q <= (i > 1 ? 0 : 1); q++) put(8 + i, q, r, i === 7 ? 'grey' : 'black'); });
  // Only the faces that can be seen. Each has a small slanted edge, so that the joints between the cubes catch the light and the shade.
  const h = CUBE / 2, d = .0065, out = {}, seen = (c, axis, way) => !cubes.has(key(c[0] + (axis === 0 ? way : 0), c[1] + (axis === 1 ? way : 0), c[2] + (axis === 2 ? way : 0)));
  for (const c of cubes.values()) {
    const at = [X + (c[0] + .5) * CUBE, Y - c[1] * CUBE, Z + (c[2] + .5) * CUBE], list = out[c[3]] ||= []; const quad = (a, b, e, g) => { for (const p of [a, b, e, a, e, g]) list.push(at[0] + p[0], at[2] + p[2], -(at[1] - p[1])); };
    for (let k = 0; k < 3; k++) for (const w of [-1, 1]) if (seen(c, k, w) && !(k === 2 && w < 0 && c[2] === 0)) {
      const u = (k + 1) % 3, v = (k + 2) % 3, p = (i, j, n) => { const o = [0, 0, 0]; o[k] = w * n; o[u] = i; o[v] = j; return o; }, turn = (q) => w > 0 ? q : [q[0], q[3], q[2], q[1]], e = h - d; quad(...turn([p(-e, -e, h), p(e, -e, h), p(e, e, h), p(-e, e, h)]));
      for (const [ax, j] of [[u, -1], [u, 1], [v, -1], [v, 1]]) { if (seen(c, ax, j) && ax < k) continue; const g = (m, n, t) => ax === u ? p(j * n, m, t) : p(m, j * n, t); const q = [g(-e, e, h), g(e, e, h), g(h, h, e), g(-h, h, e)]; quad(...(((ax === u) === (j > 0)) === (w > 0) ? [q[0], q[3], q[2], q[1]] : q)); }
    }
  }
  for (const [name, list] of Object.entries(out)) s.raw(list, INK[name]);
  const box = (f0, f1, q, top) => s.solid([[X + f0 * CUBE, Y - q * CUBE], [X + f1 * CUBE, Y - q * CUBE], [X + f1 * CUBE, Y + q * CUBE], [X + f0 * CUBE, Y + q * CUBE]], Z + top); box(-8, -4, 6.5, .42); box(-5, 9, 3.5, 7.4);
  s.lamp(X - 3.2, Y - 1.6, Z + .3, .3, { reach: 7, power: .5, glow: false });
}
// The colour of a cube. r: row, deep: cubes behind the belly, f: cubes from the front of the tail, a: cubes from the middle, edge: on the flank
function ink(r, deep, f, a, edge) {
  const t = dice(r, f, a);
  if (r > 33) return r === 35 ? t < .35 ? 'grey' : 'black' : deep < 2 ? 'white' : deep < 3 ? 'grey' : 'black';
  if (r > 28) { if (edge && deep > 2 && deep < 6 && r > 29 && r < 32) return deep === 3 && r === 30 ? 'pale' : 'white'; return deep < (a > 2 ? 1 : 2) ? 'white' : deep < (a > 2 ? 2 : 3) ? t < .5 ? 'grey' : 'pale' : 'black'; }      // the eye patch
  if (r > 20) { const w = a < 3 ? 3 : 3 - (r > 24 ? 1 : 0); return deep < w - (a > 3 ? 1 : 0) ? 'white' : deep < w ? t < .4 ? 'pale' : 'grey' : 'black'; }
  if (r > 16) { const e = r > 19 ? 3 : r > 18 ? 5 : 6; return f < e ? 'white' : f < e + 1 ? t < .5 ? 'pale' : 'grey' : 'black'; }                                        // the white of the belly runs up the flank
  if (deep < 1 && a < 2) return r < 4 ? 'pale' : 'white'; if (r < 8) return 'black';
  if (f < 2 || r > 12 && f < 3) return t < .12 ? 'grey' : 'black'; if (r > 9) return f < 6 - (r < 12 ? 1 : 0) ? r === 16 && f === 2 ? 'pale' : 'white' : 'black'; return r > 7 && f < 4 ? 'white' : 'black';
}

// --- Olympic Cauldron: four leaning crystals of cracked green glass round a hanging one, each with a burner. They stand in the four arms
// of the pool. [foot, burner]: the burners are measured, the feet lie in the arms.
const ARMS = [[[239.4, 538.6], [242.7, 526.9]], [[246.1, 521.2], [244.1, 532.9]], [[236.2, 524.5], [246.5, 529.3]], [[252, 533.1], [240.7, 530.7]]], WATER = 16.62;
const ICE = ['#86a096', '#78948a', '#95ada2', '#6d8a80'].map((c) => ({ c, r: .14, m: .12, glow: (x, y, z) => .03 + .13 * Math.exp(-(z - WATER) / 2.6) })), rust = { c: '#5b4a3c', r: .7, m: .4 }, rim = { c: '#c9cbc8', r: .38, m: .55 }, seam = { c: '#39433e', r: .6 }, dark = { c: '#23282a', r: .8 };
const add = (a, b, k = 1) => a.map((v, i) => v + b[i] * k), sub = (a, b) => a.map((v, i) => v - b[i]), unit = (a) => { const l = Math.hypot(...a); return a.map((v) => v / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

// A six-sided crystal from a to b. wide(t): its radius along the way. Its panes meet in crooked seams with a dark line in them; `fine` collects the lines and bolts.
function crystal(s, a, b, wide, seed, cut, fine) {
  const d = sub(b, a), L = Math.hypot(...d), u = unit(d), p = Math.abs(u[2]) > .95 ? [1, 0, 0] : unit(cross(u, [0, 0, 1])), q = cross(p, u), n = Math.round(L / 1.25);
  const edge = (i, t, o = 0) => { const g = i * Math.PI / 3, r = wide(t / L) + o, c = Math.sin(g) * cut; return add(add(add(a, u, t + (t > L - .01 ? c : 0)), p, Math.cos(g) * r), q, Math.sin(g) * r); };
  const seams = Array.from({ length: n + 1 }, (_, k) => Array.from({ length: 7 }, (_, i) => Math.max(0, Math.min(L, k / n * L + (k && k < n ? (dice(seed, k, i % 6) - .5) * .85 : 0)))));
  for (let i = 0; i < 6; i++) for (let k = 0; k < n; k++) {
    const j = i + 1, at = (e, v, o) => { const m = (row) => row[i] + (row[j] - row[i]) * v + (row === seams[0] || row === seams[n] ? 0 : (dice(seed + 5, i + v * 13, seams.indexOf(row)) - .5) * (v % 1 ? .62 : 0)), t = m(seams[k]) + (m(seams[k + 1]) - m(seams[k])) * e, A = edge(i, t, 0), B = edge(j, t, 0), c = add(A, sub(B, A), v); return o ? add(c, unit(add(sub(c, a), u, -t)), o) : c; };
    const rough = (e, v) => (e === 0 || e === 1 || v === 0 || v === 1 ? 0 : (dice(seed * 3 + k, i, e * 9 + v * 31) - .5) * .06), E = [0, .17, .36, .5, .66, .84, 1], V = [0, .22, .47, .75, 1], style = ICE[Math.floor(dice(seed, i, k) * 4)];
    for (let x = 0; x < 6; x++) for (let y = 0; y < 4; y++) s.panel(...[[x, y], [x + 1, y], [x + 1, y + 1], [x, y + 1]].map(([m, l]) => at(E[m], V[l], rough(E[m], V[l]))), style);
    if (k) for (let y = 0; y < 4; y++) fine.push([at(0, V[y], .006), at(0, V[y + 1], .006), .011]);
    if (dice(seed, i + 9, k) < .45) { const c = dice(k, seed, i); for (let y = 0; y < 4; y++) fine.push([at(E[1 + y] + c * .1, V[y], .008), at(E[2 + y] + c * .1, V[y + 1], .008), .008]); }
  }
  for (let i = 0; i < 6; i++) { fine.push([edge(i, 0, .006), edge(i, L, .006), .015]); for (let t = .3; t < L; t += .42) fine.push([edge(i, t, -.02), edge(i, t, .035), .017]); }
  for (const t of [0, L]) { const r = Array.from({ length: 6 }, (_, i) => edge(i, t)); for (let i = 1; i < 5; i++) s.raw([r[0], r[i], r[i + 1]].flatMap(([x, y, z]) => [x, z, -y]), t ? ICE[1] : dark); }
}
function burner(s, x, y, z, r, h) { s.kit.cyl(r * .93, r * .93, h, 20, rust, x, z - h / 2 - .06, -y); s.kit.cyl(r, r, .17, 24, rim, x, z - .085, -y); s.kit.cyl(r * .9, r * .9, .02, 20, dark, x, z + .008, -y); }

function cauldron(s) {
  const fine = [], tops = [];
  ARMS.forEach(([f, t], i) => {
    const foot = [...f, 16.2], neck = [...t, 23.5], u = unit(sub(neck, foot)); crystal(s, foot, add(neck, u, .62), () => .82, i * 7 + 1, .34, fine); burner(s, ...t, 24.72, .47, .5); tops.push([...t, 24.72, .47]);
    const c = Math.hypot(u[0], u[1]), e = [u[0] / c, u[1] / c], m = add(foot, u, .55), g = (a, b) => [m[0] + e[0] * a - e[1] * b, m[1] + e[1] * a + e[0] * b]; s.prism([g(-1.7, -.75), g(-1.1, -1.05), g(1.1, -1.05), g(1.9, 0), g(1.1, 1.05), g(-1.1, 1.05), g(-1.7, .75)], WATER - .3, WATER + .07, dark);
    for (let k = 0; k < 6; k++) { const a = add(foot, u, k * 2.3), b = add(foot, u, (k + 1) * 2.3 - .1); if (a[2] < 20) s.solid([[a[0] + e[1] * .75, a[1] - e[0] * .75], [b[0] + e[1] * .75, b[1] - e[0] * .75], [b[0] - e[1] * .75, b[1] + e[0] * .75], [a[0] - e[1] * .75, a[1] + e[0] * .75]], a[2] + 2.2); }
    s.lamp(f[0] + e[0] * 1.6, f[1] + e[1] * 1.6, 17.3, .8, { reach: 6, power: .45, glow: false });
  });
  crystal(s, [243.35, 529.65, 21.35], [243.35, 529.65, 26.25], (t) => .78 + .2 * Math.sin(Math.PI * Math.min(1, t * 1.15)), 40, 0, fine); burner(s, 243.35, 529.65, 26.65, .66, .5); tops.push([243.35, 529.65, 26.65, .66]);
  visited(s, [243.35, 529.65], 90, [(d) => { for (const [a, b, r] of fine) d.rod(a, b, r, seam, r > .016 ? 4 : 3, true); }]);
  fire(s, tops);
}

// --- The Drop: a 20 m raindrop of painted steel that leans to the east. Place and lean from the laser scan, which has its upper side from 11 to 25 m;
// how it tapers from photos on Flickr (51667501120, 52702804978), the lamps in the ground round it and their light too (50338641397).
const TAPER = [[-1.62, 0], [-1.58, .36], [-1.46, .70], [-1.24, 1.04], [-.92, 1.33], [-.5, 1.54], [0, 1.62], [.7, 1.60], [1.5, 1.49], [2.6, 1.28], [4, 1.02], [5.6, .79], [7.5, .59], [9.6, .435], [12, .315], [14.6, .215], [17, .14], [18.55, .10], [18.68, .07], [18.72, 0]];
function drop(s) {
  const G = 8.95, foot = [494.95, 531.6, G + 1.64], d = [5.75, -.5, 18.4], L = Math.hypot(...d), [a, b, c] = d.map((v) => v / L), n = 40, side = [c / Math.hypot(a, c), 0, -a / Math.hypot(a, c)], up = [b * side[2] - c * side[1], c * side[0] - a * side[2], a * side[1] - b * side[0]];
  const blue = { c: '#0f6fc6', r: .16, glow: (x, y, z) => .34 * Math.max(0, 1 - (z - G) / 2.8) ** 2 };
  s.kit.loft(TAPER.map(([t, r]) => Array.from({ length: n + 1 }, (_, k) => { const w = k / n * 2 * Math.PI, u = Math.cos(w) * r, v = Math.sin(w) * r, p = foot.map((q, j) => q + [a, b, c][j] * t + side[j] * u + up[j] * v); return [p[0], p[2], -p[1]]; })), blue);
  s.solid(Array.from({ length: 10 }, (_, k) => [foot[0] + Math.cos(k * .6283) * 1.45, foot[1] + Math.sin(k * .6283) * 1.45]), G + 5);
  for (let k = 0; k < 8; k++) { const w = k * Math.PI / 4 + .3, p = [foot[0] + Math.cos(w) * 2.1, foot[1] + Math.sin(w) * 2.1]; for (const [r, h, style] of [[.17, .04, { c: '#8d9092', r: .4, m: .7 }], [.12, .055, { c: '#dfe8ee', r: .3, glow: .9 }]]) s.face(Array.from({ length: 12 }, (_, i) => [p[0] + Math.cos(i * Math.PI / 6) * r, p[1] + Math.sin(i * Math.PI / 6) * r, Math.max(G, s.height(p)) + h]), style); }
}
