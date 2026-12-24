// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Paths with heights of their own. The ground is a grid with one height every 4 m, which mixes a level path with the cliff on
// one side of it and the wall on the other. Along the seawall the pipeline therefore stores the middle line of the path with
// its height every 3 m (pipeline/promenade.py), and those win here: level across, smooth along, and the cliff starts beside it.
export const CELL = 8; const FLAT = 2.6, WET = 8.8, SOFT = 3.4, HARD = .35, HELD = 192; export const FAR = WET + SOFT;      // m either side of the middle that are level, on the land side and on the water's side, and how far the ground takes to get back to its own height. HARD: the same where a seat wall holds it, which the file marks with both bits (HELD)

export class Profile {
  // d: what waysOf() in terrain.js found in the file
  constructor(d) { Object.assign(this, d); }

  near(x, y) { const b = this.box; return x > b[0] && x < b[2] && y > b[1] && y < b[3] ? this.cells.get(Math.floor(x / CELL) * 65536 + Math.floor(y / CELL)) : undefined; }

  // The height at a place, where the grid says `g`. The nearest point of the ride and of the walk count, the closer one more.
  at(x, y, g) {
    const l = this.near(x, y); if (!l) return g; let da = 1e9, za = 0, fa = 0, ea = 1e9, sa = SOFT, db = 1e9, zb = 0, fb = 0, eb = 1e9;
    for (const i of l) {
      const ax = this.x[i], ay = this.y[i], ux = this.x[i + 1] - ax, uy = this.y[i + 1] - ay, L = ux * ux + uy * uy; if (!L) continue; const s = ((x - ax) * ux + (y - ay) * uy) / L, t = s < 0 ? 0 : s > 1 ? 1 : s, px = x - ax - ux * t, py = y - ay - uy * t, d = Math.sqrt(px * px + py * py); if (d >= FAR || d >= (this.kind[i] ? db : da)) continue;
      const f0 = this.f[i], f1 = this.f[i + 1], mix = (a, b) => a + (b - a) * t, side = ux * py - uy * px > 0 ? 64 : 128, z = mix(this.z[i], this.z[i + 1]), f = mix(f0 & 63, f1 & 63) / 63, h0 = (f0 & HELD) === HELD, h1 = (f1 & HELD) === HELD, e = d - FLAT - (WET - FLAT) * mix(!h0 && !!(f0 & side), !h1 && !!(f1 & side));
      if (this.kind[i]) { db = d; zb = z; fb = f; eb = e; } else { da = d; za = z; fa = f; ea = e; sa = h0 && h1 ? HARD : SOFT; }
    }
    if (da > 1e8 && db > 1e8) return g; const p = (d) => (d > FAR ? 0 : ((FAR - d) / (d + .4)) ** 2), wa = p(da) * fa, wb = p(db) * fb, w = wa + wb; if (!w) return g;
    const hold = (e, f, s) => { const q = e / s; return q <= 0 ? f : q >= 1 ? 0 : f * (1 - q * q * (3 - 2 * q)); }; return g + ((za * wa + zb * wb) / w - g) * Math.max(hold(ea, fa, sa), hold(eb, fb, SOFT));      // a line that counts for nothing here, at a street, takes nothing away from the other
  }
}

// Rock and banks beside such a path, once per metre: they come with their tile (`crag`, uint16 in centimetres above -20 m, 401 by
// 401 corners, 0 where the plain grid is enough, + BANK where it is no cliff). Their rims already lie at the height of that grid.
const TILE = 400, SIDE = TILE + 1, BANK = 32768;
export class Crags {
  constructor() { this.tiles = new Map(); this.x = this.y = null; }
  key(x, y) { return Math.floor((x - this.x) / TILE) * 65536 + Math.floor((y - this.y) / TILE); }
  // x, y: the corner of the tile. steps: the file's differences along each row
  add(x, y, steps) { if (!steps?.length) return; this.x ??= x; this.y ??= y; const h = new Uint16Array(SIDE * SIDE); for (let j = 0, k = 0; j < SIDE; j++) for (let i = 0, a = 0; i < SIDE; i++, k++) h[k] = a = (a + steps[k]) & 65535; this.tiles.set(this.key(x + 1, y + 1), h); }
  at(x, y) {
    const h = this.x === null ? null : this.tiles.get(this.key(x, y)); if (!h) return null; const u = x - this.x, v = y - this.y, a = u - Math.floor(u / TILE) * TILE, b = v - Math.floor(v / TILE) * TILE, i = Math.min(TILE - 1, a | 0), j = Math.min(TILE - 1, b | 0), k = j * SIDE + i, p = h[k] & ~BANK, q = h[k + 1] & ~BANK, r = h[k + SIDE] & ~BANK, t = h[k + SIDE + 1] & ~BANK; if (!p || !q || !r || !t) return null; this.bank = h[k] >= BANK;      // of the place asked for last
    const f = a - i, g = b - j; return ((p * (1 - f) + q * f) * (1 - g) + (r * (1 - f) + t * f) * g) / 100 - 20;
  }
}
