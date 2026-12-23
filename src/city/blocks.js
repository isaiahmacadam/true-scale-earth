// A large grid that is empty almost everywhere, such as bridge decks over a whole city: only the squares with something in them are kept.
const B = 32;                                          // cells along the side of a square
export class Blocks {
  // from a full grid of w by h numbers, or from what another thread kept
  constructor(a, w, h) {
    if (!w) return Object.assign(this, { w: a.w, h: a.h, bw: a.bw, at: a.at, data: a.data }); this.w = w; this.h = h; const bw = this.bw = Math.ceil(w / B), bh = Math.ceil(h / B), at = this.at = new Uint16Array(bw * bh);      // which square, 0 is an empty one
    let n = 0; for (let j = 0, k = 0; j < h; j++) { const row = (j / B | 0) * bw; for (let i = 0; i < w; i++, k++) if (a[k]) { const q = row + (i / B | 0); if (!at[q]) at[q] = ++n; } }
    const data = this.data = new a.constructor((n + 1) * B * B); for (let q = 0; q < at.length; q++) if (at[q]) { const x = q % bw * B, y = (q / bw | 0) * B, wide = Math.min(B, w - x); for (let j = 0; j < B && y + j < h; j++) data.set(a.subarray((y + j) * w + x, (y + j) * w + x + wide), (at[q] * B + j) * B); }
  }
  get(i, j) { return this.data[(this.at[(j >> 5) * this.bw + (i >> 5)] * B + (j & 31)) * B + (i & 31)]; }
}
