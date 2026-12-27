// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Lets the autopilot ride and walk from several starting places with the real physics, and reports where it gets stuck, leaves the
// street for the water, or stands still. usage: node tools/check-autopilot.mjs [city] [minutes]
import { readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib'; import { pathToFileURL } from 'node:url';
import { Shell } from '../src/world/skin.js';
import { parse } from '../src/city/format.js'; import { landOf } from './rock.mjs'; import { Solid } from '../src/world/solid.js'; import { Rider } from '../src/play/rider.js'; import { Network } from '../src/life/network.js'; import { Skyline } from '../src/world/skyline.js'; import { Streets } from '../src/play/streets.js'; import { dry } from '../src/play/resume.js'; import { Autopilot } from '../src/play/autopilot.js';

export async function checkAutopilot(city = 'vancouver', minutes = 6, base = new URL(`../public/data/${city}/`, import.meta.url)) {
  const raw = (n) => { const b = gunzipSync(readFileSync(new URL(n, base))); return parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); }, man = JSON.parse(readFileSync(new URL('city.json', base))), terr = raw('terrain.bin'), T = landOf(terr, man, base), S = man.tile, [X0, Y0] = man.extent, net = new Network(raw('network.bin'));
  let got = null; globalThis.postMessage = (o) => { got = o; }; const real = globalThis.fetch; globalThis.fetch = async (u) => new Response(readFileSync(new URL(u))); await import('../src/city/tile.worker.js'); await globalThis.onmessage({ data: { init: { terrain: terr, extent: man.extent, sea: man.seaLevel } } });
  const world = new Solid(man), all = new Set(man.tiles.map(([i, j]) => `${i}_${j}`)); T.step = (x, y) => world.step(x, y); T.pier = (x, y) => world.pier(x, y); world.parked = 1; world.near = (x, y, r) => [...world.tiles.values()].filter((t) => x > t.x - r && x < t.x + S + r && y > t.y - r && y < t.y + S + r);
  for (const name of man.models || []) {
    const site = new Shell(T);
    world.addPanels(site.exterior((await import(`../cities/${city}/models/${name}.js`)).build));
    world.addWalls(Float32Array.from(site.walls), 'model', 0); world.addWalls(Float32Array.from(site.rails), 'model', 2);
  }
  const need = async (x, y) => { for (const [a, b] of [[0, 0], [80, 0], [-80, 0], [0, 80], [0, -80]]) { const id = `${Math.floor((x + a - X0) / S)}_${Math.floor((y + b - Y0) / S)}`; if (!all.has(id) || world.tiles.has(id)) continue; await globalThis.onmessage({ data: { id, url: new URL(`tiles/${id}.bin`, base).href } }); if (got.error) throw new Error(got.error); world.tiles.set(id, got); for (const [w, k] of [[got.walls, 0], [got.rails, 2], [got.raised, 4]]) world.addWalls(w, id, k); world.addRoofs(got.roofs, id); } };
  const starts = [man.spawn.xy, [-300, 100], [900, -60], [140, 584], [100, -1420], [-900, 300]], rows = [], streets = new Streets(raw('streets.bin')), sky = new Skyline(T, raw('maps.bin'), man, raw('far.bin')), put = (r, xy) => { const o = dry(r, streets, ...xy); if (o) { r.place(o.x, o.y); r.a = o.a; } else r.place(...xy); };
  for (const [n, xy] of starts.entries()) for (const walk of n < 3 ? [false, true] : [false]) {
    await need(...xy); const r = new Rider(world, T); r.sky = sky; r.walk = walk; r.limit = 30; r.pace = 6; put(r, xy); const p = new Autopilot(r, man, net), inp = { go: 0, turn: 0, glance: [0, 0] }; p.seed = 7 + n; p.start(); let lost = 0, wet = 0, still = 0, far = 0, px = r.x, py = r.y; const where = [], seen = new Set();
    for (let t = 0; t < minutes * 60; t += 1 / 30) {
      if ((t * 30 | 0) % 30 === 0) { await need(r.x, r.y); far += Math.hypot(r.x - px, r.y - py); if (Math.hypot(r.x - px, r.y - py) < .2) still++; px = r.x; py = r.y; }
      if (p.drive(1 / 30, inp) === 'lost') { lost++; where.push([Math.round(r.x), Math.round(r.y)]); p.way = null; put(r, xy); } r.update(1 / 30, inp); if (r.lost) { wet++; where.push(['water', Math.round(r.x), Math.round(r.y)]); r.lost = null; p.way = null; put(r, xy); } p.seen.forEach((i) => seen.add(i));
    }
    rows.push({ from: xy.map(Math.round), walk, metres: Math.round(far), sights: seen.size, lost, wet, still, where });
  }
  globalThis.fetch = real; return rows;
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) { const rows = await checkAutopilot(process.argv[2], +process.argv[3] || 6), bad = rows.filter((r) => r.lost + r.wet); for (const r of rows) console.log(`${r.lost + r.wet ? 'LOST' : 'ok  '} from ${r.from}${r.walk ? ' on foot' : ''}: ${r.metres} m, ${r.sights} sights, standing still ${r.still} s`, ...r.where.map(String)); process.exitCode = bad.length ? 1 : 0; }
