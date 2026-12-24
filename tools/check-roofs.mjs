// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Finds roofs with a hole, roofs that can only be seen from below, and roofs that float above their walls. It looks at the
// triangles that the game draws: over every point of a building there must be a roof that faces up, at the height the map
// gives, and along every wall under a pitched roof the two must meet.
// usage: node tools/check-roofs.mjs [city]        lists the buildings
import { readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib'; import { pathToFileURL } from 'node:url';
import { parse } from '../src/city/format.js';
import '../src/city/terrain.js';      // so that the tile worker can read the land from the file

const GAP = .05, IN = .02, NEAR = .2, CELL = 4;           // m between a wall and its roof, how far inside the wall that is measured, how far a wall may have stepped back from a neighbour, and the squares in which triangles are looked up
const inside = (R, x, y) => { let on = false; for (let i = 0, j = R.length - 1; i < R.length; j = i++) if ((R[i][1] > y) !== (R[j][1] > y) && x < (R[j][0] - R[i][0]) * (y - R[i][1]) / (R[j][1] - R[i][1]) + R[i][0]) on = !on; return on; };
const away = (R, x, y) => Math.min(...R.map((a, i) => { const b = R[(i + 1) % R.length], ux = b[0] - a[0], uy = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * ux + (y - a[1]) * uy) / (ux * ux + uy * uy || 1))); return Math.hypot(a[0] + ux * t - x, a[1] + uy * t - y); }));

// the triangles of a tile, by square: roofs [corners, faces up], and walls [ends, their tops]
export function sorted({ pos, idx }) {
  const up = new Map(), put = (m, x0, x1, y0, y1, v) => { for (let i = Math.floor(x0 / CELL); i <= Math.floor(x1 / CELL); i++) for (let j = Math.floor(y0 / CELL); j <= Math.floor(y1 / CELL); j++) { const k = `${i},${j}`; if (!m.has(k)) m.set(k, []); m.get(k).push(v); } }, walls = new Map();
  for (let i = 0; i < idx.length; i += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => { const v = idx[i + k] * 3; return [pos[v], -pos[v + 2], pos[v + 1]]; }), n = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]), X = [a[0], b[0], c[0]], Y = [a[1], b[1], c[1]];
    const flat = Math.abs(n) > 1e-4, e = flat ? 0 : NEAR; put(flat ? up : walls, Math.min(...X) - e, Math.max(...X) + e, Math.min(...Y) - e, Math.max(...Y) + e, [a, b, c, n]);
  }
  return { up, walls };
}
// heights of the roofs over a point: those that face up, or down
export function over({ up }, x, y, facing = 1) {
  const out = []; for (const [a, b, c, n] of up.get(`${Math.floor(x / CELL)},${Math.floor(y / CELL)}`) || []) {
    if (n * facing <= 0) continue; const u = ((b[0] - x) * (c[1] - y) - (b[1] - y) * (c[0] - x)) / n, v = ((c[0] - x) * (a[1] - y) - (c[1] - y) * (a[0] - x)) / n; if (u > -1e-4 && v > -1e-4 && u + v < 1.0001) out.push(u * a[2] + v * b[2] + (1 - u - v) * c[2]);
  }
  return out;
}
// how high the walls reach at a point, at most top
export function wall({ walls }, x, y, top) {
  let best = -Infinity; for (const t of walls.get(`${Math.floor(x / CELL)},${Math.floor(y / CELL)}`) || []) for (let i = 0; i < 3; i++) {
    const a = t[i], b = t[(i + 1) % 3], ux = b[0] - a[0], uy = b[1] - a[1], l = ux * ux + uy * uy; if (l < 1e-6) continue; const s = ((x - a[0]) * ux + (y - a[1]) * uy) / l; if (s < -.01 || s > 1.01 || Math.hypot(a[0] + ux * s - x, a[1] + uy * s - y) > NEAR) continue; const z = a[2] + (b[2] - a[2]) * s; if (z <= top) best = Math.max(best, z);
  }
  return best;
}
// R: outline, z: height of the walls, rise: of a pitched roof over them, else 0 -> what is wrong, or null
export function fault(tris, R, z, rise) {
  const X = R.map((p) => p[0]), Y = R.map((p) => p[1]), x0 = Math.min(...X), x1 = Math.max(...X), y0 = Math.min(...Y), y1 = Math.max(...Y), at = (h) => h > z - 1.2 && h < z + rise + .6; let n = 0, hole = 0, under = 0;
  for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) { const x = x0 + (x1 - x0) * (i + .47) / 6, y = y0 + (y1 - y0) * (j + .53) / 6; if (!inside(R, x, y) || away(R, x, y) < .1) continue; n++; if (over(tris, x, y).some(at)) continue; if (over(tris, x, y, -1).some(at)) under++; else hole++; }
  if (under) return { what: 'roof seen only from below', much: under / n }; if (hole) return { what: 'hole in the roof', much: hole / n }; if (!rise) return null; let gap = 0;
  for (let i = 0; i < R.length; i++) { const a = R[i], b = R[(i + 1) % R.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < .8) continue; for (const s of [.15, .33, .52, .7, .86]) { const x = a[0] + (b[0] - a[0]) * s, y = a[1] + (b[1] - a[1]) * s, ox = (b[1] - a[1]) / L * IN, oy = (a[0] - b[0]) / L * IN, h = over(tris, x - ox, y - oy).filter(at), top = wall(tris, x, y, z + rise + .3); if (!h.length || top < z - .9) continue;
    if (over(tris, x + ox, y + oy, -1).some((u) => u > top - 1.5 && u < top + .06)) continue; gap = Math.max(gap, Math.min(...h) - top); } }          // eaves with an underside close the gap
  return gap > GAP ? { what: 'gap under the roof', much: gap } : null;
}

