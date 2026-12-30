// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Where a road or a path comes on to a bridge the land has to meet the deck. Its heights come every 4 m, so beside an underpass they
// already fall away in front of the bridge, and an open slit stayed across the road. The land rises or sinks there to the deck.
export const REACH = 14, LEAST = 3, FAR = 12.6;      // metres along for each metre of height, at least and at most so many
const CELL = 8, TILE = 400, NEAR = .5, LEAN = .3, ease = (s) => s * s * (3 - 2 * s), reach = (up) => Math.max(LEAST, Math.abs(up) * REACH);

// How high a surface lies above the land: a street on it, everything else a curb higher. The numbers are the materials in tile.worker.js: road, setts, blockroad, brickroad, stripe and crossbrick
export const KERB = .15, ROAD = new Set([0, 26, 27, 28, 29, 30]), lift = (m) => ROAD.has(m) ? 0 : KERB;

export class Joints {
  constructor() { this.cells = new Map(); this.tiles = new Set(); this.x = this.y = null; }
  // x, y: the corner of the tile, list: from jointsOf() in mouths.js. Each square of 8 m lies in one tile and holds what that tile knows, so everybody asks for the same height as its worker drew
  add(x, y, list) {
    if (!list?.length || this.tiles.has(`${x},${y}`)) return; this.tiles.add(`${x},${y}`); this.x ??= x; this.y ??= y; const at = (v, corner, first) => Math.min(TILE / CELL - 1, Math.max(0, Math.floor((v - corner) / CELL))) + (corner - first) / CELL;
    for (let k = 0; k < list.length; k += 5) {
      const a = list[k + 3] / 1000, p = [x + list[k] / 50, y + list[k + 1] / 50, list[k + 2] / 1000, Math.cos(a), Math.sin(a), list[k + 4] / 50], r = FAR, far = p[2] && reach(p[2]) ** 2 + 1e-6;
      for (let i = at(p[0] - r, x, this.x); i <= at(p[0] + r, x, this.x); i++) for (let j = at(p[1] - r, y, this.y); j <= at(p[1] + r, y, this.y); j++) {
        const c = i * 65536 + j; let l = this.cells.get(c); if (!l) this.cells.set(c, l = []); l.push(p);
        // most of a square lies out of reach of every change. 16 bits say which parts of 2 m do not, and only there the points are asked
        for (let s = 0; far && l.near !== 65535 && s < 16; s++) { const m = this.x + i * CELL + (s & 3) * 2 - p[0], n = this.y + j * CELL + (s >> 2) * 2 - p[1], e = Math.max(0, m, -m - 2), g = Math.max(0, n, -n - 2); if (e * e + g * g < far) l.near |= 1 << s; }
      }
    }
  }
  has(x, y) { return this.x !== null && this.cells.has(Math.floor((x - this.x) / CELL) * 65536 + Math.floor((y - this.y) / CELL)); }
  // how far the land rises here to meet a deck. z: its own height
  at(x, y, z) {
    if (this.x === null) return 0; const e = x - this.x, g = y - this.y, l = this.cells.get(Math.floor(e / CELL) * 65536 + Math.floor(g / CELL)); if (!l || !(l.near >> ((Math.floor(e / 2) & 3) + (Math.floor(g / 2) & 3) * 4) & 1)) return 0;
    let sum = 0, all = 0;
    for (const [a, b, up, u, v, own] of l) {
      const p = x - a, q = y - b, r2 = p * p + q * q; if (r2 >= FAR * FAR) continue; const r = Math.sqrt(r2);
      // A place far above or below both the deck and the land in front of it is no part of the way: a path beside it stays where it is
      const high = (NEAR + LEAN * r) / 2, off = up ? (Math.max(0, own + Math.min(up, 0) - z, z - own - Math.max(up, 0)) - high) / Math.max(high, Math.abs(up) * 3) : 0; if (off >= 1) continue;
      // Every point near here has a say, the closer the more, also one where nothing has to change. So no line lies between them where the land would jump
      const k = ease(1 - Math.max(0, off)), w = k * ease(1 - r / FAR) / ((r2 + .01) * (r2 + .01)), rise = up > 0 ? Math.max(0, up - Math.max(0, -p * u - q * v) / 4) : up;      // under the bridge it soon falls back
      all += w; sum += w * k * rise * ease(Math.max(0, 1 - r / reach(up)));
    }
    // the tile beside this one doesn't know of it, so on the line between them nothing changes
    const side = (v) => Math.abs(v - Math.round(v / TILE) * TILE) / LEAST; return all && sum / all * Math.min(1, side(e), side(g));
  }
}
