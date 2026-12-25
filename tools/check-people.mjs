// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Does everybody stand on the ground, everywhere on the map? Fills one square of the city after the other with people, lets them walk for a
// while and compares their height with the ground below their feet.
//   node tools/check-people.mjs [part] [parts] [--late] [--day 180] [--hour 13]      part 0 of 4: the southern quarter of the map
// --late: the landmarks and their ground come after the people, as they do on a slow line.
import { readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib';
import { around, man } from '../tests/world.js'; import { parse } from '../src/city/format.js'; import { Network } from '../src/life/network.js'; import { People } from '../src/life/people.js'; import { Footwork } from '../src/life/footwork.js';

const args = process.argv.slice(2), late = args.includes('--late'), num = (k, d) => args.includes(k) ? +args[args.indexOf(k) + 1] : d, [part = 0, parts = 1] = args.filter((a, i) => /^\d+$/.test(a) && !/^--(day|hour)$/.test(args[i - 1] || '')).map(Number);
const read = (n) => { const b = gunzipSync(readFileSync(new URL(`../public/data/${man.id}/${n}.bin`, import.meta.url))); return parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); }, place = JSON.parse(readFileSync(new URL(`../cities/${man.id}/people.json`, import.meta.url)));
const S = man.tile, rows = [...new Set(man.tiles.map((t) => t[1]))].sort((a, b) => a - b), mine = rows.filter((_, i) => Math.floor(i * parts / rows.length) === part), low = man.grid[1] + mine[0] * S, high = man.grid[1] + (mine.at(-1) + 1) * S;
const net = new Network(read('network')), { T, city, streets, sky } = await around((x, y, s) => y + s > low - 200 && y < high + 200, man.models), { land, floors, built } = T, now = { hour: num('--hour', 13), day: num('--day', 180), rain: 0 };
// a seam in the ground as thin as a hair is no hole: they stand if there is ground at their height within a foot's length on three of eight sides
const firm = (x, y, z) => { let n = 0; for (let k = 0; k < 8; k++) if (Math.abs(T.surface(x + .3 * Math.cos(k * Math.PI / 4), y + .3 * Math.sin(k * Math.PI / 4), z + .7) - z) < .3) n++; return n > 2; };
const wrong = new Map(); let looks = 0, off = 0, seen = 0, worst = 0;
for (const [i, j] of man.tiles) {
  if (!mine.includes(j)) continue; for (const [u, v] of [[.25, .25], [.75, .25], [.25, .75], [.75, .75]]) {
    const x = man.grid[0] + (i + u) * S, y = man.grid[1] + (j + v) * S; if (!net.around(net.wgrid, x, y, 170).length) continue;
    if (late) { T.land = null; T.floors = []; T.built = []; for (const w of net.walks) { w.done = w.ok = false; w.knew = null; } } const P = new People({ net, city, terrain: T, skyline: sky, streets, place, man, seed: 7 + Math.abs(i * 31 + j * 57) }); P.sky = 'clear'; P.set('heavy'); P.feet = new Footwork(P); const me = { x, y, z: T.ground(x, y), a: 0, look: 0, v: 0, walk: true, high: 0 };
    if (late) { for (let k = 0; k < 40; k++) P.update(.1, me, now); Object.assign(T, { land, floors, built }); for (let k = 0; k < 40; k++) P.update(.1, me, now); }
    for (let k = 0; k < 150; k++) { P.update(.1, me, now); if (k < 10 || k % 3) continue; for (const p of P.list) { const X = p.x + p.ox, Y = p.y + p.oy, d = p.z - T.surface(X, Y, p.z + .7); looks++; if (Math.abs(d) < .3 || p.role === 'swim' || firm(X, Y, p.z)) continue; off++; worst = Math.max(worst, Math.abs(d)); const key = `${Math.round(X / 6)},${Math.round(Y / 6)}`, e = wrong.get(key) || wrong.set(key, { n: 0, d: 0 }).get(key); e.n++; if (Math.abs(d) > Math.abs(e.d)) Object.assign(e, { d, x: X, y: Y, z: p.z, clip: p.clip, role: p.role, moves: !!p.moves, still: p.still }); } } seen += P.list.length;
  }
}
console.log(`${seen} people, ${looks} looks, ${off} off the ground (${(off / Math.max(1, looks) * 1e4).toFixed(1)} in 10,000), up to ${worst.toFixed(2)} m, at ${wrong.size} places`);
for (const e of [...wrong.values()].sort((a, b) => b.n - a.n).slice(0, 60)) console.log(`  ${e.x.toFixed(1)}, ${e.y.toFixed(1)}  ${e.d > 0 ? 'above' : 'below'} by ${Math.abs(e.d).toFixed(2)} m, ${e.n} times, ${e.role} ${e.clip}${e.moves ? ' (scene)' : ''}${e.still ? ' (still)' : ''}`);
