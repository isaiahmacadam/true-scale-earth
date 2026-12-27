// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// A second building can hide a defect from the street, or put a window right next to it.
// Use the packed footprints and heights for this context only. A possible obstruction changes
// the order for looking at pictures. It can never make an opening pass.
const side = 64, cell = (x) => Math.floor(x / side), key = (x, y) => x * 65536 + y;
const height = (n) => n / 100 - 20;
export class Neighbours {
  constructor({ man, raw }) {
    this.cells = new Map(); this.raw = raw; this.man = man;
    this.left = new Set(man.tiles.map(([x, y]) => x + '_' + y));
  }
  tile(id) {
    if (!this.left.delete(id)) return;
    const d = this.raw('tiles/' + id + '.bin'), { x, y } = d.meta;
    let r = 0, i = 0;
    for (let p = 0; p < d.pb.length; p++) {
      const rings = [];
      for (let j = 0; j < d.pr[p]; j++) {
        const ring = [];
        for (let n = d.rn[r++]; n; n--, i += 2) ring.push([x + d.xy[i] / 50, y + d.xy[i + 1] / 50]);
        rings.push(ring);
      }
      this.put(id + ':' + d.pb[p], rings, height(d.pz[2 * p]), height(d.pz[2 * p + 1]));
    }
    for (let k = 0, j = 0; k < d.mb.length; k += 5) {
      const ring = []; let top = -Infinity;
      for (let n = d.mb[k + 3]; n; n--, j += 3) { ring.push([x + d.mr[j], y + d.mr[j + 1]]); top = Math.max(top, d.mr[j + 2]); }
      this.put(id + ':' + d.mb[k], [ring], height(d.mb[k + 4]), top);
    }
  }
  put(name, rings, bottom, top) {
    const p = { name, rings, bottom, top }, x = rings[0].map((a) => cell(a[0])), y = rings[0].map((a) => cell(a[1]));
    for (let i = Math.min(...x); i <= Math.max(...x); i++) for (let j = Math.min(...y); j <= Math.max(...y); j++) {
      const k = key(i, j);
      if (!this.cells.has(k)) this.cells.set(k, []);
      this.cells.get(k).push(p);
    }
  }
  visit(x, y, X, Y, act) {
    const { grid: [ox, oy], tile } = this.man;
    const left = Math.min(x, X), right = Math.max(x, X), low = Math.min(y, Y), high = Math.max(y, Y);
    // Parts belong to a tile by centre. Read the ring around the view as well.
    for (let i = Math.floor((left - ox) / tile) - 1; i <= Math.floor((right - ox) / tile) + 1; i++) {
      for (let j = Math.floor((low - oy) / tile) - 1; j <= Math.floor((high - oy) / tile) + 1; j++) this.tile(i + '_' + j);
    }
    const seen = new Set();
    for (let i = cell(left); i <= cell(right); i++) for (let j = cell(low); j <= cell(high); j++) {
      for (const p of this.cells.get(key(i, j)) || []) if (!seen.has(p)) { act(p); seen.add(p); }
    }
  }
  // Look from a neighbouring facade at window height, and just above its roof. Place each eye
  // on the outside of the nearest edge. The named neighbour and coordinates go in the report.
  eyes(name, [x, y, z]) {
    let best = 85, result = [];
    this.visit(x - best, y - best, x + best, y + best, (p) => {
      if (p.name === name || p.top - p.bottom < 2) return;
      for (const ring of p.rings) for (let j = 0; j < ring.length; j++) {
        const [a, b] = ring[j], [c, d] = ring[(j + 1) % ring.length], u = c - a, v = d - b;
        if ((x - a) * v - (y - b) * u <= 0) continue;
        const f = Math.min(.95, Math.max(.05, ((x - a) * u + (y - b) * v) / (u * u + v * v)));
        const X = a + f * u, Y = b + f * v, dist = Math.hypot(x - X, y - Y);
        if (dist < 2 || dist >= best) continue;
        best = dist;
        const at = [X + .25 * (x - X) / dist, Y + .25 * (y - Y) / dist];
        result = [[...at, Math.min(p.top - 1, Math.max(p.bottom + 1.6, z))], [...at, p.top + 1.7]];
      }
    });
    return result;
  }
  blocker(name, [x, y, z], [X, Y, Z]) {
    const u = X - x, v = Y - y, w = Z - z;
    let first = 1, found;
    this.visit(x, y, X, Y, (p) => {
      if (p.name === name || p.top <= Math.min(z, Z) || p.bottom >= Math.max(z, Z)) return;
      const lower = w ? Math.max(0, ((w > 0 ? p.bottom : p.top) - z) / w) : 0;
      const upper = w ? Math.min(first, ((w > 0 ? p.top : p.bottom) - z) / w) : first;
      if (lower >= upper) return;
      const l = x + lower * u, h = y + lower * v;
      let inside = false, at = upper;
      for (const ring of p.rings) for (let j = 0; j < ring.length; j++) {
        const [a, b] = ring[j], [c, d] = ring[(j + 1) % ring.length], i = c - a, k = d - b;
        if (b > h !== d > h && l < a + i * (h - b) / k) inside = !inside;
        const den = u * k - v * i; if (!den) continue;
        const t = ((a - x) * k - (b - y) * i) / den, q = ((a - x) * v - (b - y) * u) / den;
        if (t > lower && t < at && q >= 0 && q <= 1) at = t;
      }
      if (inside || at < upper) { first = inside ? lower : at; found = p.name; }
    });
    return found;
  }
}
