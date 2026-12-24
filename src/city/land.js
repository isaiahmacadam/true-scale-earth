// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Ground and bridge-deck heights, as the tile worker needs them. Terrain in terrain.js adds what physics needs: hand-made floors and ground.
import { Blocks } from './blocks.js'; import { Crags, Profile } from './profile.js';

export function inside(p, x, y) {
  let c = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c;
  return c;
}

export class Land {
  static unpack = null;                               // (file, extent) => what parts() gives; set by terrain.js, which the worker does without
  // d: what parts() of another thread's land gave to this one, or the file as it is read
  constructor(d, extent) {
    if (!d.cm) d = Land.unpack(d, extent); const { w, h, cell, dw, dh, dcell, rcell, rw, rh, sea = -20 } = d.meta;
    Object.assign(this, { w, h, cell, dw, dh, dcell, rcell, rw, rh, extent, cm: d.cm, crags: new Crags(), bed: sea - 1, path: d.path && new Profile(d.path), decks: new Blocks(d.decks), ride: new Blocks(d.ride), wet: d.wet && new Blocks(d.wet) });
  }
  // Bare ground height. In open water it is the seabed, right from the edge of the land on.
  ground(x, y) { const z = this.level(x, y); return z > this.bed && this.wet && this.bit(this.wet, x, y) ? this.bed : z; }

  // The height that the land has here, as a smooth surface through the 4 m grid: no creases between cells, no overshoot at a quay.
  // It carries on for some metres past the shore, so that a quay stays level up to its edge. Whatever stands on land is drawn at this height.
  // Rock that has been measured by the metre comes before the grid, and paths with a profile of their own have the last word.
  level(x, y) { const z = this.crags.at(x, y) ?? this.grid(x, y); return this.path ? this.path.at(x, y, z) : z; }

  grid(x, y) {
    const { w, h, cell, cm: z, extent } = this;      // whole centimetres above 20 m below the sea's zero: half the memory of metres, in every thread
    const fx = Math.min(Math.max((x - extent[0]) / cell, 1), w - 1.001), fy = Math.min(Math.max((y - extent[1]) / cell, 1), h - 1.001);
    const i = fx | 0, j = fy | 0, u = fx - i, v = fy - j, i0 = i - 1, i1 = Math.min(i + 1, w - 1), a0 = (1 - u) * (1 - u) / 2, a2 = u * u / 2, a1 = 1 - a0 - a2, b0 = (1 - v) * (1 - v) / 2, b2 = v * v / 2;
    const p = (j - 1) * w, q = j * w, r = Math.min(j + 1, h - 1) * w;
    const past = (a, f, s) => Math.max(-1, Math.min(1, a - f)) * (a < f ? z[q + i] - z[q + i - s] : z[q + i + s] - z[q + i]);      // the last metres at the edge of the map keep their slope
    const ex = (x - extent[0]) / cell, ey = (y - extent[1]) / cell, rim = (ex < 1 || ex > w - 1 ? past(ex, fx, 1) : 0) + (ey < 1 || ey > h - 1 ? past(ey, fy, w) : 0);
    return (rim + (z[p + i0] * a0 + z[p + i] * a1 + z[p + i1] * a2) * b0 + (z[q + i0] * a0 + z[q + i] * a1 + z[q + i1] * a2) * (1 - b0 - b2) + (z[r + i0] * a0 + z[r + i] * a1 + z[r + i1] * a2) * b2) / 100 - 20;
  }

  // Height of a bridge deck, or null where there is none.
  deck(x, y) {
    const { dw, dh, dcell, decks, extent } = this;
    const fx = (x - extent[0]) / dcell, fy = (y - extent[1]) / dcell, i0 = Math.floor(fx), j0 = Math.floor(fy);
    const own = decks.get(Math.min(Math.max(Math.round(fx - .25), 0), dw - 1), Math.min(Math.max(Math.round(fy - .25), 0), dh - 1)); let s = 0, n = 0;
    for (let j = j0 - 1; j <= j0 + 2; j++) for (let i = i0 - 1; i <= i0 + 2; i++) {                    // every point the weight reaches on all sides: one left out is a small step
      if (i < 0 || j < 0 || i >= dw || j >= dh || Math.hypot(fx - i, fy - j) >= 1.6) continue;
      const r = decks.get(i, j); if (!r || (own && Math.abs(r - own) > 80)) continue;      // another deck beside this one does not count
      const g = 1.6 - Math.hypot(fx - i, fy - j); s += (r / 100 - 20) * g; n += g;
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
