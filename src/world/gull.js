// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// A gull seen from close by: a glaucous-winged gull, 65 cm from bill to tail and 1.4 m across the wings, white with a pale grey back.
// It is one body that goes from folded to open wings feather by feather, walks, runs, flies, and holds its head still between two
// steps. The pose follows only from the numbers of the gull, never from the clock, so the same numbers give the same picture anywhere.
// To change it: this file is the shape and its pose, gullskin.js the colours, feathers and the shade at its feet, gullview.js which gull
// gets it, life/gulls.js where it goes. The film and the player steer it only through the numbers that pose() takes: keep their names and
// what they mean. Limits: at most 11,000 triangles, 3,000 for phones (fine = 0), all points in one shape, no pictures.
// 3D made with: Claude Opus 5.6. Own design from sizes and colours in https://audubon.org/field-guide/bird/glaucous-winged-gull (61 to
// 76 cm, wings 130 to 150 cm) and https://allaboutbirds.org/guide/Glaucous-winged_Gull/species-compare (read 2026-12-24), and
// from looking at, not copying, photos of living birds on Wikimedia Commons.
import * as THREE from 'three';
import { STAND, strideLength } from './gait.js';

const { sin, cos, sqrt, max, min, abs, hypot, atan2, acos, PI } = Math, D = PI / 180, SIDES = [1, -1];
const mix = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => min(b, max(a, v)), smooth = (t) => { const u = clamp(t, 0, 1); return u * u * (3 - 2 * u); };
const BODY = 0, BILL = 2, EYE = 3, RIM = 4, COVERT = 5, PRIMARY = 6, SECONDARY = 7, TERTIAL = 8, TAIL = 9, LEG = 10;

// rings of the body from the tail to the breast: x, middle, half width, height above and below the middle
const TRUNK = [[-.262, .012, .001, .001, .001], [-.238, .010, .030, .012, .015], [-.195, .006, .052, .026, .034], [-.135, .002, .070, .045, .060], [-.065, 0, .083, .060, .079], [.000, 0, .088, .066, .088], [.048, 0, .086, .065, .090], [.085, 0, .078, .060, .085]];
// between two rings along a smooth curve, so that the outline shows no corners
const smoothRing = (R, x, o) => { let i = 0; while (i < R.length - 2 && R[i + 1][0] < x) i++; const p = R[max(0, i - 1)], a = R[i], b = R[i + 1], q = R[min(R.length - 1, i + 2)], h = b[0] - a[0], t = clamp((x - a[0]) / h, 0, 1), t2 = t * t, t3 = t2 * t; for (let k = 1; k < 5; k++) { const u = (b[k] - p[k]) / (b[0] - p[0]) * h, v = (q[k] - a[k]) / (q[0] - a[0]) * h; o[k] = (2 * t3 - 3 * t2 + 1) * a[k] + (t3 - 2 * t2 + t) * u + (3 * t2 - 2 * t3) * b[k] + (t3 - t2) * v; } return o; };
const trunk = (x, o) => smoothRing(TRUNK, x, o);
// the head from the cheeks to the root of the bill, and both halves of the bill: x, middle, half width, height above and below
const SKULL = [[-.006, 0, .0330, .0345, .0350], [.008, .0003, .0330, .0338, .0342], [.020, 0, .0308, .0314, .0328], [.032, -.0012, .0264, .0280, .0302], [.044, -.0032, .0208, .0232, .0262], [.055, -.0048, .0153, .0182, .0206], [.063, -.0056, .0120, .0144, .0152], [.071, -.0062, .0090, .0112, .0112]], TURN = .068;      // TURN: m along the nape in which the neck becomes the head
const UPPER = [[.056, -.0050, .0100, .0115, .0036], [.072, -.0060, .0084, .0108, .0030], [.088, -.0070, .0070, .0102, .0026], [.103, -.0086, .0058, .0096, .0024], [.112, -.0110, .0047, .0086, .0026], [.1185, -.0150, .0034, .0068, .0028], [.1225, -.0195, .0012, .0032, .0020]], LOWER = [[.054, -.0100, .0090, .0030, .0075], [.074, -.0105, .0074, .0026, .0074], [.090, -.0112, .0062, .0024, .0092], [.100, -.0120, .0052, .0022, .0092], [.109, -.0135, .0034, .0020, .0052], [.116, -.0150, .0010, .0010, .0014]];
// the open wing: half span, front edge, back edge of the small feathers that cover it
const ARM = [[.030, .085, -.062], [.080, .080, -.054], [.140, .078, -.046], [.200, .085, -.036], [.255, .097, -.022], [.300, .104, -.008], [.340, .092, .000], [.380, .068, .004], [.415, .044, .004], [.440, .022, .004]], WRIST = .30, ROOT = .05, TOP = .050;

