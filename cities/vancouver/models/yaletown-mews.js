// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Two passages between the towers of Yaletown and the seawall. South of Davie Street a long pool with a lotus of black granite, between
// double rows of clipped trees. Further east Coopers Mews: planks and slabs in the grass below a steel track that winds overhead and
// ends in five wooden barrels.
// Works of art: the untitled fountain, Al McWilliams, 2000, and Coopers Mews, Alan Storey, 2002; names and years from the city's register:
// https://opendata.vancouver.ca/explore/dataset/public-art, read December 2026. PLAIN turns each back into a simple shape.
// Places, sizes and heights: federal laser scan 2016, which shows every tree, the pool and the track. Looks: the texts in the register,
// which name the granite, the galvanized track, the planks and slabs and the five barrels in a row. Guessed: how the barrels are held, the number and the cut of the petals, the posts of the track, the
// benches' places, the months in which the water runs. The barrels make no steam and no music yet. 3D made with: Claude Opus 5.6
import * as THREE from 'three';
import { FINISH } from '../../../src/world/site.js';
import { visited } from '../../../src/world/later.js';
import { waterMaterial } from '../../../src/world/water.js';
import { jets } from '../../../src/world/jets.js';

export const at = { x: 305, y: -1210, radius: 110 }, PLAIN = { lotus: false, barrels: false };

const pale = { c: '#c9c6bd', r: .88, finish: FINISH.concrete }, slab = { c: '#aaa79e', r: .92, finish: FINISH.concrete }, black = { c: '#202225', r: .16 }, dull = { c: '#2b2d30', r: .4 }, soil = { c: '#4a4038', r: 1 }, floor = { c: '#23333a', r: .5 };
const plank = ['#8d7358', '#7d664e', '#99805f'].map((c) => ({ c, r: .85, finish: FINISH.boards })), stave = { c: '#6b4a30', r: .8, finish: FINISH.boards }, hoop = { c: '#6f7577', r: .45, m: .6 }, zinc = { c: '#9da4a7', r: .42, m: .6 };
const { cos, sin, PI, hypot, abs } = Math;

// --- the pool: it lies along the passage, a little turned against north -----------------------------------------------
const C = [249, -1193.6], A = [.235, .972], q = (l, w) => [C[0] + A[0] * l + A[1] * w, C[1] + A[1] * l - A[0] * w], WATER = 4.98, RIM = 5.05;
const loop = (half, r, n = 20) => [1, -1].flatMap((e) => [...Array.from({ length: n + 1 }, (_, i) => q(e * (half + sin(PI * i / n) * r), e * cos(PI * i / n) * r)), ...[.5, 0, -.5].map((t) => q(e * half * t, -e * r))]);      // two round ends, the straight sides in short pieces, or the paving folds
const TREES = [[243.2, -1170.2], [241.8, -1176.2], [240.2, -1182.2], [238.8, -1187.8], [237.4, -1193.9], [236, -1199.8], [234.8, -1205.8], [247.2, -1171.2], [245.8, -1177.2], [244.2, -1183.2], [242.8, -1188.8], [241.4, -1194.8], [240.1, -1200.8], [238.8, -1206.8], [258.8, -1173.8], [257.8, -1179.8], [256.8, -1185.4], [255.8, -1191.4], [254.8, -1197.6], [253.8, -1203.3], [252.8, -1209.2], [262.8, -1174.2], [261.8, -1180.2], [260.8, -1186.2], [259.8, -1192.2], [258.8, -1198.2], [257.8, -1204], [256.8, -1209.8]];

let still;
function pool(s) {
  const out = loop(5.3, 6.5), rim = loop(5.3, 5.1), inner = loop(5.3, 4.75); s.clear(rim, WATER - .35); const close = (l) => [...l, l[0]], [a, b, c] = [out, rim, inner].map(close);
  s.run(a.map((p, i) => [p, [...b[i], RIM]]), pale, { step: 9 });
  for (let i = 0; i + 1 < b.length; i++) { s.panel([...b[i + 1], RIM], [...b[i], RIM], [...c[i], RIM], [...c[i + 1], RIM], dull); s.panel([...c[i], WATER - .4], [...c[i + 1], WATER - .4], [...c[i + 1], RIM], [...c[i], RIM], dull); }
  s.face(inner.map((p) => [...p, WATER - .38]), floor); const g = new THREE.ShapeGeometry(new THREE.Shape(inner.map(([x, y]) => new THREE.Vector2(x, y)))); g.rotateX(-PI / 2); g.translate(0, WATER, 0); s.extra.push(new THREE.Mesh(g, still ||= waterMaterial('lake')));
}

