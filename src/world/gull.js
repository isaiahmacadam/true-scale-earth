// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// A gull seen from close by: a glaucous-winged gull, 65 cm from bill to tail and 1.4 m across the wings, white with a pale grey back.
// It is one body that goes from folded to open wings feather by feather, walks, runs, flies, and holds its head still between two
// steps. The pose follows only from the numbers of the gull, never from the clock, so the same numbers give the same picture anywhere.
// 3D made with: Claude Opus 5.6. Own design from sizes and colours in https://audubon.org/field-guide/bird/glaucous-winged-gull (61 to
// 76 cm, wings 130 to 150 cm) and https://allaboutbirds.org/guide/Glaucous-winged_Gull/species-compare (read 2026-12-24).
import * as THREE from 'three';
import { STAND, strideLength } from './gait.js';
import { kitMaterial } from './kit.js';

const { sin, cos, sqrt, max, min, abs, hypot, atan2, acos, PI } = Math, D = PI / 180, SIDES = [1, -1];
const mix = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => min(b, max(a, v)), smooth = (t) => { const u = clamp(t, 0, 1); return u * u * (3 - 2 * u); };
const BODY = 0, HEAD = 1, BILL = 2, EYE = 3, RIM = 4, COVERT = 5, PRIMARY = 6, SECONDARY = 7, TERTIAL = 8, TAIL = 9, LEG = 10;

// rings of the body from the tail to the breast: x, middle, half width, height above and below the middle
const TRUNK = [[-.252, .010, .001, .001, .001], [-.222, .008, .034, .017, .018], [-.180, .004, .053, .031, .034], [-.120, 0, .068, .046, .052], [-.050, 0, .078, .056, .064], [.010, 0, .081, .059, .068], [.060, 0, .075, .056, .066]];
const trunk = (x, o) => { let i = 0; while (i < TRUNK.length - 2 && TRUNK[i + 1][0] < x) i++; const a = TRUNK[i], b = TRUNK[i + 1], t = clamp((x - a[0]) / (b[0] - a[0]), 0, 1); for (let k = 1; k < 5; k++) o[k] = mix(a[k], b[k], t); return o; };
// the head from behind to the root of the bill, and both halves of the bill: x, middle, half width, height above and below
const SKULL = [[-.0405, -.0105, .008, .007, .010], [-.039, -.010, .021, .018, .026], [-.027, -.004, .0315, .0285, .036], [-.010, 0, .0365, .0345, .040], [.008, .001, .0368, .0355, .039], [.024, 0, .0335, .0325, .0355], [.038, -.002, .0275, .0265, .0290], [.050, -.004, .0205, .0200, .0225], [.060, -.0055, .0145, .0155, .0165], [.069, -.0065, .0095, .0118, .0120]];
const UPPER = [[.056, -.0050, .0100, .0115, .0036], [.072, -.0060, .0084, .0108, .0030], [.088, -.0070, .0070, .0102, .0026], [.103, -.0086, .0058, .0096, .0024], [.113, -.0115, .0046, .0085, .0026], [.120, -.0165, .0030, .0060, .0030], [.1235, -.0225, .0010, .0025, .0025]], LOWER = [[.054, -.0100, .0090, .0030, .0075], [.074, -.0105, .0074, .0026, .0074], [.090, -.0112, .0062, .0024, .0092], [.100, -.0120, .0052, .0022, .0092], [.109, -.0135, .0034, .0020, .0052], [.116, -.0150, .0010, .0010, .0014]];
// the open wing: half span, front edge, back edge of the small feathers that cover it
const ARM = [[.030, .085, -.062], [.080, .080, -.054], [.140, .078, -.046], [.200, .085, -.036], [.255, .097, -.022], [.300, .104, -.008], [.340, .092, .000], [.380, .068, .004], [.415, .044, .004], [.440, .022, .004]], WRIST = .30, ROOT = .05, TOP = .046;

