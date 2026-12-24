// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The Japanese Canadian War Memorial in Stanley Park: a limestone column on twelve granite petals, with a marble lantern on top that burns again since
// 1985. James Anderson Benzie, 1920. Place and height: federal laser scan. Petals, stone, lantern and the wall behind: Veterans Affairs Canada,
// register of memorials (veterans.gc.ca). Shape, posts and chains: Wikimedia Commons, category "Japanese Canadian War Memorial".
// Guessed: which way the first name plate looks, the relief on the shields and the depth of the flutes. 3D made with: Claude Opus 5.6
import { visited } from '../../../src/world/later.js';
import { place, stack, turned } from '../../../src/world/plinth.js';
import { plates } from '../../../src/world/plates.js';

export const PLAIN = [];                              // 'memorial'
export const at = { x: -799.65, y: 1833.15, radius: 5 };
const lime = { c: '#968e7f', r: .92, f: 3 }, pale = { c: '#a8a08f', r: .9, f: 3 }, worn = { c: '#86806f', r: .94, f: 3 }, granite = { c: '#aeb0ae', r: .8, f: 3 }, joint = { c: '#77766f', r: .95 }, marble = { c: '#dedbd2', r: .55 }, bronze = { c: '#2f4039', r: .6, m: .35 }, brown = { c: '#4d3c2a', r: .5, m: .5 }, iron = { c: '#17181a', r: .45, m: .4 }, flame = { c: '#d99a4e', r: .4, glow: .55 };
const { PI, cos, sin, abs } = Math, N = 12;

// the column with its lantern
function column(d, pt, z) {
  turned(d, pt, 0, 0, [[z(3.36), .375], [z(6.2), .355], [z(8.66), .315]], pale, { m: 40, flute: .065 });
  turned(d, pt, 0, 0, [[z(8.66), .315], [z(8.70), .345], [z(8.75), .345], [z(8.78), .32], [z(8.98), .37], [z(9.10), .46], [z(9.15), .49], [z(9.22), .49], [z(9.25), .38]], lime, { m: 16 });
  // the lantern: six sides of white marble, windows in them, and a roof whose corners turn up
  const six = (r, h, o = 0, up = 0) => Array.from({ length: 12 }, (_, i) => { const t = i / 12 * 2 * PI, c = i % 2 === 0, q = r * (c ? 1 : cos(PI / 6)) * (c ? 1 + o : 1); return pt(cos(t) * q, sin(t) * q, z(h + (c ? up : 0))); }), band = (a, b, style) => { for (let i = 0; i < 12; i++) { const j = (i + 1) % 12; d.panel(a[j], a[i], b[i], b[j], style); } };
  const lamp = [[.36, 9.25], [.36, 9.33], [.27, 9.36], [.255, 9.95], [.31, 9.98], [.33, 10.04]].map(([r, h]) => six(r, h)); lamp.slice(1).forEach((b, i) => band(lamp[i], b, marble));
  const roof = [[.33, 10.04, 0, 0], [.62, 10.06, .03, .11], [.64, 10.10, .03, .12], [.42, 10.21, .02, .04], [.24, 10.36, 0, .01], [.12, 10.44, 0, 0], [.13, 10.50, 0, 0], [.07, 10.56, 0, 0], [.01, 10.70, 0, 0]].map((q) => six(...q)); roof.slice(1).forEach((b, i) => band(roof[i], b, worn));
}
export function build(s) {
  const pt = place(at.x, at.y, .35, -.94), g = s.height([at.x, at.y]), z = (h) => g + h, ring = (r, n) => Array.from({ length: n }, (_, i) => pt(cos(i / n * 2 * PI) * r, sin(i / n * 2 * PI) * r));
  s.solid(ring(2.32, 12), z(.42)); s.solid(ring(.8, 8), z(3));
  if (PLAIN.includes('memorial')) { stack(s, pt, 0, 0, [[z(0), 4, 4], [z(.5), 4, 4]], granite); stack(s, pt, 0, 0, [[z(.5), .7, .7], [z(10), .7, .7]], lime); return; }
  s.lamp(...pt(0, 0, z(9.65)), 0, { reach: 9, power: .35, glow: false });
  // the low wall behind
  const arc = (r, n) => Array.from({ length: n + 1 }, (_, i) => { const t = PI * (1.14 + .72 * i / n); return pt(cos(t) * r, sin(t) * r); }); s.coping(arc(5.9, 18).map((p) => [...p, g]), .46, .34, { c: '#8d8a82', r: .95, f: 3 });
  visited(s, [at.x, at.y], 420, [(d) => column(d, pt, z), (d) => foot(d, pt, z), (d) => trim(d, pt, z)]);
}

