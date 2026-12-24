// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Bentall Centre on Burrard Street: two dark glass towers behind white concrete columns that run up to a frieze (1967 and 1969), a third
// tower with bands of glass (1974), a glass pavilion under a flat white roof, and a long pool with a bronze fountain.
// Measured in the 2016 federal laser scan: outlines and heights of all four (105.6, 91, 134 with a sloping top to 140.6, 30.8 m), the edge
// of the pool. Photos on Wikimedia Commons, looked at 2026-12-24: "One Bentall Centre Vancouver.jpg", Darren Kirby, 2010, "Bentall One & Two
// 2018.jpg", Wpcpey, "Bentall-ctrs.jpg" and "Bentall-3.jpg", Arnold C, 2006: five bays to a side, the frieze, columns with a groove, the third
// tower, the flat roof of the pavilion. Storeys: Wikipedia,
// Bentall Centre (read 2026-12-23). Fountain: public art registry of the City of Vancouver, no. 173.
// Guessed: recessed lobbies, shops, planters, shape and size of the fountain (4.6 m), all sides of the third tower's foot. 3D made with: Claude Opus 5.6
import { FINISH } from '../../../src/world/site.js';
import { Front, frame, near, rnd, walls } from '../../../src/world/front.js';
import { openLobby } from '../../../src/world/lobby.js';
import { row } from '../../../src/world/groundfloor.js';
import { PLAIN } from './public-art.js';

const white = { c: '#dedbd3', r: .75 }, groove = { c: '#b9b5ab', r: .85 }, shade = { c: '#26272a', r: .7 }, bronzed = [{ c: '#4d4538', r: .12, m: .3, glow: .7 }, { c: '#2c2b2d', r: .07, m: .5 }, { c: '#333236', r: .07, m: .5 }, { c: '#28292d', r: .08, m: .5 }], panel = { c: '#1f1f21', r: .2, m: .4 }, bar = { c: '#5b574f', r: .4, m: .5 }, roof = { c: '#a19d93', r: .95 }, soffit = { c: '#dcd8ce', r: .8, glow: .16 }, grey = { c: '#3d3b39', r: .5 }, metal = { c: '#8b8f91', r: .5, m: .3 }, curb = { c: '#cfccc2', r: .85 }, water = { c: '#2c3a3a', r: .08 }, falling = { c: '#ffffff', r: .5, glow: .1, thin: true }, earth = { c: '#4a3b2c', r: 1 }, bronze = { c: '#7a6c59', r: .42, m: .45 }, patina = { c: '#5c6d5f', r: .5, m: .4 }, stream = { c: '#eef4f5', r: .35, glow: .1 }, rock = { c: '#8a7f70', r: .9 };

// s runs along Burrard Street to the north-east, down towards the harbour, t away from it to the north-west
const O = [84, 149.1], A = 45.2 * Math.PI / 180, [CO, SI] = [Math.cos(A), Math.sin(A)], pt = (s, t, z) => { const p = [O[0] + s * CO - t * SI, O[1] + s * SI + t * CO]; if (z !== undefined) p.push(z); return p; };
const wall = (s0, t0, s1, t1) => frame(pt(s0, t0), pt(s1, t1)), box = (s0, t0, s1, t1) => [pt(s0, t0), pt(s1, t0), pt(s1, t1), pt(s0, t1)];
export const at = { x: 141, y: 194, radius: 85 };

export function build(s) {
  const F = new Front(s).glass(falling), lines = [], high = (q) => Math.max(...q.map((p) => s.height(p))) + .04;
  columns(s, F, lines, [101.5, -36.1, 139.5, 1.9], 100.2, 105.6, 19, [5, 5], high); columns(s, F, lines, [52.3, -24, 90, 6.7], 85.8, 91, 15, [5, 4], high);
  F.prism(box(113, -25, 129, -9), 105.2, 106.5, metal, roof).prism(box(129, -23, 134, -17), 105.2, 109.7, metal, roof).prism(box(64, -13, 77, -3), 90.6, 91.9, metal, roof).prism(box(57, -11, 62, -5), 90.6, 95.5, metal, roof);
  third(s, F, lines); pavilion(s, F, high); garden(s, F); F.done();
  near(s, pt(70, -5), 300, (d) => { const E = new Front(d); for (const [w, z0, z1, n, m, a, b, o] of lines) { for (let i = 1; i < n; i++) { const u = a + (b - a) * i / n; E.bar(w, u - .04, z0, u + .04, z1, o - .01, o + .09, bar); } for (let k = 1; k < m; k++) { const z = z0 + (z1 - z0) * k / m; E.bar(w, a, z - .04, b, z + .04, o - .01, o + .07, bar); } } E.done(); });
}