export async function checkRoofs(city = 'vancouver', base = new URL(`../public/data/${city}/`, import.meta.url)) {
  const raw = (n) => { const b = gunzipSync(readFileSync(new URL(n, base))); return parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); }, man = JSON.parse(readFileSync(new URL('city.json', base))), spots = []; let parts = 0;
  let got = null; globalThis.postMessage = (o) => { got = o; }; const real = globalThis.fetch; globalThis.fetch = async (u) => new Response(readFileSync(new URL(u))); await import('../src/city/tile.worker.js'); await globalThis.onmessage({ data: { init: { terrain: raw('terrain.bin'), extent: man.extent, sea: man.seaLevel } } });
  for (const [i, j] of man.tiles) {
    const name = `tiles/${i}_${j}.bin`, d = raw(name), slope = new Map(); await globalThis.onmessage({ data: { id: '', url: new URL(name, base).href } }); if (got.error) throw new Error(got.error);
    for (let k = 0; k < d.gable.length; k += 3) slope.set(d.gable[k], d.gable[k + 2]);
    for (let k = 0; k < (d.hall?.length || 0); k += 4 + d.hall[k + 3] * 2) slope.set(d.hall[k], d.hall[k + 2]);      // large halls, pipeline/halls.py
    const tris = sorted(got.build); let q = 0, o = 0;
    for (let p = 0; p < d.pb.length; p++) {
      const rings = []; for (let r = 0; r < d.pr[p]; r++) { const ring = []; for (let n = d.rn[q++]; n > 0; n--, o += 2) ring.push([d.xy[o] / 50, d.xy[o + 1] / 50]); rings.push(ring); }
      if (rings.length !== 1 || rings[0].length < 3) continue; parts++; const f = fault(tris, rings[0], d.pz[p * 2 + 1] / 100 - 20, slope.get(p) || 0); if (f) spots.push({ ...f, pitched: slope.has(p), x: Math.round(got.x + rings[0][0][0]), y: Math.round(got.y + rings[0][0][1]) });
    }
  }
  globalThis.fetch = real; return { parts, spots: spots.sort((a, b) => b.much - a.much) };
}
export const sayRoof = (s) => `${s.what} at ${s.x}, ${s.y}${s.pitched ? ', pitched' : ''}: ${s.what.startsWith('gap') ? `${s.much.toFixed(2)} m` : `${Math.round(s.much * 100)}%`}`;

if (import.meta.url === pathToFileURL(process.argv[1]).href) { const { parts, spots } = await checkRoofs(process.argv[2]); console.log(`${spots.length} of ${parts} roofs`); for (const s of spots.slice(0, +process.env.SHOW || 30)) console.log(sayRoof(s)); process.exitCode = spots.length ? 1 : 0; }