function foot(s, pt, z) {
  // the drum of granite, then the petals: each rises towards the column and is arched, with a groove between
  turned(s, pt, 0, 0, [[z(-.2), 2.42], [z(.20), 2.42], [z(.20), 2.32], [z(.42), 2.32], [z(.46), 2.26]], granite, { m: N }); turned(s, pt, 0, 0, [[z(.455), 2.27], [z(.52), 1.9], [z(.72), .9]], joint, { m: 24 });
  const radii = [2.25, 2.22, 2.05, 1.7, 1.35, 1.02, .86], rise = [.44, .56, .635, .70, .765, .83, .84], m = 8;
  for (let k = 0; k < N; k++) { const mid = (k + .5) / N * 2 * PI, row = radii.map((r, j) => Array.from({ length: m + 1 }, (_, i) => { const t = -1 + 2 * i / m, a = mid + t * (PI / N - .022 / r - .018), h = rise[j] + (j ? .055 * (1 - t ** 4) - .02 : 0), R = r - (j < 2 ? .10 * t ** 4 : 0); return pt(cos(a) * R, sin(a) * R, z(h)); }));
    for (let j = 0; j + 1 < row.length; j++) for (let i = 0; i < m; i++) s.panel(row[j][i + 1], row[j][i], row[j + 1][i], row[j + 1][i + 1], granite); for (const i of [0, m]) for (let j = 0; j + 1 < row.length; j++) { const a = row[j][i], b = row[j + 1][i], c = [b[0], b[1], b[2] - .12], e = [a[0], a[1], a[2] - .12]; i ? s.panel(a, e, c, b, joint) : s.panel(e, a, b, c, joint); } }
  // the pedestal: a band for the words, the drum with its reliefs, a cornice, and a stepped foot for the column
  turned(s, pt, 0, 0, [[z(.78), .93], [z(.90), .93], [z(.92), .90], [z(1.22), .885], [z(1.24), .86], [z(1.30), .78], [z(1.38), .72], [z(1.42), .665], [z(2.44), .645], [z(2.47), .67], [z(2.50), .68], [z(2.56), .72], [z(2.60), .82], [z(2.66), .86], [z(2.72), .87], [z(2.735), .80], [z(2.76), .72], [z(2.82), .66], [z(2.92), .655], [z(2.95), .62], [z(3.02), .56], [z(3.10), .56], [z(3.13), .50], [z(3.18), .47], [z(3.23), .49], [z(3.28), .47], [z(3.32), .40], [z(3.36), .385]], lime, { m: 40 });
}

