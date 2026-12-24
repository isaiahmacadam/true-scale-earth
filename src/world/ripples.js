// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The water around you as something you can stir: a square of small cells that passes waves on to its neighbours. Hulls, splashes
// and the air under a rotor push it down, and bow waves, wakes and rings follow by themselves. It carries foam as well, and it
// rests, at no cost, when nothing has touched it for a while. Plain arrays, so the game can ask it for heights.
export const N = 256, CELL = .6, SIZE = N * CELL;             // cells across, metres a cell, metres across
const STEP = 1 / 40, C = 4.4, K = (C / CELL) ** 2 * STEP, HUSH = Math.exp(-STEP * .42), FOAM = Math.exp(-STEP / 3.2), BLOCK = 8, EDGE = 12;

export class Ripples {
  constructor(sky) { this.sky = sky; const n = N * N; this.h = new Float32Array(n); this.v = new Float32Array(n); this.foam = new Float32Array(n); this.wet = new Uint8Array(n); this.kind = new Uint8Array(n); this.data = new Float32Array(n * 4); this.x = this.y = NaN; this.left = 0; this.awake = 0; this.version = 0; }

  // keeps the square around a point, moving it by whole blocks of cells
  follow(x, y) {
    const i = Math.round((x - SIZE / 2) / (CELL * BLOCK)) * BLOCK, j = Math.round((y - SIZE / 2) / (CELL * BLOCK)) * BLOCK; if (i === this.i && j === this.j) return; const di = i - this.i, dj = j - this.j, fresh = !(Math.abs(di) < N && Math.abs(dj) < N); this.i = i; this.j = j; this.x = i * CELL; this.y = j * CELL; this.moved = true;
    if (fresh) { this.h.fill(0); this.v.fill(0); this.foam.fill(0); } else for (const a of [this.h, this.v, this.foam, this.wet]) for (let q = 0; q < N; q++) { const row = dj > 0 ? q : N - 1 - q, from = row + dj; if (from < 0 || from >= N) { a.fill(0, row * N, row * N + N); continue; } const s = from * N, t = row * N; if (di >= 0) { a.copyWithin(t, s + di, s + N); a.fill(0, t + N - di, t + N); } else { a.copyWithin(t - di, s, s + N + di); a.fill(0, t, t - di); } }
    for (let b = 0; b < N; b++) for (let a = 0; a < N; a++) if (fresh || a + di >= N || a + di < 0 || b + dj >= N || b + dj < 0) this.wet[b * N + a] = this.sky.water(this.x + (a + .5) * CELL, this.y + (b + .5) * CELL) !== null ? 1 : 0;
    const { wet, kind } = this; for (let b = 1; b < N - 1; b++) for (let k = b * N + 1, e = b * N + N - 1; k < e; k++) kind[k] = wet[k] ? wet[k - 1] && wet[k + 1] && wet[k - N] && wet[k + N] ? 2 : 1 : 0;      // 0 land, 1 beside it, 2 open water
  }
  each(x, y, r, f) { const u = (x - this.x) / CELL - .5, v = (y - this.y) / CELL - .5, R = r / CELL * 1.6 + 1; for (let j = Math.max(1, Math.ceil(v - R)); j <= Math.min(N - 2, v + R); j++) for (let i = Math.max(1, Math.ceil(u - R)); i <= Math.min(N - 2, u + R); i++) { const d2 = ((i - u) ** 2 + (j - v) ** 2) * CELL * CELL / (r * r), w = Math.exp(-d2 * 1.6); if (w > .02 && this.kind[j * N + i]) f(j * N + i, w); } this.awake = 9; }

  // something at rest on the water or moving through it holds the surface down by `deep` metres; call it every frame
  press(x, y, r, deep, dt) { const k = Math.min(1, dt * 14); this.each(x, y, r, (i, w) => { this.h[i] += (-deep - this.h[i]) * w * k; this.v[i] *= 1 - w * k; }); }
  // a knock: `up` metres a second, down when negative
  knock(x, y, r, up) { this.each(x, y, r, (i, w) => { this.v[i] += up * w; }); }
  churn(x, y, r, much) { this.each(x, y, r, (i, w) => { this.foam[i] = Math.min(1, this.foam[i] + much * w); }); }

