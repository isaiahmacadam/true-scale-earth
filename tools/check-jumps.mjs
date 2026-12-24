// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Throws the rider over everything around the landmarks: from many places, in every direction, at three speeds.
// Reports each place where the bike hangs in the air, or gets stuck on an edge although nothing visible is in the way.
// It takes minutes, so tools/world-checks.mjs shares the rows of starting places among several programs: share = [which, of how many].
// usage: node tools/check-jumps.mjs [city] [x,y,radius]        exits with an error when any are found
import { readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib'; import { pathToFileURL } from 'node:url';
import { parse } from '../src/city/format.js'; import { landOf } from './rock.mjs'; import { Solid } from '../src/world/solid.js'; import { Site } from '../src/world/site.js'; import { Rider } from '../src/play/rider.js';

// Is the front wheel against a wall or a railing at least 60 cm high? Then it is right that the bike stops there, also on a slope.
function facing(world, r, c, s) {
  const x = r.x + c * .66, y = r.y + s * .66, z = Math.max(r.feet(), r.t.surface(x, y, r.feet() + .6));
  return world.wallsNear(x, y).some((w) => {
    if (w.top < z + .6 || w.bot > z + .6) return false; const dx = w.bx - w.ax, dy = w.by - w.ay, t = Math.max(0, Math.min(1, ((x - w.ax) * dx + (y - w.ay) * dy) / (dx * dx + dy * dy || 1))), ex = w.ax + dx * t - x, ey = w.ay + dy * t - y, d = Math.hypot(ex, ey);
    return d < .36 && ex * c + ey * s > d * .5;
  });
}

export async function checkJumps(city = 'vancouver', only = null, step = 24, [which, of] = [0, 1]) {
  const root = new URL('../', import.meta.url), base = new URL(`public/data/${city}/`, root), man = JSON.parse(readFileSync(new URL('city.json', base))), b = gunzipSync(readFileSync(new URL('terrain.bin', base))), terr = parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)), T = landOf(terr, man, base), world = new Solid(man), spots = [];
  T.step = (x, y) => world.step(x, y); world.near = (x, y, r) => [...world.tiles.values()].filter((t) => x > t.x - r && x < t.x + man.tile + r && y > t.y - r && y < t.y + man.tile + r);
  for (const name of man.models) { const { build, at } = await import(new URL(`cities/${city}/models/${name}.js`, root)), s = new Site(T); build(s); if (s.tiles.length) T.addLand(s.tiles); for (const f of s.floors) T.addFloor(f); world.addWalls(new Float32Array(s.walls), 'model', 0); world.addWalls(new Float32Array(s.rails), 'model', 2); world.addRoofs(new Float32Array(s.roofs), 'model'); if (at) spots.push({ name, ...at }); }
  const list = only ? [only] : spots; let got = null; globalThis.postMessage = (o) => { got = o; }; const real = globalThis.fetch; globalThis.fetch = async (u) => new Response(readFileSync(new URL(u))); await import('../src/city/tile.worker.js'); await globalThis.onmessage({ data: { init: { terrain: terr, extent: man.extent, sea: man.seaLevel } } });
  for (const [i, j] of man.tiles) { const x = man.grid[0] + i * man.tile, y = man.grid[1] + j * man.tile; if (!list.some((s) => s.x > x - s.radius - 100 && s.x < x + man.tile + s.radius + 100 && s.y > y - s.radius - 100 && s.y < y + man.tile + s.radius + 100)) continue; await globalThis.onmessage({ data: { id: `${i}_${j}`, url: new URL(`tiles/${i}_${j}.bin`, base).href } }); const d = got; world.tiles.set(d.id, { x, y, road: d.road, objs: d.objs, cars: d.cars }); world.addWalls(d.walls, d.id, 0); world.addWalls(d.rails, d.id, 2); world.addWalls(d.raised, d.id, 4); world.addRoofs(d.roofs, d.id); }
  globalThis.fetch = real; const bad = []; let flights = 0, row = 0, dt = 1 / 60;
  for (const s of list) for (let y = s.y - s.radius; y < s.y + s.radius; y += step) if (row++ % of === which) for (let x = s.x - s.radius; x < s.x + s.radius; x += step) for (let q = 0; q < 8; q++) {
    const r = new Rider(world, T), a = q * Math.PI / 4, kmh = [30, 60, 100][(q + Math.round(x / step) + Math.round(y / step) & 1023) % 3]; if (T.surface(x, y, 1e3) < man.seaLevel + .5) continue; r.place(x, y, [x + Math.cos(a), y + Math.sin(a)]); if (world.roof(x, y, 1e3) > r.z || Math.hypot(...r.collide(x, y, .5)) > 0) continue;
    r.limit = 100; r.v = kmh / 3.6; flights++; let hang = 0, stuck = 0;
    for (let t = 0; t < 5; t += dt) {
      if (Math.floor(t / 1.1) !== Math.floor((t - dt) / 1.1)) r.jump(); const x0 = r.x, y0 = r.y, z0 = r.z; r.update(dt, { go: .7, turn: 0, hop: true }); if (r.lost) break; const moved = Math.hypot(r.x - x0, r.y - y0), above = r.z - r.base;
      hang = r.air && moved < .004 && Math.abs(r.z - z0) < .004 ? hang + dt : 0; if (hang > .12) { bad.push({ k: 'hangs', x: r.x, y: r.y, z: r.z, kmh, from: [x, y, q] }); break; }
      // standing still while half on a ledge, with nothing in front that anybody can see is a wall or a railing
      const c = Math.cos(r.a), sn = Math.sin(r.a), lip = Math.abs(r.support(r.x + c * .56, r.y + sn * .56) - r.support(r.x - c * .56, r.y - sn * .56)) > .3; stuck = !r.air && moved < .004 && lip && !facing(world, r, c, sn) ? stuck + dt : 0; if (stuck > .8) { bad.push({ k: 'stuck', x: r.x, y: r.y, z: r.z, kmh, above, from: [x, y, q] }); break; }
    }
  }
  const out = []; for (const o of bad) { const n = out.find((p) => p.k === o.k && Math.hypot(p.x - o.x, p.y - o.y) < 4); if (n) n.n++; else out.push({ ...o, n: 1 }); } return { flights, places: out };
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [x, y, radius] = (process.argv[3] || "").split(",").map(Number), { flights, places } = await checkJumps(process.argv[2], radius ? { x, y, radius } : null);
  console.log(`${flights} flights`); for (const p of places.slice(0, 40)) console.log(`${p.k} at ${p.x.toFixed(1)}, ${p.y.toFixed(1)} (z ${p.z.toFixed(1)}) x${p.n}, ${p.kmh} km/h from ${p.from.map((v) => Math.round(v))}`); console.log(places.length ? `${places.length} places to fix` : 'Nothing holds the bike.'); process.exitCode = places.length ? 1 : 0;
}
