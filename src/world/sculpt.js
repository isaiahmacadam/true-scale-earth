// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Soft shapes for statues and carved animals. Body parts, folds and cuts are given in metres and flow into each other, then one
// smooth skin is laid over all of them. x is the figure's right, y the way it looks, z up. Nothing is stored: the skin is worked out when
// somebody comes near, a little on every frame, and coarser for those who are further away. 3D made with: Claude Opus 5.6
import * as THREE from 'three';
import { clear, passing } from './later.js'; import { giveBack } from './slim.js';
import { U } from '../core/shared.js'; import { little } from '../core/bits.js';

const { abs, atan2, cos, hypot, max, min, sin, sqrt } = Math, clamp = (v, a, b) => max(a, min(b, v));

export class Sculpt {
  // k: how softly parts flow into each other, in metres. cell: how fine the skin is.
  // even: keeps all triangles, for something painted in spots such as a rock
  constructor({ k = .03, cell = .024, even = false } = {}) { this.k = k; this.cell = cell; this.even = even; this.parts = []; }

  // o: { k, cut: takes away instead of adding, both: the same on the other side of the figure }
  part(d, lo, hi, { k = this.k, cut = false, both = false } = {}) {
    if (both) { const x = max(abs(lo[0]), abs(hi[0])), e = d; lo = [-x, lo[1], lo[2]]; hi = [x, hi[1], hi[2]]; d = (x, y, z) => e(abs(x), y, z); }
    if (this.frame) {
      const { M, o, s } = this.frame, e = d, a = [1e9, 1e9, 1e9], b = [-1e9, -1e9, -1e9]; for (let i = 0; i < 8; i++) { const q = [i & 1 ? hi[0] : lo[0], i & 2 ? hi[1] : lo[1], i & 4 ? hi[2] : lo[2]]; for (let j = 0; j < 3; j++) { const v = o[j] + s * (M[j] * q[0] + M[j + 3] * q[1] + M[j + 6] * q[2]); a[j] = min(a[j], v); b[j] = max(b[j], v); } }
      d = (x, y, z) => { x = (x - o[0]) / s; y = (y - o[1]) / s; z = (z - o[2]) / s; return s * e(M[0] * x + M[1] * y + M[2] * z, M[3] * x + M[4] * y + M[5] * z, M[6] * x + M[7] * y + M[8] * z); }; lo = a; hi = b; k *= s;
    }
    this.parts.push({ d, lo, hi, k, cut }); return this;
  }
  // everything that `make` adds is meant in a frame of its own: its middle at `o`, its y towards `front`, its z towards `up`, `s` times as large.
  // For a head that is turned, or a hand at the end of an arm; one frame at a time
  in(o, front, up, s, make) {
    const Z = unit(up), k = front[0] * Z[0] + front[1] * Z[1] + front[2] * Z[2], Y = unit(front.map((v, i) => v - Z[i] * k)), X = [Y[1] * Z[2] - Y[2] * Z[1], Y[2] * Z[0] - Y[0] * Z[2], Y[0] * Z[1] - Y[1] * Z[0]];
    this.frame = { M: [...X, ...Y, ...Z], o, s }; make(this); this.frame = null; return this;
  }

