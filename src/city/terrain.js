// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The ground that the player stands on, and the land as it is read from terrain.bin. Only one thread unpacks the file; the tile workers get the result (parts()) and use land.js alone.
import { Land, inside } from './land.js'; import { Patches } from './patches.js'; import { gather } from './blocks.js'; import { CELL, FAR, HALF, SOFT, table } from './profile.js';
export { inside };

// A flight of steps or a ramp uses a plane. Timber on an uneven bank can
// change slope across a single board, following the same profile as the mesh.
export function floorHeight(f, x, y) {
  return f.profile ? f.profile(x, y) : f.slope ? f.slope[0] * x + f.slope[1] * y + f.slope[2] : f.z;
}

// d: the arrays way* of terrain.bin. x0, y0: the corner of the map
function waysOf(d, x0, y0) {
  const n = d.wayz.length, way = new Uint16Array(n), x = new Float32Array(n), y = new Float32Array(n), z = new Float32Array(n), kind = new Uint8Array(n), last = new Uint8Array(n), box = [1e9, 1e9, -1e9, -1e9], S = new Map(); let strips = null;
  for (let w = 0, i = 0; w < d.wayn.length; w++) { let a = d.way0[w * 2], b = d.way0[w * 2 + 1]; for (let k = 0; k < d.wayn[w]; k++, i++) { a += d.wayd[i]; b += d.wayd[n + i]; x[i] = a / 20 + x0; y[i] = b / 20 + y0; z[i] = d.wayz[i] / 100 - 20; kind[i] = d.wayk[w]; way[i] = w; last[i] = k === d.wayn[w] - 1; } }
  for (let i = 0; i < n; i++) {
    if (last[i]) continue; const far = kind[i] > 1 ? HALF[d.wayf[i] >> 6] + SOFT : FAR, u0 = Math.min(x[i], x[i + 1]) - far, u1 = Math.max(x[i], x[i + 1]) + far, v0 = Math.min(y[i], y[i + 1]) - far, v1 = Math.max(y[i], y[i + 1]) + far; box[0] = Math.min(box[0], u0); box[1] = Math.min(box[1], v0); box[2] = Math.max(box[2], u1); box[3] = Math.max(box[3], v1);
    if (kind[i] === 3) strips = strips ? [Math.min(strips[0], u0), Math.min(strips[1], v0), Math.max(strips[2], u1), Math.max(strips[3], v1)] : [u0, v0, u1, v1];
    for (let j = Math.floor(v0 / CELL); j <= Math.floor(v1 / CELL); j++) for (let k = Math.floor(u0 / CELL); k <= Math.floor(u1 / CELL); k++) { const c = k * 65536 + j, l = S.get(c); l ? l.push(i) : S.set(c, [i]); }
  }
  return { ...table(S), x, y, z, f: d.wayf.slice(), kind, way, last, box, others: kind.includes(2), strips };      // a copy: the original is a view that would keep the whole unpacked file in memory
}

Land.unpack = (d, extent) => {
  const { w, h, dw, dh, rw, rh } = d.meta, n = w * h, q = new Uint16Array(n);
  // each height was guessed from its three neighbours, and only the rest is stored: low bytes first, then high bytes
  for (let j = 0, k = 0; j < h; j++) for (let i = 0; i < w; i++, k++) { const e = d.ground[k] | d.ground[k + n] << 8; q[k] = (i ? q[k - 1] : 0) + (j ? q[k - w] : 0) - (i && j ? q[k - w - 1] : 0) + ((e >>> 1) ^ -(e & 1)); }
  // a deck's height is stored as the difference to the cell before it, or to the one in the row before
  if (d.meta.near) { const q = d.deck; for (let k = 0; k < q.length; k++) if (q[k]) { const e = q[k] - 1; q[k] = (q[k - 1] || q[k - dw] || 0) + ((e >>> 1) ^ -(e & 1)); } d.meta.near = 0; }
  // The file is 32 MB once unpacked, on a phone in up to four threads. Decks cover few squares, so only those stay
  return { meta: d.meta, cm: q, path: d.wayz?.length ? waysOf(d, extent[0], extent[1]) : null, decks: gather(d.deck, dw, dh), ride: gather(d.rideable, rw / 8, rh), wet: d.water ? gather(d.water, rw / 8, rh) : null, rifts: d.riftn?.length ? { n: d.riftn.slice(), p: d.riftp.slice() } : null };
};

