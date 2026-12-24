// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The light inside a building, worked out once from its own shape when it is built, so that no lamp has to be drawn. A few ten thousand
// places in the building look around in all directions: how much sky do they see through glass roofs and windows, how much of the lamps, and
// what do walls, floors and ceilings throw back, in their own colour, several times over. That fills one small block of numbers, which the
// material reads twice for every dot. Daylight and lamps are kept apart, so the hour and the weather still decide.
// A second, finer map for every storey says where furniture, columns and walls meet the floor, for the soft dark there.
// Nothing has to be described: floors, walls and ceilings are read from the shapes that are drawn. Glass isn't among them, so every window
// is an opening by itself. How light should look, in numbers: docs/LIGHT.md. No three.js here: the sum runs in a worker, inlight.worker.js.

const { max, min, abs, floor, ceil, hypot, sqrt, PI, cos, sin } = Math;
const CELL = .75, FINE = .25, SLICES = 16, RAYS = 48, BOUNCES = 5, BULB = .5, FAR = 16, NONE = 1e9;      // metres of a square on the plan, and of one on the finer map; heights in a storey; directions; how often light is thrown back; how much a square metre that glows gives, against a ceiling with lamps, and how far
const EDGE = .3;                                                                    // the lowest and the highest places of a storey are this far from floor and ceiling
export const LOW = 2.2;                                                             // furniture counts up to this height

// Evenly spread directions, [along u, along v, up]
const WAYS = Array.from({ length: RAYS }, (_, i) => { const h = 1 - (2 * i + 1) / RAYS, r = sqrt(1 - h * h), a = i * 2.399963; return [r * cos(a), r * sin(a), h]; });
// The sky as an opening shows it: brightest above, low down half hidden by the city, and from below only what the street throws back
const outside = (up) => up <= 0 ? .10 : .22 + .78 * min(1, max(0, (up - .08) / .62));

export class Inlight {
  // levels: the floors from the bottom up, and the top. own(x, y): from the world to the building's u and v. slab: how thick a floor is
  constructor({ levels, slab, own, box: [u0, v0, u1, v1], lamps, step = 1.5 }) {
    Object.assign(this, { levels, slab, own, u0, v0, lamps, step, K: levels.length - 1 });
    this.nx = ceil((u1 - u0) / CELL); this.ny = ceil((v1 - v0) / CELL); const n = this.n = this.nx * this.ny, all = n * this.K;
    this.floor = new Float32Array(all).fill(-NONE); this.lid = new Float32Array(all).fill(NONE); this.wall = new Uint16Array(all); this.look = new Uint16Array(all * 3); this.lit = new Float32Array(all); this.bulbs = new Map();      // look: colours of floor, ceiling and wall in `hues`
    this.hues = [.3, .3, .3]; this.names = new Map(); this.fx = ceil((u1 - u0) / FINE); this.fy = ceil((v1 - v0) / FINE); this.near = new Float32Array(this.fx * this.fy * this.K); this.tall = new Float32Array(this.fx * this.fy * this.K);
  }
  hue(r, g, b) { const k = [r, g, b].map((v) => Math.round(sqrt(max(0, v)) * 60)).join(); let i = this.names.get(k); if (i === undefined) { i = this.hues.length / 3; this.names.set(k, i); this.hues.push(r, g, b); } return i; }
  storey(z) { let k = 0; while (k < this.K - 1 && z > this.levels[k + 1] - .3) k++; return k; }