// A tower of white columns: the glass lies a metre behind them, under a frieze of narrow slots
function columns(s, F, lines, [s0, t0, s1, t1], head, top, floors, bays, high) {
  const plan = box(s0, t0, s1, t1), FOOT = 27, D = -1.05, foot = Math.min(...plan.map((p) => s.height(p))) - .6, W = 1.25;
  walls(plan).forEach((w, k) => {
    const n = bays[k % 2], b = (w.l - W) / n;
    for (let i = 0; i <= n; i++) for (const [z0, z1, back] of [[foot, FOOT, true], [FOOT, head, false]]) { const u = i * b, o = { top: false, under: false, back }; F.block(w, u, z0, u + .5, z1, D, 0, white, o).block(w, u + W - .5, z0, u + W, z1, D, 0, white, o).rect(w, u + .5, z0, u + W - .5, z1, -.16, groove); if (back) { const [x, y] = w(u + W / 2, 0, D / 2); s.solid(Array.from({ length: 4 }, (_, j) => [x + Math.cos(A + Math.PI / 4 + j * Math.PI / 2) * .8, y + Math.sin(A + Math.PI / 4 + j * Math.PI / 2) * .8]), FOOT); } }
    for (let i = 0; i < n; i++) {
      const a = i * b + W, e = (i + 1) * b, R = 1.35; F.glazing(w, a, e, FOOT, head, { bay: 1.28, floor: (head - FOOT) / floors, list: bronzed, lit: .2, id: k * 10 + i + floors * 50, line: null, d: D, spandrel: .95, under: panel }); lines.push([w, FOOT, head, Math.round((e - a) / 1.28), floors, a, e, D]);
      // the round shoulders where the columns meet the frieze
      for (const [c, d] of [[a, 1], [e, -1]]) for (let j = 0; j < 4; j++) { const q = [j, j + 1].map((v) => { const g = v / 4 * Math.PI / 2; return [c + d * R * (1 - Math.cos(g)), head - R + R * Math.sin(g)]; }), [m, r] = d > 0 ? q : [q[1], q[0]]; F.quad(w(m[0], m[1], 0), w(r[0], r[1], 0), w(r[0], head, 0), w(m[0], head, 0), white).quad(w(m[0], m[1], D), w(r[0], r[1], D), w(r[0], r[1], 0), w(m[0], m[1], 0), white); }
      F.quad(w(a + R, head, D), w(e - R, head, D), w(e - R, head, 0), w(a + R, head, 0), white);
    }
    // frieze
    const lo = head + .55, hi = top - 1.35, m = n * 6; F.rect(w, 0, head, w.l, lo, 0, white).rect(w, 0, hi, w.l, top, 0, white).rect(w, .3, lo, w.l - .3, hi, -.75, shade).quad(w(0, lo, 0), w(w.l, lo, 0), w(w.l, lo, -.75), w(0, lo, -.75), white).quad(w(0, hi, -.75), w(w.l, hi, -.75), w(w.l, hi, 0), w(0, hi, 0), white);
    for (let i = 0; i <= m; i++) { const u = i ? i === m ? w.l - .5 : i * w.l / m - .2 : 0; F.block(w, u, lo, u + (i % m ? .4 : .5), hi, -.75, 0, white, { top: false, under: false }); }
    F.block(w, 1, FOOT - .75, w.l - 1, FOOT, D - .2, D + .06, bar, { ends: false, back: true });
  });
  F.flat(plan.map((p) => [...p, top - .35]), roof).parapet(plan, top - .35, top, white, white, { t: .7 }); F.flat(plan.map((p) => [...p, FOOT]), soffit, false); s.roofs.push(top, 1, 4, ...plan.flat(), 0);
  const hall = box(s0 + 3.6, t0 + 3.6, s1 - 3.6, t1 - 3.6), FL = high(hall), mid = [(s0 + s1) / 2, (t0 + t1) / 2], L = s1 - s0 - 7.2, turn = A;
  openLobby(F, s, hall, FL, FOOT - .02, { core: box(mid[0] - 8, mid[1] - 5.5, mid[0] + 8, mid[1] + 5.5), doors: [[L / 2 - 4, L / 2 + 2], [6], [L / 2], [8]], bay: 2.1, bar: shade, rail: 2.9, soffit: false, desk: [...pt(mid[0] + 1, mid[1] - 8.4), turn], seats: [[...pt(s0 + 7, t0 + 7), turn], [...pt(s1 - 7, t0 + 7), turn], [...pt(s0 + 6.6, t1 - 8), turn - Math.PI / 2], [...pt(s1 - 6.6, t1 - 8), turn + Math.PI / 2]], id: floors }); s.solid(hall, FOOT);
}

