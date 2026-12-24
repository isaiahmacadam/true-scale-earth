// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Built ground: ramps, steps, plazas, banks and walkways that a landmark model lays down as its own surfaces. The smooth
// terrain knows nothing about them, so they are kept as triangles and looked up by place.
const CELL = 4;

export class Patches {
  constructor() { this.cells = new Map(); this.n = 0; this.all = new Float64Array(0); }

  // a triangle given by three [x, y, z] corners; `over` marks a surface with free space below, such as a deck or a stair flight
  add(a, b, c, over = false) {
    const [x, y, z] = a, ux = b[0] - x, uy = b[1] - y, vx = c[0] - x, vy = c[1] - y; if (Math.abs(ux * vy - vx * uy) < 1e-6) return;
    // ten numbers in a row, a corner, the two edges from it and `over`: a city has tens of thousands of these, and an object each takes twice the memory
    const n = this.n++ * 10; if (n === this.all.length) { const more = new Float64Array(n * 2 || 160); more.set(this.all); this.all = more; }
    this.all.set([x, y, z, ux, uy, b[2] - z, vx, vy, c[2] - z, +over], n);
    const lo = (k) => Math.floor(Math.min(a[k], b[k], c[k]) / CELL), hi = (k) => Math.floor(Math.max(a[k], b[k], c[k]) / CELL);
    for (let j = lo(1); j <= hi(1); j++) for (let i = lo(0); i <= hi(0); i++) { const k = i * 65536 + j; let l = this.cells.get(k); if (!l) this.cells.set(k, l = []); l.push(n); }
  }

  // The highest surface that someone with their feet at height z can stand on here, or null. `step` is how far up they can get in one go.
  at(x, y, z = Infinity, step = .8) {
    const l = this.cells.get(Math.floor(x / CELL) * 65536 + Math.floor(y / CELL)), q = this.all; if (!l) return null; let best = null, any = null;
    for (const k of l) { const px = x - q[k], py = y - q[k + 1], ux = q[k + 3], uy = q[k + 4], vx = q[k + 6], vy = q[k + 7], w = ux * vy - vx * uy, u = (px * vy - vx * py) / w, v = (ux * py - px * uy) / w; if (u < -1e-4 || v < -1e-4 || u + v > 1.0002) continue; const h = q[k + 2] + q[k + 5] * u + q[k + 8] * v; if (h <= z + step && (best === null || h > best)) best = h; if (!q[k + 9] && (any === null || h > any)) any = h; }
    return best ?? any;                                // under solid ground there is nowhere to be: come out on top of it
  }
}
