// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Built ground: ramps, steps, plazas, banks and walkways that a landmark model lays down as its own surfaces. The smooth
// terrain knows nothing about them, so they are kept as triangles and looked up by place.
const CELL = 4, STEPS = 32768, fine = (v) => Math.round(v * STEPS);
const longer = (a, least) => { const b = new Int32Array(Math.max(least, Math.ceil(a.length / 20) * 30)); b.set(a); return b; };      // half as long again

export class Patches {
  constructor() { this.cells = new Map(); this.n = 0; this.all = new Int32Array(0); this.m = 1; this.of = this.next = new Int32Array(1); }      // cells: the first entry of a square. An entry says which triangle, and which entry comes next, 0 for none

  // a triangle given by three [x, y, z] corners; `over` marks a surface with free space below, such as a deck or a stair flight
  add(a, b, c, over = false) {
    const [X, Y, Z] = a.map(fine), ux = fine(b[0]) - X, uy = fine(b[1]) - Y, vx = fine(c[0]) - X, vy = fine(c[1]) - Y; if (Math.abs(ux * vy - vx * uy) < 1e-6 * STEPS * STEPS) return;
    // ten numbers in a row, a corner, the two edges from it and `over`: a city has tens of thousands of these, and an object each takes four times the memory.
    // Whole steps of 1 / 32,768 m: two triangles that share an edge share it exactly
    const n = this.n++ * 10; if (n === this.all.length) this.all = longer(this.all, 160);
    this.all.set([X, Y, Z, ux, uy, fine(b[2]) - Z, vx, vy, fine(c[2]) - Z, +over], n);
    const lo = (k) => Math.floor(Math.min(a[k], b[k], c[k]) / CELL), hi = (k) => Math.floor(Math.max(a[k], b[k], c[k]) / CELL);
    for (let j = lo(1); j <= hi(1); j++) for (let i = lo(0); i <= hi(0); i++) { const k = i * 65536 + j, m = this.m++; if (m === this.of.length) { this.of = longer(this.of, 32); this.next = longer(this.next, 32); } this.of[m] = n; this.next[m] = this.cells.get(k) || 0; this.cells.set(k, m); }
  }

  // takes triangles out again that were added with these corners. Their numbers stay in the lists, but lie where nobody is
  drop(tiles) {
    const q = this.all; for (const [a, b, c] of tiles) {
      const [X, Y, Z] = a.map(fine), own = [X, Y, Z, fine(b[0]) - X, fine(b[1]) - Y, fine(b[2]) - Z, fine(c[0]) - X, fine(c[1]) - Y, fine(c[2]) - Z];
      for (let e = this.cells.get(Math.floor(a[0] / CELL) * 65536 + Math.floor(a[1] / CELL)); e; e = this.next[e]) { const n = this.of[e]; if (own.every((v, k) => q[n + k] === v)) { q[n] = 2 ** 31 - 1; break; } }
    }
  }

  // The highest surface that someone with their feet at height z can stand on here, or null. `step` is how far up they can get in one go.
  at(x, y, z = Infinity, step = .8) {
    let e = this.cells.get(Math.floor(x / CELL) * 65536 + Math.floor(y / CELL)), best = null, any = null; if (!e) return null; const q = this.all, X = x * STEPS, Y = y * STEPS;
    for (; e; e = this.next[e]) { const k = this.of[e], px = X - q[k], py = Y - q[k + 1], ux = q[k + 3], uy = q[k + 4], vx = q[k + 6], vy = q[k + 7], w = ux * vy - vx * uy, u = (px * vy - vx * py) / w, v = (ux * py - px * uy) / w; if (u < -1e-4 || v < -1e-4 || u + v > 1.0002) continue; const h = (q[k + 2] + q[k + 5] * u + q[k + 8] * v) / STEPS; if (h <= z + step && (best === null || h > best)) best = h; if (!q[k + 9] && (any === null || h > any)) any = h; }
    return best ?? any;                                // under solid ground there is nowhere to be: come out on top of it
  }
}

// The height of every surface at one place, one above the other. Only the checks in tools/ ask for it, so it stands outside the class and never gets into the game
export function levels({ cells, of, next, all }, x, y) {
  const out = [], X = x * STEPS, Y = y * STEPS;
  for (let e = cells.get(Math.floor(x / CELL) * 65536 + Math.floor(y / CELL)) || 0; e; e = next[e]) { const [a, b, z, ux, uy, uz, vx, vy, vz] = all.subarray(of[e], of[e] + 9), px = X - a, py = Y - b, w = ux * vy - vx * uy, u = (px * vy - vx * py) / w, v = (ux * py - px * uy) / w; if (u >= 0 && v >= 0 && u + v <= 1) out.push((z + uz * u + vz * v) / STEPS); }
  return out;
}