// A flower of polished stone: a round basin in the middle, two rings of petals with a serrated point that slope down to the water
function lotus(s) {
  const z = WATER, ring = (r, h, n = 24) => Array.from({ length: n }, (_, i) => [C[0] + cos(2 * PI * i / n) * r, C[1] + sin(2 * PI * i / n) * r, h]);
  if (PLAIN.lotus) return void s.prism(ring(2.4, 0).map((p) => p.slice(0, 2)), z - .3, z + .3, black);
  const [o, p, w] = [ring(.95, z + .62), ring(.7, z + .62), ring(.7, z + .5)]; o.forEach((_, i) => { const j = (i + 1) % o.length; s.panel([o[i][0], o[i][1], z - .3], [o[j][0], o[j][1], z - .3], o[j], o[i], black); s.panel(o[i], o[j], p[j], p[i], black); s.panel(p[j], p[i], w[i], w[j], black); }); s.face(w, { c: '#8fa3a6', r: .06 });
  for (const [n, turn, r0, r1, wide, z0, z1] of [[9, 0, .8, 2.5, .62, .52, .3], [9, .5, 1.3, 3.5, .8, .3, .1]]) for (let i = 0; i < n; i++) {
    const a = 2 * PI * (i + turn) / n, at = (r, t, h) => [C[0] + cos(a) * r - sin(a) * t, C[1] + sin(a) * r + cos(a) * t, z + h], fall = (r) => z0 + (z1 - z0) * (r - r0) / (r1 - r0), d = r1 - r0;
    const side = [[r0, wide * .4], [r0 + d * .45, wide], [r0 + d * .7, wide * .86], [r0 + d * .74, wide * .62], [r0 + d * .86, wide * .52], [r0 + d * .88, wide * .3]], line = [...side.map(([r, t]) => [r, -t]), [r1, 0], ...[...side].reverse()];
    const top = line.map(([r, t]) => at(r, t, fall(r) - abs(t) * .1)), mid = side.map(([r]) => at(r, 0, fall(r) + .05)), tip = top[6];
    for (let k = 0; k + 1 < side.length; k++) { s.panel(top[k], top[k + 1], mid[k + 1], mid[k], black); s.panel(mid[k], mid[k + 1], top[11 - k], top[12 - k], black); } s.raw([mid[5], top[5], tip, mid[5], tip, top[7]].flatMap(([x, y, h]) => [x, h, -y]), black);
    top.forEach((e, k) => { const f = top[(k + 1) % top.length]; s.panel([e[0], e[1], e[2] - .16], [f[0], f[1], f[2] - .16], f, e, dull); });
  }
}

function garden(s) {
  // three rings of black granite let into the pale paving round the pool
  const lie = (p) => { const [x, y] = [p[0] - C[0], p[1] - C[1]], u = x * A[0] + y * A[1], w = x * A[1] - y * A[0], t = (hypot(Math.max(0, abs(u) - 5.3), w) - 5.1) / 1.4; return RIM + (s.height(p) - RIM) * Math.min(1, Math.max(0, t)) + .014; };
  for (const [l, w] of [[-11.1, 0], [0, 5.8], [11.1, 0]]) { const m = q(l, w), at = (i, r) => { const p = [m[0] + cos(PI * i / 12) * r, m[1] + sin(PI * i / 12) * r]; return [...p, lie(p)]; }; for (let i = 0; i < 24; i++) s.panel(at(i, .4), at(i, .52), at(i + 1, .52), at(i + 1, .4), black); }
  for (const [x, y] of TREES) { const z = s.height([x, y]) + .015, e = .55; s.face([[x - e, y - e, z], [x + e, y - e, z], [x + e, y + e, z], [x - e, y + e, z]], soil); }
}
const SEATS = [-8, -2, 4, 10].flatMap((l) => [[l, -7.2], [l, 7.2]]);
const seat = (s, solid) => { for (const [l, w] of SEATS) { const o = [[-1, -.24], [1, -.24], [1, .24], [-1, .24]].map(([i, j]) => q(l + i, w + j)), z = s.height(o[0]); if (solid) s.solid(o, z + .45); else { s.prism(o, z - .05, z + .45, black); } } };

// --- the mews --------------------------------------------------------------------------------------------------------
// the track in the scan, about four metres above the ground, from the street to the barrels
const TRACK = [[363, -1188.5], [364.3, -1194], [365.7, -1200], [365.2, -1205.5], [364.4, -1210], [365, -1214], [364.7, -1218], [366.2, -1224], [365.9, -1229], [366.3, -1234.5], [367.9, -1238.5], [368.5, -1241]], ROW = [368.55, -1242.9];
const curve = new THREE.CatmullRomCurve3(TRACK.map(([x, y]) => new THREE.Vector3(x, y, 0))), on = (t) => { const p = curve.getPointAt(t), d = curve.getTangentAt(t); return { p: [p.x, p.y], d: [d.x, d.y] }; };

