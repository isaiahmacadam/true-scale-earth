// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Balconies and dock canopies as something solid, for whoever flies like a gull: a floor to stand on, a railing that stops it and that
// it can sit on. Every one of them is a few numbers in its tile (world/balconies.js), so only those within reach are looked at, and
// nothing is built or kept.
import { DEPTH, STEP } from './balconies.js';

const { cos, sin, hypot, min, max, abs } = Math, clamp = (v, a, b) => min(b, max(a, v));
const REACH = 9, MOVED = 2.5, SLAB = [-.13, .07], RAIL = [.07, 1.1], ROOF = 2.7;      // m: how far around it looks and how often; floor and railing of a balcony, and how far a canopy stands out

export class Shelves {
  constructor(city) { this.city = city; this.near = []; this.at = null; }
  update(x, y, z) {
    const a = this.at, v = this.city.version; if (a && v === this.v && hypot(a[0] - x, a[1] - y, a[2] - z) < MOVED) return; this.at = [x, y, z]; this.v = v; const l = this.near = [];
    for (const t of this.city.near(x, y, REACH)) for (let i = 0, b = t.balc || []; i < b.length; i += STEP) if (abs(b[i + 2] - z) < REACH && hypot(b[i] - x, b[i + 1] - y) < REACH + b[i + 4] / 2) l.push({ x: b[i], y: b[i + 1], z: b[i + 2], c: cos(b[i + 3]), s: sin(b[i + 3]), h: b[i + 4] / 2, roof: b[i + 5] === 2, D: b[i + 5] === 2 ? ROOF : DEPTH });
  }
  // out from the wall and along it
  own(b, x, y) { const u = x - b.x, v = y - b.y; return [u * b.c + v * b.s, u * b.s - v * b.c]; }
  floor(b, u) { return b.z + (b.roof ? .38 - .1 * u / ROOF : SLAB[1]); }

  push(o, r) {
    let hit = false; for (const b of this.near) {
      if (abs(o[2] - b.z) > 1.2 + r) continue; let [u, v] = this.own(b, o[0], o[1]); if (u < -r || u > b.D + r || abs(v) > b.h + r) continue;
      const D = b.D, h = b.h, boxes = b.roof ? [[0, D, -h, h, 0, .38]] : [[0, D, -h, h, ...SLAB], [D - .06, D, -h, h, ...RAIL], [0, D, h - .04, h, ...RAIL], [0, D, -h, .04 - h, ...RAIL]];
      for (const [u0, u1, v0, v1, z0, z1] of boxes) { const x = u - clamp(u, u0, u1), y = v - clamp(v, v0, v1), z = o[2] - b.z - clamp(o[2] - b.z, z0, z1), d = hypot(x, y, z); if (d >= r || d < 1e-6 || z > d * .7) continue; const k = (r - d) / d; u += x * k; v += y * k; o[2] += z * k; hit = true; }
      o[0] = b.x + u * b.c + v * b.s; o[1] = b.y + u * b.s - v * b.c;
    } return hit;
  }
  top(x, y, z) { let best = -Infinity; for (const b of this.near) { const [u, v] = this.own(b, x, y); if (u < 0 || u > b.D || abs(v) > b.h) continue; const f = this.floor(b, u); if (f <= z && f > best) best = f; } return best; }
  // railings and front edges to sit on: each a line in space, [from, to]
  lines() { return this.near.flatMap((b) => { const D = b.D - .03, p = (u, v, z) => [b.x + u * b.c + v * b.s, b.y + u * b.s - v * b.c, b.z + z]; return b.roof ? [[p(D, -b.h, .28), p(D, b.h, .28)]] : [[p(D, -b.h, 1.1), p(D, b.h, 1.1)], [p(0, b.h - .02, 1.1), p(D, b.h - .02, 1.1)], [p(0, .02 - b.h, 1.1), p(D, .02 - b.h, 1.1)]]; }); }
}