function third(s, F, lines) {
  const plan = box(0, .4, 36.8, 46), foot = Math.min(...plan.map((p) => s.height(p))) - .8; darkTower(s, F, lines, plan, { LOW: 29, HEAD: 129, TOP: 134.2, floors: 25, id: 300, up: box(13, 13, 24, 33).map((p) => [...p, 140.6]) });
  walls(plan).forEach((w, k) => { if (k === 0) row(F, s, w, 29, ['Paper Jam Repairs', '', 'The Second Coffee'], { wall: white, ends: 1.4, high: 4 }); else if (k === 3) row(F, s, w, 29, ['Spare Umbrellas', 'Desk Lunch', '', 'Tie Rescue'], { wall: white, ends: 1.4, high: 4 }); else F.rect(w, 0, foot, w.l, 29, 0, white); });
}

// The later two towers of the centre: dark bands of glass between white corners, a white crown with a row of slots, a low pyramid for a roof
export function darkTower(s, F, lines, plan, { LOW, HEAD, TOP, floors, id, up }) {
  const slot = TOP - 2.6; s.solid(plan, TOP);
  walls(plan).forEach((w, k) => {
    F.glazing(w, .7, w.l - .7, LOW, HEAD, { bay: 1.5, floor: (HEAD - LOW) / floors, list: bronzed, lit: .2, id: id + k, line: null, d: -.12, spandrel: 1.7, under: panel }); lines.push([w, LOW, HEAD, Math.round(w.l / 3), floors, .7, w.l - .7, -.12]);
    for (const u of [0, w.l - .7]) F.block(w, u, LOW, u + .7, HEAD, -.12, 0, white, { top: false, under: false }); F.rect(w, 0, slot, w.l, TOP, 0, white).rect(w, 0, HEAD, w.l, slot, -.6, shade).quad(w(0, slot, -.6), w(w.l, slot, -.6), w(w.l, slot, 0), w(0, slot, 0), white).quad(w(0, HEAD, 0), w(w.l, HEAD, 0), w(w.l, HEAD, -.6), w(0, HEAD, -.6), white);
    const n = Math.round(w.l / 1.5); for (let i = 0; i <= n; i++) { const u = Math.min(w.l - .36, i * w.l / n); F.block(w, u, HEAD, u + .36, slot, -.6, 0, white, { top: false, under: false }); }
  });
  const low = plan.map((p) => [...p, TOP]); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; F.quad(low[i], low[j], up[j], up[i], roof); } F.flat(up, roof);
}

// The pavilion at Dunsmuir Street: one flat white roof over six squares, glass all round
function pavilion(s, F, high) {
  const hall = box(7.4, -33.6, 39.6, -13.4), R = box(5.4, -35.6, 41.6, -11.4), FL = high(hall); F.prism(R, 29.7, 30.8, white, roof, true); for (const x of [17.5, 29.2]) F.prism(box(x, -35.4, x + .6, -11.6), 30.75, 31.1, white, white); F.prism(box(5.6, -23.8, 41.4, -23.2), 30.75, 31.08, white, white);
  openLobby(F, s, hall, FL, 29.7, { core: box(18.6, -26.4, 28.4, -20.6), doors: [[14], [8.6], [6, 22], [9]], bay: 2.3, bar: shade, rail: 2.9, desk: [...pt(23.5, -29.4), A], seats: [[...pt(11.4, -17), A], [...pt(35.6, -17), A], [...pt(11.4, -30), A]], id: 9 }); s.solid(hall, 30.8);
  for (const x of [6.6, 18.2, 28.8, 40.4]) for (const t of [-34.6, -12.4]) { const [p, q] = pt(x, t), z = s.height([p, q]) - .5; s.box(p, q, z, .5, .5, 29.7 - z, white, A); }
}

