// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Ground and bridge-deck heights, as the tile worker needs them. Terrain in terrain.js adds what physics needs: hand-made floors and ground.
import { Blocks } from './blocks.js'; import { Crags, Profile } from './profile.js'; import { Joints } from './joints.js';

export function inside(p, x, y) {
  let c = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c;
  return c;
}

// The slits between two decks at different heights. The grid has one height every 2 m, so right beside a slit the nearest one may
// belong to the other deck: a place there asks further in on its own side.
const NEAR = 2.2;
class Rifts {
  constructor({ n, p }, [x0, y0]) {
    Object.assign(this, { n, p, cells: new Map() });
    for (let l = 0, k = 0; l < n.length; k += n[l++]) for (let i = k; i < k + n[l] - 1; i++) {
      const s = [p[i * 2] / 100 + x0, p[i * 2 + 1] / 100 + y0, p[i * 2 + 2] / 100 + x0, p[i * 2 + 3] / 100 + y0, i === k, i === k + n[l] - 2], at = (v) => Math.floor(v / 8);
      for (let u = at(Math.min(s[0], s[2]) - NEAR); u <= at(Math.max(s[0], s[2]) + NEAR); u++) for (let v = at(Math.min(s[1], s[3]) - NEAR); v <= at(Math.max(s[1], s[3]) + NEAR); v++) { const c = u * 65536 + v; if (!this.cells.has(c)) this.cells.set(c, []); this.cells.get(c).push(s); }
    }
  }
  // the place to ask instead of x, y, or null where no slit is near
  off(x, y, far = NEAR) {
    let best = null, d = far; for (const [ax, ay, bx, by, first, last] of this.cells.get(Math.floor(x / 8) * 65536 + Math.floor(y / 8)) || []) {
      const ux = bx - ax, uy = by - ay, L = Math.hypot(ux, uy), t = ((x - ax) * ux + (y - ay) * uy) / L; if (t < 0 && first || t > L && last) continue;      // past its end the two decks are one
      const s = Math.min(L, Math.max(0, t)), e = ((y - ay) * ux - (x - ax) * uy) / L, near = Math.hypot(e, t - s); if (near < d) { d = near; const m = ((e < 0 ? -far : far) - e) / L; best = [x - uy * m, y + ux * m]; }
    }
    return best;
  }
}

// Carry the slope of the last two samples out to the edge. Doing this in the weights keeps the
// slope smooth in the other direction too: picking it from one row left a step at every new row.
const weight = (t) => t <= 0 ? 0 : t <= 1 ? t * t / 2 : Math.min(t - .5, 1.5);

export class Land {
  static unpack = null;                               // (file, extent) => what parts() gives; set by terrain.js, which the worker does without
  // d: what parts() of another thread's land gave to this one, or the file as it is read
  constructor(d, extent) {
    if (!d.cm) d = Land.unpack(d, extent); const { w, h, cell, dw, dh, dcell, rcell, rw, rh, sea = -20 } = d.meta;
    Object.assign(this, { w, h, cell, dw, dh, dcell, rcell, rw, rh, extent, cm: d.cm, crags: new Crags(), joints: new Joints(), bed: sea - 1, path: d.path && new Profile(d.path), decks: new Blocks(d.decks), ride: new Blocks(d.ride), wet: d.wet && new Blocks(d.wet), rifts: d.rifts && new Rifts(d.rifts, extent) });
  }
  // Bare ground height. In open water it is the seabed, right from the edge of the land on.
  ground(x, y) { const z = this.level(x, y); return z > this.bed && this.wet && this.bit(this.wet, x, y) ? this.bed : z; }

  // The height that the land has here, as a smooth surface through the 4 m grid: no creases between cells, no overshoot at a quay.
  // It carries on for some metres past the shore, so that a quay stays level up to its edge. Whatever stands on land is drawn at this height.
  // Rock that has been measured by the metre comes before the grid, and paths with a profile of their own have the last word.
  // Where a way comes on to a bridge it meets the deck. `joints` is there from the start, though it costs the start 0.8 KB: a tile that had to wait for that part would be drawn on land that the feet don't know, or keep its thread waiting.
  level(x, y, cap = false) { let z = this.crags.at(x, y, this) ?? this.grid(x, y); if (this.path) z = this.path.at(x, y, z, cap); return z + (this.joints?.at(x, y, z) ?? 0); }