export class Terrain extends Land {
  floors = []; land = null;
  built = [];        // [x0, y0, x1, y1] of all built ground and floors, in the order they came: whoever measured heights before measures again
  parts() { const { w, h, cell, dw, dh, dcell, rcell, rw, rh, cm, decks, ride, wet, bed, path, rifts } = this; return { rifts: rifts && { n: rifts.n, p: rifts.p }, path: path && { ...path }, meta: { w, h, cell, dw, dh, dcell, rcell, rw, rh, sea: bed + 1 }, cm, wet: wet && { ...wet }, decks: { ...decks }, ride: { ...ride } }; }

  // A floor that belongs to a hand-made model or a room. slope: [a, b, c] for a ramp or a stair, where the height is a * x + b * y + c.
  // holes: outlines left open. up: how far above you a floor may be to lift you onto it; less inside a building with many floors
  addFloor({ poly, z, slope = null, profile = null, holes = null, up = 1.6 }) { const X = poly.map((p) => p[0]), Y = poly.map((p) => p[1]), x0 = Math.min(...X), x1 = Math.max(...X), y0 = Math.min(...Y), y1 = Math.max(...Y); this.floors.push({ poly, z, slope, profile, holes, up, x0, x1, y0, y1 }); this.built.push([x0, y0, x1, y1]); }

  // Permanent floors from one landmark stay together. Test its bounds once before trying the individual slopes.
  addFloors(list) {
    const first = this.floors.length;
    for (const f of list) this.addFloor(f);
    if (list.length < 2) return;
    const group = this.floors.slice(first), low = (k) => Math.min(...group.map((f) => f[k])), high = (k) => Math.max(...group.map((f) => f[k]));
    group[0].bounds = [low('x0'), low('y0'), high('x1'), high('y1'), list.length];
  }

  // built ground from a landmark model: triangles of [corner, corner, corner, under]
  addLand(tiles) {
    this.land ||= new Patches(); const n = [1e9, 1e9, -1e9, -1e9]; for (const [a, b, c, under, style] of tiles) { this.land.add(a, b, c, under !== null); if (style?.water) (this.ponds ||= new Patches()).add(a, b, c); for (const [x, y] of [a, b, c]) { n[0] = Math.min(n[0], x); n[1] = Math.min(n[1], y); n[2] = Math.max(n[2], x); n[3] = Math.max(n[3], y); } } this.built.push(n);
  }

  // The surface a traveller at height z would stand on.
  // Over a pond only a real floor, pier or bridge can carry someone. The height grid continues across the hole in the land.
  surface(x, y, z, builtOnly = false) {
    const built = this.land?.at(x, y, z, 0) ?? this.shore?.(x, y) ?? null; let g = built ?? (builtOnly ? -Infinity : this.ground(x, y) + (this.step?.(x, y) ?? 0));
    for (let i = 0; i < this.floors.length; i++) {
      const f = this.floors[i], b = f.bounds;
      if (b && (x < b[0] || y < b[1] || x > b[2] || y > b[3])) { i += b[4] - 1; continue; }
      if (x < f.x0 || x > f.x1 || y < f.y0 || y > f.y1) continue; const h = floorHeight(f, x, y); if (z > h - f.up && h > g && inside(f.poly, x, y) && !f.holes?.some((o) => inside(o, x, y))) g = h;
    }
    const p = this.pier?.(x, y) ?? null; if (p !== null && p > g && z > p - 1.6) g = p;
    const w = this.paving?.(x, y, z) ?? null; if (w !== null && w > g) g = w;      // the slabs of front walks and yards, see world/gardens.js
    if (!this.rideable(x, y)) return g;
    const d = this.deck(x, y);
    return d !== null && z > d - .3 ? Math.max(d, g) : g;
  }
}