  // an egg with three radii; turn: [about z, about x, about y]
  ball([a, b, c], r, o = {}) {
    const [p, q, s] = r.length ? r : [r, r, r], M = turned(o.turn), R = max(p, q, s);
    return this.part((x, y, z) => { x -= a; y -= b; z -= c; if (M) { const u = M[0] * x + M[1] * y + M[2] * z, v = M[3] * x + M[4] * y + M[5] * z; z = M[6] * x + M[7] * y + M[8] * z; x = u; y = v; } const e = hypot(x / p, y / q, z / s), f = hypot(x / p / p, y / q / q, z / s / s); return f < 1e-6 ? -min(p, q, s) : e * (e - 1) / f; }, [a - R, b - R, c - R], [a + R, b + R, c + R], o);
  }
  // a block with rounded edges, half sizes h
  block([a, b, c], [p, q, s], o = {}) {
    const M = turned(o.turn), e = o.round ?? .01, R = o.turn ? hypot(p, q, s) : 0, w = [R || p, R || q, R || s]; p -= e; q -= e; s -= e;
    return this.part((x, y, z) => { x -= a; y -= b; z -= c; if (M) { const u = M[0] * x + M[1] * y + M[2] * z, v = M[3] * x + M[4] * y + M[5] * z; z = M[6] * x + M[7] * y + M[8] * z; x = u; y = v; } x = abs(x) - p; y = abs(y) - q; z = abs(z) - s; return hypot(max(x, 0), max(y, 0), max(z, 0)) + min(max(x, y, z), 0) - e; }, [a - w[0], b - w[1], c - w[2]], [a + w[0], b + w[1], c + w[2]], o);
  }
  // a limb, tail or fold through points [x, y, z, radius]. flat: [direction, share], thinner that way, for bands and lapels; square: with a
  // crisp edge. oval: [across x, along y] for a body. folds: [how many, how deep, turn, twist per metre] around an upright axis.
  // cloth: [creases per metre, how deep, slant to the right, slant to the front], uneven creases as in a sleeve, or locks of hair
  limb(pts, o = {}) {
    const { flat, square, oval, folds, cloth } = o, n = pts.length - 1, F = flat && unit(flat[0]), t = flat ? flat[1] : 1, grow = (oval ? max(...oval) : 1), dir = pts.slice(1).map((q, i) => { const p = pts[i], v = [q[0] - p[0], q[1] - p[1], q[2] - p[2]]; return [...v, v[0] * v[0] + v[1] * v[1] + v[2] * v[2] || 1e-9]; });
    const lo = [0, 1, 2].map((i) => min(...pts.map((p) => p[i] - p[3] * grow - (folds?.[1] || 0) - (cloth?.[1] || 0)))), hi = [0, 1, 2].map((i) => max(...pts.map((p) => p[i] + p[3] * grow + (folds?.[1] || 0) + (cloth?.[1] || 0))));
    return this.part((x, y, z) => {
      let best = 1e9; for (let i = 0; i < n; i++) {
        const p = pts[i], v = dir[i], u = clamp(((x - p[0]) * v[0] + (y - p[1]) * v[1] + (z - p[2]) * v[2]) / v[3], 0, 1); let r = p[3] + (pts[i + 1][3] - p[3]) * u, a = x - p[0] - v[0] * u, b = y - p[1] - v[1] * u, c = z - p[2] - v[2] * u, d;
        if (folds) r += folds[1] * sin(atan2(b, a) * folds[0] + (folds[2] || 0) + z * (folds[3] || 0));
        if (cloth) { const f = cloth[0] * 3.14, w = z + x * (cloth[2] || 0) + y * (cloth[3] || 0); r += cloth[1] * (.5 - abs(sin(f * w + 2.1 * sin(x * f * .4 + 3 * z) + 1.6 * sin(y * f * .5 - 2 * z + 1)))) * max(.1, .5 + .8 * sin(f * .27 * w + 9 * x + 5 * y)); }
        if (oval) { const e = hypot(a / oval[0], b / oval[1], c), g = hypot(a / oval[0] / oval[0], b / oval[1] / oval[1], c); d = g < 1e-6 ? -r * min(...oval) : e * (e - r) / g; }
        else if (F) { const w = a * F[0] + b * F[1] + c * F[2]; a -= w * F[0]; b -= w * F[1]; c -= w * F[2]; const s = hypot(a, b, c); if (square) { const m = min(.02, r * t * .6), g = s - r + m, h = abs(w) - r * t + m; d = hypot(max(g, 0), max(h, 0)) + min(max(g, h), 0) - m; } else { const h = w / t, e = hypot(s, h), g = hypot(s, h / t); d = g < 1e-6 ? -r * t : e * (e - r) / g; } }
        else d = hypot(a, b, c) - r;
        if (d < best) best = d;
      } return best;
    }, lo, hi, o);
  }