// the foot of a leg that is drawn in: along the body, up, to the side, and how far its toes are turned from pointing forward
const TUCK = [-.138, -.050, .026, 3.36];

// Where the head is on the body, the way it nods and turns. on: how far it is ahead of a step
const headOf = ({ o, up, n, pitch, peck, head, lean, on }) => ({ hx: mix(mix(.232, mix(.222, .196, n), up) + on, .262, peck), hy: mix(mix(.020 + .035 * max(0, pitch), mix(.146, .076, n), up), -.062, peck), nod: -lean * .92 - .75 * peck, yaw: head * (1 - o * .7) * (1 - peck) });
// The end of the bill, for what it carries: [ahead, to the left, above the middle of the body], of a gull of size 1. p: as for pose()
export function billOf({ open = 0, legs = 1, tread = 1, v = 0, pitch = 0, neck = .35, head = 0, peck = 0, swim = 0 }) {
  const o = smooth(open), walk = tread * (1 - swim) * min(1, abs(v) / .25), run = tread * smooth((abs(v) - .7) / 1.2), up = 1 - o * (1 - .15 * legs), lean = pitch + (1 - o) * (mix(.30, .19, walk) * (1 - swim) + .02 - .08 * run) - .22 * peck;
  const { hx, hy, nod, yaw } = headOf({ o, up, n: clamp(neck, 0, 1), pitch, peck, head, lean, on: 0 }), l = .108, bend = (mix(mix(.10, .88 - .14 * neck, up), nod + .30, peck) - nod) / 2, ex = hx - cos(nod + bend) * TURN;      // the head turns about the end of the neck
  const X = hx + cos(nod) * l + sin(nod) * .012 - ex, x = ex + cos(yaw) * X, y = hy + sin(nod) * l - cos(nod) * .012; return [cos(lean) * x - sin(lean) * y, X * sin(yaw), sin(lean) * x + cos(lean) * y];
}

