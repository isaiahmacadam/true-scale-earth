// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Apartment towers and walk-ups: what the city's records say about them (homes.bin, written by pipeline/13_homes.py), and which bays of
// their walls have a balcony. The records give the kind of building and its year, the balconies are a guess that fits it.
// Concrete towers come in four kinds of front: 0 single windows in a painted wall, 1 bands of windows, 2 dark upright strips
// between pale balconies, 3 balconies on two sides and bare ends. Known for some (cities/<city>/fronts.json), else a guess.
// Brick has an age too: 1 warehouses, some with a steel canopy over the loading dock on the street side, 2 apartment blocks until 1930.
// Walk-ups are stucco with an age: 1 from 1931 to 1959, 2 until 1979 with solid balconies, 3 after that with white ones.
import { EXT, load } from './format.js';
import { BAY, STYLE, TRIM } from './styles.js';

let homes = null;
// the records for the city that a tile belongs to, or null where a city has none
export function homesOf(url) { return homes ||= load(url.replace(/tiles\/[^/]+$/, `homes.${EXT}`)).then((d) => new Homes(d)).catch(() => null); }

const key = (x, y, seed) => `${x},${y},${seed}`;
export class Homes {
  constructor(d) { this.d = d; this.at = new Map(); for (let i = 0; i < d.style.length; i++) this.at.set(key(...d.key.subarray(i * 3, i * 3 + 3)), i); }
  // B: the buildings of a tile, d: the tile. The first corner of a building's first part names it.
  dress(B, d) {
    const { x, y } = d.meta, seen = new Set(), local = (p) => p && [p[0] - x, p[1] - y]; let q = 0, o = 0;
    for (let p = 0; p < d.pb.length; p++) {
      const b = d.pb[p]; if (!seen.has(b)) {
        seen.add(b); const i = this.at.get(key(d.xy[o] + Math.round(x * 50), d.xy[o + 1] + Math.round(y * 50), d.bz[b * 4 + 3]));
        if (i !== undefined) { const s = this.d.style[i]; Object.assign(B[b], { style: s, plain: !this.d.year[i], fh: this.d.fh[i], trim: this.d.trim?.[i] ?? 0, rgb: [...this.d.rgb.subarray(i * 3, i * 3 + 3)], flags: B[b].flags & 7 | (s === STYLE.slab ? this.d.front : this.d.era)[i] << 6, mural: local(this.d.meta.murals?.[i]), dock: local(this.d.meta.docks?.[i]) }); }
      }
      for (let r = 0; r < d.pr[p]; r++) o += d.rn[q++] * 2;
    }
  }
}

// Balcony patterns by number. The same rule is porch() in core/materials.js, which darkens the wall behind them.
export const BAYS = [() => false, (c, n) => c === 0 || c === n - 1, (c, n) => Math.abs(c * 2 - n + 1) < 1.5, (c) => c % 3 === 1, (c) => c === 0, (c, n) => c === n - 1, (c) => c % 4 === 1 || c % 4 === 2, () => true, (c, n) => c > 0 && c < n - 1 && !(n > 6 && c === n >> 1)];
export const BOX = 9, END = 10, MURAL = 11, HUES = 12;             // walls without balconies: the machine room on the roof, a bare end, and a painted strip
export const bays = (style, L) => Math.max(1, Math.floor(Math.round(L * 100) / 100 / BAY[style] + .5));      // in whole centimetres, as the walls are drawn