  // a groove pressed into what is there so far, or with a depth below zero a ridge raised from it: for mouths, whiskers, hair and folds. It never
  // makes a hole, wherever the line runs near the skin
  press(pts, wide, deep, o = {}) { if (o.on) pts = pts.map((p) => this.onto(p)); this.limb(pts.map((p) => [p[0], p[1], p[2], 0]), { k: wide, ...o }); this.parts.at(-1).deep = deep * (this.frame?.s || 1); return this; }
  // A sheet laid over a form, as thick as `lift`: `form(x, y, z)` says how far a point is from it, `line` is the outline seen from the front, [x, z] on
  // one side of the middle. Sheets on top of each other give the steps of an Art Deco mane or a cloak.
  sheet(form, line, lift, lo, hi, o = {}) {
    const n = line.length, e = o.round ?? .02; return this.part((x, y, z) => {
      const a = form(x, y, z) - lift; if (a > .15) return a; let d = 1e9, s = 1; for (let i = 0, j = n - 1; i < n; j = i++) { const p = line[i], q = line[j], u = q[0] - p[0], v = q[1] - p[1], w = x - p[0], t = z - p[1], c = clamp((w * u + t * v) / (u * u + v * v), 0, 1), g = (w - u * c) ** 2 + (t - v * c) ** 2; if (g < d) d = g; const c1 = z >= p[1], c2 = z < q[1], c3 = u * t > v * w; if ((c1 && c2 && c3) || (!c1 && !c2 && !c3)) s = -s; }
      const b = s * sqrt(d), g = a + e, h = b + e; return hypot(max(g, 0), max(h, 0)) + min(max(g, h), 0) - e;
    }, lo, hi, { both: true, k: .008, ...o });
  }

  // the nearest spot on the skin made so far, for `press` with `on: true`: then the points only need to be roughly right
  onto(p) {
    const F = this.frame, out = F ? [0, 1, 2].map((j) => F.o[j] + F.s * (F.M[j] * p[0] + F.M[j + 3] * p[1] + F.M[j + 6] * p[2])) : [...p], e = .002;
    for (let i = 0; i < 6; i++) { const d = this.at(...out), g = [0, 1, 2].map((j) => { const q = [...out]; q[j] += e; return (this.at(...q) - d) / e; }), l = g[0] ** 2 + g[1] ** 2 + g[2] ** 2 || 1; for (let j = 0; j < 3; j++) out[j] -= g[j] * d / max(l, .3); }
    return F ? [0, 1, 2].map((r) => [0, 1, 2].reduce((t, j) => t + F.M[r * 3 + j] * (out[j] - F.o[j]), 0) / F.s) : out;
  }
  // how far a point is from the skin, below zero inside
  at(x, y, z, parts = this.parts) {
    let d = 1e3; for (const p of parts) { const e = p.d(x, y, z), k = p.k; if (p.deep) { if (e < k) { const t = 1 - e / k; d += p.deep * t * t * (3 - 2 * t); } } else if (p.cut) { const h = max(k - abs(d + e), 0) / k; d = max(d, -e) + h * h * k / 4; } else { const h = max(k - abs(d - e), 0) / k; d = min(d, e) - h * h * k / 4; } } return d;
  }