const P = new Float64Array(3), Q = new Float64Array(3), T = new Float64Array(5);
const ALIKE = [];      // what is the same on every gull is kept once: the pattern of its feathers and how its points hang together
export class GullBody {
  // fine: 1 for the camera of a film and for laptops, 0 for phones
  constructor(scene, mat, fine = 1) {
    this.fold = mat.userData.fold;
    this.n = 0; this.idx = []; this.look = []; this.parts = []; const F = fine ? 1 : 0; this.fine = F;
    // body and neck in one skin, then the head
    const across = F ? 36 : 14; this.across = across; this.trunkRows = F ? 18 : 9; this.neckRows = F ? 18 : 6; this.turnRows = F ? 12 : 5; this.headRows = F ? 14 : 7; this.skin = this.grid(this.trunkRows + this.neckRows + this.turnRows + this.headRows, across, true, (i, j, n) => [BODY, i / (n - 1), j / across]);
    const b = F ? 10 : 6; this.bill = [UPPER, LOWER].map((r, q) => this.grid(r.length, b, true, (i, j) => [BILL + q * .5, (r[i][0] - .054) / .07, j / b]));
    this.eyes = SIDES.map(() => [this.grid(F ? 9 : 4, F ? 14 : 6, true, (i, j, n) => [EYE, i / (n - 1), 0]), this.grid(4, F ? 16 : 6, true, (i) => [RIM, i / 3, 0])]);
    this.span = F ? 17 : 9; this.loop = F ? 16 : 10; this.wings = SIDES.map(() => ({ arm: this.grid(this.span, this.loop, true, (i, j, n) => [COVERT, i / (n - 1), j / (this.loop - 1)]), feathers: FEATHERS.map((f) => this.grid(F ? 8 : 5, F ? 5 : 3, false, (i, j, n, m) => [f.kind + f.i / 16 * .98, i / (n - 1), j / (m - 1) * 2 - 1])) }));
    this.tail = Array.from({ length: 12 }, (_, k) => this.grid(F ? 9 : 4, F ? 5 : 3, false, (i, j, n, m) => [TAIL + k / 16, i / (n - 1), j / (m - 1) * 2 - 1]));
    this.legs = SIDES.map(() => ({ at: [0, 0, 0], thigh: this.grid(5, F ? 10 : 6, true, (i) => [BODY, .4 + i * .02, 0]), shank: this.grid(5, F ? 8 : 5, true, (i) => [LEG, i / 4, 0]), toes: [0, 1, 2, 3].map(() => this.grid(4, F ? 6 : 4, true, (i) => [LEG, 1 + i / 3, 0])), web: this.grid(4, F ? 9 : 5, false, (i) => [LEG, 2 + i / 3, 0]) }));
    const g = this.g = new THREE.BufferGeometry(); this.pos = new Float32Array(this.n * 3); this.nor = new Float32Array(this.n * 3); g.setIndex(this.idx); const dyn = (a) => new THREE.BufferAttribute(a, 3).setUsage(THREE.DynamicDrawUsage); g.setAttribute('position', dyn(this.pos)); g.setAttribute('normal', dyn(this.nor));
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(this.look), 3)); const kit = new Float32Array(this.n * 4); for (let i = 0; i < this.n; i++) kit[i * 4] = .7; g.setAttribute('kit', new THREE.BufferAttribute(kit, 4)); this.rest = new Float32Array(this.n * 3); g.setAttribute('rest', new THREE.BufferAttribute(this.rest, 3)); this.idx = g.index.array; this.look = null;
    // where each point lies on a gull with spread wings: the pattern of the feathers is tied to that
    this.pose({ open: 1, legs: 0, ground: false, calm: true }); this.outside(); this.rest.set(this.pos); const same = ALIKE[F] ||= [g.attributes.color, g.attributes.kit, g.attributes.rest, g.index]; ['color', 'kit', 'rest'].forEach((n, i) => g.setAttribute(n, same[i])); g.setIndex(same[3]); this.rest = null; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1.1); this.m = new THREE.Mesh(g, mat); this.m.visible = false; this.m.castShadow = this.m.receiveShadow = true; this.m.rotation.order = 'YXZ'; scene.add(this.m);
  }
  // n rows of m points each; `look` gives zone, along and across for the skin. Gives back the number of its first point
  grid(n, m, closed, look) { const o = this.n; this.parts.push([this.idx.length, closed]); for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) this.look.push(...look(i, j, n, m)); for (let i = 0; i < n - 1; i++) for (let j = 0; j < (closed ? m : m - 1); j++) { const a = o + i * m + j, b = o + i * m + (j + 1) % m, c = a + m, d = b + m; this.idx.push(a, c, b, b, c, d); } this.n += n * m; return o; }
  // turns each skin so that it looks outwards, and each feather upwards: shadows need to know
  outside() {
    const p = this.pos, I = this.idx; this.parts.forEach(([from, closed], k) => { const to = this.parts[k + 1]?.[0] ?? I.length; let v = 0, c = [0, 0, 0]; for (let i = from; i < to; i++) for (let q = 0; q < 3; q++) c[q] += p[I[i] * 3 + q] / (to - from);
      for (let i = from; i < to; i += 3) { const [a, b, d] = [I[i] * 3, I[i + 1] * 3, I[i + 2] * 3], u = [0, 1, 2].map((q) => p[b + q] - p[a + q]), w = [0, 1, 2].map((q) => p[d + q] - p[a + q]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; v += closed ? n[0] * (p[a] - c[0]) + n[1] * (p[a + 1] - c[1]) + n[2] * (p[a + 2] - c[2]) : n[1]; }
      if (v < 0) for (let i = from; i < to; i += 3) [I[i + 1], I[i + 2]] = [I[i + 2], I[i + 1]]; }); this.normals();
  }
  put(k, x, y, z) { k *= 3; const p = this.pos; p[k] = x; p[k + 1] = y; p[k + 2] = z; }

  // The pose from the numbers of one gull, into the shape. open: wings 0 folded to 1 spread, legs: 0 drawn in to 1 down, tread: how
  // much the legs take steps, stride: 0 to 1 for two of them at v metres a second. With its legs down it beats its wings only as far
  // down as the ground allows. patter: 1 when it lifts its feet in turn without getting anywhere. The middle of the body is at 0; feet stand at -STAND
  pose({ open = 0, legs = 1, tread = 1, stride = 0, v = 0, power = 0, beat = 0, bank = 0, pitch = 0, neck = .35, head = 0, peck = 0, gape = 0, swim = 0, patter = 0, ground = true, calm = false }) {
    if (!ground && tread === 1) tread = 0;
    const o = smooth(open), walk = tread * (1 - swim) * min(1, abs(v) / .25), run = tread * smooth((abs(v) - .7) / 1.2), up = 1 - o * (1 - .15 * legs), low = 1 - .75 * legs, F = this.fine, W = this.across; if (this.fold) this.fold.value = 1 - o;
    const lean = pitch + (1 - o) * (mix(.30, .19, walk) * (1 - swim) + .02 - .08 * run) - .22 * peck, cb = cos(bank), sb = sin(bank), cp = cos(lean), sp = sin(lean), feet = max(walk, patter * tread * (1 - swim)), bob = (1 - o) * (-.004 * feet * abs(sin(stride * PI * 2)) - .010 * run);
    const place = (k, x, y, z) => { const y1 = cb * y - sb * z, z1 = sb * y + cb * z; this.put(k, cp * x - sp * y1, sp * x + cp * y1 + bob, z1); };
    // the head stays where it is while the body moves on, then catches up: once for each step
    const two = (stride * 2) % 1, sway = strideLength(v) * .2 * walk * (1 - run), still = sway * (two < .4 ? .5 - two / .4 : smooth((two - .4) / .6) - .5), n = clamp(neck, 0, 1);
    const { hx, hy, nod, yaw } = headOf({ o, up, n, pitch, peck, head, lean, on: still + sway * .3 });
    // The skin in one piece: the trunk, a curve through the neck, a bend at the nape, and the head up to its bill. `end` is the direction
    // in which the neck arrives; the bend always has the same length, so that nothing is pinched when the neck stands up
    const end = mix(mix(.10, .88 - .14 * n, up), nod + .30, peck), bend0 = end - nod, C = this.trunkRows, N = this.neckRows, B = this.turnRows, H = this.headRows, cn = cos(nod), sn = sin(nod); let ax = hx + cn * SKULL[0][0], ay = hy + sn * SKULL[0][0];
    const ring = (i, x, y, dir, w, hu, hd, turn, px) => { const tx = cos(dir), ty = sin(dir), ct = cos(turn), st = sin(turn); for (let j = 0; j < W; j++) { const a = j / W * PI * 2, s = sin(a), c = cos(a), q = s * (s > 0 ? hu : hd), z = c * w, X = x - ty * q - px; place(this.skin + i * W + j, px + ct * X + st * z, y + tx * q, ct * z - st * X); } };
    // backwards along the bend, to where the neck ends
    const way = (t) => mix(t, smooth(t), .5), arc = []; { let x = ax, y = ay; for (let i = 0; i < B; i++) { const h = TURN / B, m = (i + .5) / B, e = (i + 1) / B; x -= cos(nod + bend0 * way(m)) * h; y -= sin(nod + bend0 * way(m)) * h; arc.push([x, y, nod + bend0 * way(e), e]); } } const [ex, ey] = arc.at(-1), tight = min(1, max(0, bend0) / 1.2);
    trunk(TRUNK.at(-1)[0], T); const slim = mix(.78, 1, up), thin = mix(.93, 1, up), b0 = TRUNK.at(-1)[0], w0 = T[2] * thin, hump = (x) => x > .005 ? up * (1 - peck) * .020 * ((x - .005) / .080) ** 2 : 0, u0 = T[3] + hump(b0), d0 = T[4] * slim; trunk(b0 - .012, T); const su = (u0 - T[3] - hump(b0 - .012)) / .012, sd = (T[4] * slim - d0) / .012;
    for (let i = 0; i < C; i++) { const u = i / (C - 1), x = mix(TRUNK[0][0], b0, u < .12 ? u * u / .24 + u * .5 : u); trunk(x, T); ring(i, x, T[1], 0, T[2] * thin, T[3] + hump(x), T[4] * slim, 0, 0); }
    // The neck hangs between two lines, the nape and the throat. Both leave the trunk in its own direction and arrive in that of the head,
    // and each ring reaches from one to the other: so none cuts into the next one, however far the neck is drawn in
    const line = (x0, y0, slope, x3, y3, h1, h2) => { const c = hypot(x3 - x0, y3 - y0), l = hypot(1, slope), x1 = x0 + c * h1 / l, y1 = y0 + c * h1 * slope / l, x2 = x3 - cos(end) * c * h2, y2 = y3 - sin(end) * c * h2; return (t) => { const u = 1 - t, a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, d = t * t * t; return [a * x0 + b * x1 + c * x2 + d * x3, a * y0 + b * y1 + c * y2 + d * y3]; }; };
    const HU = .0380, HD = .0435, nape = line(b0, u0, su, ex - sin(end) * HU, ey + cos(end) * HU, mix(.33, .30, up), mix(.33, .45, up)), throat = line(b0, -d0, sd, ex + sin(end) * HD, ey - cos(end) * HD, mix(.42, .64, up), mix(.42, .40, up));
    for (let i = 0; i < N; i++) { const t = (i + 1) / N, [ax, ay] = nape(t), [bx, by] = throat(t), L = hypot(ax - bx, ay - by), f = mix(d0 / (u0 + d0), HD / (HU + HD), t); ring(C + i, mix(bx, ax, f), mix(by, ay, f), atan2(bx - ax, ay - by), mix(w0, .0405, mix(smooth(t ** .92), t * .45 + smooth(t) * .55, up)) + .004 * sin(t * PI) * up, L * (1 - f), L * f, yaw * .30 * smooth(t), ex); }
    for (let i = 0; i < B - 1; i++) { const [x, y, dir, e] = arc[B - 2 - i], q = 1 - e, k = smooth(q), out = sin(q * PI); ring(C + N + i, x, y, dir, mix(.0405, SKULL[0][2], k) + .0006 * out, mix(.0380, SKULL[0][3], k) - .0035 * out * tight, mix(.0435, SKULL[0][4], k), yaw * mix(.30, 1, k), ex); }
    const cy = cos(yaw), sy = sin(yaw), onHead = (k, x, y, z) => { const X = hx + cn * x - sn * y - ex, Y = hy + sn * x + cn * y; place(k, ex + cy * X + sy * z, Y, cy * z - sy * X); };
    for (let i = 0; i <= H; i++) { const x = mix(SKULL[0][0], SKULL.at(-1)[0], (i / H) ** .9); smoothRing(SKULL, x, T); for (let j = 0; j < W; j++) { const a = j / W * PI * 2, s = sin(a), c = cos(a); onHead(this.skin + (C + N + B - 1 + i) * W + j, x, T[1] + s * (s > 0 ? T[3] : T[4]), c * T[2]); } }
    const loft = (o_, list, m) => list.forEach(([x, y, w, a, b], i) => { for (let j = 0; j < m; j++) { const t = j / m * PI * 2, s = sin(t); onHead(o_ + i * m + j, x + .005, y + s * (s > 0 ? a : b), cos(t) * w); } }); loft(this.bill[0], UPPER, F ? 10 : 6); loft(this.bill[1], gape > 0 ? LOWER.map(([x, y, w, a, b]) => [x, y - (x - .05) * .62 * gape, w, a, b]) : LOWER, F ? 10 : 6);
    const skin = (x, y) => { smoothRing(SKULL, x, T); return T[2] * sqrt(max(0, 1 - ((y - T[1]) / T[3]) ** 2)); };      // half the width of the head there
    this.eyes.forEach(([ball, rim], q) => {      // a dark eye between two lids, a little longer than high
      const s = SIDES[q], n1 = F ? 9 : 4, m = F ? 14 : 6, m2 = F ? 16 : 6, at = (k, b, u, v, out) => { const x = .0215 + cos(b) * u, y = .0098 + sin(b) * v; onHead(k, x, y, s * (skin(x, y) + out)); };
      for (let i = 0; i < n1; i++) for (let j = 0; j < m; j++) { const a = i / (n1 - 1) * PI * .5; at(ball + i * m + j, j / m * PI * 2 * s, .0055 * sin(a), .0052 * sin(a), .0018 * cos(a) - .0003); } for (let i = 0; i < 4; i++) for (let j = 0; j < m2; j++) at(rim + i * m2 + j, j / m2 * PI * 2 * s, [.0050, .0054, .0060, .0070][i], [.0045, .0049, .0055, .0063][i], [.0004, .0010, .0008, -.0004][i]); });
    // wings: the lift of the arm, and the bend of the hand that follows a moment later
    const t = beat * PI * 2, under = (v) => v < 0 ? v * low : v, down = under(sin(t)), lag = under(sin(t - 1.1)), lift = (.13 * (1 - power) + power * (down * .62 + .12)) * o + (calm ? -.13 : 0), bend = (-.30 * low * (1 - power) + power * lag * .55 - .06 * power) * o * .8 + (calm ? .24 : 0), rise = power * max(0, cos(t)) * o, load = o * (.35 * (1 - power) + power * (.25 - .75 * cos(t)));
    SIDES.forEach((s, q) => this.wing(this.wings[q], s, o, lift, bend, rise, load, place)); const fan = o * (.10 + .25 * max(0, min(1, pitch * 2)) + .10 * (1 - power));
    const rowsT = F ? 9 : 4, colsT = F ? 5 : 3; this.tail.forEach((g0, k) => {
      const c = (k - 5.5) / 5.5, a = c * (.050 + fan), L = .142 - .014 * c * c, y0 = .012 + .012 * (1 - o) - .0011 * abs(k - 5.5), side = c < 0 ? -1 : 1; for (let i = 0; i < rowsT; i++) for (let j = 0; j < colsT; j++) { const u = 1 - (1 - i / (rowsT - 1)) ** 1.6, v = j / (colsT - 1) * 2 - 1, w = .0150 * min(1, .55 + u * 1.6) * (u > .86 ? sqrt(max(.0, 1 - ((u - .86) / .14) ** 2)) : 1) * v, x = -.200 - cos(a) * L * u + sin(a) * w, z = c * .016 + sin(a) * L * u * 1.12 + cos(a) * w;
        place(g0 + i * colsT + j, x, y0 - .012 * u * u - .0016 * v * side + .0010 * (1 - v * v) - .035 * o * z * z / .05 * u, z); } });
    SIDES.forEach((s, q) => this.leg(this.legs[q], s, q, { legs, tread, stride, v, walk: feet, run, patter, swim, place, cp, sp, bob, lean })); this.normals();
  }

  // One wing. Each feather knows its place on the open and on the folded wing; in between it swings around its root like a fan
  wing(w, s, o, lift, bend, rise, load, place) {
    const F = this.fine, f = 1 - o, soft = (r) => { const d = r - (WRIST - ROOT); return d > .05 ? d : d < -.05 ? 0 : (d + .05) * (d + .05) / .2; };
    const flap = (k, x, y, z) => { const r = z - ROOT; if (r > 0 && o > 0) { const h = soft(r), a = lift, b = lift + bend, y1 = y - TOP, near = r - h, m = h > 0 ? min(1, h / .05) : 0, n = mix(a, b, m); z = ROOT + near * cos(a) + h * cos(b) - y1 * sin(n); y = TOP + near * sin(a) + h * sin(b) + y1 * cos(n); } place(k, x, y, z * s); };
    // on the folded wing: a place on the flank, `a` around the body, 0 at its side and 90 degrees on its back
    const flank = (x, a, off, out) => { trunk(min(x, .055), T); const sink = x > .055 ? (x - .055) * .7 : 0; out[0] = x; out[1] = T[1] + sin(a) * ((a > 0 ? T[3] : T[4]) + off - sink); out[2] = cos(a) * (T[2] + off - sink); return out; };
    const n = this.span, m = this.loop, hand = rise * .10; for (let i = 0; i < n; i++) {
      const e = i / (n - 1), z = mix(ARM[0][0], ARM.at(-1)[0], e); let q = 0; while (q < ARM.length - 2 && ARM[q + 1][0] < z) q++; const t = (z - ARM[q][0]) / (ARM[q + 1][0] - ARM[q][0]), front = mix(ARM[q][1], ARM[q + 1][1], t) - hand * max(0, z - WRIST) * 2, back = mix(ARM[q][2], ARM[q + 1][2], t) - hand * max(0, z - WRIST) * 2, a = mix(92, -14, e ** .9) * D, ff = .022 + .040 * sin(min(1, e * 1.35) * PI * .5) - .030 * smooth((e - .7) / .3), fb = mix(-.125, -.150, sin(e * PI)) + .035 * smooth((e - .75) / .25);
      for (let j = 0; j < m; j++) {
        const g = j / (m - 1) * 2 - 1, c = g * g * .999, top = g < 0, thick = (top ? .012 : -.004) * sqrt(max(0, 1 - c)) * (c < .02 ? sqrt(c / .02) : 1) * (1 - e * .45), X = mix(front, back, c), root = 1 - smooth(e / .16), Y = TOP + thick + .010 * sin(c * PI) * (1 - e * .6) - .020 * root * (1 - .6 * c), off = top ? -.0045 + .0125 * smooth(c / .22) * (1 - .55 * smooth((c - .7) / .3)) * (1 - .8 * smooth((e - .84) / .16)) : -.006; flank(mix(ff, fb, c), a, c > .985 ? .0015 : off, Q); flap(w.arm + i * m + j, mix(Q[0], X - .024 * root * (1 - c), o), mix(Q[1], Y, o), mix(Q[2], z, o));
      }
    }
    const rows = F ? 8 : 5, cols = F ? 5 : 3; for (const [k, h] of FEATHERS.entries()) {
      flank(h.fold[0], h.fold[1] * D, h.fold[2], P); let dx = h.tip[0] - P[0], dy = h.tip[1] - P[1], dz = h.tip[2] - P[2], l = hypot(dx, dy, dz); dx /= l; dy /= l; dz /= l; const a = h.a + rise * h.swing, ox = cos(a), oz = sin(a), x0 = mix(P[0], h.root[0] - hand * max(0, h.root[1] - WRIST) * 2, o), y0 = mix(P[1], TOP + h.y, o), z0 = mix(P[2], h.root[1], o); dx = mix(dx, ox, o); dy = mix(dy, 0, o); dz = mix(dz, oz, o); l = hypot(dx, dy, dz) || 1; dx /= l; dy /= l; dz /= l;
      // the flat of the feather: up on the open wing, away from the body on the folded one
      const fa = h.fold[1] * D; let nx = 0, ny = mix(sin(fa) * .9 + .1, 1, o), nz = mix(cos(fa), 0, o); const dot = nx * dx + ny * dy + nz * dz; nx -= dot * dx; ny -= dot * dy; nz -= dot * dz; l = hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l; const wx = dy * nz - dz * ny, wy = dz * nx - dx * nz, wz = dx * ny - dy * nx;
      for (let i = 0; i < rows; i++) { const u = 1 - (1 - i / (rows - 1)) ** 1.5, len = h.len + f * (h.more || 0), wide = h.wide * (.55 + .45 * smooth(u * 4)) * mix(1, .62, f * h.close) * (u > h.point ? sqrt(max(0, 1 - ((u - h.point) / (1 - h.point)) ** 2)) : 1) + .0004, bow = h.bow * u * u * o, droop = load * h.flex * u * u; for (let j = 0; j < cols; j++) { const v = j / (cols - 1) * 2 - 1, q = v * wide + bow, r = (1 - v * v) * wide * .13; flap(w.feathers[k] + i * cols + j, x0 + dx * len * u + wx * q + nx * r, y0 + dy * len * u + wy * q + ny * r + droop, z0 + dz * len * u + wz * q + nz * r); } }
    }
  }

  // One leg. On the ground the foot stands still while the body passes over it, then swings forward. In the air the leg belongs to the
  // body, however that is tilted, and is drawn in along the belly until only the foot shows under the tail. All of it is worked out as
  // the body sees it, where up is the gull's back, and `place` puts it into the world like everything else
  leg(g, s, q, { legs, tread, stride, v, walk, run, patter, swim, place, cp, sp, bob, lean }) {
    const F = this.fine, duty = mix(.62, .42, run), D2 = strideLength(v) * duty / 2 * (1 - .9 * patter), w = ((stride + q * .5) % 1 + 1) % 1, on = w < duty, u = on ? w / duty : (w - duty) / (1 - duty), step = on ? 1 - 2 * u : -cos(u * PI), high = on ? 0 : sin(u * PI) * mix(.030, .055, run), e = smooth(legs), held = tread * e * (1 - swim), oar = w * PI * 2;
    // on the water both feet paddle in turn below it: pushed back spread, brought forward hanging
    const X0 = mix(.016 + step * D2 * walk + s * .009 * (1 - walk), -.020 + .042 * cos(oar), swim), Y0 = mix(-STAND + high * walk, -.128 + .016 * sin(oar), swim), c0 = on && !swim ? 0 : mix(sin(u * PI) * .9 * walk, .85 + .6 * sin(oar), swim), Z0 = s * mix(.042, .024, walk * (1 - .7 * patter)), turned = (x, y) => [cp * x + sp * (y - bob), cp * (y - bob) - sp * x], [gx, gy] = turned(X0, Y0 + .006);
    const ax0 = mix(TUCK[0], mix(X0, gx, held), e), ay0 = mix(TUCK[1], mix(Y0 + .006, gy, held), e), fz = mix(s * TUCK[2], Z0, e); let curl = mix(TUCK[3], c0 + lean * held, e);
    // hip, knee hidden in the feathers, heel, toes
    const hx = -.004, hy = -.012, hz = s * .036, L1 = .098, L2 = .082; let ax = ax0, ay = ay0, dx = ax - hx, dy = ay - hy, l = hypot(dx, dy, fz - hz); const far = (L1 + L2) * .995; if (l > far) { const w1 = fz - hz, k = sqrt(max(0, far * far - w1 * w1)) / hypot(dx, dy); dx *= k; dy *= k; ax = hx + dx; ay = hy + dy; l = far; if (on && tread > .5) curl = Math.asin(clamp((sp * (ax - ax0) + cp * (ay - ay0)) / .062, 0, 1)) + lean * held; } const c = clamp((L1 * L1 + l * l - L2 * L2) / (2 * L1 * l), -1, 1), a = atan2(dy, dx) - acos(c), kx = hx + cos(a) * L1, ky = hy + sin(a) * L1, kz = mix(hz, fz, .6);
    const tube = (o, rows, m, A, B, r) => { const X = B[0] - A[0], Y = B[1] - A[1], Z = B[2] - A[2], L = hypot(X, Y, Z) || 1, ux = -Y / L, uy = X / L; for (let i = 0; i < rows; i++) for (let j = 0; j < m; j++) { const t = i / (rows - 1), b = j / m * PI * 2, R = r(t); place(o + i * m + j, A[0] + X * t + ux * cos(b) * R, A[1] + Y * t + uy * cos(b) * R, A[2] + Z * t + sin(b) * R); } };
    tube(g.thigh, 5, F ? 10 : 6, [hx, hy, hz], [mix(hx, kx, .80), mix(hy, ky, .80), mix(hz, kz, .8)], (t) => mix(.036, .0070, smooth(t ** .8)) * (1 - .3 * t)); tube(g.shank, 5, F ? 8 : 5, [mix(hx, kx, .74), mix(hy, ky, .74), mix(hz, kz, .74)], [kx, ky, kz], (t) => .0048 + .0014 * t); const m = F ? 8 : 5; for (let i = 1; i < 5; i++) for (let j = 0; j < m; j++) { const t = (i - 1) / 3, b = j / m * PI * 2, R = (i === 1 ? .0066 : i === 4 ? .0058 : .0045), X = ax - kx, Y = ay - ky, L = hypot(X, Y) || 1; place(g.shank + i * m + j, kx + X * t - Y / L * cos(b) * R * 1.15, ky + Y * t + X / L * cos(b) * R * 1.15, mix(kz, fz, t) + sin(b) * R * .8); }
    // three toes with skin between them, and a small one behind; they hang when the foot is off the ground
    g.at[0] = ax; g.at[1] = ay; g.at[2] = fz; const cu = cos(curl), su = sin(curl), toe = (ang, len, t) => { const x = cos(ang) * len * t, z = sin(ang) * len * t * (1 - .45 * clamp(curl - lean * held, 0, 1)); return [ax + cu * x, ay - su * x - .0025 * t, fz + z]; }, spread = [[.46 * s, .060], [0, .068], [-.50 * s, .056], [PI, .014]];
    g.toes.forEach((o_, k) => tube(o_, 4, F ? 6 : 4, [ax, ay, fz], toe(...spread[k], 1), (t) => .0040 * (1 - .62 * t))); const cols = F ? 9 : 5; for (let i = 0; i < 4; i++) for (let j = 0; j < cols; j++) { const t = i / 3, b = j / (cols - 1) * 2, k = min(1, Math.floor(b)), r = b - k, A = toe(...spread[k], t * .96), B = toe(...spread[k + 1], t * .96), dip = 1 - .16 * sin(r * PI) * t; place(g.web + i * cols + j, ax + (mix(A[0], B[0], r) - ax) * dip, mix(A[1], B[1], r) - .001, fz + (mix(A[2], B[2], r) - fz) * dip); }
  }
  normals() {
    const p = this.pos, n = this.nor, I = this.idx; n.fill(0); for (let i = 0; i < I.length; i += 3) { const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3, ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; n[a] += x; n[a + 1] += y; n[a + 2] += z; n[b] += x; n[b + 1] += y; n[b + 2] += z; n[c] += x; n[c + 1] += y; n[c + 2] += z; }
    for (let i = 0; i < n.length; i += 3) { const l = hypot(n[i], n[i + 1], n[i + 2]) || 1; n[i] /= l; n[i + 1] /= l; n[i + 2] /= l; } this.g.attributes.position.needsUpdate = this.g.attributes.normal.needsUpdate = true;
  }
}