const roll = (a, b) => { let h = Math.imul(a ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(b + 0x7f4a7c15, 0xc2b2ae35); h ^= h >>> 13; h = Math.imul(h, 0x27d4eb2f); return ((h ^ (h >>> 15)) >>> 0) / 4294967296; };
// the pattern for wall i of ring r, or 0; for a concrete tower also the number of its second colour, times HUES, and for an apartment tower 1 where piers stand between its glass bays (PIERS in pipeline/styles.py). A slab that is no home (`plain`) has none. Beside an inner corner a balcony would run into the next wall.
export function porches(st, r, i, L, high) { return pattern(st, r, i, L, high) + (st.style === STYLE.slab || st.style === STYLE.condo ? (st.trim ?? 0) * HUES : 0); }
function pattern(st, r, i, L, high) {
  const walkup = st.style === STYLE.stucco && st.flags >> 6; if ((st.style !== STYLE.condo && st.style !== STYLE.slab && !walkup) || (st.plain && st.style === STYLE.slab) || high < (walkup ? 5.5 : 7) || L < 2.6) return 0;
  const n = r.length, p = (k) => r[(i + k + n) % n], bend = (a, b, c) => (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]) < -.4, k = bays(st.style, L), t = roll(st.id, i), side = t * 97 % 1 < .5 ? 4 : 5;
  if (st.style === STYLE.slab) {                        // opposite walls of a tower are alike
    const at = (j) => [r[(j + 1) % n][0] - r[j][0], r[(j + 1) % n][1] - r[j][1]], [lx, ly] = r.map((_, j) => at(j)).reduce((a, b) => (Math.hypot(...b) > Math.hypot(...a) + .5 ? b : a)), [ax, ay] = at(i), along = Math.abs(ax * lx + ay * ly) > .7 * L * Math.hypot(lx, ly), u = roll(st.id, +along), front = st.flags >> 6;
    if (st.mural && L > 6 && faces(st.mural, r[i], ax, ay, L, .8)) return MURAL;
    if (front === 3 && !along) return L > 5 ? END : 0; if (bend(p(-1), p(0), p(1)) || bend(p(0), p(1), p(2))) return 0;
    if (front === 2) return k > 2 ? 8 : 0; if (front === 3) return k < 5 || u < .5 ? 7 : u < .8 ? 6 : 1;
    return k < 3 ? 0 : u < .4 ? 1 : u < .6 ? (u < .5 ? 4 : 5) : u < .8 && !front ? 3 : 0;
  }
  if (walkup) {                                         // the older ones have hardly any balcony, the later ones on their long walls
    if (walkup === 1 || k < 3 || bend(p(-1), p(0), p(1)) || bend(p(0), p(1), p(2))) return 0;
    return k < 5 ? (t < .5 ? 2 : t < .7 ? side : 0) : t < .4 ? 3 : t < .75 ? 6 : t < .9 ? 1 : 0;
  }
  if (bend(p(-1), p(0), p(1)) || bend(p(0), p(1), p(2))) return k > 3 && t < .4 ? 2 : 0;
  if (k === 1) return t < .3 ? 7 : 0; if (k === 2) return t < .55 ? side : 0; if (k < 6) return t < .3 ? 1 : t < .55 ? side : t < .72 ? 2 : 0; return t < .45 ? 1 : t < .65 ? 6 : t < .85 ? 3 : 0;
}
// whether the wall from a along (ax, ay), of length L, looks at point p
const faces = (p, a, ax, ay, L, much) => { const dx = p[0] - a[0], dy = p[1] - a[1]; return ay * dx - ax * dy > much * L * Math.hypot(dx, dy); };
// calls put(middle along the wall, height, width) for the canopies over a loading dock, one for every 9 m or so
export function canopies(st, a, b, L, z0, put) {
  if (!st.dock || L < 5 || z0 > st.front + 1.5 || Math.abs((b[1] - a[1]) * (st.dock[0] - a[0]) - (b[0] - a[0]) * (st.dock[1] - a[1])) > 16 * L || !faces(st.dock, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], b[0] - a[0], b[1] - a[1], L, .3)) return;
  const n = Math.max(1, Math.round(L / 9)), w = L / n; for (let i = 0; i < n; i++) put((i + .5) * w, st.front + 4.3, w - (n > 1 ? .02 : .3));
}
// A wall below a ridge is drawn in two pieces, r[i] to r[i + 1] is one of them (city/pitched.js). -> the whole wall: the ring without those extra corners, which wall of it this is, how far along it the piece
// begins, and high(u): how high the wall stands there, for the balconies under a sloping roof. z1 is its height where the corners name none; the bends of an uncut wall lie in its corner
export function wholeWall(r, i, z1) {
  const n = r.length, ring = r.some((v) => v[3]) ? r.filter((v) => !v[3]) : r; let j = i; while (r[j][3]) j--; const line = [[0, r[j][2] ?? z1], ...(r[j][5] || [])]; let k = j + 1; for (; k < n && r[k][3]; k++) line.push([r[k][3], r[k][2]]);
  const b = r[k % n]; line.push([r[j][4] || Math.hypot(b[0] - r[j][0], b[1] - r[j][1]), b[2] ?? z1]);
  return { ring, i: ring === r ? i : ring.indexOf(r[j]), from: r[i][3] || 0, L: line.at(-1)[0], high: (u) => { let q = 1; while (q < line.length - 1 && u > line[q][0]) q++; const [a, za] = line[q - 1], [c, zc] = line[q]; return za + (zc - za) * Math.max(0, Math.min(1, (u - a) / (c - a || 1))); }, line };
}
// a balcony needs a door behind it: whether the wall stands DOOR above the floor of one at height z, over its whole width w. Along a straight edge the ends tell, else its bends too
const DOOR = 2.15;
export const backed = ({ high, line }, u, z, w) => [u - w / 2, u + w / 2, ...line.map((q) => q[0]).filter((q) => Math.abs(q - u) < w / 2)].every((q) => high(q) >= z + DOOR);
// what a balcony looks like: solid or glass, and its colour
const PALE = [226, 223, 216], WHITE = [236, 235, 230], PANEL = [[111, 84, 62], [226, 223, 216], [126, 137, 128], [142, 118, 92], [84, 88, 90]], HUE = TRIM.map((h) => h && [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)));
export const rail = (st) => { const e = st.flags >> 6; return st.style === STYLE.stucco ? [1, ...(e === 2 ? PANEL[st.seed % 5] : WHITE)] : st.style === STYLE.slab ? [1, ...(HUE[st.trim] || (e === 2 ? PALE : st.rgb))] : [0, ...st.rgb]; };
// calls put(middle along the wall, height, width) for every balcony; bays side by side share one
export function runs(code, st, L, z0, z1, put) {
  code %= HUES; if (!BAYS[code]) return; const n = bays(st.style, L), w = L / n, on = BAYS[code], fh = st.fh / 25, first = Math.max(st.flags & 1 ? 4.2 : 3.4, fh), top = z1 - st.front, list = [];
  for (let c = 0; c < n; c++) if (on(c, n)) { const a = c; while (c + 1 < n && on(c + 1, n)) c++; list.push([(a + c + 1) / 2 * w, (c + 1 - a) * w - .12]); }
  for (let z = Math.max(first, st.style === STYLE.stucco && !(st.flags & 1) ? 0 : 4.4); z + fh <= top + .25; z += fh) { const f = first + Math.ceil((z - first) / fh - 1e-6) * fh; z = f; if (f + fh > top + .25) break; if (st.front + f < z0 + .4) continue; for (const [t, wide] of list) put(t, st.front + f, wide); }
}
// Balconies (nine numbers each, world/balconies.js) that would run into another wall, of the next house or of a wing of their own, are left out. walls: { flat: [a, b], z0, z1 }, in metres from ox, oy
const DEEP = 1.4, SKIN = .12, CELL = 8;
export function unblocked(balc, walls, ox, oy) {
  if (!balc.length) return balc; const cells = new Map(), out = []; for (const f of walls) { if (f.nx === undefined) continue; const [[ax, ay], [bx, by]] = f.flat, n = Math.ceil(Math.hypot(bx - ax, by - ay) / CELL * 2); let last = null; for (let i = 0; i <= n; i++) { const k = Math.floor((ax + (bx - ax) * i / n) / CELL) * 4096 + Math.floor((ay + (by - ay) * i / n) / CELL); if (k !== last) (cells.get(k) || cells.set(k, []).get(k)).push(f); last = k; } }
  for (let i = 0; i < balc.length; i += 9) {
    const x = balc[i] - ox, y = balc[i + 1] - oy, z = balc[i + 2], c = Math.cos(balc[i + 3]), s = Math.sin(balc[i + 3]), half = balc[i + 4] / 2 - .12, R = half + 2, hits = (f) => {
      if (f.z1 < z + .15 || f.z0 > z + 1) return false; let t0 = 0, t1 = 1; const [a, b] = f.flat.map(([u, v]) => [(u - x) * c + (v - y) * s, (v - y) * c - (u - x) * s]);      // out from the wall, and along it
      for (const [p, q, lo, hi] of [[a[0], b[0], SKIN, DEEP], [a[1], b[1], -half, half]]) { if (Math.abs(q - p) < 1e-6) { if (p < lo || p > hi) return false; continue; } const g = (lo - p) / (q - p), h = (hi - p) / (q - p); t0 = Math.max(t0, Math.min(g, h)); t1 = Math.min(t1, Math.max(g, h)); } return t1 > t0; };
    let shut = false; for (let u = Math.floor((x - R) / CELL); !shut && u <= Math.floor((x + R) / CELL); u++) for (let v = Math.floor((y - R) / CELL); !shut && v <= Math.floor((y + R) / CELL); v++) shut = !!cells.get(u * 4096 + v)?.some(hits); if (!shut) out.push(...balc.slice(i, i + 9));
  }
  return out;
}
