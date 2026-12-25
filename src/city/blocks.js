// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// A large grid that is empty almost everywhere, such as bridge decks over a whole city: only the squares with something in them are kept.
const B = 32;                                          // cells along the side of a square
// from a full grid of w by h numbers
export function gather(a, w, h) {
  const bw = Math.ceil(w / B), bh = Math.ceil(h / B), at = new Uint16Array(bw * bh);      // which square, 0 is an empty one
  let n = 0; for (let j = 0, k = 0; j < h; j++) { const row = (j / B | 0) * bw; for (let i = 0; i < w; i++, k++) if (a[k]) { const q = row + (i / B | 0); if (!at[q]) at[q] = ++n; } }
  const data = new a.constructor((n + 1) * B * B); for (let q = 0; q < at.length; q++) if (at[q]) { const x = q % bw * B, y = (q / bw | 0) * B, wide = Math.min(B, w - x); for (let j = 0; j < B && y + j < h; j++) data.set(a.subarray((y + j) * w + x, (y + j) * w + x + wide), (at[q] * B + j) * B); }
  return { w, h, bw, at, data };
}
export class Blocks {
  constructor(d) { Object.assign(this, d); }      // d: what gather() found, in this thread or in another
  // whether there is nothing at all from i, j to u, v, which lie no further apart than one square is wide
  bare(i, j, u, v) { const a = Math.max(0, i) >> 5, b = Math.min(this.w - 1, u) >> 5, c = (Math.max(0, j) >> 5) * this.bw, d = (Math.min(this.h - 1, v) >> 5) * this.bw, { at } = this; return !(at[c + a] || at[c + b] || at[d + a] || at[d + b]); }
  get(i, j) { return this.data[(this.at[(j >> 5) * this.bw + (i >> 5)] * B + (j & 31)) * B + (i & 31)]; }
}