// kind, number, on the open wing: root [forward, out], direction from straight ahead, length, half width; on the folded one: place on the flank and where its tip points
const FEATHERS = [];
for (let i = 0; i < 10; i++) { const t = i / 9; FEATHERS.push({ kind: PRIMARY, i, root: [mix(.045, .018, t), mix(.305, .432, t)], a: mix(176, 109, t ** 1.1) * D, len: .165 + .120 * t ** .85, wide: mix(.0215, .0150, t), y: -.0010 * i - .001, point: .62, bow: -.012 * t, flex: .05 * (.4 + t), swing: .30 * t, close: 1, fold: [mix(-.095, -.070, t), mix(34, 14, t), -.002 - .0006 * i], tip: [-.37, .036 - .003 * t, -.004], more: .028 }); }
for (let i = 0; i < 13; i++) { const t = i / 12; FEATHERS.push({ kind: SECONDARY, i, root: [mix(.028, -.010, sin(t * PI * .5)), mix(.292, .085, t)], a: mix(177, 181, t) * D, len: mix(.158, .128, t), wide: .0185, y: -.0004 * (13 - i), point: .80, bow: .002, flex: .012, swing: 0, close: .6, fold: [-.060, mix(18, 36, t), .001], tip: [-.30, .042, .012] }); }
for (let i = 0; i < 5; i++) { const t = i / 4; FEATHERS.push({ kind: TERTIAL, i, root: [-.020, mix(.095, .052, t)], a: mix(181, 197, t) * D, len: mix(.134, .098, t), wide: .0215, y: .0010 + .0004 * i, point: .60, bow: 0, flex: .006, swing: 0, close: .1, fold: [-.062 + .014 * t, mix(26, 84, t), .0005 + .0005 * i], tip: [-.27, mix(.040, .048, t), mix(.030, -.002, t)], more: .040 }); }
