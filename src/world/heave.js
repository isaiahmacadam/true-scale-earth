// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// How high the waves on their way to a beach lift what floats there: the same sums as coming() and beachAt() in shore.js, which draw them,
// so a raft goes over the wave that you see. x east, y north, m. Loads with the beaches.
import { PACE, REACH, SHORE, later } from './shore.js';
import { stand } from './fleet.js';
import { sea, swell } from './swell.js';

const fract = (v) => v - Math.floor(v), mix = (a, b, k) => a + (b - a) * k, smooth = (a, b, v) => { const k = Math.min(1, Math.max(0, (v - a) / (b - a))); return k * k * (3 - 2 * k); };
const h21 = (x, y) => { let a = fract(x * .1031), b = fract(y * .1031), c = a; const d = a * (b + 33.33) + b * (c + 33.33) + c * (a + 33.33); a += d; b += d; c += d; return fract((a + b) * c); };
export const vnoise = (x, y) => { const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u *= u * (3 - 2 * u); v *= v * (3 - 2 * v); return mix(mix(h21(i, j), h21(i + 1, j), u), mix(h21(i, j + 1), h21(i + 1, j + 1), u), v); };

// how much of a beach it is, metres to the water's edge, and depth of the water, from the map in beaches.bin
export function beachAt({ w, h, cell, x, y, px }, X, Y) {
  const u = Math.min(w - 1.001, Math.max(0, (X - x) / cell)), v = Math.min(h - 1.001, Math.max(0, (Y - y) / cell)), i = u | 0, j = v | 0, at = (k) => { const o = (j * w + i) * 4 + k; return mix(mix(px[o], px[o + 4], u - i), mix(px[o + w * 4], px[o + w * 4 + 4], u - i), v - j) / 255; };
  return [at(0), at(1) * 80 - 16, at(2) * 5];
}
// All of it: the swell of the open water, which dies down in the shallows, and the waves that run up the beach
// s: so many seconds from now, for whoever sees a wave coming
export function surge(map, x, y, s = 0) { const [wear, away] = beachAt(map, x, y); return swell(x, y, sea.t + s) * mix(1, smooth(-1, 16, away), Math.min(wear * 3, 1)) + rise(map, x, y, s ? SHORE.uSwash.value.map((w) => ({ x: w.x + s, y: w.y, w: w.w })) : undefined); }
export function rise(map, x, y, waves = SHORE.uSwash.value) {
  const [wear, away, deep] = beachAt(map, x, y); if (wear <= .02 || away >= 60) return 0;
  const d = Math.max(away, 0), r = Math.sqrt(d + .05), grow = wear * (1 - smooth(7, REACH * .8, d)) * smooth(0, 3.5, d), off = later(x, y); let sum = 0;
  for (const w of waves) {
    if (w.y <= 0) continue; const storm = smooth(1.2, 1.7, w.y), q = w.x - off + PACE * r + (vnoise(x * .08 + w.w * 5, y * .08 + w.w * 5) - .5) * mix(1.1, .5, storm) * smooth(0, 9, d); let high = w.y * .30 * grow * (1 + .5 * storm);
    const over = storm * smooth(.45, .9, high / (Math.max(deep, .03 * d) + .12) + (vnoise(x * .06 + w.w * 3, y * .06 + w.w * 3) - .55) * 1.5 + (vnoise(x * .31 + w.w, y * .31 + w.w) - .5) * .5), wide = q < 0 ? mix(.32 + r * .05, .20 + r * .03, storm) : .75 + r * .08;
    if (over > 0) high *= 1 - over * (.12 + .5 * vnoise(x * .8 + w.w, y * .8 + w.x * .7)); sum += high * Math.exp(-q * q / (wide * wide));
  } return sum;
}

// Swimming rafts at anchor. rafts: [{ x, y, a, l, w }], shown by `pool`, whose matrices are written anew for every picture. Wide and flat as
// they are, they lie on the water without rocking on: height and slopes of the plane that fits it best at nine places, a little late.
const LATE = .16, NINE = [-1, 0, 1].flatMap((i) => [-1, 0, 1].map((j) => [i, j]));       // s, twice over
export class Rafts {
  constructor(pool, map) { this.pool = pool; this.map = map; this.list = []; this.t = -1; }
  set(rafts) { this.list = rafts.map((r) => { const was = this.list.find((o) => o.x === r.x && o.y === r.y); return { ...r, state: was?.state, /* for decks.js */ solid: was?.solid || { x: r.x, y: r.y, z: SHORE.uSea.value, a: r.a, p: 0, q: 0, sx: r.l / 13, sz: r.w / 6 } }; }); this.find(); }
  // which matrix belongs to which raft: the pool sorts them
  find() { const e = this.pool.m.instanceMatrix.array; for (const r of this.list) for (let i = 0; i < this.pool.n; i++) if (Math.abs(e[i * 16 + 12] - r.x) < .01 && Math.abs(e[i * 16 + 14] + r.y) < .01) r.i = i; }
  update(t) {
    const dt = t - this.t; this.t = t; if (!this.list.length) return; const e = this.pool.m.instanceMatrix.array;
    for (const r of this.list) {
      const c = Math.cos(r.a), s = Math.sin(r.a), U = r.l * .4, V = r.w * .4; let up = 0, along = 0, across = 0; for (const [i, j] of NINE) { const x = r.x + c * U * i - s * V * j, y = r.y + s * U * i + c * V * j, h = surge(this.map, x, y); up += h / 9; along += h * i / 6 / U; across += h * j / 6 / V; }
      const now = [up, along, across], k = 1 - Math.exp(-dt / LATE), S = r.state && dt >= 0 && dt < 1 ? r.state : r.state = [...now, ...now]; for (let i = 0; i < 3; i++) { S[i + 3] += (now[i] - S[i + 3]) * k; S[i] += (S[i + 3] - S[i]) * k; }
      Object.assign(r.solid, { z: SHORE.uSea.value + S[0], a: r.a, p: S[1], q: S[2] }); stand(e, r.i * 16, r.x, r.y, SHORE.uSea.value + S[0], r.a, S[1], S[2], r.l / 13, 1, r.w / 6);
    } this.pool.m.instanceMatrix.needsUpdate = true;
  }
}
