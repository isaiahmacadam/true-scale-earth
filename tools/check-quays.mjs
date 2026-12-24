// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Rides and walks every seawall section in paving.json from end to end, both ways, with the real physics.
// Reports where something stops the rider, where the height jumps, and where the way ends in the water.
// usage: node tools/check-quays.mjs [city]        exits with an error when a section can't be ridden through
import { readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib'; import { pathToFileURL } from 'node:url';
import { parse } from '../src/city/format.js'; import { landOf } from './rock.mjs'; import { Solid } from '../src/world/solid.js'; import { Rider } from '../src/play/rider.js';

export async function checkQuays(city = 'vancouver', base = new URL(`../public/data/${city}/`, import.meta.url)) {
  const raw = (n) => { const b = gunzipSync(readFileSync(new URL(n, base))); return parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); }, man = JSON.parse(readFileSync(new URL('city.json', base))), terr = raw('terrain.bin'), T = landOf(terr, man, base), S = man.tile, [X0, Y0] = man.grid;
  let got = null; globalThis.postMessage = (o) => { got = o; }; const real = globalThis.fetch; globalThis.fetch = async (u) => new Response(readFileSync(new URL(u))); await import('../src/city/tile.worker.js'); await globalThis.onmessage({ data: { init: { terrain: terr, extent: man.extent, sea: man.seaLevel } } });
  const world = new Solid(man), near = new Set(); T.step = (x, y) => world.step(x, y); world.near = (x, y, r) => [...world.tiles.values()].filter((t) => x > t.x - r && x < t.x + S + r && y > t.y - r && y < t.y + S + r); world.parked = 0;
  for (const q of man.quays) for (const [x, y] of q.line) for (const [a, b] of [[0, 0], [60, 0], [-60, 0], [0, 60], [0, -60]]) near.add(`${Math.floor((x + a - X0) / S)}_${Math.floor((y + b - Y0) / S)}`);
  for (const id of near) { if (!man.tiles.some(([i, j]) => `${i}_${j}` === id)) continue; await globalThis.onmessage({ data: { id, url: new URL(`tiles/${id}.bin`, base).href } }); const d = got; if (d.error) throw new Error(d.error); world.tiles.set(id, d); for (const [a, k] of [[d.walls, 0], [d.rails, 2]]) world.addWalls(a, id, k); world.addRoofs?.(d.roofs, id); }
  globalThis.fetch = real; const rows = [];
  for (const q of man.quays) for (const way of [1, -1]) for (const foot of [false, true]) {
    const p = way > 0 ? q.line : [...q.line].reverse(), r = new Rider(world, T); r.walk = foot; r.limit = 30; r.pace = 12; r.place(p[0][0], p[0][1], p[1]); let i = 1, stuck = 0, last = r.z, jump = 0, wet = 0, t = 0, at = null; const total = p.slice(1).reduce((s, [x, y], k) => s + Math.hypot(x - p[k][0], y - p[k][1]), 0);
    while (i < p.length && t < total + 60) {
      const [gx, gy] = p[i], d = Math.hypot(gx - r.x, gy - r.y); if (d < 2.5) { i++; continue; } const da = Math.atan2(Math.sin(Math.atan2(gy - r.y, gx - r.x) - r.a), Math.cos(Math.atan2(gy - r.y, gx - r.x) - r.a)); if (foot) r.a += Math.max(-.1, Math.min(.1, da));
      r.update(1 / 60, { go: foot ? 1 : r.v > (Math.abs(da) > .35 ? 2 : 5) ? -.3 : .6, turn: foot ? 0 : Math.max(-1, Math.min(1, -da * 2.5)), sharp: 0 }); t += 1 / 60; if (Math.abs(r.z - last) > Math.abs(jump)) { jump = r.z - last; } last = r.z; if (r.lost) { wet++; at ||= [r.x, r.y]; break; } if (r.v < .4 && t > 3) { stuck += 1 / 60; if (stuck > 1.5) { at ||= [r.x, r.y]; break; } } else stuck = 0;
    }
    if (i < p.length && !at) at = [r.x, r.y];
    const by = at && (r.gather(), [...r.boxes].map((b) => [Math.hypot(b.x - at[0], b.y - at[1]), b]).filter(([d]) => d < 2.5).sort((a, b) => a[0] - b[0]).map(([d, b]) => `${b.w * 2 | 0 || b.w.toFixed(1)}x${b.h}@${d.toFixed(1)}`).slice(0, 3)), wall = at && [...world.wallsNear(...at)].length;
    rows.push({ by, wall, next: p[i], name: q.name, how: foot ? 'on foot' : 'by bike', way: way > 0 ? 'there' : 'back', metres: Math.round(total), done: i >= p.length, jump: +jump.toFixed(2), wet, at: at?.map(Math.round) });
  }
  return rows;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) { const rows = await checkQuays(process.argv[2]), bad = rows.filter((r) => !r.done || Math.abs(r.jump) > .25); for (const r of rows) console.log(`${r.done ? 'ok  ' : 'STOP'} ${r.name.padEnd(34)} ${r.how} ${r.way.padEnd(5)} ${String(r.metres).padStart(4)} m  biggest step ${r.jump}${r.at ? `  stopped at ${r.at}` : ''}${r.wet ? ' in the water' : ''}${r.at ? ` heading for ${r.next} touching ${r.by} walls ${r.wall}` : ''}`); console.log(bad.length ? `${bad.length} of ${rows.length} rides have a problem.` : `All ${rows.length} rides went through.`); process.exit(bad.length ? 1 : 0); }
