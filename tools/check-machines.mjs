// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Finds machines on roofs that no builder would have put there: across the edge of their roof, in a higher part of a building, turned
// against the walls, or in the air. It looks at what the game draws, not at the rule that places them (src/city/machines.js).
// usage: node tools/check-machines.mjs [city]        lists them
import { readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib'; import { pathToFileURL } from 'node:url';
import { parse } from '../src/city/format.js'; import { MACHINE } from '../src/city/machines.js';
import '../src/city/terrain.js';      // so that the tile worker can read the land from the file

const Q = Math.PI / 2, TURN = 2 * Math.PI / 180, LOW = .7;      // rad, m that a roof may lie below the place where the map has it, see apart() in tile.worker.js
const inside = (R, x, y) => { let on = false; for (let i = 0, j = R.length - 1; i < R.length; j = i++) if ((R[i][1] > y) !== (R[j][1] > y) && x < (R[j][0] - R[i][0]) * (y - R[i][1]) / (R[j][1] - R[i][1]) + R[i][0]) on = !on; return on; };
const within = (rings, x, y) => rings.reduce((on, r) => on !== inside(r, x, y), false);
const side = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]), meet = (a, b, c, d) => side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0;
const cuts = (A, B) => A.some((a, i) => B.some((c, j) => meet(a, A[(i + 1) % A.length], c, B[(j + 1) % B.length])));

// box: the four corners of a machine and the heights of its foot and top. parts: [{ rings, z0, z1 }] in the same metres -> what is wrong, or null
export function wrong({ at, z0, z1 }, parts) {
  const x = (at[0][0] + at[2][0]) / 2, y = (at[0][1] + at[2][1]) / 2, under = (p) => p.z1 - LOW < z1 && p.z1 > z0 - .01 && within(p.rings, x, y), own = parts.filter(under).sort((a, b) => b.z1 - a.z1)[0]; if (!own) return 'in the air';
  if (!at.every((c) => within(own.rings, ...c)) || own.rings.some((r) => cuts(at, r))) return 'across the edge of its roof';
  if (parts.some((p) => p !== own && p.z1 > own.z1 + .8 && p.z0 < z1 && (within(p.rings, x, y) || p.rings.some((r) => cuts(at, r))))) return 'in a higher part of a building';
  // along any longer wall of its roof
  const way = Math.atan2(at[1][1] - at[0][1], at[1][0] - at[0][0]), R = own.rings[0], walls = R.map((a, i) => { const b = R[(i + 1) % R.length]; return [Math.hypot(b[0] - a[0], b[1] - a[1]), Math.atan2(b[1] - a[1], b[0] - a[0])]; });
  return walls.some(([l, a]) => l > 1 && Math.abs(((a - way) % Q + Q * 1.5) % Q - Q / 2) < TURN) ? null : 'turned against its building';
}
// the machines in the shapes of a tile: their tops have a colour of their own, and their walls come right before that
export function found({ pos, col, idx }) {
  const out = [], n = pos.length / 3, w = col.length / n, top = (v) => MACHINE.every((c, i) => col[v * w + i] === c), at = (v) => [pos[v * 3], -pos[v * 3 + 2]];
  for (let k = 0; k + 3 < n; k++) if (top(k) && top(k + 1) && top(k + 2) && top(k + 3)) { const z1 = pos[k * 3 + 1], c = [0, 1, 2, 3].map((i) => at(k + i)); let z0 = z1; for (let v = k - 1; v >= 0 && v >= k - 40; v--) { const p = at(v); if (!c.some((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) < .7)) break; z0 = Math.min(z0, pos[v * 3 + 1]); } out.push({ at: c, z0, z1 }); k += 3; }
  return out;
}

export async function checkMachines(city = 'vancouver', base = new URL(`../public/data/${city}/`, import.meta.url)) {
  const raw = (n) => { const b = gunzipSync(readFileSync(new URL(n, base))); return parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); }, man = JSON.parse(readFileSync(new URL('city.json', base))), spots = []; let count = 0;
  let got = null; const send = globalThis.postMessage, real = globalThis.fetch; globalThis.postMessage = (o) => { got = o; }; globalThis.fetch = async (u) => new Response(readFileSync(new URL(u))); await import('../src/city/tile.worker.js'); await globalThis.onmessage({ data: { init: { terrain: raw('terrain.bin'), extent: man.extent, sea: man.seaLevel } } });
  for (const [i, j] of man.tiles) {
    const name = `tiles/${i}_${j}.bin`, d = raw(name), parts = []; await globalThis.onmessage({ data: { id: '', url: new URL(name, base).href } }); if (got.error) throw new Error(got.error);
    for (let p = 0, q = 0, o = 0; p < d.pb.length; p++) { const rings = []; for (let r = 0; r < d.pr[p]; r++) { const ring = []; for (let n = d.rn[q++]; n > 0; n--, o += 2) ring.push([d.xy[o] / 50, d.xy[o + 1] / 50]); rings.push(ring); } if (rings[0]?.length > 2) parts.push({ rings, z0: d.pz[p * 2] / 100 - 20, z1: d.pz[p * 2 + 1] / 100 - 20 }); }
    for (const m of found(got.build)) { count++; const what = wrong(m, parts); if (what) spots.push({ what, x: Math.round(got.x + m.at[0][0]), y: Math.round(got.y + m.at[0][1]), z: Math.round(m.z1) }); }
  }
  globalThis.fetch = real; globalThis.postMessage = send; return { count, spots };
}
export const sayMachine = (o) => `${o.what} at ${o.x}, ${o.y}, ${o.z} m up`;
if (import.meta.url === pathToFileURL(process.argv[1] || '').href) { const { count, spots } = await checkMachines(process.argv[2]); console.log(`${count} machines on roofs, ${spots.length} in a wrong place`); for (const o of spots.slice(0, 40)) console.log('  ' + sayMachine(o)); }