  // The skin as { pos, nor, shade, idx }, worked out in steps: call next() until done. `shade` is how open to the sky each spot is, 0 to 1
  * skin(cell = this.cell) {
    const add = this.parts.filter((p) => !p.cut && !p.deep), lo = [0, 1, 2].map((i) => min(...add.map((p) => p.lo[i])) - cell * 2), hi = [0, 1, 2].map((i) => max(...add.map((p) => p.hi[i])) + cell * 2), B = 8, m = lo.map((v, i) => Math.ceil((hi[i] - v) / cell / B)), N = m.map((v) => v * B + 1), [X, Y] = N, f = new Float32Array(N[0] * N[1] * N[2]).fill(1), full = [];
    const half = cell * B / 2, reach = half * 1.74; let work = 0;
    for (let c = 0; c < m[2]; c++) for (let b = 0; b < m[1]; b++) for (let a = 0; a < m[0]; a++) {
      const o = [a, b, c].map((v, i) => lo[i] + v * B * cell), list = this.parts.filter((p) => { for (let i = 0; i < 3; i++) if (p.lo[i] > o[i] + half * 2 + p.k + cell || p.hi[i] < o[i] - p.k - cell) return false; return true; }); if (!list.some((p) => !p.cut && !p.deep)) continue;
      const mid = this.at(o[0] + half, o[1] + half, o[2] + half, list), out = mid > reach * 1.5 + .03, inn = mid < -reach * 2 - .05; if (!out && !inn) full.push([a, b, c, list]); if (out) continue;
      for (let k = 0; k <= B; k++) for (let j = 0; j <= B; j++) for (let i = 0, q = ((c * B + k) * Y + b * B + j) * X + a * B; i <= B; i++, q++) if (inn) { if (f[q] === 1) f[q] = -1; } else f[q] = this.at(o[0] + i * cell, o[1] + j * cell, o[2] + k * cell, list);
      if (!inn && (work += list.length) > 60) { work = 0; yield; }
    }
    const pos = [], nor = [], shade = [], idx = [], edge = [], dot = new Int32Array(f.length).fill(-1), Z = X * Y, e = cell * .5;
    for (const [a, b, c, list] of full) {
      for (let k = c * B; k < c * B + B; k++) for (let j = b * B; j < b * B + B; j++) for (let i = a * B, q = (k * Y + j) * X + i; i < a * B + B; i++, q++) {
        let s = 0, x = 0, y = 0, z = 0, n = 0; for (let v = 0; v < 8; v++) if (f[q + (v & 1) + (v >> 1 & 1) * X + (v >> 2) * Z] < 0) s |= 1 << v; if (!s || s === 255) continue;
        for (let v = 0; v < 8; v++) for (let w = 1; w < 8; w <<= 1) if (!(v & w) && (s >> v & 1) !== (s >> (v | w) & 1)) { const g = f[q + (v & 1) + (v >> 1 & 1) * X + (v >> 2) * Z], h = f[q + ((v | w) & 1) + ((v | w) >> 1 & 1) * X + ((v | w) >> 2) * Z], t = g / (g - h); x += (v & 1) + (w === 1 ? t : 0); y += (v >> 1 & 1) + (w === 2 ? t : 0); z += (v >> 2) + (w === 4 ? t : 0); n++; }
        x = lo[0] + (i + x / n) * cell; y = lo[1] + (j + y / n) * cell; z = lo[2] + (k + z / n) * cell; let u, v, w, l;
        const near = this.at(x, y, z, list); u = this.at(x + e, y, z, list) - this.at(x - e, y, z, list); v = this.at(x, y + e, z, list) - this.at(x, y - e, z, list); w = this.at(x, y, z + e, list) - this.at(x, y, z - e, list); l = hypot(u, v, w) || 1; u /= l; v /= l; w /= l; const g = clamp(near * 2 * e / l, -cell * .5, cell * .5) * clamp((l / e / 2 - .4) * 4, 0, 1); edge.push(l / e / 2 < .86 ? 1 : 0);
        x -= u * g; y -= v * g; z -= w * g; const r1 = cell * 1.6 + .01, r2 = .11; shade.push(clamp(.5 * this.at(x + u * r1, y + v * r1, z + w * r1, list) / r1 + .5 * this.at(x + u * r2, y + v * r2, z + w * r2) / r2, 0, 1)); dot[q] = pos.length / 3; pos.push(x, z, -y); nor.push(u, w, -v);
      } if ((work += list.length) > 24) { work = 0; yield; }
    }
    // a face wherever the skin crosses a line of the grid
    for (const [a, b, c] of full) for (let k = c * B; k < c * B + B; k++) for (let j = b * B; j < b * B + B; j++) for (let i = a * B, q = (k * Y + j) * X + i; i < a * B + B; i++, q++) {
      const s = f[q] < 0; for (const [d, u, v] of [[1, X, Z], [X, Z, 1], [Z, 1, X]]) { if (s === f[q + d] < 0) continue; const p = [dot[q], dot[q - u], dot[q - u - v], dot[q - v]]; if (p.some((t) => !(t >= 0))) continue; idx.push(...(s ? [p[0], p[1], p[2], p[0], p[2], p[3]] : [p[0], p[2], p[1], p[0], p[3], p[2]])); }
    }
    // along sharp edges the slope jumps from one side to the other: there the corners move towards the middle of their neighbours and look the way the faces do
    const n = edge.length, sum = new Float32Array(n * 8); for (let t = 0; t < idx.length; t += 3) {
      const [a, b, c] = [idx[t], idx[t + 1], idx[t + 2]]; if (!edge[a] && !edge[b] && !edge[c]) continue; const P = (v, d) => pos[v * 3 + d], u = [0, 1, 2].map((d) => P(b, d) - P(a, d)), v = [0, 1, 2].map((d) => P(c, d) - P(a, d)), w = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      for (const [p, q, r] of [[a, b, c], [b, c, a], [c, a, b]]) if (edge[p]) { for (let d = 0; d < 3; d++) { sum[p * 8 + d] += P(q, d) + P(r, d); sum[p * 8 + 5 + d] += w[d]; } sum[p * 8 + 3] += shade[q] + shade[r]; sum[p * 8 + 4] += 2; }
    }
    for (let i = 0; i < n; i++) if (edge[i] && sum[i * 8 + 4]) { const o = i * 8, m = sum[o + 4], l = hypot(sum[o + 5], sum[o + 6], sum[o + 7]) || 1; for (let d = 0; d < 3; d++) { pos[i * 3 + d] = pos[i * 3 + d] * .6 + sum[o + d] / m * .4; nor[i * 3 + d] = sum[o + 5 + d] / l; } shade[i] = shade[i] * .4 + sum[o + 3] / m * .6; }
    return this.even ? { pos, nor, shade, idx } : yield* spared({ pos, nor, shade, idx });
  }
}