const P = new Float64Array(3), Q = new Float64Array(3), T = new Float64Array(5);
export class GullBody {
  // fine: 1 for the camera of a film and for laptops, 0 for phones
  constructor(scene, mat, fine = 1) {
    this.n = 0; this.idx = []; this.look = []; this.parts = []; const F = fine ? 1 : 0; this.fine = F;
    // body and neck in one skin, then the head
    const across = F ? 22 : 12; this.trunkRows = TRUNK.length * (F ? 2 : 1) - (F ? 1 : 0); this.neckRows = F ? 12 : 7; this.across = across; this.body = this.grid(this.trunkRows + this.neckRows, across, true, (i, j, n) => [BODY, i / n, j / across]); this.skull = this.grid(SKULL.length, across, true, (i, j, n) => [HEAD, i / (n - 1), j / across]);
    const b = F ? 10 : 6; this.bill = [UPPER, LOWER].map((r, q) => this.grid(r.length, b, true, (i, j) => [BILL + q * .5, (r[i][0] - .054) / .07, j / b]));
    this.eyes = SIDES.map(() => [this.grid(F ? 7 : 4, F ? 10 : 6, true, () => [EYE, 0, 0]), this.grid(3, F ? 12 : 6, true, () => [RIM, 0, 0])]);
    this.span = F ? 17 : 9; this.loop = F ? 16 : 10; this.wings = SIDES.map(() => ({ arm: this.grid(this.span, this.loop, true, (i, j, n) => [COVERT, i / (n - 1), j / (this.loop - 1)]), feathers: FEATHERS.map((f) => this.grid(F ? 8 : 5, F ? 5 : 3, false, (i, j, n, m) => [f.kind + f.i / 16 * .98, i / (n - 1), j / (m - 1) * 2 - 1])) }));
    this.tail = Array.from({ length: 10 }, (_, k) => this.grid(F ? 6 : 4, 3, false, (i, j, n) => [TAIL + k / 16, i / (n - 1), j - 1]));
    this.legs = SIDES.map(() => ({ thigh: this.grid(5, F ? 10 : 6, true, (i) => [BODY, .4 + i * .02, 0]), shank: this.grid(5, F ? 8 : 5, true, (i) => [LEG, i / 4, 0]), toes: [0, 1, 2, 3].map(() => this.grid(4, F ? 6 : 4, true, (i) => [LEG, 1 + i / 3, 0])), web: this.grid(4, F ? 9 : 5, false, (i) => [LEG, 2 + i / 3, 0]) }));
    const g = this.g = new THREE.BufferGeometry(); this.pos = new Float32Array(this.n * 3); this.nor = new Float32Array(this.n * 3); g.setIndex(this.idx); const dyn = (a) => new THREE.BufferAttribute(a, 3).setUsage(THREE.DynamicDrawUsage); g.setAttribute('position', dyn(this.pos)); g.setAttribute('normal', dyn(this.nor));
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(this.look), 3)); const kit = new Float32Array(this.n * 4); for (let i = 0; i < this.n; i++) kit[i * 4] = .7; g.setAttribute('kit', new THREE.BufferAttribute(kit, 4)); this.rest = new Float32Array(this.n * 3); g.setAttribute('rest', new THREE.BufferAttribute(this.rest, 3)); this.idx = g.index.array; this.look = null;
    // where each point lies on a gull that stands still: the pattern of the feathers is tied to that
    this.pose({ open: 1, legs: 1, ground: true, calm: true }); this.outside(); this.rest.set(this.pos); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1.1); this.m = new THREE.Mesh(g, mat); this.m.visible = false; this.m.castShadow = this.m.receiveShadow = true; this.m.rotation.order = 'YXZ'; scene.add(this.m);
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
  // down as the ground allows. The middle of the body is at 0; feet stand at -STAND
  pose({ open = 0, legs = 1, tread = 1, stride = 0, v = 0, power = 0, beat = 0, bank = 0, pitch = 0, neck = .35, head = 0, peck = 0, swim = 0, ground = true, calm = false }) {
    if (!ground && tread === 1) tread = 0;
    const o = smooth(open), walk = tread * (1 - swim) * min(1, abs(v) / .25), run = tread * smooth((abs(v) - .7) / 1.2), up = 1 - o * (1 - .15 * legs), low = 1 - .75 * legs, F = this.fine, W = this.across; this.o = o;
    const lean = pitch + (1 - o) * (.10 * (1 - swim) - .05 * run) - .16 * peck, cb = cos(bank), sb = sin(bank), cp = cos(lean), sp = sin(lean), bob = (1 - o) * (-.004 * walk * abs(sin(stride * PI * 2)) - .010 * run);
    const place = (k, x, y, z) => { const y1 = cb * y - sb * z, z1 = sb * y + cb * z; this.put(k, cp * x - sp * y1, sp * x + cp * y1 + bob, z1); };
    // the head stays where it is while the body moves on, then catches up: once for each step
    const two = (stride * 2) % 1, sway = strideLength(v) * .2 * walk * (1 - run), still = sway * (two < .4 ? .5 - two / .4 : smooth((two - .4) / .6) - .5), n = clamp(neck, 0, 1);
    let hx = mix(.232, mix(.172, .142, n), up), hy = mix(.020 + .035 * max(0, pitch), mix(.172, .110, n), up); hx = mix(hx + still, .250, peck); hy = mix(hy, -.078, peck); const nod = -lean * .92 - .75 * peck, yaw = head * (1 - o * .7) * (1 - peck);
    // the skin of the trunk, and on in a curve through the neck into the head
    const rows = this.trunkRows, b0 = [TRUNK.at(-1)[0], 0], b1 = [.060 + mix(.055, .092, up), mix(.004, -.004, up)], tall = up * (1 - peck), dx = mix(1, .22, tall), dy = mix(mix(.1, -.8, peck), .97, tall), len = mix(.05, mix(.085, .055, n), up), b2 = [hx - .006 - dx * len, hy - .008 - dy * len], b3 = [hx - .007, hy - .002];
    for (let i = 0; i < rows + this.neckRows; i++) {
      let x, y, tx = 1, ty = 0, w, hu, hd; if (i < rows) { x = F ? (i % 2 ? (TRUNK[i >> 1][0] + TRUNK[(i >> 1) + 1][0]) / 2 : TRUNK[i >> 1][0]) : TRUNK[i][0]; trunk(x, T); y = T[1]; w = T[2]; hu = T[3]; hd = T[4]; } else {
        const t = (i - rows + 1) / this.neckRows, u = 1 - t, a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, d = t * t * t; x = a * b0[0] + b * b1[0] + c * b2[0] + d * b3[0]; y = a * b0[1] + b * b1[1] + c * b2[1] + d * b3[1]; tx = u * u * (b1[0] - b0[0]) + 2 * u * t * (b2[0] - b1[0]) + t * t * (b3[0] - b2[0]); ty = u * u * (b1[1] - b0[1]) + 2 * u * t * (b2[1] - b1[1]) + t * t * (b3[1] - b2[1]); const l = hypot(tx, ty) || 1; tx /= l; ty /= l;
        const s = smooth(t * 1.12), thick = mix(.0375, .041, n * up) * (1 - .24 * smooth((t - .8) / .2)); w = mix(.075, thick * .93, s) + .004 * sin(t * PI); hu = mix(.056, thick, s) - .006 * sin(t * PI) * up; hd = mix(.066, thick, s) + .006 * sin(t * PI);
      }
      const turn = i < rows ? 0 : yaw * .35 * smooth((i - rows) / this.neckRows); for (let j = 0; j < W; j++) { const a = j / W * PI * 2, s = sin(a), r = s * (s > 0 ? hu : hd), z = cos(a) * w; place(this.body + i * W + j, x - ty * r + z * sin(turn), y + tx * r, z * cos(turn)); }
    }
    const cn = cos(nod), sn = sin(nod), cy = cos(yaw), sy = sin(yaw), onHead = (k, x, y, z) => { const x1 = cn * x - sn * y, y1 = sn * x + cn * y; place(k, hx + cy * x1 + sy * z, hy + y1, cy * z - sy * x1); };
    const loft = (o_, list, m) => list.forEach(([x, y, w, a, b], i) => { for (let j = 0; j < m; j++) { const t = j / m * PI * 2, s = sin(t); onHead(o_ + i * m + j, x, y + s * (s > 0 ? a : b), cos(t) * w); } }); loft(this.skull, SKULL, W); loft(this.bill[0], UPPER, F ? 10 : 6); loft(this.bill[1], LOWER, F ? 10 : 6);
    const skin = (x, y) => { let i = 0; while (i < SKULL.length - 2 && SKULL[i + 1][0] < x) i++; const a = SKULL[i], b = SKULL[i + 1], t = (x - a[0]) / (b[0] - a[0]); return mix(a[2], b[2], t) * sqrt(max(0, 1 - ((y - mix(a[1], b[1], t)) / mix(a[3], b[3], t)) ** 2)); };      // half the width of the head there
    this.eyes.forEach(([ball, rim], q) => { const s = SIDES[q], n1 = F ? 7 : 4, m = F ? 10 : 6, m2 = F ? 12 : 6; for (let i = 0; i < n1; i++) for (let j = 0; j < m; j++) { const a = i / (n1 - 1) * PI * .55, b = j / m * PI * 2 * s, r = .0054 * sin(a); const x = .0195 + cos(b) * r, y = .0100 + sin(b) * r; onHead(ball + i * m + j, x, y, s * (skin(x, y) - .0004 + .0030 * cos(a))); } for (let i = 0; i < 3; i++) for (let j = 0; j < m2; j++) { const b = j / m2 * PI * 2 * s, r = [.0050, .0057, .0063][i]; const x = .0195 + cos(b) * r, y = .0100 + sin(b) * r; onHead(rim + i * m2 + j, x, y, s * (skin(x, y) + [.0004, .0008, -.0006][i])); } });
    // wings: the lift of the arm, and the bend of the hand that follows a moment later
    const t = beat * PI * 2, under = (v) => v < 0 ? v * low : v, down = under(sin(t)), lag = under(sin(t - 1.1)), lift = (.13 * (1 - power) + power * (down * .62 + .12)) * o + (calm ? -.13 : 0), bend = (-.30 * low * (1 - power) + power * lag * .55 - .06 * power) * o * .8 + (calm ? .24 : 0), rise = power * max(0, cos(t)) * o, load = o * (.35 * (1 - power) + power * (.25 - .75 * cos(t)));
    SIDES.forEach((s, q) => this.wing(this.wings[q], s, o, lift, bend, rise, load, place)); const fan = o * (.10 + .25 * max(0, min(1, pitch * 2)) + .10 * (1 - power));
    this.tail.forEach((g0, k) => { const c = (k - 4.5) / 4.5, a = c * (.055 + fan), n1 = F ? 6 : 4, L = .142 - .012 * abs(c); for (let i = 0; i < n1; i++) for (let j = 0; j < 3; j++) { const u = i / (n1 - 1), w = .0165 * min(1, .5 + u * 2) * (u > .9 ? .72 : 1) * (j - 1), x = -.205 - cos(a) * L * u + sin(a) * w, z = sin(a) * L * u * 1.15 + c * .014 + cos(a) * w; place(g0 + i * 3 + j, x, .008 - .0012 * abs(k - 4.5) + (j === 1 ? .0012 : 0) - .006 * u * u, z); } });
    SIDES.forEach((s, q) => this.leg(this.legs[q], s, q, { legs, tread, stride, v, walk, run, swim, pitch, place, cp, sp, bob })); this.normals();
  }

  // One wing. Each feather knows its place on the open and on the folded wing; in between it swings around its root like a fan
  wing(w, s, o, lift, bend, rise, load, place) {
    const F = this.fine, f = 1 - o, soft = (r) => { const d = r - (WRIST - ROOT); return d > .05 ? d : d < -.05 ? 0 : (d + .05) * (d + .05) / .2; };
    const flap = (k, x, y, z) => { const r = z - ROOT; if (r > 0 && o > 0) { const h = soft(r), a = lift, b = lift + bend, y1 = y - TOP, near = r - h, m = h > 0 ? min(1, h / .05) : 0, n = mix(a, b, m); z = ROOT + near * cos(a) + h * cos(b) - y1 * sin(n); y = TOP + near * sin(a) + h * sin(b) + y1 * cos(n); } place(k, x, y, z * s); };
    // on the folded wing: a place on the flank, `a` around the body, 0 at its side and 90 degrees on its back
    const flank = (x, a, off, out) => { trunk(min(x, .055), T); const sink = x > .055 ? (x - .055) * .35 : 0; out[0] = x; out[1] = T[1] + sin(a) * ((a > 0 ? T[3] : T[4]) + off - sink); out[2] = cos(a) * (T[2] + off - sink); return out; };
    const n = this.span, m = this.loop, hand = rise * .10; for (let i = 0; i < n; i++) {
      const e = i / (n - 1), z = mix(ARM[0][0], ARM.at(-1)[0], e); let q = 0; while (q < ARM.length - 2 && ARM[q + 1][0] < z) q++; const t = (z - ARM[q][0]) / (ARM[q + 1][0] - ARM[q][0]), front = mix(ARM[q][1], ARM[q + 1][1], t) - hand * max(0, z - WRIST) * 2, back = mix(ARM[q][2], ARM[q + 1][2], t) - hand * max(0, z - WRIST) * 2, a = mix(92, -14, e ** .9) * D, ff = .035 + .060 * sin(min(1, e * 1.35) * PI * .5) - .030 * smooth((e - .7) / .3), fb = mix(-.125, -.150, sin(e * PI)) + .035 * smooth((e - .75) / .25);
      for (let j = 0; j < m; j++) {
        const g = j / (m - 1) * 2 - 1, c = g * g * .999, top = g < 0, thick = (top ? .012 : -.004) * sqrt(max(0, 1 - c)) * (c < .02 ? sqrt(c / .02) : 1) * (1 - e * .45), X = mix(front, back, c), Y = TOP + thick + .010 * sin(c * PI) * (1 - e * .6), off = top ? .0085 * sqrt(max(0, sin(min(1, c * 1.02) * PI) * .7 + .3)) : -.004; flank(mix(ff, fb, c), a, c > .985 ? .001 : off, Q); flap(w.arm + i * m + j, mix(Q[0], X, o), mix(Q[1], Y, o), mix(Q[2], z, o));
      }
    }
    const rows = F ? 8 : 5, cols = F ? 5 : 3; for (const [k, h] of FEATHERS.entries()) {
      flank(h.fold[0], h.fold[1] * D, h.fold[2], P); let dx = h.tip[0] - P[0], dy = h.tip[1] - P[1], dz = h.tip[2] - P[2], l = hypot(dx, dy, dz); dx /= l; dy /= l; dz /= l; const a = h.a + rise * h.swing, ox = cos(a), oz = sin(a), x0 = mix(P[0], h.root[0] - hand * max(0, h.root[1] - WRIST) * 2, o), y0 = mix(P[1], TOP + h.y, o), z0 = mix(P[2], h.root[1], o); dx = mix(dx, ox, o); dy = mix(dy, 0, o); dz = mix(dz, oz, o); l = hypot(dx, dy, dz) || 1; dx /= l; dy /= l; dz /= l;
      // the flat of the feather: up on the open wing, away from the body on the folded one
      const fa = h.fold[1] * D; let nx = 0, ny = mix(sin(fa) * .9 + .1, 1, o), nz = mix(cos(fa), 0, o); const dot = nx * dx + ny * dy + nz * dz; nx -= dot * dx; ny -= dot * dy; nz -= dot * dz; l = hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l; const wx = dy * nz - dz * ny, wy = dz * nx - dx * nz, wz = dx * ny - dy * nx;
      for (let i = 0; i < rows; i++) { const u = 1 - (1 - i / (rows - 1)) ** 1.5, len = h.len + f * (h.more || 0), wide = h.wide * (.55 + .45 * smooth(u * 4)) * mix(1, .62, f * h.close) * (u > h.point ? sqrt(max(0, 1 - ((u - h.point) / (1 - h.point)) ** 2)) : 1) + .0004, bow = h.bow * u * u * o, droop = load * h.flex * u * u; for (let j = 0; j < cols; j++) { const v = j / (cols - 1) * 2 - 1, q = v * wide + bow, r = (1 - v * v) * wide * .13; flap(w.feathers[k] + i * cols + j, x0 + dx * len * u + wx * q + nx * r, y0 + dy * len * u + wy * q + ny * r + droop, z0 + dz * len * u + wz * q + nz * r); } }
    }
  }

  // One leg: the foot stands still on the ground while the body passes over it, then swings forward. In the air it is drawn in under the tail
  leg(g, s, q, { legs, tread, stride, v, walk, run, swim, pitch, place, cp, sp, bob }) {
    const F = this.fine, duty = mix(.62, .42, run), D2 = strideLength(v) * duty / 2, w = ((stride + q * .5) % 1 + 1) % 1, on = w < duty, u = on ? w / duty : (w - duty) / (1 - duty), step = on ? 1 - 2 * u : -cos(u * PI), high = on ? 0 : sin(u * PI) * mix(.030, .055, run);
    let fx = .004 + step * D2 * walk + s * .009 * (1 - walk) + (1 - tread) * .10 * max(0, min(.6, pitch)), fy = -STAND + high * walk + (1 - tread) * .04 * max(0, min(.6, pitch)), fz = s * mix(.036, .022, walk), curl = on ? 0 : sin(u * PI) * .9 * walk; const e = smooth(legs) * (1 - swim * .75); fx = mix(-.138, fx, e); fy = mix(-.031, fy, e); fz = mix(s * .024, fz, e); curl = mix(2.95, curl, e);
    // hip, knee hidden in the feathers, heel, toes
    const hx0 = -.012, hy0 = -.010, hx = cp * hx0 - sp * hy0, hy = sp * hx0 + cp * hy0 + bob, hz = s * .036, L1 = .098, L2 = .082; let ax = fx, ay = fy + .006, dx = ax - hx, dy = ay - hy, l = hypot(dx, dy, fz - hz); const far = (L1 + L2) * .995; if (l > far) { const w1 = fz - hz, k = sqrt(max(0, far * far - w1 * w1)) / hypot(dx, dy), y0 = ay; dx *= k; dy *= k; ax = hx + dx; ay = hy + dy; l = far; if (on && tread > .5) curl = Math.asin(min(1, (ay - y0) / .062)); } const c = clamp((L1 * L1 + l * l - L2 * L2) / (2 * L1 * l), -1, 1), a = atan2(dy, dx) - acos(c), kx = hx + cos(a) * L1, ky = hy + sin(a) * L1, kz = mix(hz, fz, .6);
    const tube = (o, rows, m, A, B, r) => { const X = B[0] - A[0], Y = B[1] - A[1], Z = B[2] - A[2], L = hypot(X, Y, Z) || 1, ux = -Y / L, uy = X / L; for (let i = 0; i < rows; i++) for (let j = 0; j < m; j++) { const t = i / (rows - 1), b = j / m * PI * 2, R = r(t); this.put(o + i * m + j, A[0] + X * t + ux * cos(b) * R, A[1] + Y * t + uy * cos(b) * R, A[2] + Z * t + sin(b) * R); } };
    tube(g.thigh, 5, F ? 10 : 6, [hx, hy, hz], [mix(hx, kx, .80), mix(hy, ky, .80), mix(hz, kz, .8)], (t) => mix(.030, .0065, smooth(t)) * (1 - .3 * t)); tube(g.shank, 5, F ? 8 : 5, [mix(hx, kx, .74), mix(hy, ky, .74), mix(hz, kz, .74)], [kx, ky, kz], (t) => .0042 + .0012 * t); const m = F ? 8 : 5; for (let i = 1; i < 5; i++) for (let j = 0; j < m; j++) { const t = (i - 1) / 3, b = j / m * PI * 2, R = (i === 1 ? .0058 : i === 4 ? .0052 : .0040), X = ax - kx, Y = ay - ky, L = hypot(X, Y) || 1; this.put(g.shank + i * m + j, kx + X * t - Y / L * cos(b) * R * 1.15, ky + Y * t + X / L * cos(b) * R * 1.15, mix(kz, fz, t) + sin(b) * R * .8); }
    // three toes with skin between them, and a small one behind; they hang when the foot is off the ground
    const cu = cos(curl), su = sin(curl), toe = (ang, len, t) => { const x = cos(ang) * len * t, z = sin(ang) * len * t * (1 - .45 * min(1, curl)); return [ax + cu * x, ay - su * x - .0025 * t, fz + z]; }, spread = [[.46 * s, .058], [0, .064], [-.50 * s, .052], [PI, .014]];
    g.toes.forEach((o_, k) => tube(o_, 4, F ? 6 : 4, [ax, ay, fz], toe(...spread[k], 1), (t) => .0040 * (1 - .62 * t))); const cols = F ? 9 : 5; for (let i = 0; i < 4; i++) for (let j = 0; j < cols; j++) { const t = i / 3, b = j / (cols - 1) * 2, k = min(1, Math.floor(b)), r = b - k, A = toe(...spread[k], t * .96), B = toe(...spread[k + 1], t * .96), dip = 1 - .16 * sin(r * PI) * t; this.put(g.web + i * cols + j, ax + (mix(A[0], B[0], r) - ax) * dip, mix(A[1], B[1], r) - .001, fz + (mix(A[2], B[2], r) - fz) * dip); }
  }
  normals() {
    const p = this.pos, n = this.nor, I = this.idx; n.fill(0); for (let i = 0; i < I.length; i += 3) { const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3, ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; n[a] += x; n[a + 1] += y; n[a + 2] += z; n[b] += x; n[b + 1] += y; n[b + 2] += z; n[c] += x; n[c + 1] += y; n[c + 2] += z; }
    for (let i = 0; i < n.length; i += 3) { const l = hypot(n[i], n[i + 1], n[i + 2]) || 1; n[i] /= l; n[i + 1] /= l; n[i + 2] /= l; } this.g.attributes.position.needsUpdate = this.g.attributes.normal.needsUpdate = true;
  }
}

