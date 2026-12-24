// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Does any part of a building hang in the air? A part has to stand on the ground, or touch something that does, and most of it has
// something below it: a block that only leans against a thin tower hangs as well.
// usage: node tools/check-floating.mjs [city]        lists every part that floats and exits with an error if there is any
import { existsSync, readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib'; import { pathToFileURL } from 'node:url';
import { parse } from '../src/city/format.js'; import { landOf } from './rock.mjs';

const LOW = 1.2, GAP = .6, SEA = -2;        // metres: a base this close to the ground stands on it; two parts this close in height touch; over water the base is set below this
const HIGH = 8, FREE = .5;                  // a part with nothing for 8 m under half of it hangs, whatever it touches

// every upright part of the map's buildings: its outline, lower and upper height, and the square metres it stands on
export function buildingParts(man, raw) {
  const parts = [];
  for (const [i, j] of man.tiles) {
    const d = raw(`tiles/${i}_${j}.bin`), X = man.grid[0] + i * man.tile, Y = man.grid[1] + j * man.tile; let q = 0, o = 0;
    for (let p = 0; p < d.pb.length; p++) {
      const rings = []; for (let r = 0; r < d.pr[p]; r++) { const ring = []; for (let n = d.rn[q++]; n > 0; n--, o += 2) ring.push([X + d.xy[o] / 50, Y + d.xy[o + 1] / 50]); rings.push(ring); }
      const z0 = d.pz[p * 2] / 100 - 20, z1 = d.pz[p * 2 + 1] / 100 - 20; if (z1 <= z0) continue;
      parts.push({ rings, z0, z1, of: `${i}_${j}:${d.pb[p]}`, cells: footprint(rings) });
    }
  }
  return parts;
}

export function checkFloating(city = 'vancouver', base = new URL(`../public/data/${city}/`, import.meta.url)) {
  const raw = (n) => { const b = gunzipSync(readFileSync(new URL(n, base))); return parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); }, man = JSON.parse(readFileSync(new URL('city.json', base))), T = landOf(raw('terrain.bin'), man, base);
  const parts = buildingParts(man, raw), cells = new Map(), key = (x, y) => (Math.round(x) + 1e5) * 4e5 + Math.round(y) + 1e5;
  // the deck of a pier on piles carries what stands on it, as the ground does
  const file = new URL(`../cities/${city}/models/wharves.json`, import.meta.url), decks = new Map(); for (const [z, p] of existsSync(file) ? JSON.parse(readFileSync(file)).wharves : []) for (const c of footprint([p])) decks.set(key(...c), Math.max(z, decks.get(key(...c)) ?? -Infinity));
  const ground = (x, y) => Math.max(T.ground(x, y), decks.get(key(x, y)) ?? -Infinity);
  parts.forEach((p, n) => { for (const [x, y] of p.cells) { const k = key(x, y), l = cells.get(k); if (l) l.push(n); else cells.set(k, [n]); } });
  // spread upwards and sideways from everything that stands on the ground
  const held = new Uint8Array(parts.length), next = [];
  parts.forEach((p, n) => { const s = p.cells, m = Math.max(1, Math.floor(s.length / 40)); for (let c = 0; c < s.length; c += m) if (p.z0 < SEA || p.z0 < ground(...s[c]) + LOW) { held[n] = 1; next.push(n); break; } });
  while (next.length) { const p = parts[next.pop()]; for (const [x, y] of p.cells) for (const n of cells.get(key(x, y))) if (!held[n] && parts[n].z0 <= p.z1 + GAP && p.z0 <= parts[n].z1 + GAP) { held[n] = 1; next.push(n); } }
  const over = (p, n) => { let free = 0; for (const [x, y] of p.cells) { let top = ground(x, y); if (p.z0 - top > HIGH) for (const m of cells.get(key(x, y))) if (m !== n && parts[m].z0 < p.z0 - .3) top = Math.max(top, Math.min(parts[m].z1, p.z0)); if (p.z0 - top > HIGH) free++; } return free > 60 && free > FREE * p.cells.length; };
  const places = parts.flatMap((p, n) => {
    if (held[n] && !over(p, n)) return []; const c = p.rings[0].reduce((a, v) => [a[0] + v[0] / p.rings[0].length, a[1] + v[1] / p.rings[0].length], [0, 0]); let below = -Infinity;
    for (const [x, y] of p.cells) { below = Math.max(below, ground(x, y)); for (const m of cells.get(key(x, y))) if (m !== n && held[m] && !held[n] && parts[m].z1 <= p.z0) below = Math.max(below, parts[m].z1); }
    return [{ at: c.map((v) => +v.toFixed(1)), from: p.z0, to: p.z1, gap: p.z0 - below, area: p.cells.length, of: p.of }];
  });
  return { parts: parts.length, places };
}

// one point for every metre of the footprint, edges included
function footprint(rings) {
  const seen = new Map(), add = (x, y) => seen.set(Math.round(x) * 1e6 + Math.round(y), [Math.round(x), Math.round(y)]);
  for (const r of rings) r.forEach((a, i) => { const b = r[(i + 1) % r.length], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) * 2) || 1; for (let k = 0; k < n; k++) add(a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n); });
  const ys = rings[0].map((p) => p[1]);
  for (let y = Math.ceil(Math.min(...ys)); y <= Math.max(...ys); y++) {
    const cut = []; for (const r of rings) r.forEach((a, i) => { const b = r[(i + 1) % r.length]; if (a[1] > y !== b[1] > y) cut.push(a[0] + (y - a[1]) / (b[1] - a[1]) * (b[0] - a[0])); }); cut.sort((a, b) => a - b);
    for (let c = 0; c + 1 < cut.length; c += 2) for (let x = Math.ceil(cut[c]); x <= cut[c + 1]; x++) add(x, y);
  }
  return [...seen.values()];
}

export const sayFloating = (o) => `at ${o.at.join(', ')}: ${o.area} m² from ${o.from.toFixed(1)} to ${o.to.toFixed(1)} m hangs ${o.gap.toFixed(1)} m above what is below it`;

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { parts, places } = checkFloating(process.argv[2]); console.log(`${parts} building parts looked at, ${places.length} hang in the air.`); for (const o of places.sort((a, b) => b.gap - a.gap)) console.log(sayFloating(o)); process.exitCode = places.length ? 1 : 0;
}