  update(dt) {
    if (this.awake <= 0) { if (this.awake > -1) { this.awake = -1; this.h.fill(0); this.v.fill(0); this.foam.fill(0); this.data.fill(0); this.version++; } return; } this.awake -= dt; this.left = Math.min(this.left + dt, STEP * 3); let any = false; while (this.left >= STEP) { this.left -= STEP; this.step(); any = true; } if (any || this.moved) this.pack();
  }
  step() {
    const { h, v, foam, kind } = this;
    for (let j = 1; j < N - 1; j++) for (let k = j * N + 1, e = j * N + N - 1; k < e; k++) {
      const c = kind[k]; if (c === 2) v[k] = (v[k] + (h[k - 1] + h[k + 1] + h[k - N] + h[k + N] - 4 * h[k]) * K) * HUSH;
      else if (c) { const a = h[k]; v[k] = (v[k] + ((kind[k - 1] ? h[k - 1] : a) + (kind[k + 1] ? h[k + 1] : a) + (kind[k - N] ? h[k - N] : a) + (kind[k + N] ? h[k + N] : a) - 4 * a) * K) * HUSH; }      // quays and beaches throw the waves back
    }
    for (let k = 0; k < N * N; k++) { h[k] += v[k] * STEP; const f = foam[k]; if (f) foam[k] = f < .004 ? 0 : f * FOAM; }
    for (let q = 0; q < EDGE; q++) { const s = .8 + .2 * q / EDGE; for (let p = q; p < N - q; p++) for (const k of [q * N + p, (N - 1 - q) * N + p, p * N + q, p * N + N - 1 - q]) { h[k] *= s; v[k] *= s; foam[k] *= s; } }       // nothing comes back from the rim
  }
  // height, foam and the slope east and north, for the shader
  pack() {
    this.moved = false; const { h, foam, kind, data } = this, by = 1 / (2 * CELL);
    for (let j = 1; j < N - 1; j++) for (let k = j * N + 1, e = j * N + N - 1; k < e; k++) {
      const o = k * 4, c = kind[k], a = h[k]; data[o] = a; data[o + 1] = foam[k]; if (c === 2) { data[o + 2] = (h[k + 1] - h[k - 1]) * by; data[o + 3] = (h[k + N] - h[k - N]) * by; } else { data[o + 2] = c ? ((kind[k + 1] ? h[k + 1] : a) - (kind[k - 1] ? h[k - 1] : a)) * by : 0; data[o + 3] = c ? ((kind[k + N] ? h[k + N] : a) - (kind[k - N] ? h[k - N] : a)) * by : 0; }
    } this.version++;
  }

  height(x, y) { if (this.awake <= 0) return 0; const u = (x - this.x) / CELL - .5, v = (y - this.y) / CELL - .5, i = Math.floor(u), j = Math.floor(v); if (!(i >= 0 && j >= 0 && i < N - 1 && j < N - 1)) return 0; const a = u - i, b = v - j, k = j * N + i, h = this.h; return (h[k] * (1 - a) + h[k + 1] * a) * (1 - b) + (h[k + N] * (1 - a) + h[k + N + 1] * a) * b; }
}

// ripples(p) at a place given as (x, z): height, foam, slope along x, slope along z
export const RIPPLES = /* glsl */`
uniform highp sampler2D uRipple; uniform vec4 uRippleAt;
vec4 ripples(vec2 p){ if (uRippleAt.w < .5) return vec4(0.); vec2 u = (vec2(p.x, -p.y) - uRippleAt.xy) * uRippleAt.z - .5; ivec2 i = ivec2(floor(u)); if (i.x < 0 || i.y < 0 || i.x > ${N - 2} || i.y > ${N - 2}) return vec4(0.); vec2 f = u - vec2(i); vec4 r = mix(mix(texelFetch(uRipple, i, 0), texelFetch(uRipple, i + ivec2(1, 0), 0), f.x), mix(texelFetch(uRipple, i + ivec2(0, 1), 0), texelFetch(uRipple, i + 1, 0), f.x), f.y); return vec4(r.xyz, -r.w); }
`;