  grid(x, y) {
    const { w, h, cell, cm: z, extent } = this;      // whole centimetres above 20 m below the sea's zero: half the memory of metres, in every thread
    const fx = (x - extent[0]) / cell, fy = (y - extent[1]) / cell, i = Math.min(Math.max(fx | 0, 1), w - 2), j = Math.min(Math.max(fy | 0, 1), h - 2);
    const u = fx - i, v = fy - j, i0 = i - 1, i1 = i + 1, a0 = weight(1 - u), a2 = weight(u), a1 = 1 - a0 - a2, b0 = weight(1 - v), b2 = weight(v);
    const p = (j - 1) * w, q = j * w, r = (j + 1) * w;
    return ((z[p + i0] * a0 + z[p + i] * a1 + z[p + i1] * a2) * b0 + (z[q + i0] * a0 + z[q + i] * a1 + z[q + i1] * a2) * (1 - b0 - b2) + (z[r + i0] * a0 + z[r + i] * a1 + z[r + i1] * a2) * b2) / 100 - 20;
  }

  // Whether the ground can fall by more than `most` between a place and r metres east, west, north or south of it (r up to 4). Asked before the heights themselves, because it is
  // quicker: the surface is never steeper than the grid between two of its heights. Beside rock, paths and bridges and past the outermost heights the answer is always yes
  falls(x, y, r, most) {
    const { w, h, cell, cm: z, extent, crags, path, joints } = this; if (crags.near(x, y, r) || path?.near(x, y, r) || joints?.has(x, y)) return true;
    const u = (x - extent[0]) / cell, v = (y - extent[1]) / cell, e = r / cell, d = most * 100 / e; if (!(u - e >= 1 && v - e >= 1 && u + e < w - 1 && v + e < h - 1)) return true; const i0 = (u - e | 0) - 1, i1 = (u + e | 0) + 1, j0 = (v - e | 0) - 1, j1 = (v + e | 0) + 1;
    for (let j = j0; j <= j1; j++) for (let i = i0, k = j * w + i0, a = z[k]; i <= i1; i++, k++) { const b = z[k]; if (b - a > d || a - b > d) return true; a = b; if (j < j1) { const c = z[k + w] - b; if (c > d || -c > d) return true; } }
    return false;
  }

  // Height of a bridge deck, or null where there is none.
  deck(x, y) {
    const q = this.rifts?.off(x, y); return (q && this.deckAt(q[0], q[1])) ?? this.deckAt(x, y);
  }

  deckAt(x, y) {
    const { dw, dh, dcell, decks, extent } = this;
    const fx = (x - extent[0] - .5) / dcell, fy = (y - extent[1] - .5) / dcell, i0 = Math.floor(fx), j0 = Math.floor(fy);      // each height was taken in the middle of a square metre
    if (decks.bare(i0 - 1, j0 - 1, i0 + 2, j0 + 2)) return null;      // no bridge far and wide, as almost everywhere
    const own = decks.get(Math.min(Math.max(Math.round(fx), 0), dw - 1), Math.min(Math.max(Math.round(fy), 0), dh - 1)); let s = 0, n = 0;
    for (let j = j0 - 1; j <= j0 + 2; j++) for (let i = i0 - 1; i <= i0 + 2; i++) {                    // every point the weight reaches on all sides: one left out is a small step
      if (i < 0 || j < 0 || i >= dw || j >= dh) continue; const off = Math.hypot(fx - i, fy - j); if (off >= 1.6) continue;
      const r = decks.get(i, j); if (!r || (own && Math.abs(r - own) > 80)) continue;      // another deck beside this one does not count
      const g = 1.6 - off; s += (r / 100 - 20) * g; n += g;
    }
    return n ? s / n : null;
  }

  rideable(x, y) { return this.bit(this.ride, x, y); }

  // a yes or no for every square metre
  bit(map, x, y) {
    const i = Math.floor((x - this.extent[0]) / this.rcell), j = Math.floor((y - this.extent[1]) / this.rcell);
    if (i < 0 || j < 0 || i >= this.rw || j >= this.rh) return false;
    return !!(map.get(i >> 3, j) & (128 >> (i & 7)));
  }
}