// The same skin once more in another place, for a head or a hand that many figures share: { o, front, up, s } as in `in`, `mirror` makes a left one of it
export function placed({ pos, nor, shade, idx }, { o, front, up, s = 1, mirror }) {
  const Z = unit(up), k = front[0] * Z[0] + front[1] * Z[1] + front[2] * Z[2], Y = unit(front.map((v, i) => v - Z[i] * k)), m = mirror ? -1 : 1, X = [Y[1] * Z[2] - Y[2] * Z[1], Y[2] * Z[0] - Y[0] * Z[2], Y[0] * Z[1] - Y[1] * Z[0]].map((v) => v * m);
  const turn = (from, q, c) => { const to = []; for (let i = 0; i < from.length; i += 3) { const [x, y, z] = [from[i], -from[i + 2], from[i + 1]], [a, b, d] = [0, 1, 2].map((j) => c[j] + q * (X[j] * x + Y[j] * y + Z[j] * z)); to.push(a, d, -b); } return to; };
  return { pos: turn(pos, s, o), nor: turn(nor, 1, [0, 0, 0]), shade, idx: mirror ? idx.map((_, i) => idx[i % 3 === 1 ? i + 1 : i % 3 === 2 ? i - 1 : i]) : idx };
}

// Fewer triangles where the skin is nearly flat: a corner slides into its neighbour when all the skin around it looks the same way and nothing folds over.
// Folds, faces and fingers keep all of theirs
function* spared({ pos, nor, shade, idx }, turn = .945) {
  const n = shade.length, own = Array.from({ length: n }, () => []), T = idx.length / 3, gone = new Uint8Array(T), to = new Int32Array(n).fill(-1); for (let i = 0; i < idx.length; i++) own[idx[i]].push(i / 3 | 0);
  const dot = (a, b) => nor[a * 3] * nor[b * 3] + nor[a * 3 + 1] * nor[b * 3 + 1] + nor[a * 3 + 2] * nor[b * 3 + 2], held = new Uint8Array(n), way = (a, b, c) => { const P = pos, x = P[b * 3] - P[a * 3], y = P[b * 3 + 1] - P[a * 3 + 1], z = P[b * 3 + 2] - P[a * 3 + 2], u = P[c * 3] - P[a * 3], v = P[c * 3 + 1] - P[a * 3 + 1], w = P[c * 3 + 2] - P[a * 3 + 2], q = [y * w - z * v, z * u - x * w, x * v - y * u], l = hypot(...q); return [q[0] / l || 0, q[1] / l || 0, q[2] / l || 0, l / (x * x + y * y + z * z + u * u + v * v + w * w || 1)]; };
  for (let pass = 0; pass < 6; pass++) {
    held.fill(0); for (let v = 0; v < n; v++) {
      if (v % 80 === 0) yield; if (held[v] || to[v] >= 0 || !own[v].length) continue; const ring = new Set(); for (const t of own[v]) for (let i = 0; i < 3; i++) ring.add(idx[t * 3 + i]); ring.delete(v); if (ring.size !== own[v].length || ring.size > 10) continue;
      let flat = true; for (const u of ring) if (dot(v, u) < turn || abs(shade[u] - shade[v]) > .2) { flat = false; break; } if (!flat) continue; let best = -1, score = -1;
      for (const u of ring) {
        let same = 0; for (const t of own[u]) for (let i = 0; i < 3; i++) { const w = idx[t * 3 + i]; if (w !== v && w !== u && ring.has(w)) same++; } if (same !== 4 || own[u].length + own[v].length > 14) continue; let worst = 1;
        for (const t of own[v]) { const c = [idx[t * 3], idx[t * 3 + 1], idx[t * 3 + 2]]; if (c.includes(u)) continue; const a = way(...c), b = way(...c.map((w) => w === v ? u : w)), k = a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; worst = min(worst, k < .9 || b[3] < .08 ? -1 : b[3]); if (worst < 0) break; }
        if (worst > score) { score = worst; best = u; }
      } if (score <= 0) continue;
      to[v] = best; for (const t of own[v]) { const o = t * 3, c = [idx[o], idx[o + 1], idx[o + 2]]; if (c.includes(best)) { gone[t] = 1; for (const w of c) if (w !== v) own[w] = own[w].filter((q) => q !== t); } else { idx[o + c.indexOf(v)] = best; own[best].push(t); } } own[v] = []; for (const u of ring) held[u] = 1;
    }
  }
  const name = new Int32Array(n).fill(-1), out = { pos: [], nor: [], shade: [], idx: [] }; for (let t = 0; t < T; t++) if (!gone[t]) for (let i = 0; i < 3; i++) { const v = idx[t * 3 + i]; if (name[v] < 0) { name[v] = out.shade.length; out.pos.push(pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]); out.nor.push(nor[v * 3], nor[v * 3 + 1], nor[v * 3 + 2]); out.shade.push(shade[v]); } out.idx.push(name[v]); }
  return out;
}

