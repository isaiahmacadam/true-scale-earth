// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Walks on a quay are flat. This follows every one that paving.json describes (`quays` in city.json) and looks for ground that rises
// and dips like a wave, or leans sideways. Both were there in Coal Harbour once.
// usage: node tools/check-waves.mjs [city] [folder of the data]
import { readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib'; import { pathToFileURL } from 'node:url';
import { parse } from '../src/city/format.js'; import { landOf } from './rock.mjs';

const AROUND = 12, WAVE = .15, LEAN = .06;      // m to both sides that a height is compared with, m that it may differ from a straight line through them, and how much a walk may lean

// line: points a metre apart. at: the height of the ground. Returns the places where it waves and where it leans
export function waves(line, at) {
  const step = [0]; for (let i = 1; i < line.length; i++) step.push(step[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]));
  const P = [], n = Math.floor(step.at(-1)); for (let s = 0, i = 1; s <= n; s++) { while (i < line.length - 1 && step[i] < s) i++; const f = (s - step[i - 1]) / (step[i] - step[i - 1] || 1), a = line[i - 1], b = line[i]; P.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]); }
  const smooth = P.map((_, i) => { let x = 0, y = 0, k = 0; for (let j = Math.max(0, i - 3); j <= Math.min(n, i + 3); j++) { x += P[j][0]; y += P[j][1]; k++; } return [x / k, y / k]; }), z = smooth.map(([x, y]) => at(x, y)), wave = [], lean = [];
  for (let i = 6; i < smooth.length - 6; i++) {
    const [x, y] = smooth[i], a = smooth[i - 2], b = smooth[i + 2], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, u = -(b[1] - a[1]) / l, v = (b[0] - a[0]) / l; if (Math.abs(at(x + u, y + v) - at(x - u, y - v)) / 2 > LEAN) lean.push([x, y]);
    if (i >= AROUND && i < smooth.length - AROUND && Math.abs(z[i] - (z[i - AROUND] + z[i + AROUND]) / 2) > WAVE) wave.push([x, y]);
  }
  return { long: smooth.length, wave, lean, low: Math.min(...z), high: Math.max(...z) };
}

export function checkWaves(city = 'vancouver', dir = new URL(`../public/data/${city}/`, import.meta.url)) {
  const raw = (n) => { const b = gunzipSync(readFileSync(new URL(n, dir))); return parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); }, man = JSON.parse(readFileSync(new URL('city.json', dir))), T = landOf(raw('terrain.bin'), man, dir);
  return (man.quays || []).filter((q) => q.line.length > 1).map((q) => ({ name: q.name, ...waves(q.line, (x, y) => T.level(x, y)) }));
}

export const sayWaves = (all) => all.map((q) => `${q.wave.length || q.lean.length ? 'WAVES ' : 'level '} ${q.name}: ${q.long} m, ${q.low.toFixed(2)} to ${q.high.toFixed(2)} m high, ${q.wave.length} m in waves, ${q.lean.length} m leaning${[...q.wave, ...q.lean].length ? ', for example at ' + [...q.wave, ...q.lean].filter((_, i, l) => i % Math.ceil(l.length / 3) === 0).map((p) => p.map(Math.round).join(',')).join(' ') : ''}`).join('\n');

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) console.log(sayWaves(checkWaves(process.argv[2], process.argv[3] ? pathToFileURL(process.argv[3].replace(/\/?$/, '/')) : undefined)));