// kind, number, on the open wing: root [forward, out], direction from straight ahead, length, half width; on the folded one: place on the flank and where its tip points
const FEATHERS = [];
for (let i = 0; i < 10; i++) { const t = i / 9; FEATHERS.push({ kind: PRIMARY, i, root: [mix(.045, .018, t), mix(.305, .432, t)], a: mix(176, 109, t ** 1.1) * D, len: .165 + .118 * t ** .75, wide: mix(.0215, .0150, t), y: -.0010 * i - .001, point: .62, bow: -.012 * t, flex: .05 * (.4 + t), swing: .30 * t, close: 1, fold: [mix(-.075, -.050, t), mix(16, 2, t), -.002 - .0006 * i], tip: [-.36, .042 - .003 * t, .003] }); }
for (let i = 0; i < 13; i++) { const t = i / 12; FEATHERS.push({ kind: SECONDARY, i, root: [mix(.028, -.010, sin(t * PI * .5)), mix(.292, .085, t)], a: mix(177, 181, t) * D, len: mix(.158, .128, t), wide: .0185, y: -.0004 * (13 - i), point: .80, bow: .002, flex: .012, swing: 0, close: .6, fold: [-.060, mix(18, 36, t), .001], tip: [-.30, .042, .012] }); }
for (let i = 0; i < 5; i++) { const t = i / 4; FEATHERS.push({ kind: TERTIAL, i, root: [-.020, mix(.095, .052, t)], a: 181 * D, len: mix(.128, .112, t), wide: .024, y: .0016 + .0005 * i, point: .72, bow: 0, flex: .006, swing: 0, close: .1, fold: [-.062 + .014 * t, mix(26, 84, t), .0005 + .0005 * i], tip: [-.26, mix(.040, .050, t), mix(.034, .006, t)], more: .034 }); }