const unit = (v) => { const l = hypot(...v) || 1; return v.map((c) => c / l); };
function turned(t) { if (!t) return null; const [a, b, c] = t, [ca, sa, cb, sb, cc, sc] = [cos(a), sin(a), cos(b), sin(b), cos(c), sin(c)]; return [ca * cc - sa * sb * sc, sa * cc + ca * sb * sc, -cb * sc, -sa * cb, ca * cb, sb, ca * sc + sa * sb * cc, sa * sc - ca * sb * cc, cb * cc]; }

// The skin as a shape with colours. `tint(shade, up, x, y, z)` gives the colour of a spot from how open it lies and how far it looks up.
// All colours of the city share one table with 9216 places (slim.js), so a statue rounds its own to about a hundred. Without that, a few statues fill
// it, and everything built later gets the nearest colour that is left
const few = (v) => (Math.round(sqrt(max(v, 0)) * 40) / 40) ** 2;
export function shaped({ pos, nor, shade, idx }, tint) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx); const col = new Float32Array(pos.length); for (let i = 0; i < shade.length; i++) { const c = tint(shade[i], nor[i * 3 + 1], pos[i * 3], -pos[i * 3 + 2], pos[i * 3 + 1]); col[i * 3] = few(c.r); col[i * 3 + 1] = few(c.g); col[i * 3 + 2] = few(c.b); } g.userData.tint = col; return g;
}
const A = new THREE.Color(), hash = (x, y, z) => { const v = sin(x * 12.9 + y * 78.2 + z * 37.7) * 43758.5; return v - Math.floor(v); }, cloud = (x, y, z) => .5 + .25 * sin(x * 9.1 + z * 3.7 + 2 * sin(y * 6.3 + z * 2.1)) + .25 * sin(y * 11.3 - z * 5.9 + 2 * sin(x * 7.7));
// Two ways to age: bronze is darkest in its folds and turns green where rain runs over it, cut stone gathers dirt in its folds and moss on top
export const aged = (base, high, low, much = 1) => { const [b, h, l] = [base, high, low].map((c) => new THREE.Color(c)); return (s, up, x, y, z) => { const n = cloud(x, y, z), rain = clamp((up * .75 + .3 + (n - .5) * .9) * much, 0, 1) * clamp(s * 1.6 - .3, 0, 1); return A.copy(b).lerp(h, rain).lerp(l, clamp(1.15 - s * 1.35, 0, 1) * .85).multiplyScalar(.95 + hash(x, y, z) * .1); }; };