function track(s) {
  const n = 46, high = (x, y) => s.height([x, y]) + 3.95, line = Array.from({ length: n + 1 }, (_, i) => { const { p, d } = on(i / n); return [p, d, high(...p)]; });
  for (const e of [-.16, .16]) for (let i = 0; i < n; i++) { const [a, b] = [line[i], line[i + 1]].map(([p, d, z]) => [p[0] - d[1] * e, p[1] + d[0] * e, z]); s.rod(a, b, .038, zinc, 6, true); }
  for (let i = 0; i <= n; i += 2) { const [p, d, z] = line[i]; s.rod([p[0] - d[1] * .16, p[1] + d[0] * .16, z], [p[0] + d[1] * .16, p[1] - d[0] * .16, z], .02, zinc, 4, true); }
  for (let k = 0; k < 8; k++) { const i = 1 + Math.round(k * (n - 4) / 7), [p, d, z] = line[i], e = k % 2 ? 1.25 : -1.25, f = [p[0] - d[1] * e, p[1] + d[0] * e], g = s.height(f); s.rod([...f, g - .1], [p[0] - d[1] * e * .55, p[1] + d[0] * e * .55, z + .35], .06, zinc, 8).rod([p[0] - d[1] * e * .55, p[1] + d[0] * e * .55, z + .35], [...p, z + .04], .045, zinc, 6); }
}

function walk(s) {
  const L = curve.getLength(), a = 12.5 / L, b = 1 - 3.2 / L; for (let t = a, k = 0; t < b; t += .62 / L, k++) { const { p, d } = on(t), wood = k % 3 === 1, half = 1.05 + .28 * sin(k * .55); s.box(p[0], p[1], s.height(p) - .06, .42, half * 2, .09, wood ? plank[k % 7 % 3] : slab, Math.atan2(d[1], d[0])); }
  for (let k = 0; k < 12; k++) { const y = ROW[1] + 2.05 - k * .373; s.box(ROW[0], y, s.height([ROW[0], y]) - .05, 1.9, .34, .1, plank[k % 3]); }
}

// five barrels side by side on two bent pipes, held by legs that lean apart, a tapering board above them
function barrels(s) {
  const g = s.height(ROW), y0 = ROW[1], z = (y) => g + 3.85 + .05 * (y - y0) ** 2, X = ROW[0]; if (PLAIN.barrels) return void s.box(X, y0, g + 3.5, 1, 3.9, .8, stave);
  for (let k = 0; k < 5; k++) {
    const y = y0 + (k - 2) * .8, h = z(y), n = 14, prof = [[-.5, .29], [-.3, .35], [0, .385], [.3, .35], [.5, .29]], p = (i, a) => [X + prof[i][0], y + cos(a) * prof[i][1], h + sin(a) * prof[i][1]];
    for (let j = 0; j < n; j++) { const a = 2 * PI * j / n, b = 2 * PI * (j + 1) / n; for (let i = 0; i < 4; i++) s.panel(p(i, a), p(i, b), p(i + 1, b), p(i + 1, a), stave); for (const [i, e] of [[0, .012], [1, .014], [3, .014], [4, .012]]) { const w = .025, r = prof[i][1] + e, c = (d, t) => [X + prof[i][0] * .97 + d, y + cos(t) * r, h + sin(t) * r]; s.panel(c(-w, a), c(-w, b), c(w, b), c(w, a), hoop); } }
    for (const [x, turn] of [[X - .47, -1], [X + .47, 1]]) { const l = Array.from({ length: n }, (_, j) => [x, y + cos(2 * PI * j / n) * .28, h + sin(2 * PI * j / n) * .28]); if (turn < 0) l.reverse(); for (let j = 1; j + 1 < n; j++) s.raw([l[0], l[j], l[j + 1]].flatMap(([a, b, c]) => [a, c, -b]), stave); }
  }
  for (const e of [-.3, .3]) for (let i = 0; i < 12; i++) { const a = y0 - 2.6 + i * 5.2 / 12, b = a + 5.2 / 12; s.rod([X + e, a, z(a) - .42], [X + e, b, z(b) - .42], .045, zinc, 6, true); }
  for (const y of [y0 - 1.9, y0 + 1.9]) for (const e of [-1, 1]) s.rod([X + e * 1.15, y + (y > y0 ? .5 : -.5), g - .1], [X + e * .3, y, z(y) - .42], .06, zinc, 8);
  for (let i = 0; i < 8; i++) { const a = y0 - 2.1 + i * .55, b = a + .55, w = (y) => .12 + .3 * sin((y - y0 + 2.1) / 4.4 * PI * .8), h = (y) => z(y) + .5 + .06 * (y - y0); s.slab([[X - w(a), a, h(a)], [X + w(a), a, h(a)], [X + w(b), b, h(b)], [X - w(b), b, h(b)]], .05, { top: plank[2], under: plank[1] }); }
}

export function build(s) {
  pool(s); for (const [x, y] of TREES) s.tree(x, y, 6.1, 1.95); seat(s, true); jets(s, [[...C, WATER + .5, .45, .3], [C[0] + .2, C[1] - .15, WATER + .5, .32, .3]], { drops: 120, reach: 90 });
  visited(s, C, 210, [lotus, garden, (d) => seat(d)]); visited(s, [366, -1215], 200, [track, walk, barrels]);
}
