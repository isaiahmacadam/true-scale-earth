// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Every balcony of the city's own buildings needs a wall behind it, over its whole width and as high as its railing, and no other wall may stand in it:
//   air    no wall behind it: it hangs beside or above its house
//   wall   it runs into the wall of the next house, or of another wing
// Pieces of hand-made models that hang in the air: check-hanging.mjs. Machines on roofs: check-machines.mjs.
// usage: node tools/check-balconies.mjs [city]        2 to 3 minutes; exits with an error if there is any
import '../src/city/terrain.js'; import { readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib'; import { pathToFileURL } from 'node:url'; import { parse } from '../src/city/format.js'; import { STYLE } from '../src/city/styles.js';

const CELL = 4, IN = [.42, 1.35];      // m. Closer than that a second wall only lies on the first one, as trim or as the next part of the same front
// The walls of a tile without its roof boards, to be looked at from the side: g is `build` of the tile worker, x and y the tile's own place. -> (from, to, height, far): how far the nearest wall is that way, or Infinity
export function wallsOf(g, x0 = 0, y0 = 0) {
  const { pos: p, nor, sty, idx: I } = g, cells = new Map(), key = (a, b) => a * 65536 + b, at = (v) => Math.floor(v / CELL);
  for (let q = 0; q < I.length; q += 3) { const v = I[q] * 4; if (Math.abs(nor[v + 1]) > 60 || (sty[v] === STYLE.house && sty[v + 1] & 8)) continue; const X = [0, 1, 2].map((k) => p[I[q + k] * 3] + x0), Y = [0, 1, 2].map((k) => -p[I[q + k] * 3 + 2] + y0); for (let a = at(Math.min(...X) - 1.5); a <= at(Math.max(...X) + 1.5); a++) for (let b = at(Math.min(...Y) - 1.5); b <= at(Math.max(...Y) + 1.5); b++) { const k = key(a, b); (cells.get(k) || cells.set(k, []).get(k)).push(q); } }
  return (x, y, z, dx, dy, far) => {
    let best = Infinity; for (const q of cells.get(key(at(x), at(y))) || []) {
      const [A, B, C] = [0, 1, 2].map((k) => { const v = I[q + k] * 3; return [p[v] + x0 - x, -p[v + 2] + y0 - y, p[v + 1] - z]; }), e = B.map((v, k) => v - A[k]), f = C.map((v, k) => v - A[k]), P = [dy * f[2], -dx * f[2], dx * f[1] - dy * f[0]], det = e[0] * P[0] + e[1] * P[1] + e[2] * P[2]; if (Math.abs(det) < 1e-9) continue;
      const u = -(A[0] * P[0] + A[1] * P[1] + A[2] * P[2]) / det, Q = [-A[1] * e[2] + A[2] * e[1], -A[2] * e[0] + A[0] * e[2], -A[0] * e[1] + A[1] * e[0]], v = (dx * Q[0] + dy * Q[1]) / det, t = (f[0] * Q[0] + f[1] * Q[1] + f[2] * Q[2]) / det; if (u > -.001 && v > -.001 && u + v < 1.001 && t > -.01 && t < far) best = Math.min(best, t);
    }
    return best;
  };
}
// what is wrong with a balcony of a tile, or null
export function wrong(wall, [x, y, z, a, w]) {
  const c = Math.cos(a), s = Math.sin(a), at = (out, along) => [x + c * out - s * w * along, y + s * out + c * w * along];
  for (const k of [-.45, 0, .45]) for (const up of [.1, 1]) if (wall(...at(.3, k), z + up, -c, -s, .8) === Infinity) return 'air';
  for (const k of [-.4, 0, .4]) if (wall(...at(IN[0], k), z + .6, c, s, IN[1] - IN[0]) < Infinity) return 'wall';
  return null;
}

export async function checkBalconies(city = 'vancouver', tiles = null, base = new URL(`../public/data/${city}/`, import.meta.url)) {
  const raw = (n) => { const b = gunzipSync(readFileSync(new URL(n, base))); return parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); }, man = JSON.parse(readFileSync(new URL('city.json', base))), spots = []; let count = 0;
  let got = null; const send = globalThis.postMessage, real = globalThis.fetch; globalThis.postMessage = (o) => { if (o.build || o.error) got = o; }; globalThis.fetch = async (u) => new Response(readFileSync(new URL(u))); await import('../src/city/tile.worker.js'); await globalThis.onmessage({ data: { init: { terrain: raw('terrain.bin'), extent: man.extent, sea: man.seaLevel } } });
  for (const [i, j] of man.tiles) {
    if (tiles && !tiles.includes(`${i}_${j}`)) continue; got = null; await globalThis.onmessage({ data: { id: '', url: new URL(`tiles/${i}_${j}.bin`, base).href } }); if (!got || got.error) throw new Error(got?.error || `tile ${i}_${j} gave no buildings`); if (!got.balc.length) continue;
    const wall = wallsOf(got.build, got.x, got.y); for (let k = 0; k < got.balc.length; k += 9) { count++; const b = got.balc.subarray(k, k + 5), what = wrong(wall, b); if (what) spots.push({ what, x: Math.round(b[0]), y: Math.round(b[1]), z: Math.round(b[2]) }); }
  }
  globalThis.fetch = real; globalThis.postMessage = send; return { count, spots };
}
export const sayBalcony = (o) => `${o.what === 'air' ? 'no wall behind it' : 'runs into another wall'} at ${o.x}, ${o.y}, ${o.z} m up`;
if (import.meta.url === pathToFileURL(process.argv[1] || '').href) { const { count, spots } = await checkBalconies(process.argv[2]); console.log(`${count} balconies, ${spots.filter((o) => o.what === 'air').length} without a wall behind them, ${spots.filter((o) => o.what === 'wall').length} in another wall`); for (const o of spots.slice(0, 40)) console.log('  ' + sayBalcony(o)); if (spots.length) process.exitCode = 1; }
