// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// What a pilot has to know about the city: how high things reach, where there is open water, and which bridges can be passed
// underneath. It reads the height maps that are loaded anyway, so it knows every part of the city from the first second.
import { Blocks, gather } from '../city/blocks.js';

const CELL = 2, FAR_CELL = 40, MARGIN = 2400;          // metres
export const LOW = -1e9;
const BIG = 5;                                         // cells of the fine map in one of the coarse map: 10 m, so that no thin tower slips between two looks
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const inside = (p, x, y) => { let c = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if ((p[i + 1] > y) !== (p[j + 1] > y) && x < (p[j] - p[i]) * (y - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) c = !c; return c; };

const covers = (l, x, y) => x > l.b[0] && x < l.b[2] && y > l.b[1] && y < l.b[3] && inside(l.p, x, y);

export class Skyline {
  // maps: roof heights in metres and tree heights in quarter metres above the ground; far: the land and buildings around the city
  constructor(terrain, maps, man, far) {
    this.t = terrain; this.man = man; this.sea = man.seaLevel ?? 0; this.e = man.extent; const { w, h, cell = 2, treecell = cell } = maps.meta, n = w * h; this.w = w; this.h = h; this.step = treecell / cell; this.tw = w / this.step | 0;
    this.roof = new Blocks(gather(maps.roof, w, h)); this.tree = new Blocks(gather(maps.tree, this.tw, maps.tree.length / this.tw));      // copies, so that the rest of the file can go, and only of the squares where something stands: less than half of the map
    this.stood = new Map();
    this.bigW = Math.ceil(w / BIG); this.bigH = Math.ceil(h / BIG); this.big = new Uint8Array(this.bigW * this.bigH); for (let j = 0, i = 0; j < h; j++) for (let k = Math.floor(j / BIG) * this.bigW, t = (j / this.step | 0) * this.tw, q = 0; q < w; q++, i++) { const c = k + (q / BIG | 0), u = Math.max(maps.roof[i], maps.tree[t + (q / this.step | 0)] >> 2); if (u > this.big[c]) this.big[c] = u; }
    this.ponds = (man.lakes || []).map(({ z, p }) => { let a = 0; for (let i = 0; i < p.length; i += 2) { const j = (i + 2) % p.length; a += p[i] * p[j + 1] - p[j] * p[i + 1]; } const X = p.filter((_, i) => !(i % 2)), Y = p.filter((_, i) => i % 2); return { z: z + .22, p, a: Math.abs(a / 2), b: [Math.min(...X), Math.min(...Y), Math.max(...X), Math.max(...Y)] }; }); this.lakes = this.ponds.filter((l) => l.a > 60000);   // big enough to land on
    this.swimming = this.ponds.filter((l) => l.a > 1500);      // m²: allow a full stroke even where the grid only records the surface
    if (far) this.addFar(far);
    const b = man.boats || []; for (let i = 0; i < b.length; i += 6) this.stamp(b[i], b[i + 1], Math.max(b[i + 3], b[i + 4]) / 2, [3, 13, 6][b[i + 5]] ?? 4);
  }

  // the height of what stands in cell k: a roof, a treetop or something that was put there with stamp()
  built(k) { const i = k % this.w, j = (k - i) / this.w; return Math.max(this.roof.get(i, j), this.tree.get(i / this.step | 0, j / this.step | 0) >> 2); }
  stands(k) { const i = k % this.w, j = (k - i) / this.w, a = this.roof.get(i, j), b = this.tree.get(i / this.step | 0, j / this.step | 0) >> 2, c = a > b ? a : b, s = this.stood.size && this.stood.get(k) || 0; return s > c ? s : c; }
  up(x, y) { return this.stands(clamp(Math.floor((y - this.e[1]) / CELL), 0, this.h - 1) * this.w + clamp(Math.floor((x - this.e[0]) / CELL), 0, this.w - 1)); }

  // something that stands on the water: a moored boat, a parked plane. Gives back what was there.
  stamp(x, y, r, height) {
    const was = [], i0 = Math.floor((x - r - this.e[0]) / CELL), i1 = Math.floor((x + r - this.e[0]) / CELL), j0 = Math.floor((y - r - this.e[1]) / CELL), j1 = Math.floor((y + r - this.e[1]) / CELL);
    for (let j = Math.max(0, j0); j <= Math.min(this.h - 1, j1); j++) for (let i = Math.max(0, i0); i <= Math.min(this.w - 1, i1); i++) if (Math.hypot(this.e[0] + (i + .5) * CELL - x, this.e[1] + (j + .5) * CELL - y) <= r + CELL * .5) { const k = j * this.w + i; was.push(k, this.stood.get(k)); this.stood.set(k, Math.max(this.stood.get(k) || 0, height)); const c = Math.floor(j / BIG) * this.bigW + Math.floor(i / BIG); this.big[c] = Math.max(this.big[c], height); } return was;
  }
  // and away again, with what stamp() gave back; the coarse map stays as it was, it only looks a little too careful there
  unstamp(was) { for (let i = 0; i < was.length; i += 2) was[i + 1] === undefined ? this.stood.delete(was[i]) : this.stood.set(was[i], was[i + 1]); return null; }

  addFar(d) {
    const { n, step, half } = d.meta, z = new Float32Array(n * n); for (let j = 0, k = 0; j < n; j++) for (let i = 0, a = 0; i < n; i++, k++) { a = (a + d.z[k]) & 65535; z[k] = a / 10 - 300; }
    this.far = { n, step, half, z }; const [x0, y0, x1, y1] = this.e, W = this.bw = Math.ceil((x1 - x0 + 2 * MARGIN) / FAR_CELL), H = this.bh = Math.ceil((y1 - y0 + 2 * MARGIN) / FAR_CELL), b = this.blocks = new Uint8Array(W * H);
    for (let i = 0; i < d.h.length; i++) { const r = Math.hypot(d.size[i * 2], d.size[i * 2 + 1]) / 2, cell = (v, o) => Math.floor((v - o + MARGIN) / FAR_CELL), X = d.xy[i * 2], Y = d.xy[i * 2 + 1]; for (let q = cell(Y - r, y0); q <= cell(Y + r, y0); q++) for (let p = cell(X - r, x0); p <= cell(X + r, x0); p++) if (p >= 0 && q >= 0 && p < W && q < H) b[q * W + p] = Math.max(b[q * W + p], d.h[i]); }
  }
  farGround(x, y) { const f = this.far; if (!f) return -10; const u = clamp((x + f.half) / f.step, 0, f.n - 1.001), v = clamp((y + f.half) / f.step, 0, f.n - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * f.n + i; return (f.z[k] * (1 - a) + f.z[k + 1] * a) * (1 - b) + (f.z[k + f.n] * (1 - a) + f.z[k + f.n + 1] * a) * b; }
  inCity(x, y) { const e = this.e; return x > e[0] && x < e[2] && y > e[1] && y < e[3]; }
  lake(x, y, all = this.lakes) { for (const l of all) if (covers(l, x, y)) return l.z; return null; }

  // A mapped path can still cross an uncut pond outline after pipeline/spans.py looks
  // for short fords. Keep just the crossing segments. A bridge has its own floor above the water.
  fords(lines) { const work = this.crossings(lines); while (!work.next().done) continue; }
  *crossings(lines) {
    if (!this.ponds.length) return;
    const rows = new Map(), rowOf = (y) => Math.floor(y / 128);
    for (const l of this.ponds) for (let j = rowOf(l.b[1]); j <= rowOf(l.b[3]); j++) {
      if (!rows.has(j)) rows.set(j, []);
      rows.get(j).push(l);
    }
    let done = 0;
    for (const line of lines) {
      if (++done % 256 === 0) yield;
      const p = line.line?.p ?? line;
      for (let i = 2; i < p.length; i += 2) {
        const x = p[i - 2], y = p[i - 1], u = p[i], v = p[i + 1], dx = u - x, dy = v - y;
        if (!dx && !dy) continue;
        const first = rowOf(Math.min(y, v)), last = rowOf(Math.max(y, v));
        for (let j = first; j <= last; j++) {
          const row = rows.get(j); if (!row) continue;
          for (const l of row) {
            const b = l.b;
            if (Math.max(x, u) < b[0] || Math.min(x, u) > b[2] || Math.max(y, v) < b[1] || Math.min(y, v) > b[3]) continue;
            if (j !== first && j !== rowOf(b[1])) continue;      // only the first row shared by this segment and pond
            const n = Math.ceil(Math.hypot(dx, dy) * 2);
            for (let k = 0; k <= n; k++) {
              const px = x + dx * k / n, py = y + dy * k / n;
              if (!covers(l, px, py) || this.t.deck?.(px, py) != null) continue;
              (l.fords ||= []).push({ x, y, dx, dy }); break;
            }
          }
        }
      }
    }
  }
  ford(l, x, y) {
    if (!l.fords || this.t.deck?.(x, y) != null) return false;
    for (const s of l.fords) {
      const u = x - s.x, v = y - s.y, a = clamp((u * s.dx + v * s.dy) / (s.dx ** 2 + s.dy ** 2), 0, 1);
      if ((u - a * s.dx) ** 2 + (v - a * s.dy) ** 2 <= 1.2 ** 2) return true;      // estimated 2.4 m footway, pipeline/widths.py
    }
    return false;
  }

  // All drawn inland water, including creeks too small for a plane. Fords are gaps in the outline.
  pond(x, y, z) {
    // A dry square usually lasts many frames. Keep only outlines whose bounds reach it.
    if (!this.inland || Math.abs(x - this.px) > 32 || Math.abs(y - this.py) > 32) {
      this.px = x; this.py = y; this.inland = this.ponds.filter(({ b }) => b[0] <= x + 32 && b[2] >= x - 32 && b[1] <= y + 32 && b[3] >= y - 32);
    }
    // Some models lay the visible surface of an ornamental pond as triangles of their own.
    const pool = this.t.ponds?.at(x, y);
    if (pool != null && this.t.surface(x, y, z + .6, true) <= pool) return pool;
    for (const l of this.inland) if (covers(l, x, y)
      && this.t.surface(x, y, z + .6, true) < l.z && !this.ford(l, x, y)) return l.z;
    return null;
  }
  // how far the surface stands above the still water: the waves, and what stirs it nearby (the game sets it)
  wave() { return 0; }
  // how rough the water is there, 1 in the usual light breeze on open water
  chop() { return 1; }
  // metres from the ground to the roof there, 0 in the open
  roofAt(x, y) { return this.roof.get(clamp(Math.floor((x - this.e[0]) / CELL), 0, this.w - 1), clamp(Math.floor((y - this.e[1]) / CELL), 0, this.h - 1)); }
  // no roof within the square of 16 m around a point reaches higher than this, roughly: worked out for 64 m at once when it is first asked for. LOW: there is none, nor in the whole 64 m
  lid(x, y) {
    const { roof, e } = this, i = clamp(Math.floor((x - e[0]) / CELL), 0, this.w - 1), j = clamp(Math.floor((y - e[1]) / CELL), 0, this.h - 1), n = roof.at[(j >> 5) * roof.bw + (i >> 5)]; if (!n) return LOW;
    const l = this.lids ||= new Float32Array(roof.data.length / 64), k = n * 16; if (!l[k]) { const X = e[0] + (i >> 5) * 64, Y = e[1] + (j >> 5) * 64; let g = LOW; for (let v = 0; v <= 64; v += 16) for (let u = 0; u <= 64; u += 16) g = Math.max(g, this.t.ground(X + u, Y + v)); l.fill(g + 2, k, k + 16); for (let q = 0; q < 1024; q++) { const h = roof.data[n * 1024 + q], a = k + (q >> 8) * 4 + (q >> 3 & 3); if (g + 2 + h > l[a]) l[a] = g + 2 + h; } }
    return l[k + (j >> 3 & 3) * 4 + (i >> 3 & 3)];
  }
  roofOf(k) { return this.roof.get(k % this.w, k / this.w | 0); }      // of cell k
  // under a building, by the 2 m roof map
  roofed(x, y) { return this.roofAt(x, y) > 2; }

  // solid from here up to top(): a building, or a boat or a quay on the water. Trees give way.
  hard(x, y) { if (this.ships && this.ships.over(x, y)) return true; if (!this.inCity(x, y)) return this.farBlock(x, y) > 12; return this.roofed(x, y) || this.water(x, y) !== null; }

  // height of the water surface here, or null on land
  water(x, y) {
    if (!this.inCity(x, y)) return this.farGround(x, y) < 1 ? this.sea : null;
    // a lake first: its bed can lie lower than the sea while its water stands higher
    return this.lake(x, y) ?? (this.t.ground(x, y) < this.sea - .25 && (this.t.shore?.(x, y) ?? -1e9) < this.sea ? this.sea : null);      // sand and rock that stand out of the water are land
  }
  // a dock or a boardwalk that stands or floats in the water here
  dock(x, y) { if (!this.inCity(x, y)) return false; const w = this.water(x, y); return w !== null && !this.deck(x, y) && this.t.surface(x, y, w + 1) > w + .2; }
  // the buildings around the city, in 40 m squares
  farBlock(x, y) { const p = Math.floor((x - this.e[0] + MARGIN) / FAR_CELL), q = Math.floor((y - this.e[1] + MARGIN) / FAR_CELL); return this.blocks && p >= 0 && q >= 0 && p < this.bw && q < this.bh ? this.blocks[q * this.bw + p] : 0; }
  // the highest solid thing here, bridges and docks left out
  top(x, y) {
    const ship = this.ships ? this.ships.over(x, y) : 0; if (ship) return this.sea + ship;      // ships at anchor, which swing
    if (!this.inCity(x, y)) { const g = this.farGround(x, y); return g < 1 ? this.sea : g + Math.max(this.farBlock(x, y), 12); }   // unseen trees
    const g = Math.max(this.water(x, y) ?? -1e9, this.t.ground(x, y)); return g + (this.deck(x, y) ? 0 : this.up(x, y));
  }
  // the same for the whole 10 m square around a point: for looking ahead
  broad(x, y) {
    if (!this.inCity(x, y) || (this.ships && this.ships.over(x, y))) return this.top(x, y); const g = Math.max(this.water(x, y) ?? -1e9, this.t.ground(x, y));
    return g + (this.deck(x, y) ? 0 : this.big[Math.min(this.bigH - 1, Math.floor((y - this.e[1]) / CELL / BIG)) * this.bigW + Math.min(this.bigW - 1, Math.floor((x - this.e[0]) / CELL / BIG))]);
  }
  // a bridge overhead that has air under it: [underside, top with railings and traffic]
  deck(x, y) { if (!this.inCity(x, y)) return null; const d = this.t.deck(x, y); if (d === null) return null; return d - Math.max(this.t.ground(x, y), this.sea) > 7 ? [d - 1.9, d + 4.5] : null; }

  // open water with room all round, nearest to a point, and the direction with the longest free run
  open(x, y, room = 70, reach = 5000) {
    const free = (px, py) => this.water(px, py) !== null && !this.deck(px, py) && this.top(px, py) - this.water(px, py) < .5 && !this.dock(px, py), clear = (px, py, r) => { for (let q = r; q > 0; q -= 18) for (let k = 0; k < 12; k++) if (!free(px + Math.cos(k * .5236) * q, py + Math.sin(k * .5236) * q)) return false; return free(px, py); };
    for (let d = 0; d < reach; d += 60) for (let k = 0, n = Math.max(1, Math.round(d * 6.28 / 90)); k < n; k++) {
      const px = x + Math.cos(k / n * 6.2832) * d, py = y + Math.sin(k / n * 6.2832) * d; if (!this.inCity(px, py) || !clear(px, py, room)) continue;
      let best = -1, a = 0; for (let q = 0; q < 24; q++) { const h = q * Math.PI / 12, L = this.run(px, py, h, 900); if (L > best) { best = L; a = h; } } if (best > 420) return { x: px, y: py, a, run: best };
    }
    return null;
  }
  // metres of free water ahead
  run(x, y, a, max = 600, step = 12, wide = 6) { const c = Math.cos(a), s = Math.sin(a); for (let d = step; d <= max; d += step) for (const o of [-wide, 0, wide]) { const px = x + c * d - s * o, py = y + s * d + c * o, w = this.water(px, py); if (w === null || this.top(px, py) > w + .5 || this.dock(px, py)) return d - step; } return max; }
}
