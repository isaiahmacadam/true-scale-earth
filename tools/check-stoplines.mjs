// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Does everybody wait behind the painted line? Compares, for every street that ends at a traffic light, where the first car or bike stops with
// the stop line that is really painted across its lane, as the tiles draw it. A second look with other means than pipeline/stoplines.py, which writes the places.
// usage: node tools/check-stoplines.mjs [city]
import { readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib'; import { pathToFileURL } from 'node:url';
import { parse } from '../src/city/format.js'; import { Network } from '../src/life/network.js';

const STOP = 6, CELL = 20, REACH = 12, OVER = 1, EARLY = 3, { abs, cos, sin, floor, hypot, max, min } = Math;      // the kind of paint, m around the place where a line is looked for, and m past it or before it that count

// Only the bridge bit may differ. Bit 32 belongs to the cycleway markings.
export const stopLine = (kind) => (kind & ~16) === STOP;

export function checkStoplines(city = 'vancouver', base = new URL(`../public/data/${city}/`, import.meta.url)) {
  const raw = (n) => { const b = gunzipSync(readFileSync(new URL(n, base))); return parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); }, man = JSON.parse(readFileSync(new URL('city.json', base))), net = new Network(raw('network.bin')), cells = new Map(), q = {}, spots = []; let count = 0;
  for (const [i, j] of man.tiles) {
    const d = raw(`tiles/${i}_${j}.bin`), at = (k) => [man.grid[0] + i * man.tile + d.mark[k * 2] / 50, man.grid[1] + j * man.tile + d.mark[k * 2 + 1] / 50];
    for (let k = 0, o = 0; k < d.markn.length; o += d.markn[k++]) if (stopLine(d.markk[k])) { const a = at(o), b = at(o + d.markn[k] - 1), c = `${floor((a[0] + b[0]) / 2 / CELL)},${floor((a[1] + b[1]) / 2 / CELL)}`; (cells.get(c) || cells.set(c, []).get(c)).push([a, b]); }
  }
  for (const e of net.edges) {
    if (e.sig < 0 || e.inner || e.L < 20) continue; e.line.at(e.stop, net.lane(e, e.lanes - 1), q); const c = cos(q.a), s = sin(q.a), I = floor(q.x / CELL), J = floor(q.y / CELL), own = ([x, y]) => [(x - q.x) * c + (y - q.y) * s, (y - q.y) * c - (x - q.x) * s]; let best = null;
    for (let i = I - 1; i <= I + 1; i++) for (let j = J - 1; j <= J + 1; j++) for (const m of cells.get(`${i},${j}`) || []) { const [a, b] = m.map(own); if (abs(a[0] - b[0]) > 3 || min(a[1], b[1]) > .6 || max(a[1], b[1]) < -.6 || hypot(a[0] - b[0], a[1] - b[1]) < 1) continue; const u = a[0] - (b[0] - a[0]) * a[1] / (b[1] - a[1] || 1); if (abs(u) < REACH && (best === null || abs(u) < abs(best))) best = u; }
    if (best === null) continue; count++; if (best < -OVER || best > EARLY) spots.push({ x: q.x, y: q.y, past: -best });
  }
  return { count, spots: spots.sort((a, b) => b.past - a.past), past: spots.filter((o) => o.past > 0).length, early: spots.filter((o) => o.past < 0).length };
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { count, spots, past, early } = checkStoplines(process.argv[2]); console.log(`${count} stops at lights with a painted line: ${past} past it, ${early} well before it`); for (const o of spots) console.log(`  ${o.x.toFixed(0)}, ${o.y.toFixed(0)}: ${abs(o.past).toFixed(1)} m ${o.past > 0 ? 'past the line' : 'before it'}`);
}