function garden(s, F) {
  // the pool: a white rim to sit on, dark water, stones and reeds
  const [s0, t0, s1, t1] = [76.6, -38, 94.6, -29.4], T = 21.78, Z = 21.5, low = 20.2; for (const q of [[s0, t0, s1, t0 + .55], [s0, t1 - .55, s1, t1], [s0, t0 + .55, s0 + .55, t1 - .55], [s1 - .55, t0 + .55, s1, t1 - .55]]) F.prism(box(...q), low, T, curb);
  F.flat(box(s0 + .5, t0 + .5, s1 - .5, t1 - .5).map((p) => [...p, Z]), water); s.solid(box(s0, t0, s1, t1), T); for (let x = s0 + 1.2; x < s1 - 2; x += 3.7) for (const t of [t0 + .28, t1 - .28]) F.prism(box(x, t - .26, x + 2.2, t + .26), T - .02, T + .2, curb);
  for (const [x, t, r] of [[79.4, -35.8, .42], [81.6, -31.4, .3], [91.6, -36, .36], [92.4, -31.2, .5], [89.8, -31, .24], [82.4, -36.4, .26]]) { const [p, q] = pt(x, t); s.kit.ball(r, rock, p, Z + .02, -q, 9); }
  for (let i = 0; i < 16; i++) s.shrub(...pt(78.2 + rnd(i, 1) * 2.4, -33.4 + rnd(i, 2) * 2.6), Z - .05, .32, .8 + rnd(i, 3) * .5);
  const art = pt(86, -34); if (PLAIN.includes('pioneers')) { s.box(...art, Z - .1, 1.6, 1.6, 4.4, bronze, A); } else fountain(s, F, art, Z);
  // white planters and benches along Burrard Street and Pender Street
  for (const [a, b, c, d] of [[53, -37.8, 65.6, -36.4], [53, -31.4, 58.2, -29.6], [61.6, -35, 65.6, -30], ...[0, 1, 2, 3].map((i) => [140.9, -25 + i * 5.4, 143.7, -21.8 + i * 5.4])]) { const q = box(a, b, c, d), g = Math.min(...q.map((p) => s.height(p))) - .3, h = Math.max(...q.map((p) => s.height(p))) + .55; F.prism(q, g, h, curb, earth); s.solid(q, h); const n = Math.round((c - a) * (d - b) * 1.5); for (let i = 0; i < n; i++) s.shrub(...pt(a + .35 + rnd(i, a, 1) * (c - a - .7), b + .35 + rnd(i, a, 2) * (d - b - .7)), h - .08, .36 + rnd(i, a, 3) * .2, .45 + rnd(i, a, 4) * .4); }
}