  // Reads a shape. `at`: where it stands, if it isn't already in place. things: furniture, which only counts on the finer map
  read(g, { at = null, things = false } = {}) {
    const { position: P, color: C, kit: S } = g.attributes, I = g.index.array, e = at ? at.elements : null, q = new Float64Array(9), p = P.array;
    for (let i = 0; i < I.length; i += 3) {
      for (let c = 0; c < 3; c++) { const j = I[i + c] * 3; let x = p[j], y = p[j + 1], z = p[j + 2]; if (e) [x, y, z] = [e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14]]; const [u, v] = this.own(x, -z); q[c * 3] = u - this.u0; q[c * 3 + 1] = v - this.v0; q[c * 3 + 2] = y; }
      const a = q[3] - q[0], b = q[4] - q[1], c = q[5] - q[2], d = q[6] - q[0], f = q[7] - q[1], h = q[8] - q[2], nx = b * h - c * f, ny = c * d - a * h, nz = a * f - b * d, l = hypot(nx, ny, nz), big = l / 2; if (l < 1e-9) continue; const flat = abs(nz) / l > .7, j = I[i], z = min(q[2], q[5], q[8]);
      const glow = S.array[j * 4 + 2]; if (glow > .5) this.shine(q, big, glow); else if (!things) this.shape(q, flat, big, z, C.array, S.array, j); this.stamp(q, flat, big, z, things);
    }
  }
  // floors, ceilings, walls and what glows
  shape(q, flat, big, z, C, S, j) {
    if (big < .15) return; const hue = () => this.hue(C[j * 3], C[j * 3 + 1], C[j * 3 + 2]);
    if (flat) {
      const k = this.storey(z), L = this.levels, ground = abs(z - L[k]) < .3; if (!ground && z - L[k] < 2.3) return; const lamp = !ground && floor(S[j * 4 + 3]) === this.lamps ? 1 : 0, h = hue(), u0 = max(0, floor(min(q[0], q[3], q[6]) / CELL)), u1 = min(this.nx - 1, floor(max(q[0], q[3], q[6]) / CELL)), v0 = max(0, floor(min(q[1], q[4], q[7]) / CELL)), v1 = min(this.ny - 1, floor(max(q[1], q[4], q[7]) / CELL));
      for (let y = v0; y <= v1; y++) for (let x = u0; x <= u1; x++) { if (!within(q, (x + .5) * CELL, (y + .5) * CELL)) continue; const i = k * this.n + y * this.nx + x; if (ground) { this.floor[i] = L[k]; this.look[i * 3] = h; } else if (z < this.lid[i]) { this.lid[i] = z; this.look[i * 3 + 1] = h; this.lit[i] = lamp; } }
      return;
    }
    const h = hue(), long = max(hypot(q[3] - q[0], q[4] - q[1], q[5] - q[2]), hypot(q[6] - q[0], q[7] - q[1], q[8] - q[2]), hypot(q[6] - q[3], q[7] - q[4], q[8] - q[5])), n = ceil(long / .3);
    for (let a = 0; a <= n; a++) for (let b = 0; b <= n - a; b++) { const s = a / n, t = b / n, r = 1 - s - t, x = floor((q[0] * r + q[3] * s + q[6] * t) / CELL), y = floor((q[1] * r + q[4] * s + q[7] * t) / CELL), w = q[2] * r + q[5] * s + q[8] * t; if (x < 0 || y < 0 || x >= this.nx || y >= this.ny) continue; const k = this.storey(w + .1), i = k * this.n + y * this.nx + x, m = this.slice(k, w); if (m < 0) continue; this.wall[i] |= 1 << m; this.look[i * 3 + 2] = h; }
  }
  slice(k, z) { const f = (z - this.levels[k]) / (this.levels[k + 1] - this.levels[k]) * SLICES; return f < 0 || f >= SLICES ? -1 : floor(f); }
  // lamps, gathered into one for every 1.5 m: [u, v, height, how much light]
  shine(q, big, glow) {
    const long = max(hypot(q[3] - q[0], q[4] - q[1], q[5] - q[2]), hypot(q[6] - q[0], q[7] - q[1], q[8] - q[2]), hypot(q[6] - q[3], q[7] - q[4], q[8] - q[5])), n = min(24, ceil(long / 1.2)), P = big * glow * BULB / n;
    for (let i = 0; i < n; i++) { const s = (i + .5) / n, at = [0, 1, 2].map((c) => long < 1.2 ? (q[c] + q[3 + c] + q[6 + c]) / 3 : ends(q, c, s, long)); this.lamp(at[0] + this.u0, at[1] + this.v0, at[2], P); }
  }
  lamp(u, v, z, P) { const at = [u - this.u0, v - this.v0, z], key = at.map((x) => floor(x / 1.5)).join(), l = this.bulbs.get(key); if (l) { for (let c = 0; c < 3; c++) l[c] += (at[c] - l[c]) * P / (l[3] + P); l[3] += P; } else this.bulbs.set(key, [...at, P]); }
  // what stands on the floor, seen from above
  stamp(q, flat, big, z, things) {
    const k = this.storey(z), L = this.levels[k]; if (z - L > LOW || flat && !things && (z - L < .12 || big > 3)) return; const long = max(hypot(q[3] - q[0], q[4] - q[1], q[5] - q[2]), hypot(q[6] - q[0], q[7] - q[1], q[8] - q[2]), hypot(q[6] - q[3], q[7] - q[4], q[8] - q[5])), n = max(1, ceil(long / .2)), soft = big < .02 ? .4 : 1;
    for (let a = 0; a <= n; a++) for (let b = 0; b <= n - a; b++) { const s = a / n, t = b / n, r = 1 - s - t, x = floor((q[0] * r + q[3] * s + q[6] * t) / FINE), y = floor((q[1] * r + q[4] * s + q[7] * t) / FINE), h = q[2] * r + q[5] * s + q[8] * t - L; if (h > LOW + .2 || x < 0 || y < 0 || x >= this.fx || y >= this.fy) continue; const i = (k * this.fy + y) * this.fx + x; if (h < .15) this.near[i] = max(this.near[i], soft); this.tall[i] = max(this.tall[i], min(h, LOW) * soft); }
  }

  // The first thing that a look from a place meets. Sets this.hit: 0 the sky, 1 a floor, 2 a ceiling, 3 a wall, and where
  look_(u, v, z, k, [du, dv, dz]) {
    const { nx, ny, n, levels: L, K } = this; let x = floor(u / CELL), y = floor(v / CELL), t = 0, first = true; const sx = du > 0 ? 1 : -1, sy = dv > 0 ? 1 : -1, ax = abs(du) < 1e-6 ? NONE : CELL / abs(du), ay = abs(dv) < 1e-6 ? NONE : CELL / abs(dv); let tx = ax === NONE ? NONE : ((du > 0 ? x + 1 : x) * CELL - u) / du, ty = ay === NONE ? NONE : ((dv > 0 ? y + 1 : y) * CELL - v) / dv;
    for (let guard = 0; guard < 400; guard++) {
      const e = min(tx, ty); let a = z + dz * t; const b = z + dz * e;
      for (;;) {      // through this square, storey by storey
        const c = k * n + y * nx + x, bottom = L[k], high = L[k + 1], up = dz > 0, lid = this.lid[c], to = up ? min(b, a < lid ? lid : NONE, high) : max(b, this.floor[c] > -NONE ? bottom : -NONE, a > lid + .05 ? lid : -NONE, bottom), w = this.wall[c];
        if (w && !first) { const f = SLICES / (high - bottom), i0 = max(0, min(SLICES - 1, floor((min(a, to) - bottom) * f))), i1 = max(0, min(SLICES - 1, floor((max(a, to) - bottom) * f))); if (w >> i0 & (1 << i1 - i0 + 1) - 1) { this.t = t; this.c = c; return 3; } }
        if (up) { if (to === lid) { this.t = (lid - z) / dz; this.c = c; return 2; } if (to < high || b <= high) break; if (++k === K) { return 0; } a = high; if (this.floor[k * n + y * nx + x] > -NONE) { this.t = (high - z) / dz; this.c = c; this.look[c * 3 + 1] ||= this.look[(c + n) * 3]; return 2; } }
        else { if (to > bottom || b > bottom) { if (to === lid && b < lid) { this.t = (lid - z) / dz; this.c = c; return 1; } break; } if (this.floor[c] > -NONE) { this.t = (bottom - z) / dz; this.c = c; return 1; } if (--k < 0) { return 0; } a = bottom; }
      }
      first = false; t = e; if (tx < ty) { x += sx; tx += ax; } else { y += sy; ty += ay; } if (x < 0 || y < 0 || x >= nx || y >= ny) { return 0; }
    }
    return 0;
  }

  // The whole sum. `rest` lets the game draw in between
  async solve(rest = async () => {}) {
    const { levels: L, K, nx, ny, n, step } = this, W = ceil(nx * CELL / step) + 1, D = ceil(ny * CELL / step) + 1, rows = [], count = []; for (let k = 0; k < K; k++) { const h = L[k + 1] - L[k] - (k < K - 1 ? this.slab : 0), m = min(9, max(3, Math.round(h / 1.9) + 1)); count.push([rows.length, m, h]); for (let i = 0; i < m; i++) rows.push([k, L[k] + EDGE + (h - 2 * EDGE) * i / (m - 1)]); }
    const H = rows.length, all = W * D * H, good = new Uint8Array(all), slot = new Int32Array(all).fill(-1), list = []; Object.assign(this, { W, D, H, count });
    const home = new Uint8Array(n); for (let k = 0; k < K; k++) for (let i = 0; i < n; i++) if (this.floor[k * n + i] > -NONE) home[i] = 1;
    for (let r = 0; r < H; r++) for (let j = 0; j < D; j++) for (let i = 0; i < W; i++) { const x = floor(i * step / CELL), y = floor(j * step / CELL), [k, z] = rows[r]; if (x >= nx || y >= ny || !home[y * nx + x]) continue; const c = k * n + y * nx + x; if (z > this.lid[c] + .1 || this.wall[c] >> max(0, this.slice(k, z)) & 1) continue; const p = (r * D + j) * W + i; good[p] = 1; slot[p] = list.length; list.push(p); }
    const N = list.length, meet = new Int32Array(N * RAYS), tone = new Uint16Array(N * RAYS), kind = new Uint8Array(N * RAYS), own = new Float32Array(N * RAYS), direct = new Float32Array(N * 4), bulbs = [...this.bulbs.values()]; let t0 = performance.now(); const pause = async () => { if (performance.now() - t0 > 7) { await rest(); t0 = performance.now(); } };
    const nearest = (u, v, z, k) => {      // the place that knows the light at a spot
      const [a, m, h] = count[k], r = a + min(m - 1, max(0, Math.round((z - L[k] - EDGE) / (h - 2 * EDGE) * (m - 1)))), i = min(W - 1, max(0, Math.round(u / step))), j = min(D - 1, max(0, Math.round(v / step))); let p = (r * D + j) * W + i; if (good[p]) return slot[p]; for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) { if (i + x < 0 || i + x >= W || j + y < 0 || j + y >= D) continue; p = (r * D + j + y) * W + i + x; if (good[p]) return slot[p]; } return -1; };
    for (let s = 0; s < N; s++) {
      const p = list[s], i = p % W, j = floor(p / W) % D, [k, z] = rows[floor(p / W / D)], u = i * step + .01, v = j * step + .01;
      for (let r = 0; r < RAYS; r++) { const w = WAYS[r], q = s * RAYS + r, hit = this.look_(u, v, z, k, w); kind[q] = hit; if (!hit) continue; const t = max(0, this.t - .3), c = this.c; tone[q] = this.look[c * 3 + hit - 1]; if (hit === 2 && this.lit[c]) own[q] = 1; meet[q] = nearest(u + w[0] * t, v + w[1] * t, z + w[2] * t, floor(c / n)); }
      const o = s * 4; for (const [x, y, h, P] of bulbs) {      // straight from the lamps: no look around would find such small things evenly
        const a = x - u, b = y - v, c = h - z, d2 = a * a + b * b + c * c; if (d2 > FAR * FAR) continue; const d = sqrt(d2) + 1e-4, w = [a / d, b / d, c / d]; if (this.look_(u, v, z, k, w) && this.t < d - .9) continue; const l = P / (d2 + .4) * (1 - d2 / FAR / FAR); direct[o] += l; for (let i = 0; i < 3; i++) direct[o + 1 + i] += l * w[i];
      }
      if (!(s & 63)) await pause();
    }
    // light on its way: [day r g b, lamps] in the middle of every place, and which way most of it goes
    let M = new Float32Array(N * 4), V = new Float32Array(N * 6); const { hues } = this;      // V: day u v up, lamps u v up
    for (let b = 0; b <= BOUNCES; b++) {
      const m = new Float32Array(N * 4), e = new Float32Array(N * 6);
      for (let s = 0; s < N; s++) {
        for (let r = 0; r < RAYS; r++) {
          const q = s * RAYS + r, w = WAYS[r], h = kind[q]; let R = 0, G = 0, B = 0, l = own[q]; if (!h) R = G = B = outside(w[2]); else if (b && meet[q] >= 0) { const o = meet[q], c = tone[q] * 3, y = h === 1 ? 1 : h === 2 ? -1 : 0, x = h === 3 ? 1 / (hypot(w[0], w[1]) || 1) : 0, f = (i) => max(.15, 1 + 2 * (V[o * 6 + i] * -w[0] * x + V[o * 6 + i + 1] * -w[1] * x + V[o * 6 + i + 2] * y)), d = f(0); R = hues[c] * M[o * 4] * d; G = hues[c + 1] * M[o * 4 + 1] * d; B = hues[c + 2] * M[o * 4 + 2] * d; l += (hues[c] * .35 + hues[c + 1] * .5 + hues[c + 2] * .15) * M[o * 4 + 3] * f(3); }
          m[s * 4] += R; m[s * 4 + 1] += G; m[s * 4 + 2] += B; m[s * 4 + 3] += l; const y = R * .3 + G * .55 + B * .15; for (let i = 0; i < 3; i++) { e[s * 6 + i] += y * w[i]; e[s * 6 + 3 + i] += l * w[i]; }
        }
        m[s * 4 + 3] += direct[s * 4] * RAYS; for (let i = 0; i < 3; i++) e[s * 6 + 3 + i] += direct[s * 4 + 1 + i] * RAYS;
        const y = (m[s * 4] * .3 + m[s * 4 + 1] * .55 + m[s * 4 + 2] * .15) || 1, l = m[s * 4 + 3] || 1; for (let i = 0; i < 3; i++) { e[s * 6 + i] /= y; e[s * 6 + 3 + i] /= l; } for (let i = 0; i < 4; i++) m[s * 4 + i] /= RAYS; if (!(s & 255)) await pause();
      }
      M = m; V = e;
    }
    return this.pack(all, slot, M, V);
  }
  // Places inside walls take the light of those beside them. The first half holds the light, the second where it goes: u, v, up, lamps up
  pack(all, slot, M, V) {
    const { W, D, H } = this, out = new Float32Array(all * 8), has = new Uint8Array(all); for (let p = 0; p < all; p++) { const s = slot[p]; if (s < 0) continue; has[p] = 1; out.set(M.subarray(s * 4, s * 4 + 4), p * 4); out.set(V.subarray(s * 6, s * 6 + 3), (all + p) * 4); out[(all + p) * 4 + 3] = V[s * 6 + 5]; }
    for (let turn = 0; turn < 3; turn++) { const was = has.slice(); for (let p = 0; p < all; p++) { if (was[p]) continue; const i = p % W, j = floor(p / W) % D; let c = 0; const s = new Float32Array(8); for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { if (i + x < 0 || i + x >= W || j + y < 0 || j + y >= D) continue; const q = p + x + y * W; if (!was[q]) continue; c++; for (let a = 0; a < 4; a++) { s[a] += out[q * 4 + a]; s[4 + a] += out[(all + q) * 4 + a]; } } if (c) { has[p] = 1; for (let a = 0; a < 4; a++) { out[p * 4 + a] = s[a] / c; out[(all + p) * 4 + a] = s[4 + a] / c; } } } }
    this.data = out; const F = new Float32Array(1), I = new Uint32Array(F.buffer), half = new Uint16Array(out.length); for (let i = 0; i < out.length; i++) { F[0] = out[i]; const b = I[0], e = (b >>> 23 & 255) - 112; half[i] = e <= 0 ? 0 : b >>> 16 & 32768 | min(30, e) << 10 | b >>> 13 & 1023; } return half;      // to numbers of 16 bits
  }
  // The finer map: r what touches the floor, close by; g furniture around, g and b together how tall it is
  feet() {
    const { fx, fy, K } = this, n = fx * fy, out = new Uint8Array(n * K * 4), tmp = new Float32Array(n), blur = (a, r) => { for (const [w, h, sx, sy] of [[fx, fy, 1, fx], [fy, fx, fx, 1]]) { for (let y = 0; y < h; y++) { let s = 0; const at = (i) => a[y * sy + min(w - 1, max(0, i)) * sx]; for (let i = -r; i <= r; i++) s += at(i); for (let i = 0; i < w; i++) { tmp[y * sy + i * sx] = s / (2 * r + 1); s += at(i + r + 1) - at(i - r); } } a.set(tmp); } return a; };
    for (let k = 0; k < K; k++) { const near = blur(this.near.slice(k * n, k * n + n), 1), tall = this.tall.subarray(k * n, k * n + n), any = blur(blur(tall.map((h) => min(1, h / .5)), 2), 1), high = blur(blur(tall.slice(), 2), 1); for (let i = 0; i < n; i++) { const o = (k * n + i) * 4; out[o] = near[i] * 255; out[o + 1] = any[i] * 255; out[o + 2] = any[i] > .004 ? min(255, high[i] / any[i] / LOW * 255) : 0; out[o + 3] = 255; } }
    return out;
  }

  // Everything at once, in the worker if there is one: { light, feet }, what lies in the two maps
  async work(rest, Worker) {
    if (Worker) try {
      const w = new Worker(), done = new Promise((go, no) => { w.onmessage = ({ data }) => data.light ? go(data) : no(data.error); w.onerror = no; }), { own, names, ...state } = this; w.postMessage(state, [...new Set(Object.values(state).filter(ArrayBuffer.isView).map((a) => a.buffer))]); this.floor = this.lid = this.wall = this.look = this.near = this.tall = null; const { size, light, feet } = await done.finally(() => w.terminate()); Object.assign(this, size); return { light, feet };
    } catch (e) { throw new Error(`light: ${e?.message || e}`); }
    return { light: await this.solve(rest), feet: this.feet() };
  }
  // What the material needs: light_(p, n, day, lamp) sets the daylight and the lamplight on a spot, as shares of the sky and of the lamps
  glsl() {
    const n = (v) => (+v).toFixed(4), { levels: L, count, W, D, H, step, fx, fy, u0, v0, K } = this, top = (k) => L[k] + count[k][2] - EDGE;
    return `uniform highp sampler3D uLit; uniform highp sampler2DArray uFeet;
    float row_(float y){ ${count.map(([a, m], k) => `${k < K - 1 ? `if (y < ${n(L[k + 1] + EDGE)}) ` : ''}return ${n(a)} + (y < ${n(top(k))} ? max(y - ${n(L[k] + EDGE)}, 0.) * ${n((m - 1) / (top(k) - L[k] - EDGE))} : ${n(m - 1)}${k < K - 1 ? ` + (y - ${n(top(k))}) * ${n(1 / (L[k + 1] + EDGE - top(k)))}` : ''});`).join(' ')} }
    float level_(float y){ return ${L.slice(1, -1).map((l) => `step(${n(l - .08)}, y)`).join(' + ') || '0.'}; }
    // q: u and v of the spot, y its height, m its direction in the building [u, v, up]
    void light_(vec2 q, float y, vec3 m, out vec3 day, out float lamp){
      vec3 p = vec3((q + m.xy * .55 - vec2(${n(u0)}, ${n(v0)})) / ${n(step)} + .5, row_(y + m.z * ${n(EDGE)}) + .5), s = vec3(${n(1 / W)}, ${n(1 / D)}, ${n(1 / H / 2)});
      vec4 a = texture(uLit, p * s), b = texture(uLit, (p + vec3(0., 0., ${n(H)})) * s); day = a.rgb * max(1. + 2. * dot(b.xyz, m), .10); lamp = a.a * max(1. + 2. * b.a * m.z, .34); }
    // r: how much of the light around reaches a spot between furniture, g: how much of what comes from straight above
    vec2 feet_(vec2 q, float h, float k, vec3 m){ if (h > ${n(LOW)}) return vec2(1.); vec3 f = texture(uFeet, vec3((q + m.xy * .22 - vec2(${n(u0)}, ${n(v0)})) / vec2(${n(fx * FINE)}, ${n(fy * FINE)}), k)).rgb; float over = clamp(1. - h / max(f.b * ${n(LOW)}, .05), 0., 1.), lies = max(m.z, 0.) * step(h, .08), foot = f.r * exp(-h * 5.) * mix(.55, 1., lies); float wide = f.g * over; return vec2((1. - .74 * foot) * (1. - .80 * wide), (1. - .66 * foot) * (1. - .42 * wide)); }`;
  }
}

// a place on the longest side of a triangle, for long lamps; c: which measure of it
function ends(q, c, s, long) { const e = (a, b) => hypot(q[b * 3] - q[a * 3], q[b * 3 + 1] - q[a * 3 + 1], q[b * 3 + 2] - q[a * 3 + 2]), [a, b] = e(0, 1) >= long - 1e-6 ? [0, 1] : e(1, 2) >= long - 1e-6 ? [1, 2] : [2, 0]; return q[a * 3 + c] + (q[b * 3 + c] - q[a * 3 + c]) * s; }

// is u, v inside the triangle, seen from above
function within(q, u, v) { const s = (a, b) => (q[b * 3] - q[a * 3]) * (v - q[a * 3 + 1]) - (q[b * 3 + 1] - q[a * 3 + 1]) * (u - q[a * 3]), a = s(0, 1), b = s(1, 2), c = s(2, 0); return a >= 0 && b >= 0 && c >= 0 || a <= 0 && b <= 0 && c <= 0; }
