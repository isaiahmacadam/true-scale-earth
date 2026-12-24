// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Street names, nearest road points and the lane network.
export class Streets {
  constructor(d) {
    const { names, classes, unit } = d.meta; this.list = []; this.grid = new Map(); let o = 0;
    for (let i = 0; i < d.rec.length; i += 6) { const n = d.rec[i + 5], p = new Float32Array(n * 2); for (let k = 0; k < n * 2; k++) p[k] = d.pts[o + k] * unit; o += n * 2; const f = d.rec[i + 3]; const s = { id: this.list.length, name: names[d.rec[i]] || '', cls: classes[d.rec[i + 1]], half: d.rec[i + 2] / 100, oneway: !!(f & 1), deck: !!(f & 2), link: !!(f & 4), lanes: d.rec[i + 4], p, n }; this.list.push(s); this.add(s); }
    this.ways = []; o = 0; for (const n of d.wn) { this.ways.push(Array.from(d.wpts.subarray(o, o + n * 2), (v) => v * unit)); o += n * 2; }
  }
  add(s) { for (let i = 0; i < s.n - 1; i++) { const [ax, ay, bx, by] = s.p.subarray(i * 2, i * 2 + 4), m = Math.ceil(Math.hypot(bx - ax, by - ay) / 20) + 1; let last; for (let k = 0; k <= m; k++) { const key = `${Math.floor((ax + (bx - ax) * k / m) / 40)},${Math.floor((ay + (by - ay) * k / m) / 40)}`; if (key === last) continue; last = key; (this.grid.get(key) || this.grid.set(key, []).get(key)).push([s, i]); } } }
  // nearest segments, closest first: { s, i, d, x, y, a }
  near(x, y, r = 40) {
    const out = new Map(), q = Math.ceil(r / 40), I = Math.floor(x / 40), J = Math.floor(y / 40);
    for (let j = -q; j <= q; j++) for (let i = -q; i <= q; i++) for (const [s, k] of this.grid.get(`${I + i},${J + j}`) || []) { const ax = s.p[k * 2], ay = s.p[k * 2 + 1], dx = s.p[k * 2 + 2] - ax, dy = s.p[k * 2 + 3] - ay, t = Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1))), px = ax + dx * t, py = ay + dy * t, d = Math.hypot(x - px, y - py); if (d > r) continue; const e = out.get(s); if (!e || d < e.d) out.set(s, { s, i: k, d, x: px, y: py, a: Math.atan2(dy, dx) }); }
    return [...out.values()].sort((a, b) => a.d - b.d);
  }
  where(x, y) { const l = this.near(x, y, 60).filter((e) => e.s.name), a = l[0]; if (!a || a.d > a.s.half + 22) return ['', '']; const b = l.find((e) => e.s.name !== a.s.name && e.d < 48); return [a.s.name, b ? b.s.name : '']; }
}