// Fountain of the Pioneers, George Tsutakawa, 1969: four legs, a bowl that opens into six leaves, above it a hollow ring. Water falls from
// the ring into the bowl and between the leaves into the pool
function fountain(s, F, [x, y], Z) {
  const at = (a, r, h) => [x + Math.cos(a) * r, y + Math.sin(a) * r, Z + h], six = Math.PI / 3, turn = A;
  const sheet = (g, us, vs, st) => { for (let i = 0; i < us.length - 1; i++) for (let j = 0; j < vs.length - 1; j++) { const q = (o) => [g(us[i], vs[j], o), g(us[i + 1], vs[j], o), g(us[i + 1], vs[j + 1], o), g(us[i], vs[j + 1], o)], a = q(0), b = q(.05); F.quad(...a, st).quad(b[3], b[2], b[1], b[0], bronze); } };
  for (let k = 0; k < 4; k++) { const a = turn + Math.PI / 4 + k * Math.PI / 2, P = [[.82, -.25], [.6, .42], [.36, .95], [.2, 1.5]]; for (let i = 0; i < 3; i++) s.rod(at(a, ...P[i]), at(a, ...P[i + 1]), .15 - i * .008, patina, 8); }
  const ring = Array.from({ length: 25 }, (_, i) => i * Math.PI / 12), bowl = [[.1, 1.38], [.5, 1.44], [.84, 1.68], [1.05, 2]], leaf = [[1.05, 2, .5], [1.1, 2.05, .42], [1.17, 2.15, .355], [1.27, 2.32, .31], [1.36, 2.56, .28], [1.42, 2.82, .255], [1.44, 3.1, .215]];
  sheet((a, j, o) => at(a, bowl[j][0] - o, bowl[j][1] + (j < 2 ? o : 0)), ring, [0, 1, 2, 3], patina);
  for (let k = 0; k < 6; k++) { const m = turn + k * six, g = (u, j, o) => at(m + u * leaf[j][2] * six, leaf[j][0] - o, leaf[j][1]); sheet(g, [-1, -.6, -.2, .2, .6, 1], [0, 1, 2, 3, 4, 5, 6], bronze); for (let j = 0; j < 6; j++) F.quad(g(1, j, 0), g(1, j, .05), g(1, j + 1, .05), g(1, j + 1, 0), bronze).quad(g(-1, j, .05), g(-1, j, 0), g(-1, j + 1, 0), g(-1, j + 1, .05), bronze); F.quad(g(-1, 6, 0), g(1, 6, 0), g(1, 6, .05), g(-1, 6, .05), bronze); }
  s.kit.cyl(.17, .2, 1.95, 10, bronze, x, Z + 2.42, -y); F.flat(ring.slice(0, 24).map((a) => at(a, .95, 1.93)), water);
  // the ring lies on its side: one looks through it from the street
  const C = [Math.cos(turn), Math.sin(turn)], head = (a, v, o, ra = .92, rb = .6, deep = .46, zc = 3.98) => { const f = 1 - .24 * v * v, r = f - o; return [x + C[0] * Math.cos(a) * ra * r - C[1] * v * deep, y + C[1] * Math.cos(a) * ra * r + C[0] * v * deep, Z + zc + Math.sin(a) * rb * r]; }, V = [1, .5, 0, -.5, -1];
  sheet((a, v, o) => head(a, v, o), ring, V, bronze); sheet((a, v, o) => head(a, v, o * 3, .28, .24, .2, 3.95), ring, V, bronze); for (const v of [1, -1]) for (let i = 0; i < 24; i++) { const q = [head(ring[i], v, 0), head(ring[i], v, .05), head(ring[i + 1], v, .05), head(ring[i + 1], v, 0)]; F.quad(...(v > 0 ? q : q.reverse()), bronze); } s.kit.cyl(.1, .4, .36, 10, bronze, x, Z + 4.34, -y);
  // water
  const veil = (a, r0, h0, r1, h1, w0, w1, st = falling) => { const g = (t, e) => { const r = r0 + (r1 - r0) * t, h = h0 + .05 * t - (h0 + .05 - h1) * t * t, w = (w0 + (w1 - w0) * t) * e; return [x + Math.cos(a) * r - Math.sin(a) * w, y + Math.sin(a) * r + Math.cos(a) * w, Z + h]; }; for (let i = 0; i < 6; i++) F.quad(g((i + 1) / 6, -1), g((i + 1) / 6, 1), g(i / 6, 1), g(i / 6, -1), st); };
  const foam = []; for (let k = 0; k < 6; k++) { const a = turn + (k + .5) * six; veil(a, 1, 2.05, 2.05, 0, .24, .16); veil(a, 1.02, 2.06, 2.08, 0, .13, .05, stream); veil(a, .99, 2.03, 2.02, 0, -.13, -.05, stream); const [p, q] = at(a, 2.08, 0); F.flat(Array.from({ length: 9 }, (_, i) => [p + Math.cos(i * .698) * (.3 + rnd(k, i) * .22), q + Math.sin(i * .698) * (.3 + rnd(k, i) * .22), Z + .03]), falling); foam.push([p, q, Z + .12]); } for (const a of [turn + Math.PI / 2, turn - Math.PI / 2]) for (const e of [-.5, .5]) { veil(a + e, .45, 3.52, .85, 2, .14, .11); veil(a + e, .47, 3.53, .87, 2, .07, .04, stream); veil(a + e, .44, 3.51, .84, 2, -.07, -.04, stream); }
  s.sparks(foam, { c: '#7cc8ff', size: .9, power: .9 }); s.lamp(...at(turn - 1, 1.7, 0), 1.6, { reach: 8, power: .8, glow: false });
}
