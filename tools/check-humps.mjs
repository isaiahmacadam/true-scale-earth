// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Does the land's edge, a quay or the seawall path rise into a hump and drop again? A path along the water is level: a crest of more than
// a man's height over 25 m on both sides is a fault in the ground. Treetops above the shore once passed for quays and made some 7 m high.
// usage: node tools/check-humps.mjs [city]        lists every hump, the highest first, and exits with an error if there is any
import { readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib'; import { pathToFileURL } from 'node:url';
import { parse } from '../src/city/format.js'; import { landOf } from './rock.mjs';

const EACH = 2, REACH = 25, HIGH = 1.7;       // m between two looks, on both sides of a crest, and what counts as a hump

// the highest place of every hump along heights taken every `each` metres: [index, how high above the lower ground on both sides]
export function humps(z, each = EACH, reach = REACH, high = HIGH) {
  const n = Math.round(reach / each), out = [];
  for (let i = 0; i < z.length; i++) {
    if (Math.max(...z.slice(Math.max(0, i - n), i + n + 1)) > z[i]) continue; const rise = z[i] - Math.max(Math.min(...z.slice(Math.max(0, i - n), i + 1)), Math.min(...z.slice(i, i + n + 1)));
    if (rise > high && !(out.length && i - out.at(-1)[0] < n)) out.push([i, rise]);
  }
  return out;
}

// points at even steps along a line
function even(p, each = EACH) { const o = [p[0]]; let left = each; for (let i = 1; i < p.length; i++) { let [ax, ay] = p[i - 1]; const [bx, by] = p[i]; let L = Math.hypot(bx - ax, by - ay); while (L >= left) { ax += (bx - ax) / L * left; ay += (by - ay) / L * left; o.push([ax, ay]); L = Math.hypot(bx - ax, by - ay); left = each; } left -= L; } return o; }

export function checkHumps(city = 'vancouver', base = new URL(`../public/data/${city}/`, import.meta.url)) {
  const raw = (n) => { const b = gunzipSync(readFileSync(new URL(n, base))); return parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); }, man = JSON.parse(readFileSync(new URL('city.json', base))), T = landOf(raw('terrain.bin'), man, base), pieces = [];
  for (const [i, j] of man.tiles) { const d = raw(`tiles/${i}_${j}.bin`); for (let k = 0, o = 0; k < d.shoren.length; o += d.shoren[k++] * 2) { const p = []; for (let q = 0; q < d.shoren[k]; q++) p.push([d.meta.x + d.shore[o + q * 2] / 50, d.meta.y + d.shore[o + q * 2 + 1] / 50]); if (p.length > 1) pieces.push(p); } }
  // tiles cut the shore into pieces: put them together again
  const key = ([x, y]) => `${Math.round(x * 5)},${Math.round(y * 5)}`, starts = new Map(pieces.map((p) => [key(p[0]), p])), ends = new Set(pieces.map((p) => key(p.at(-1)))), used = new Set(), lines = [];
  for (const first of [...pieces.filter((p) => !ends.has(key(p[0]))), ...pieces]) { if (used.has(first)) continue; const l = []; for (let p = first; p && !used.has(p); p = starts.get(key(p.at(-1)))) { used.add(p); l.push(...p); } lines.push(['the edge of the land', l]); }
  for (const q of man.quays) lines.push([q.name, q.line]);
  const P = T.path; if (P) for (let i = 0, l = []; i < P.x.length; i++) { l.push([P.x[i], P.y[i]]); if (P.last[i]) { if (l.length > 1) lines.push(['the seawall path', l]); l = []; } }
  const found = []; let metres = 0;
  for (const [name, l] of lines) { const p = even(l); metres += p.length * EACH; for (const [i, rise] of humps(p.map(([x, y]) => T.level(x, y)))) if (found.every((o) => Math.hypot(o.x - p[i][0], o.y - p[i][1]) > REACH)) found.push({ name, rise, x: Math.round(p[i][0]), y: Math.round(p[i][1]) }); }
  return { km: metres / 1000, found: found.sort((a, b) => b.rise - a.rise) };
}
export const sayHump = (o) => `${o.name} at ${o.x}, ${o.y} rises by ${o.rise.toFixed(1)} m and drops again`;

if (import.meta.url === pathToFileURL(process.argv[1]).href) { const r = checkHumps(process.argv[2]); for (const o of r.found) console.log(`WRONG ${sayHump(o)}`); console.log(`${r.km.toFixed(0)} km of shore and quays, ${r.found.length || 'no'} humps`); process.exitCode = r.found.length ? 1 : 0; }
