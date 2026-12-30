// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The shapes of people: a body with a face from world/form.js, and hair, clothes and things to carry built in code, in three versions for near,
// middle and far. 3D made with: Claude Opus 5.6. The body is an average of many (see tools/people/shape.py), nobody real.
import * as THREE from 'three';
import { gently, whole } from '../core/bits.js';
import { CLIPS, JOINT, bones } from '../life/gait.js';
import { HEAD, WEAR } from './figures.js';
import { COUNT as n, LODS, DATA } from './form.js';

const PART = WEAR;                                       // a shape says for which of them it is drawn
const SKIN = 0, HAIR = 1, TOP = 2, BOTTOM = 3, SHOE = 4, EXTRA = 5, DARK = 6, PALE = 7;
const { sin, cos, abs, sign, max, min, exp, atan2, PI } = Math, mix = (a, b, t) => a + (b - a) * t, smooth = (a, b, v) => { const t = min(1, max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); }, bell = (v, w) => exp(-(v / w) * (v / w));

class Shape {
  constructor() { this.pos = []; this.nor = []; this.bone = []; this.part = []; this.idx = []; this.bare = []; this.fem = []; }
  // the body itself: the right half and its mirror image, which share the corners down the middle
  whole(lod) {
    const { p, skin, fem, bone, slot, lods } = form, f = lods[lod], ids = new Map(), side = [[], []], put = (i, k) => {
      const mid = abs(p[i * 3 + 2]) < 1e-4, m = mid ? 1 : k, key = i * 2 + (m > 0 ? 1 : 0); if (ids.has(key)) return ids.get(key); const id = this.pos.length / 3, own = (b) => m < 0 && b > 7 ? b - 3 : b; ids.set(key, id);
      const x = p[i * 3], y = p[i * 3 + 1], z = p[i * 3 + 2], b = bone[i * 3], c = bone[i * 3 + 1], w = bone[i * 3 + 2] / 255, limb = (lo, hi) => (b >= lo && b <= hi ? 1 - w : 0) + (c >= lo && c <= hi ? w : 0), arm = limb(5, 10), leg = limb(11, 16), head = limb(3, 4);
      this.pos.push(x, y, z * m); this.nor.push(0, 0, 0); this.bare.push(skin[i * 3], skin[i * 3 + 1], skin[i * 3 + 2] * m); this.fem.push(fem[i * 3], fem[i * 3 + 1], fem[i * 3 + 2] * m); this.bone.push(own(b), own(c), w, slot[i]); this.part.push(0, -.010 * arm, m * (.195 * arm + .092 * leg * smooth(.90, .74, y)), (slot[i] === SKIN ? (y < 1 ? .15 : 0) : 1 - .3 * arm - .2 * leg) * (1 - head)); return id;
    };
    const first = this.idx.length; for (let i = 0; i < f.length; i += 3) { this.idx.push(put(f[i], 1), put(f[i + 1], 1), put(f[i + 2], 1)); this.idx.push(put(f[i], -1), put(f[i + 2], -1), put(f[i + 1], -1)); }
    const P = this.pos, N = this.nor; for (let i = first; i < this.idx.length; i += 3) { const [a, b, c] = this.idx.slice(i, i + 3).map((k) => k * 3), u = [0, 1, 2].map((e) => P[b + e] - P[a + e]), v = [0, 1, 2].map((e) => P[c + e] - P[a + e]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; for (const k of [a, b, c]) for (let e = 0; e < 3; e++) N[k + e] += n[e]; }
    for (let i = 0; i < N.length; i += 3) { const l = Math.hypot(N[i], N[i + 1], N[i + 2]) || 1; for (let e = 0; e < 3; e++) N[i + e] /= l; } this.own = P.length / 3; return this;
  }
  // rows of points joined into a skin. bone: (x, y, z) -> [bone, other bone, share of the other]
  skin(rows, slot, bone, { part = 0, axis = [0, 0], grow = 1, caps = 3, open = false, skip } = {}) {
    const n = rows[0].length, first = this.pos.length / 3, P = [], idx = [], id = (i, j) => i * n + j % n; for (const r of rows) for (const p of r) P.push(p);
    for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < n - (open ? 1 : 0); j++) { if (skip?.(i, j)) continue; const a = id(i, j), b = id(i, j + 1), c = id(i + 1, j), d = id(i + 1, j + 1); idx.push(a, c, b, b, c, d); }
    for (const [bit, k, f] of [[1, 0, 1], [2, rows.length - 1, 0]]) if (caps & bit && !open) { const c = rows[k].reduce((s, p) => s.map((v, e) => v + p[e] / n), [0, 0, 0]); P.push(c); for (let j = 0; j < n; j++) idx.push(P.length - 1, ...(f ? [id(k, j), id(k, j + 1)] : [id(k, j + 1), id(k, j)])); }
    const N = P.map(() => [0, 0, 0]); let vol = 0; const m = P.reduce((s, p) => s.map((v, e) => v + p[e] / P.length), [0, 0, 0]);
    const face = (a, b, c) => { const [A, B, C] = [P[a], P[b], P[c]], u = B.map((v, e) => v - A[e]), w = C.map((v, e) => v - A[e]); return [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; };
    for (let i = 0; i < idx.length; i += 3) { const f = face(idx[i], idx[i + 1], idx[i + 2]); vol += f.reduce((s, v, e) => s + v * (P[idx[i]][e] - m[e]), 0); for (let k = 0; k < 3; k++) for (let e = 0; e < 3; e++) N[idx[i + k]][e] += f[e]; }
    if (vol < 0) { for (let i = 0; i < idx.length; i += 3) [idx[i + 1], idx[i + 2]] = [idx[i + 2], idx[i + 1]]; for (const v of N) for (let e = 0; e < 3; e++) v[e] = -v[e]; }
    P.forEach((p, i) => { const l = Math.hypot(...N[i]) || 1, [a, b = a, w = 0] = bone(...p); this.pos.push(...p); this.nor.push(...N[i].map((v) => v / l)); this.bone.push(a, b, w, slot); const m = typeof axis === 'function' ? axis(p[1]) : axis; this.part.push(part, m[0], m[1], grow); }); for (const i of idx) this.idx.push(first + i); return this;
  }
  // rings around an upright axis: [y, half width, depth in front, depth behind, x of the middle, z of the middle, squareness]
  tube(rings, n, slot, bone, o) { return this.skin(rings.map(([y, w, f, b = f, x = 0, z = 0, q = 2]) => Array.from({ length: n }, (_, j) => { const t = j / n * 2 * PI, c = cos(t), s = sin(t); return [x + sign(c) * abs(c) ** (2 / q) * (c > 0 ? f : b), y, z + sign(s) * abs(s) ** (2 / q) * w]; })), slot, bone, o); }
  *build() {
    // hair, hats and bags go along where a woman's body differs from a man's: they take it from the nearest corner of the body
    for (let i = this.own; i < this.pos.length / 3; i++) { if (!(i % 150)) yield; let best = 1e9, k = 0; if (this.bone[i * 4 + 3] !== SHOE) { const up = this.bone[i * 4] === 4; for (let j = 0; j < this.own; j++) { if (up !== (this.bone[j * 4] === 4)) continue; const d = (this.pos[j * 3] - this.pos[i * 3]) ** 2 + (this.pos[j * 3 + 1] - this.pos[i * 3 + 1]) ** 2 + (this.pos[j * 3 + 2] - this.pos[i * 3 + 2]) ** 2; if (d < best) { best = d; k = j; } } } for (let e = 0; e < 3; e++) { this.bare.push(0); this.fem.push(best < 1 ? this.fem[k * 3 + e] : 0); } }
    const g = new THREE.InstancedBufferGeometry(), F = (a, n) => new THREE.BufferAttribute(new Float32Array(a), n); g.setAttribute('position', F(this.pos, 3)); g.setAttribute('normal', F(this.nor, 3)); g.setAttribute('aBone', F(this.bone, 4)); g.setAttribute('aPart', F(this.part, 4)); g.setAttribute('aSkin', F(this.bare, 3)); g.setAttribute('aFem', F(this.fem, 3)); g.setIndex(this.idx); return g;
  }
}

// The body from world/form.js: unpacked, and its left half added. lod: 0 near, 1 middle, 2 far
let form = null, crown = null;
export async function unpack() {
  const z = Uint8Array.from(atob(DATA), (c) => c.charCodeAt(0)), b = new Uint8Array(await new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer()); let o = 0;
  const wide = (m, k) => { const a = new Int32Array(m * k); for (let c = 0; c < k; c++) { let v = 0; for (let i = 0; i < m; i++) { const d = b[o + i] | b[o + m + i] << 8; v = v + (d & 1 ? -(d + 1 >> 1) : d >> 1) & 65535; a[i * k + c] = v; } o += 2 * m; } return a; }, thin = (k) => { const a = new Uint8Array(n * k); for (let c = 0; c < k; c++) { let v = 0; for (let i = 0; i < n; i++) a[i * k + c] = v = v + b[o++] & 255; } return a; }, near = (a, f) => Float32Array.from(a, (v) => (v << 24 >> 24) / f);
  const p = Float32Array.from(wide(n, 3), (v) => (v << 16 >> 16) / 16000), skin = near(thin(3), 1500), fem = near(thin(3), 1200), bone = thin(3), slot = thin(1), lods = LODS.map((l) => wide(l, 1)); for (let i = 1; i < n * 3; i += 3) if (p[i] < 0) p[i] += 65536 / 16000;
  form = { n, p, skin, fem, bone, slot, lods }; crown = await gently(scalp()); return form;
}
// How far the head reaches in every direction from its middle, for hair and hats: found with rays, without the ears
const CU = 32, CV = 24;
function* scalp() {
  const { p, slot, bone, lods: [f] } = form, R = new Float32Array((CU + 1) * (CV + 1)), T = []; for (let i = 0; i < f.length; i += 3) if (slot[f[i]] === SKIN && [0, 1, 2].every((k) => bone[f[i + k] * 3] === 4 || bone[f[i + k] * 3 + 1] === 4)) T.push([0, 1, 2].map((k) => [0, 1, 2].map((e) => p[f[i + k] * 3 + e] - HEAD[e])));
  for (let i = 0; i <= CU; i++, yield) for (let j = 0; j <= CV; j++) {
    const a = min(i, CU - i) / CU * 2 * PI, t = max(.02, min(.98, j / CV)) * PI, d = [-cos(a) * sin(t), cos(t), sin(a) * sin(t) + 1e-4], round = 1 / Math.hypot(d[0] / (d[0] > 0 ? .098 : .108), d[1] / .110, d[2] / .079); let far = 0;
    for (const [A, B, C] of T) {      // where the ray d meets the triangle. Written out, number by number: there are some hundred thousand of them
      const ex = B[0] - A[0], ey = B[1] - A[1], ez = B[2] - A[2], gx = C[0] - A[0], gy = C[1] - A[1], gz = C[2] - A[2], hx = d[1] * gz - d[2] * gy, hy = d[2] * gx - d[0] * gz, hz = d[0] * gy - d[1] * gx, q = ex * hx + ey * hy + ez * hz; if (abs(q) < 1e-12) continue;
      const sx = -A[0], sy = -A[1], sz = -A[2], u = (sx * hx + sy * hy + sz * hz) / q; if (u < -1e-4 || u > 1.0001) continue; const kx = sy * ez - sz * ey, ky = sz * ex - sx * ez, kz = sx * ey - sy * ex, v = (d[0] * kx + d[1] * ky + d[2] * kz) / q; if (v < -1e-4 || u + v > 1.0001) continue; far = max(far, (gx * kx + gy * ky + gz * kz) / q);
    }
    R[j * (CU + 1) + i] = far ? (abs(d[2]) > .55 && abs(d[1]) < .6 ? min(far, round) : far) : round;
  }
  return R;
}
// (u, v): around from the back, and from the crown down; out: how far above the skin
function skull(u, v, out = 0) {
  const a = u * 2 * PI, t = v * PI, x = (u - Math.floor(u)) * CU, y = min(.999, max(0, v)) * CV, i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, at = (m, n) => crown[n * (CU + 1) + m], l = (at(i, j) * (1 - f) + at(i + 1, j) * f) * (1 - g) + (at(i, j + 1) * (1 - f) + at(i + 1, j + 1) * f) * g + out;
  return [HEAD[0] - cos(a) * sin(t) * l, HEAD[1] + cos(t) * l, HEAD[2] + sin(a) * sin(t) * l];
}
// a cap of hair or cloth over the skull: thick(u, v) is how far it stands off, and where that is below zero there is none
function shell(s, cols, rows, slot, thick, part, far = 1) {
  const at = (i, j) => { const u = j / cols, v = (i / rows) * far; return [u, v, thick(u < .5 ? 1 - 2 * u : 2 * u - 1, v, u)]; };   // the first number: 0 in front, 1 behind
  const out = Array.from({ length: rows + 1 }, (_, i) => Array.from({ length: cols }, (_, j) => at(i, j)[2]));
  return s.skin(out.map((r, i) => r.map((o, j) => { const [u, v] = at(i, j); return skull(u, max(v, .001), max(o, -.012)); })), slot, () => [4], { part, caps: 0, skip: (i, j) => out[i][j] < 0 && out[i][(j + 1) % cols] < 0 && out[i + 1][j] < 0 && out[i + 1][(j + 1) % cols] < 0 });
}
// an arc of hair or cloth with an inside: the way out along the outer side, and back along the inner one
const lined = (m, at, thick = .82) => [...Array.from({ length: m }, (_, j) => at(-1 + 2 * j / (m - 1), 1)), ...Array.from({ length: m }, (_, j) => at(1 - 2 * j / (m - 1), thick))];
const HEADBONE = () => [4], CHEST = () => [2];

// in little steps, see core/bits.js
export const body = (q) => whole(shaping(q));
export function* shaping(q) {
  const s = new Shape(), pick = (...v) => v[q], n = pick(14, 8, 5), hi = q === 0;
  s.whole(q); yield;
  for (const [k, thigh] of [[1, 14], [-1, 11]]) {
    const foot = (x, y) => [thigh + 2, thigh + 1, smooth(.09, .16, y) * .7], z = .092 * k;
    // a shoe from heel to toe: [x, half width, top]
    if (q < 2) s.skin([[-.072, .024, .060], [-.052, .034, .095], [.010, .038, .105], [.070, .043, .066], [.130, .045, .050], [.172, .034, .036], [.186, .016, .022]].filter((_, i) => pick(true, [0, 1, 3, 6].includes(i))).map(([x, w, h]) => Array.from({ length: pick(7, 4) }, (_, j) => { const t = j / pick(7, 4) * 2 * PI + (q ? PI / 4 : 0); return [x, max(.002, h * .48 + h * .56 * sin(t)), z + k * .006 + w * 1.1 * cos(t)]; })), SHOE, foot, { axis: [0, z], grow: .3 });
    else s.skin([[-.07, .04, .09], [.18, .035, .03]].map(([x, w, h]) => [[x, 0, z - w], [x, 0, z + w], [x, h, z]]), SHOE, foot, { caps: 0 });
  }

  yield;
  // --- hair. back: 0 in front, 1 behind; v: from the crown down
  // how far down it grows: over the forehead, the temple, in front of the ear, above the ear, in the neck. The skin below is tinted along the same line
  const line = (b) => .285 + .045 * smooth(.10, .20, b) + .165 * smooth(.24, .32, b) - .07 * smooth(.40, .48, b) + .13 * smooth(.54, .62, b) + .16 * smooth(.62, .74, b);
  const hair = (thick, top = 0) => (back, v, u) => { const l = line(back) - v; return l < 0 ? max(-.012, l * .3) : thick * smooth(-.03, .14, l) + top * smooth(.5, .1, v) * smooth(.75, .3, back) + (hi ? .0016 * sin(u * 83) * smooth(.02, .1, l) : 0); }, [hc, hr] = pick([18, 10], [9, 6], [6, 4]);
  shell(s, hc, hr, HAIR, hair(hi ? .012 : .014, .008), hi ? PART.short : PART.short | PART.bob | PART.long | PART.bun | PART.curly, .78);
  if (q < 2) {
    // hair that falls: over the skull at first, then past the neck, and below that only behind the shoulders
    const at = (y, t) => { let best = 9, o = skull(t / (2 * PI), .1); for (let v = .06; v < .9; v += .02) { const e = skull(t / (2 * PI), v), d = abs(e[1] - y); if (d < best) { best = d; o = e; } } return Math.hypot(o[0] - HEAD[0], o[2]); };
    const fall = (ys, wide, part) => { const m = pick(9, 5); if (hi) shell(s, hc, hr, HAIR, hair(.017, .006), part, .72); s.skin(ys.map(([y, off, reach, push]) => lined(m, (e, k) => { const t = e * reach, d = (at(max(y, 1.565), t) + off) * (k < 1 ? .84 : 1); return [HEAD[0] - cos(t) * d - push, y, sin(t) * d * (y < 1.52 ? wide : 1)]; })), HAIR, (x, y) => [4, 2, smooth(1.50, 1.36, y) * .85], { part, caps: 0, grow: 0 }); };
    fall(pick([[1.685, .010, 1.9, 0], [1.64, .019, 1.95, 0], [1.59, .022, 1.98, 0], [1.54, .022, 1.95, 0], [1.495, .012, 1.85, 0]], [[1.68, .012, 1.9, 0], [1.60, .022, 1.95, 0], [1.50, .014, 1.85, 0]]), 1, PART.bob);
    fall(pick([[1.685, .010, 1.85, 0], [1.64, .017, 1.88, 0], [1.58, .019, 1.85, 0], [1.51, .012, 1.6, .012], [1.44, .008, 1.25, .040], [1.35, .010, 1.15, .058], [1.27, -.004, 1.0, .060]], [[1.68, .012, 1.85, 0], [1.58, .018, 1.8, 0], [1.46, .010, 1.3, .036], [1.28, .0, 1.05, .060]]), .92, PART.long);
    yield; if (hi) shell(s, 18, 10, HAIR, (back, v, u) => { const l = line(back) + .015 - v; return l < 0 ? max(-.012, l * .3) : (.034 + .005 * sin(u * 57 + v * 41) + .004 * sin(u * 101 - v * 67)) * smooth(-.05, .10, l); }, PART.curly, .78);
    if (hi) {
      s.tube([[1.705, .012, .012], [1.697, .030, .029], [1.670, .038, .036], [1.640, .029, .027], [1.630, .010, .010]].map(([y, w, f]) => [y, w, f, f, -.112]), 9, HAIR, HEADBONE, { part: PART.bun, grow: 0 }); shell(s, hc, hr, HAIR, hair(.010, .004), PART.bun, .78);
      s.skin([.765, .80, .85, .90, .95].map((v, i) => Array.from({ length: 11 }, (_, j) => skull(mix(.33, .67, j / 10), v, j % 10 ? [.001, .007, .010, .008, .0][i] : -.002))), HAIR, HEADBONE, { part: PART.beard, open: true, grow: 0 });
    }
  }
  yield;
  // --- on the head
  if (q < 2) {
    const [c, r] = pick([16, 11], [9, 6]);
    shell(s, c, r, EXTRA, (back, v) => { const low = v - .10 * smooth(.2, .6, back); return low > .335 ? -.004 : (low > .235 ? .017 : .013) + .016 * smooth(.22, .0, v) * smooth(.2, .9, back + v); }, hi ? PART.beanie : PART.beanie | PART.cap | PART.turban, .50); if (hi) shell(s, c, r, EXTRA, (back, v) => v > .31 + .05 * back ? .008 : .017 + .004 * smooth(.3, .1, v), PART.cap, .36);
    if (hi) s.skin([-1, -.8, -.5, -.18, .18, .5, .8, 1].map((e) => { const u = .5 + e * .125, long = .012 + .066 * Math.sqrt(1 - .92 * e * e), dip = .016 * e * e; return [skull(u, .300, .016), skull(u, .318, .012 + long).map((v, k) => v - (k === 1 ? .006 + dip : 0)), skull(u, .323, .010 + long).map((v, k) => v - (k === 1 ? .008 + dip : 0)), skull(u, .322, .008)]; }), EXTRA, HEADBONE, { part: PART.cap, grow: 0 });
    const cowl = (slot, part, off) => { const ys = pick([1.752, 1.735, 1.69, 1.62, 1.55, 1.48, 1.435], [1.745, 1.67, 1.55, 1.44]), m = pick(8, 4); s.skin(ys.map((y) => lined(m, (t, th) => { const k = th * Math.sqrt(max(.02, 1 - ((y - 1.62) / .137) ** 2 * (y > 1.62 ? 1 : .15))), a = t * mix(2.0, 2.32, smooth(1.62, 1.72, y)); return [.004 - cos(a) * (.112 + off) * k, y, sin(a) * (.093 + off) * k]; }, .9)), slot, (x, y) => [4, 2, smooth(1.52, 1.44, y)], { part, caps: 0, grow: 0 }); };
    yield; cowl(TOP, PART.hood, .012); cowl(EXTRA, PART.scarfHead, .002); yield;
    if (hi) shell(s, c, r, EXTRA, (back, v) => { const low = v + .05 * (1 - back); return low > .49 ? -.004 : .020 + .026 * smooth(.02, .22, v) * (1 - .55 * smooth(.30, .47, low)); }, PART.turban, .50);
    if (hi) s.tube([[1.40, .100, .082, .090], [1.432, .102, .092, .092], [1.475, .082, .078, .084], [1.50, .066, .060, .070]].map(([y, w, f, b]) => [y, w, f, b, -.008]), 11, EXTRA, (x, y) => [2, 3, .4], { part: PART.scarf, caps: 0, grow: .3 });
  }
  // --- long coats and skirts: they start as wide as the clothes at the hip, get wider, and swing with the legs, least of all in the middle
  const about = (y0, slot, t) => { let best = [0, 0]; for (let i = 0; i < s.own; i++) { const [x, y, z] = s.pos.slice(i * 3, i * 3 + 3); if (s.bone[i * 4 + 3] !== slot || abs(y - y0) > .05 || s.part[i * 4 + 1] < -.005) continue; const a = atan2(z, x) - t, w = exp(-((atan2(sin(a), cos(a)) / .35) ** 2) - ((y - y0) / .03) ** 2); best = [best[0] + w, best[1] + w * Math.hypot(x, z)]; } return best[1] / (best[0] || 1); };
  const skirt = (top, y1, slot, part, off, flare) => { const n = pick(20, 12, 7), rim = Array.from({ length: n }, (_, j) => about(.90, slot, j / n * 2 * PI)), ys = pick([top, .880, .822, .72, .63, y1], [top, .81, .68, y1], [top, y1]); s.skin(ys.map((y) => rim.map((w, j) => { const t = j / n * 2 * PI, e = max(0, (.90 - y) / (.90 - y1)), l = w + (y > .87 && slot === BOTTOM ? -.03 : off) + flare * e ** .8 * (1 + (hi ? .10 * sin(t * 5 + 1) * e : 0)); return [cos(t) * l, y, sin(t) * l * mix(1, .92, e)]; })), slot, (x, y, z) => [0, z > 0 ? 14 : 11, smooth(.92, .56, y) * .84 * smooth(.0, .15, abs(z))], { part, caps: 0, grow: .8 }); };
  yield; skirt(.965, .52, TOP, PART.coat, .010, .055); yield; skirt(.893, .50, BOTTOM, PART.skirt, .012, .062); yield;
  // --- carried. Things in a still hand hang on the chest, at the place where the pose holds the hand
  const hand = (clip) => bones(CLIPS[clip].pose(0))[10].p, box = (x, y, z, w, h, d, slot, part, bone, lean = 0) => s.skin([-1, 1].map((e) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [x + a * w / 2 + e * lean, y + e * h / 2, z + b * d / 2])), slot, bone, { part, grow: 0 });
  if (q < 2) s.tube([[.98, .095, .040, .050], [1.02, .125, .055, .070], [1.20, .130, .050, .085], [1.36, .110, .040, .060], [1.40, .060, .030, .030]].filter((_, i) => hi || i % 2 === 0).map(([y, w, f, b]) => [y, w, f, b, -.165, 0, 3]), pick(8, 5), EXTRA, CHEST, { part: PART.pack, grow: 0 });
  if (q < 2) { box(.015, .555, -.215, .27, .30, .08, EXTRA, PART.tote, () => [7]); if (hi) for (const [k, z] of [[1, -.19], [-1, -.24]]) s.skin([[[.10 * k, .70], [.10 * k + .018, .70]], [[.012 * k, .775], [.012 * k + .018, .775]]].map((r) => [...r.map(([x, y]) => [x, y, z]), ...r.map(([x, y]) => [x, y, z - .006]).reverse()]), EXTRA, () => [7], { part: PART.tote, grow: 0 }); } const U_ = hand('walkUmbrella'), ribs = pick(8, 8, 5);
  s.skin([[0, .30], [.22, .265], [.42, .165], [.52, .06], [.505, .055], [.40, .15], [0, .28]].filter((_, i) => pick(true, [0, 2, 3, 5].includes(i), [0, 3].includes(i))).map(([r, y]) => Array.from({ length: ribs }, (_, j) => { const t = (j + .5) / ribs * 2 * PI; return [U_[0] - .10 + cos(t) * r, U_[1] + .58 + y, U_[2] - .12 + sin(t) * r]; })), EXTRA, CHEST, { part: PART.umbrella, caps: 0, grow: 0 });
  if (q < 2) s.skin([[U_[0], U_[1] - .10, U_[2] - .015], [U_[0] - .10, U_[1] + .87, U_[2] - .12]].map(([x, y, z]) => [0, 1, 2, 3].map((j) => [x + .008 * cos(j * PI / 2), y, z + .008 * sin(j * PI / 2)])), DARK, CHEST, { part: PART.umbrella, grow: 0 });
  if (hi) { const P = hand('walkPhone'), C = hand('walkCup'); box(P[0] + .035, P[1] + .09, P[2] - .05, .010, .145, .072, DARK, PART.phone, CHEST, -.028); s.tube([[C[1] - .045, .028, .028], [C[1] + .060, .037, .037], [C[1] + .066, .038, .038], [C[1] + .072, .033, .033]].map(([y, w, f]) => [y, w, f, f, C[0] + .075, C[2] - .035]), 9, PALE, CHEST, { part: PART.cup, grow: 0 }); }
  return yield* s.build();
}