// Statues at one place, [x, y] on the map. Each: { parts: Sculpt or a list of them, or { part, ...as for `placed` } where figures share a part, at: [x, y, z], a: which way it looks in radians from east, s: size, style, tint }.
// Beyond `reach` metres nothing is drawn, within `fine` the full skin, between them a skin with `coarse` times wider steps.
export function statues(s, [x, y], list, { reach = 260, fine = 42, coarse = 3.2 } = {}) {
  const { terrain } = s, all = new THREE.Group(), levels = [{ k: coarse }, { k: 1 }], was = new THREE.Vector3(1e6, 0, 0); s.extra.push(all);
  function* make(k, d) { const known = new Map(); for (const t of list) for (const w of [t.parts].flat()) { const p = w.o ? w.part : w; let r = known.get(p); if (!r) { const it = p.skin(p.cell * k); r = it.next(); while (!r.done) { yield; r = it.next(); } known.set(p, r); yield; } const g = shaped(w.o ? placed(r.value, w) : r.value, t.tint); if (t.s) g.scale(t.s, t.s, t.s); g.userData.soft = true; d.kit.add(g, t.style, t.at[0], t.at[2], -t.at[1], 0, t.a - Math.PI / 2, 0); if (!d.bare) d.kit.parts.at(-1).attributes.color.array.set(g.userData.tint); yield; } }
  function* build(l) { const d = passing(terrain); try { yield* make(l.k, d); const made = yield* d.finishing(); all.add(l.made = made); made.visible = false; l.work = null; } finally { if (!l.made) giveBack(d.lent); } }
  const drop = (l) => { l.work?.return(); if (l.made) { all.remove(l.made); clear(l.made); } l.made = l.work = null; };
  s.moving.push(all.userData.settle = () => {
    const e = U.uEye.value, jump = was.distanceTo(e) > 60, far = hypot(e.x - x, -e.z - y); was.copy(e); all.visible = far < reach; if (!all.visible) { if (far > reach + 150) levels.forEach(drop); return; }
    const want = far < fine + 25 ? 1 : 0, l = levels[far < fine + 25 && !levels[0].made && !jump ? 0 : want]; if (!l.made) little(l.work ||= build(l), jump);
    if (far > fine + 120) drop(levels[1]); const show = levels[1].made && (far < fine || !levels[0].made) ? 1 : 0; levels.forEach((q, i) => { if (q.made) q.made.visible = i === show; });
  }); s.afterwards((d) => make(d.bare ? coarse * 1.5 : 1, d)); return all;
}
