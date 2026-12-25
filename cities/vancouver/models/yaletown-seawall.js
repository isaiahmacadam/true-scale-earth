// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// What the walk along False Creek in Yaletown is known by: three glass shelters at the corner of the quay, the concrete ring at David Lam
// Park, the towers of Street Light at the foot of Davie Street, the spaceship on the shore at Coopers' Park, and the great brush that
// stands on a pile in the water off David Lam Park.
// Places, sizes and heights: federal laser scan 2018. Looks: photos on Wikimedia Commons (David Lam Park waterfront 2026 by Canmenwalker,
// False Creek 5548866673 and 5549427404 of 2011 by Guilhem Vellut), and the texts in the city's register of public art,
// https://opendata.vancouver.ca/explore/dataset/public-art, read December 2026: a bronze spaceship crusted by the sea, a brush of stainless steel
// with solar panels on a steel pile, balanced by two large floats. Guessed: the glass shelters but for their place and size, what is behind and
// inside, the joints, how the beams of Street Light cross, the legs of the spaceship, the arms of the brush beyond the scan. The red benches: the artist's words in the city's list of public art. 3D made with: Claude Opus 5.6
// The artworks belong to their artists and stay outside the open licence, see CREDITS.md. PLAIN turns one of them back into a bare shape.
import { FINISH } from '../../../src/world/site.js';
import { visited } from '../../../src/world/later.js';

export const PLAIN = { ring: false, streetLight: false, timeTop: false, brush: false, red: false };
export const at = { x: 60, y: -1410, radius: 420 };