function trim(s, pt, z) {
  const round = (r) => (a, h, o = 0) => pt(sin(a) * (r + o), cos(a) * (r + o), z(h)), D = round(.655), P = plates(s, (p) => p);
  const curved = (a0, a1, h0, h1, o, style, n = 6) => { for (let i = 0; i < n; i++) { const a = a0 + (a1 - a0) * i / n, b = a0 + (a1 - a0) * (i + 1) / n; s.panel(D(a, h0, o), D(b, h0, o), D(b, h1, o), D(a, h1, o), style); s.panel(D(a, h1, o), D(b, h1, o), D(b, h1, -.02), D(a, h1, -.02), style); s.panel(D(b, h0, o), D(a, h0, o), D(a, h0, -.02), D(b, h0, -.02), style); } for (const [a, e] of [[a0, 1], [a1, -1]]) { const q = [D(a, h0, -.02), D(a, h0, o), D(a, h1, o), D(a, h1, -.02)]; s.panel(...(e > 0 ? q : q.reverse()), style); } };
  for (let k = 0; k < 4; k++) { const a = k * PI / 2;                                             // name plates on four sides, a garland over each, shields between
    curved(a - .56, a + .56, 1.60, 2.14, .012, bronze, 8); curved(a - .42, a + .42, 1.66, 2.08, .018, { c: '#3a4d45', r: .55, m: .35 }, 6); for (let i = 0; i < 9; i++) curved(a - .36, a + .36, 1.70 + i * .038, 1.712 + i * .038, .022, bronze, 4);
    if (!k) curved(a - .34, a + .34, 1.46, 1.55, .014, brown, 4);
    const line = Array.from({ length: 11 }, (_, i) => { const t = -1 + i / 5; return D(a + t * .60, 2.32 - .10 * (1 - t * t), .035); }); P.tube(line, line.map((_, i) => .034 + .022 * (1 - (i / 5 - 1) ** 2) + .005 * (i % 2)), pale, { m: 8 });
    for (const e of [-1, 1]) { const u = a + e * .64, drop = [[2.36, .03], [2.28, .048], [2.16, .03], [1.98, .036], [1.86, .05], [1.76, .055], [1.66, .035], [1.60, .012]]; P.tube(drop.map(([h]) => D(u, h, .02)), drop.map(([, r]) => r), pale, { m: 7 }); P.cap(D(u, 2.33, .03), [.055, .055, .055], pale, { m: 8, n: 5 }); }
    const b = a + PI / 4, shield = [[.11, 2.20], [.115, 2.0], [.10, 1.86], [.06, 1.76], [0, 1.70]]; for (let i = 0; i + 1 < shield.length; i++) { const [[w, h], [v, l]] = [shield[i], shield[i + 1]]; s.panel(D(b - v / .655, l, .045), D(b + v / .655, l, .045), D(b + w / .655, h, .045), D(b - w / .655, h, .045), pale); for (const e of [-1, 1]) { const q = [D(b + e * v / .655, l, .045), D(b + e * v / .655, l, -.02), D(b + e * w / .655, h, -.02), D(b + e * w / .655, h, .045)]; s.panel(...(e > 0 ? q : q.reverse()), lime); } } s.panel(D(b - .168, 2.20, .045), D(b + .168, 2.20, .045), D(b + .168, 2.20, -.02), D(b - .168, 2.20, -.02), pale);
    for (const h of [1.90, 1.98, 2.06]) curved(b - .12, b + .12, h, h + .022, .054, worn, 2); P.cap(D(b, 2.25, .03), [.06, .06, .045], pale, { m: 8, n: 5 }); }
  for (let i = 0; i < 48; i++) { const a = i / 48 * 2 * PI, w = .035, q = (o, t, h) => D(a + t * w, h, o); s.panel(q(.075, -1, 2.545), q(.075, 1, 2.545), q(.085, 1, 2.585), q(.085, -1, 2.585), worn); }
  // leaves round the head of the column
  for (let i = 0; i < 12; i++) { const a = i / 12 * 2 * PI, L = round(0); P.plate([[.335, 8.79], [.37, 8.92], [.43, 9.02], [.475, 9.03], [.485, 8.98]].map(([r, h]) => L(a, h, r)), [.13, .15, .13, .08, .02], pt(sin(a), cos(a)).map((v, j) => v - [at.x, at.y][j]).concat(0), pale, { curl: .5, m: 3 }); }
  // windows of the lantern, warm after dark
  for (let i = 0; i < 6; i++) { const a = (i + .5) / 6 * 2 * PI, r = .262 * cos(PI / 6) + .006, q = (t, h, o = 0) => pt(cos(a) * (r + o) - sin(a) * t, sin(a) * (r + o) + cos(a) * t, z(h)); s.panel(q(.06, 9.50), q(-.06, 9.50), q(-.06, 9.80), q(.06, 9.80), flame); for (const [t0, t1, h0, h1] of [[-.085, .085, 9.80, 9.83], [-.085, .085, 9.47, 9.50], [-.085, -.06, 9.50, 9.80], [.06, .085, 9.50, 9.80], [-.008, .008, 9.50, 9.80], [-.06, .06, 9.645, 9.66]]) s.panel(q(t1, h0, .012), q(t0, h0, .012), q(t0, h1, .012), q(t1, h1, .012), marble); }
  // twelve iron posts and the chain between them, and two stones with plates behind
  const R = 3.05, post = (i) => [cos((i + .5) / N * 2 * PI) * R, sin((i + .5) / N * 2 * PI) * R]; for (let i = 0; i < N; i++) { const [u, v] = post(i), [p, q] = post((i + 1) % N); turned(s, pt, u, v, [[z(0), .055], [z(.06), .055], [z(.08), .032], [z(.80), .03], [z(.82), .045], [z(.85), .045], [z(.86), .02]], iron, { m: 8 }); P.cap(pt(u, v, z(.91)), [.058, .058, .058], iron, { m: 10, n: 6 }); const line = Array.from({ length: 9 }, (_, k) => { const t = k / 8; return pt(u + (p - u) * t, v + (q - v) * t, z(.80 - .30 * 4 * t * (1 - t))); }); P.tube(line, line.map(() => .013), iron, { m: 4 }); }
  for (const e of [-1, 1]) { const a = PI * 1.5 + e * .62, u = cos(a) * 4.0, v = sin(a) * 4.0, q = pt(u, v), c = place(q[0], q[1], ...pt(0, 1).map((w, j) => w - [at.x, at.y][j])); stack(s, c, 0, 0, [[z(-.1), .86, .62], [z(.30), .84, .60]], granite, { solid: false, top: false });
    const f = [[-.42, .30], [.42, .30], [.40, .24], [-.40, .24]], k = (i, h) => c(...f[i], z(h)), b = [[-.42, -.30], [.42, -.30]]; s.panel(c(-.42, .30, z(.30)), c(.42, .30, z(.30)), c(.38, -.22, z(.86)), c(-.38, -.22, z(.86)), granite); s.panel(c(.42, -.30, z(.30)), c(-.42, -.30, z(.30)), c(-.38, -.22, z(.86)), c(.38, -.22, z(.86)), granite); s.raw([c(.42, .30, z(.30)), c(.42, -.30, z(.30)), c(.38, -.22, z(.86))].flatMap(([x, y, h]) => [x, h, -y]), granite); s.raw([c(-.42, -.30, z(.30)), c(-.42, .30, z(.30)), c(-.38, -.22, z(.86))].flatMap(([x, y, h]) => [x, h, -y]), granite);
    const on = (u, t) => { const v = .30 - .52 * t, h = .30 + .56 * t; return c(u, v + .012, z(h + .012)); }; s.panel(on(-.29, .18), on(.29, .18), on(.29, .84), on(-.29, .84), brown); }
}
