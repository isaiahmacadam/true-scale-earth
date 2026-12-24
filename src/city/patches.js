// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Built ground: ramps, steps, plazas, banks and walkways that a landmark model lays down as its own surfaces. The smooth
// terrain knows nothing about them, so they are kept as triangles and looked up by place.
const CELL = 4;

export class Patches {
  constructor() { this.cells = new Map(); this.n = 0; }

  // a triangle given by three [x, y, z] corners; `over` marks a surface with free space below, such as a deck or a stair flight
  add(a, b, c, over = false) {
    const w = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]); if (Math.abs(w) < 1e-6) return;
    const t = { a, w, ux: b[0] - a[0], uy: b[1] - a[1], uz: b[2] - a[2], vx: c[0] - a[0], vy: c[1] - a[1], vz: c[2] - a[2], over }; this.n++;
    const lo = (k) => Math.floor(Math.min(a[k], b[k], c[k]) / CELL), hi = (k) => Math.floor(Math.max(a[k], b[k], c[k]) / CELL);
    for (let j = lo(1); j <= hi(1); j++) for (let i = lo(0); i <= hi(0); i++) { const k = i * 65536 + j; let l = this.cells.get(k); if (!l) this.cells.set(k, l = []); l.push(t); }
  }

  // The highest surface that someone with their feet at height z can stand on here, or null. `step` is how far up they can get in one go.
  at(x, y, z = Infinity, step = .8) {
    const l = this.cells.get(Math.floor(x / CELL) * 65536 + Math.floor(y / CELL)); if (!l) return null; let best = null, any = null;
    for (const t of l) { const px = x - t.a[0], py = y - t.a[1], u = (px * t.vy - t.vx * py) / t.w, v = (t.ux * py - px * t.uy) / t.w; if (u < -1e-4 || v < -1e-4 || u + v > 1.0002) continue; const h = t.a[2] + t.uz * u + t.vz * v; if (h <= z + step && (best === null || h > best)) best = h; if (!t.over && (any === null || h > any)) any = h; }
    return best ?? any;                                // under solid ground there is nowhere to be: come out on top of it
  }
}
