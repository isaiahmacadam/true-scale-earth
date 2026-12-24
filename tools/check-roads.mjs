// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Lists every stretch of street that a real street could not have: sudden dips, bumps, sideways tilt or walls to climb.
// usage: node tools/check-roads.mjs [city]        exits with an error when any are found
import { readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib'; import { pathToFileURL } from 'node:url';
import { parse } from '../src/city/format.js'; import { landOf } from './rock.mjs'; import { Network } from '../src/life/network.js'; import { Streets } from '../src/play/streets.js';

const LIMIT = { bend: .10, tilt: .10, grade: .20 };        // change of slope over 3 m; slope across the road; slope along it

export function checkRoads(city = 'vancouver', base = new URL(`../public/data/${city}/`, import.meta.url)) {
  const read = (n) => { const b = gunzipSync(readFileSync(new URL(`${n}.bin`, base))); return parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); };
  const man = JSON.parse(readFileSync(new URL('city.json', base))), T = landOf(read('terrain'), man, base), net = new Network(read('network')), streets = new Streets(read('streets')), q = {}, bad = [], all = { bend: [], tilt: [], grade: [] }; let metres = 0;
  for (const e of net.edges) {
    if (e.deck || (e.rev && e.rev.id < e.id)) continue; metres += e.L;
    for (let s = 4; s < e.L - 4; s += 2) {
      const z = (d, r) => { e.line.at(s + d, r, q); return T.surface(q.x, q.y, T.ground(q.x, q.y) + .5); }, a = (z(0, 0) - z(-3, 0)) / 3, b = (z(3, 0) - z(0, 0)) / 3, v = { bend: Math.abs(b - a), tilt: Math.abs(z(0, 2.5) - z(0, -2.5)) / 5, grade: Math.abs(a + b) / 2 }; e.line.at(s, 0, q);
      for (const k in v) { all[k].push(v[k]); if (v[k] > LIMIT[k]) bad.push({ k, over: v[k] / LIMIT[k], v: v[k], x: Math.round(q.x), y: Math.round(q.y) }); }
    }
  }
  bad.sort((a, b) => b.over - a.over); const spots = []; for (const o of bad) if (spots.every((p) => Math.hypot(p.x - o.x, p.y - o.y) > 25)) spots.push({ ...o, name: streets.where(o.x, o.y)[0] });
  const pick = (l, p) => l.sort((a, b) => a - b)[Math.min(l.length - 1, l.length * p | 0)]; return { km: metres / 1000, spots, stats: Object.fromEntries(Object.entries(all).map(([k, l]) => [k, [.5, .99, .999, 1].map((p) => +pick(l, p).toFixed(3))])) };
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { km, spots, stats } = checkRoads(process.argv[2]); console.log(`${km.toFixed(0)} km of street. Half, 99%, 99.9% and worst: `, JSON.stringify(stats));
  for (const s of spots.slice(0, 40)) console.log(`${s.k.padEnd(5)} ${s.v.toFixed(2)}  at ${s.x}, ${s.y}  ${s.name || ''}`); console.log(spots.length ? `${spots.length} places to fix` : 'All streets are smooth.'); process.exitCode = spots.length ? 1 : 0;
}