const concrete = { c: '#a19d94', r: .9, finish: FINISH.concrete }, pale = { c: '#b3aea3', r: .88, finish: FINISH.concrete }, dark = { c: '#4b4a47', r: .55, m: .5 }, pane = { c: '#a9c4b8', r: .08 };
const bronze = { c: '#4d443b', r: .5, m: .55 }, plate = { c: '#4a3d33', r: .6, m: .4, finish: FINISH.bars }, lime = { c: '#c3bdae', r: .85, finish: FINISH.stone }, crust = { c: '#b9b7a6', r: .95, finish: FINISH.concrete }, weed = { c: '#6f7058', r: .95, finish: FINISH.concrete };
const { cos, sin, PI, hypot, max } = Math, ring = (x, y, r, n = 24, a = 0) => Array.from({ length: n }, (_, k) => [x + cos(a + k / n * 2 * PI) * r, y + sin(a + k / n * 2 * PI) * r]);
const flat = (...p) => p.flatMap(([x, y, z]) => [x, z, -y]), add = (a, b, k = 1) => a.map((v, i) => v + b[i] * k), unit = (a) => { const l = hypot(...a) || 1; return a.map((v) => v / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

// a straight piece of steel from a to b, `w` wide and `t` thick, `lie` is the direction of its width; the far end may be narrower
function bar(s, a, b, w, t, style, lie = [0, 0, 1], w1 = w) {
  const d = unit(add(b, a, -1)), n = unit(cross(d, lie)), u = cross(n, d), at = (p, i, j, k) => add(add(p, u, i * k / 2), n, j * t / 2), A = [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([i, j]) => at(a, i, j, w)), B = [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([i, j]) => at(b, i, j, w1));
  for (let k = 0; k < 4; k++) { const m = (k + 1) % 4; s.panel(A[m], A[k], B[k], B[m], style); } s.panel(B[0], B[1], B[2], B[3], style); s.panel(A[3], A[2], A[1], A[0], style);
}
function ibeam(s, a, b, size, style, lie) { const d = unit(add(b, a, -1)), n = unit(cross(d, lie)), u = cross(n, d); bar(s, a, b, size, size * .12, style, lie); for (const e of [-1, 1]) bar(s, add(a, u, e * size / 2), add(b, u, e * size / 2), size * .8, size * .12, style, n); }
// a round body from [height, radius]
function turned(s, x, y, rows, style, n = 28) {
  const P = []; for (let j = 0; j < rows.length - 1; j++) { const [z0, r0] = rows[j], [z1, r1] = rows[j + 1], A = ring(x, y, r0, n), B = ring(x, y, r1, n); for (let k = 0; k < n; k++) { const m = (k + 1) % n; P.push(...flat([...A[k], z0], [...A[m], z0], [...B[m], z1], [...A[k], z0], [...B[m], z1], [...B[k], z1])); } } s.raw(P, style);
}

// A concrete post on three steps carries a fan of steel ribs, and on it lies a square of glass. The three stand at the tip of the quay, edge to edge.
const SHELTERS = [[-109.1, -1493.4], [-98.7, -1493.4], [-103.9, -1498.6]], HALF = 2.95, R2 = Math.SQRT1_2, turn = (x, y, u, v) => [x + (u - v) * R2, y + (u + v) * R2];
function shelter(s, x, y) {
  const z = s.height([x, y]), sq = (h) => [[-h, -h], [h, -h], [h, h], [-h, h]].map(([u, v]) => turn(x, y, u, v)); [[1.35, .16], [1, .32], [.68, .48]].forEach(([h, top], i) => s.prism(sq(h), z + top - (i ? .16 : .5), z + top, pale, { solid: true }));
  s.prism(sq(.27), z + .48, z + 2.75, concrete, { solid: true }); s.prism(sq(.35), z + 2.62, z + 2.84, dark); const rim = 3.86;
  for (let k = 0; k < 16; k++) { const a = (k + .5) / 16 * 2 * PI, c = cos(a), n = sin(a), e = (HALF - .25) / Math.max(Math.abs(c), Math.abs(n)); bar(s, [...turn(x, y, c * .2, n * .2), z + 2.8], [...turn(x, y, c * e, n * e), z + rim - .1], .34, .07, dark, [0, 0, 1], .16); }
  for (const [u0, v0] of [[-1, -1], [0, -1], [0, 0], [-1, 0]]) { const g = .035, q = [[u0, v0], [u0 + 1, v0], [u0 + 1, v0 + 1], [u0, v0 + 1]].map(([u, v]) => [...turn(x, y, u * HALF + (u === u0 ? g : -g), v * HALF + (v === v0 ? g : -g)), z + rim]); s.panel(...q, pane, s.glass).panel(...[...q].reverse().map((p) => [p[0], p[1], p[2] - .02]), pane, s.glass); }
}

// Waiting for Low Tide, Don Vaughan, 1996: a ring on six columns at the edge of the pond, 9.8 m wide, its top 4.8 m above the stones
const RING = [-266.92, -1411.37];
function waiting(s) {
  const [x, y] = RING, r0 = 3.62, r1 = 4.88, z0 = 5.42, z1 = 6.78, n = 48, A = ring(x, y, r0, n), B = ring(x, y, r1, n), P = [];
  for (let k = 0; k < n; k++) { const m = (k + 1) % n, q = (a, b, c, d) => P.push(...flat(a, b, c, a, c, d)); q([...B[k], z0], [...B[m], z0], [...B[m], z1], [...B[k], z1]); q([...A[m], z0], [...A[k], z0], [...A[k], z1], [...A[m], z1]); q([...B[k], z1], [...B[m], z1], [...A[m], z1], [...A[k], z1]); q([...A[k], z0], [...A[m], z0], [...B[m], z0], [...B[k], z0]); }
  s.raw(P, concrete);
  for (let k = 0; k < 6; k++) { const a = (k + .25) / 6 * 2 * PI, c = [x + cos(a) * 4.25, y + sin(a) * 4.25]; s.rod([...c, .2], [...c, z0 + .02], .36, concrete, 18); s.solid(ring(...c, .36, 8), z0); if (!PLAIN.ring) { const u = [-sin(a), cos(a)], v = [cos(a), sin(a)], f = (i, j) => [c[0] + u[0] * i + v[0] * j, c[1] + u[1] * i + v[1] * j]; s.prism([f(-1.3, -.75), f(1.3, -.75), f(1.3, .95), f(-1.3, .95)], .3, 1.98, pale); } }
}

// Street Light, Bernie Miller and Alan Tregebov, 1997: six bronze towers of beams on limestone bases, with perforated plates that throw a picture on the ground
const TOWERS = [[91.8, -1317.6, 88.8, -1313.2], [94, -1317, 93, -1314.4], [96.6, -1316.6, 97, -1313.9], [98.8, -1316.4, 100, -1313], [101.6, -1314.8, 102.4, -1311.4], [103.9, -1315.4, 105.8, -1309.6]];
function streetLight(s) {
  for (const [x, y, u, v] of TOWERS) {
    const z = s.height([x, y]), top = z + 11.5, d = unit([u - x, v - y, 0]), n = [-d[1], d[0], 0], side = (k, h, o = 0) => [x + d[0] * k + n[0] * o, y + d[1] * k + n[1] * o, z + h];
    s.prism([[-2.3, -.42], [.9, -.42], [.9, .42], [-2.3, .42]].map(([k, o]) => side(k, 0, o).slice(0, 2)), z - .4, z + 1.2, lime, { solid: true }); if (PLAIN.streetLight) { s.rod(side(0, 1.2), side(0, 11.5), .2, bronze); continue; }
    for (const o of [-.34, .34]) { ibeam(s, side(-.2, 1.2, o), [x, y, top], .24, bronze, d); ibeam(s, side(-1.9, 1.2, o), side(1.3, 8.2, o * .6), .2, bronze, n); }
    const L = hypot(u - x, v - y) + 1.2; for (const h of [5.2, 7.5, 8.7]) ibeam(s, side(-.6, h), side(L, h), .18, bronze, [0, 0, 1]); ibeam(s, side(.1, 9.8), side(L, 5.2), .16, bronze, n); ibeam(s, side(0, 5.2), side(L, 8.7), .16, bronze, n);
    const a = side(L, 5.2, -1.15), b = side(L, 5.2, 1.15), up = (p) => [p[0], p[1], z + 8.7]; s.panel(a, b, up(b), up(a), plate, s.lace); s.panel(b, a, up(a), up(b), plate, s.lace); for (const [p, q] of [[a, b], [up(a), up(b)], [a, up(a)], [b, up(b)]]) bar(s, p, q, .1, .1, bronze, d);
  }
}

// Time Top, Jerry Pethick, 2006: a bronze spaceship that lay in the sea for two years until barnacles covered it. It stands on the shore on three legs
const SHIP = [385.4, -1337.9];
function timeTop(s) {
  const [x, y] = SHIP, z = Math.min(s.height(SHIP), 1.3) - .15, f = 4.95 - 1; turned(s, x, y, [[2.05, .05], [2.15, .42], [2.6, .72], [3.05, 1.08], [3.45, 1.4], [3.72, 1.56], [3.95, 1.55], [4.2, 1.36], [4.42, .98], [4.55, .6], [4.6, .3], [4.78, .24], [4.86, .33], [4.95, .28], [5.02, .02]], crust); if (PLAIN.timeTop) { s.rod([x, y, z], [x, y, 2.3], .4, crust); return; }
  for (let k = 0; k < 8; k++) { const a = k / 8 * 2 * PI; s.rod([x + cos(a) * 1.4, y + sin(a) * 1.4, f - .2], [x + cos(a) * .62, y + sin(a) * .62, f + .58], .035, weed, 5); }
  for (let k = 0; k < 3; k++) { const a = k / 3 * 2 * PI + .5, p = (r, h) => [x + cos(a) * r, y + sin(a) * r, h]; s.rod(p(1.0, 3.1), p(1.42, 2.0), .13, crust, 10); s.rod(p(1.42, 2.02), p(1.5, z - .3), .1, weed, 10); s.solid(ring(...p(1.46, 0).slice(0, 2), .16, 6), 2.6); }
}

// A steel pile in the water carries a mast like a calligraphy brush, clad in dark solar panels, and two arms that reach over to round
// floats. Tide and waves rock it. The scan caught the mast and the first half of both arms.
const BRUSH = [-137.5, -1504.8], STEM = [[-138.1, -1505.4, 4.1], [-135.5, -1502.5, 9.3]], ARMS = [[.404, .915], [.89, .455]];
function brush(s) {
  const [x, y] = BRUSH, steel = { c: '#9a958a', r: .42, m: .6 }, rust = { c: '#5d3a2c', r: .95 }, cell = { c: '#23262c', r: .3, m: .4 }, tuft = { c: '#cfd8d6', r: .15 };
  turned(s, x, y, [[-5, .32], [.5, .32]], { c: '#3b3a30', r: 1 }, 14); turned(s, x, y, [[.5, .3], [2.5, .28]], rust, 14); turned(s, x, y, [[2.5, .34], [3.3, .34], [3.5, .12], [3.5, 0]], steel, 14); s.solid(ring(x, y, .4, 8), 3.4);
  if (PLAIN.brush) return;
  const [a, b] = STEM, d = unit(add(b, a, -1)), L = hypot(...add(b, a, -1)), on = (t) => add(a, d, t), u = unit(cross(d, [0, 0, 1])), v = cross(d, u), rod = (p, q, r, st, n = 8) => s.rod(p, q, r, st, n);
  for (const [cx, cy] of ARMS) {
    const at = (e) => { const k = 2.6 + cos(e) * 4.66; return [x + cx * k, y + cy * k, max(.3, sin(e) * 4.4)]; }, n = 13;      // half an ellipse from the pile over to the float
    let last = [x, y, 3.45]; for (let k = 0; k <= n; k++) { const q = at(PI * (.68 - .65 * k / n)); rod(last, q, .1, steel, 8); last = q; }
    turned(s, last[0], last[1], [[-.5, .3], [-.3, .62], [0, .8], [.3, .8], [.6, .66], [.82, .42], [.94, .16], [.96, 0]], steel, 18);
  }
  rod([x, y, 3.45], on(.35), .1, steel); rod([x + .5, y + .55, 4.1], on(1.5), .07, steel);
  rod(on(-.45), on(.75), .2, steel, 12); for (let k = 0; k < 7; k++) { const g = k / 7 * 2 * PI, o = (r) => add(add([0, 0, 0], u, cos(g) * r), v, sin(g) * r); rod(add(on(-.4), o(.1)), add(on(-1.7), o(.24)), .018, tuft, 5); }      // the tuft of the brush, clear rods
  for (let k = 0; k < 4; k++) { const g = (k + .5) / 4 * 2 * PI, o = (r) => add(add([0, 0, 0], u, cos(g) * r), v, sin(g) * r); rod(add(on(.6), o(.2)), add(on(L), o(.035)), .022, steel, 5); }
  for (let k = 0; k < 9; k++) { const t = .95 + k * .5, w = .34 * (1 - t / L * .72); for (const [m, q] of [[u, v], [v, u]]) bar(s, on(t), on(t + .42), w, .05, cell, m); }
}

// Red Horizontal, Gisele Amantea, 2005: a line of red enamel in the upper part of long concrete benches beside the walk. On the real panels faint photos show
// the rooms of people who live here: they are left out, only panels of slightly different red stand for them. Where along the walk each bench stands is a guess
function redHorizontal(s) {
  const t = unit([47, 55, 0]), n = [-t[1], t[0]], reds = ['#8c1418', '#96191b', '#821217', '#901618'].map((c) => ({ c, r: .22 }));
  for (const [i, d] of [19.1, 26.6, 34.5, 43, 51.1, 59].entries()) {      // between the trees
    const m = [-333.5 + t[0] * d + n[0] * 4.7, -1478.7 + t[1] * d + n[1] * 4.7], z = s.height(m), p = (u, o, h) => [m[0] + t[0] * u + n[0] * o, m[1] + t[1] * u + n[1] * o, z + h], L = 2.7;
    s.prism([p(-L, -.27, 0), p(L, -.27, 0), p(L, .27, 0), p(-L, .27, 0)].map((q) => q.slice(0, 2)), z - .3, z + .46, concrete, { solid: true, top: pale });
    for (const e of [-1, 1]) for (let k = 0; k < 9; k++) { const a = -L + .06 + k * .588, b = a + .58, q = [p(a, .275 * e, .27), p(b, .275 * e, .27), p(b, .275 * e, .39), p(a, .275 * e, .39)]; s.panel(...(e < 0 ? q : [q[1], q[0], q[3], q[2]]), PLAIN.red ? concrete : reds[(i * 5 + k * 3 + e + 4) % 4]); }
  }
}

export function build(s) {
  visited(s, [-104, -1495], 420, SHELTERS.map(([x, y]) => (d) => shelter(d, x, y)), { solid: true });
  visited(s, RING, 420, [waiting], { solid: true });
  visited(s, [97, -1314], 380, [streetLight], { solid: true });
  visited(s, SHIP, 300, [timeTop], { solid: true });
  visited(s, BRUSH, 420, [brush], { solid: true });
  visited(s, [-315, -1454], 170, [redHorizontal], { solid: true });
}