// what its feathers look like: colour, roughness, and a relief that is only worked out where it can be seen
const SKIN = `varying vec3 vRest; float fine_, high_;
vec4 gull(vec3 k, vec3 o, float winter){ int zn = int(k.x + .001); float id = floor(fract(k.x + .001) * 16.3), u = k.y, v = k.z, r = .78, big = vnoise(o.xz * 38. + o.y * 31.), px = fine_; vec3 white = vec3(.80, .80, .785) * (.95 + .05 * big), grey = vec3(.205, .235, .266) * (.95 + .10 * big), c = white; high_ = 0.;
  // small feathers lie like tiles, each over the root of the next one behind
  if (zn == 0) { float back = smoothstep(.012, .030, o.y - .25 * max(0., o.x - .02)) * smoothstep(-.185, -.150, o.x) * smoothstep(.088, .062, o.x + .012 * big); c = mix(c, grey, back); }
  if (zn == 5) { vec2 q = vec2(o.x * 58., o.z * 60.); q.y += .5 * mod(floor(q.x), 2.); vec2 f = vec2(fract(q.x), fract(q.y) - .5); float lip = smoothstep(.0, .5, f.x - .30 * (1. - 4. * f.y * f.y)), under = step(.5, v); c = mix(grey, white, under); c *= mix(1., .955 + .07 * lip, px * (1. - under)); }
  if (zn <= 1) { float down = vnoise(vec2(o.x * 90., atan(o.z, o.y - .13 * max(0., o.x - .05)) * 34.)); high_ = down * .00022; c *= mix(1., .97 + .06 * down, px); }
  if (zn == 0) c *= mix(.90, 1., smoothstep(-.10, .02, o.y)); if (zn == 1 || (zn == 0 && u > .62)) { float s = smoothstep(.45, .8, vnoise(vec2(o.x * 60., (abs(o.z) + o.y) * 210.))) * winter; c = mix(c, vec3(.42, .36, .28), s * .5 * smoothstep(.10, .16, o.x)); }
  if (zn == 2) { float red = fract(k.x + .01) > .4 ? smoothstep(.16, .11, length(vec2((u - .52) * 1., (v - .75) * .55))) : 0.; c = mix(vec3(.80, .50, .075), vec3(.78, .60, .22), smoothstep(.75, 1., u)); c = mix(c, vec3(.60, .055, .020), red * (1. - .45 * winter)); r = .34; if (fract(k.x + .01) < .4 && u > .22 && u < .42 && abs(v - .25) > .12 && abs(v - .25) < .19) c *= .55; }
  if (zn == 3) return vec4(vec3(.012, .008, .006), .05); if (zn == 4) return vec4(vec3(.30, .16, .15), .5);
  if (zn >= 6 && zn <= 9) { float a = abs(v), barb = sin((u * 120. - a * 26.) * 3.1) * .5 + .5, rib = smoothstep(.10, .02, a), edge = smoothstep(.72, 1., a); high_ = rib * .0005 + barb * .00010;
    if (zn == 6) { c = mix(grey * .94, grey * .70, smoothstep(.35, .85, u) * .75); float tip = smoothstep(.945, .960, u); if (id > 8.5) tip = max(tip, smoothstep(.70, .72, u) * smoothstep(.86, .84, u) * step(a, .85)); c = mix(c, white, tip); }
    if (zn == 7) c = mix(grey, white, smoothstep(.80, .84, u + a * .02)); if (zn == 8) c = mix(grey, white, smoothstep(.84, .89, u + a * a * .05)); if (zn == 9) c = white;
    c *= mix(1., .955 + .06 * barb, px) * (1. - .16 * rib * px) * (1. - .14 * edge * px) * mix(.80, 1., smoothstep(.0, .45, u)); r = .66; }
  if (zn == 10) { float scale = step(.82, fract(u * 9.)); c = mix(vec3(.56, .27, .26), vec3(.45, .20, .19), scale * px); if (u > 1.9) c = vec3(.58, .29, .27); r = .5; high_ = -scale * .0002; }
  return vec4(c, r); }`;
export const gullMaterial = (winter) => kitMaterial({
  key: 'gullNear', std: { side: THREE.DoubleSide }, vPars: 'attribute vec3 rest; varying vec3 vRest;', vMain: 'vRest = rest;', finish: 'fine_ = 1. - smoothstep(.0012, .0045, length(fwidth(vRest))); vec4 s_ = gull(vColor.xyz, vRest, uWinter); diffuseColor.rgb = s_.rgb; if (!gl_FrontFacing && vColor.x > 5.9 && vColor.x < 9.) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.72), .7); rough_ = min(s_.a, mix(1., .35, uWet)); if (!gl_FrontFacing) N = -N;',
  patch: { uniforms: { uWinter: winter }, fPars: `varying vec4 vKit; varying vec3 vTone; uniform float uWinter; ${SKIN}`, fNormal: 'if (fine_ > .01) { vec3 p_ = -vViewPosition, x_ = dFdx(p_), y_ = dFdy(p_), a_ = cross(y_, normal), b_ = cross(normal, x_); float d_ = dot(x_, a_); vec3 g_ = sign(d_) * (dFdx(high_) * a_ + dFdy(high_) * b_); normal = normalize(abs(d_) * normal - g_ * fine_ * .8); }' },
});
