// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// An automatic rider covers every street and bridge, with the real physics and the ground as it is drawn.
// Reports each place where the wheels leave the visible road, where the height jumps, or where something blocks the way.
// usage: node tools/check-ride.mjs [city]        exits with an error when any are found
import { readFileSync, existsSync } from 'node:fs'; import { gunzipSync } from 'node:zlib'; import { pathToFileURL } from 'node:url';
import { parse } from '../src/city/format.js'; import { landOf } from './rock.mjs'; import { Network, Line } from '../src/life/network.js'; import { Site } from '../src/world/site.js'; import { Streets } from '../src/play/streets.js'; import { Solid } from '../src/world/solid.js'; import { Rider } from '../src/play/rider.js';

export async function checkRide(city = 'vancouver', base = new URL(`../public/data/${city}/`, import.meta.url)) {
  const raw = (n) => { const b = gunzipSync(readFileSync(new URL(n, base))); return parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); }, man = JSON.parse(readFileSync(new URL('city.json', base)));
  const terr = raw('terrain.bin'), T = landOf(terr, man, base), net = new Network(raw('network.bin')), streets = new Streets(raw('streets.bin'));
  // the tile worker builds the same triangles that the game draws
  let got = null; globalThis.postMessage = (o) => { got = o; }; const real = globalThis.fetch; globalThis.fetch = async (u) => { const b = readFileSync(new URL(u)); return new Response(b); }; await import('../src/city/tile.worker.js'); await globalThis.onmessage({ data: { init: { terrain: terr, extent: man.extent, sea: man.seaLevel } } });
  const city_ = new Solid(man); city_.near = () => []; T.step = (x, y) => city_.step(x, y); T.shore = (x, y) => city_.shore(x, y); let tris = 0; const [X0, Y0] = man.grid, S = man.tile;
  const cells = new Map();                             // triangles that face up, by 4 m cell
  for (const id of man.tiles.map(([i, j]) => `${i}_${j}`)) {
    await globalThis.onmessage({ data: { id, url: new URL(`tiles/${id}.bin`, base).href } }); const d = got; if (d.error) throw new Error(d.error); city_.tiles.set(id, { road: d.road, fore: d.fore }); for (const [a, k] of [[d.walls, 0], [d.rails, 2]]) city_.addWalls(a, id, k);
    const { pos, nor, mat, idx } = d.ground; tris += idx.length / 3; for (let q = 0; q < idx.length; q += 3) { const a = idx[q], b = idx[q + 1], c = idx[q + 2]; if (nor[a * 4 + 1] < 40) continue; const t = [a, b, c].flatMap((v) => [pos[v * 3] + d.x, -pos[v * 3 + 2] + d.y, pos[v * 3 + 1]]), xs = [t[0], t[3], t[6]], ys = [t[1], t[4], t[7]]; if (mat[a * 4] === 12 || mat[a * 4] === 13) continue; for (let j = Math.floor(Math.min(...ys) / 4); j <= Math.max(...ys) / 4; j++) for (let i = Math.floor(Math.min(...xs) / 4); i <= Math.max(...xs) / 4; i++) { const k = i * 100000 + j; const l = cells.get(k); l ? l.push(t) : cells.set(k, [t]); } }
  }
  globalThis.fetch = real; const drawn = (x, y, z) => { let best = null; for (const t of cells.get(Math.floor(x / 4) * 100000 + Math.floor(y / 4)) || []) { const w = (t[3] - t[0]) * (t[7] - t[1]) - (t[6] - t[0]) * (t[4] - t[1]); if (Math.abs(w) < 1e-9) continue; const u = ((t[3] - x) * (t[7] - y) - (t[6] - x) * (t[4] - y)) / w, v = ((t[6] - x) * (t[1] - y) - (t[0] - x) * (t[7] - y)) / w; if (u < -1e-6 || v < -1e-6 || u + v > 1 + 1e-6) continue; const h = u * t[2] + v * t[5] + (1 - u - v) * t[8]; if (best === null || Math.abs(h - z) < Math.abs(best - z)) best = h; } return best; };
  const bad = [], r = new Rider(city_, T), q = {}; let metres = 0, bridge = 0;
  const ride = (e) => {
    if (e.L < 6) return; const [x0, y0, x1, y1] = man.extent, clear = (o) => o.x > x0 + 16 && o.x < x1 - 16 && o.y > y0 + 16 && o.y < y1 - 16; metres += e.L; if (e.deck) bridge += e.L; e.line.at(1, 0, q); if (!clear(q)) return;
    const start = e.deck ? (T.deck(q.x, q.y) ?? T.ground(q.x, q.y)) : T.ground(q.x, q.y); r.place(q.x, q.y); r.z = r.base = r.floor = T.surface(q.x, q.y, start + .5); r.climb = 0; r.boxes = []; r.good = null; const v = 12.5; let last = r.z, off = 0;
    for (let s = 1; s < e.L - 1; s += v / 120) {
      e.line.at(s, 0, q); if (!clear(q)) break; r.x = q.x; r.y = q.y; r.a = q.a; r.v = v; r.settle(1 / 120, .56); const say = (k, val) => bad.push({ k, val, x: Math.round(q.x), y: Math.round(q.y), z: +r.z.toFixed(1), deck: !!e.deck });
      if (Math.abs(r.z - last) > .035) say('jump', Math.abs(r.z - last)); last = r.z; if (r.air) { say('fall', r.z - r.base); r.air = false; r.z = last = r.base; }
      if ((s * 10 | 0) % 5 === 0) { const h = drawn(q.x, q.y, r.z); if (h !== null) { off = r.z - h; if (Math.abs(off) > .09) say(off < 0 ? 'sunk' : 'above', Math.abs(off)); } else say('hole', 1); const [px, py] = r.collide(q.x, q.y, .34); if (Math.hypot(px, py) > .02) say('blocked', Math.hypot(px, py)); }
    }
  };
  for (const e of net.edges) ride(e);
  // the routes in rides.json, now with everything that landmark models add: ground, floors, walls and railings
  const own = new URL(`../cities/${city}/rides.json`, import.meta.url);
  if (existsSync(own)) {
    for (const name of man.models || []) { const file = new URL(`../cities/${city}/models/${name}.js`, import.meta.url); if (!existsSync(file)) continue; const { build } = await import(file.href), site = new Site(T); build(site); city_.addWalls(new Float32Array(site.walls), 'model', 0); city_.addWalls(new Float32Array(site.rails), 'model', 2); if (site.tiles.length) T.addLand(site.tiles); for (const f of site.floors) T.addFloor(f); }
    for (const { name, line } of JSON.parse(readFileSync(own)).rides) { const l = new Line(line.flat()), from = bad.length; ride({ L: l.L, line: l, deck: /Bridge/.test(name) }); for (const b of bad.slice(from)) b.route = name; }
  }
  const spots = []; for (const o of bad.sort((a, b) => b.val - a.val)) { const n = spots.find((p) => p.k === o.k && Math.hypot(p.x - o.x, p.y - o.y) < 20); if (n) n.n++; else spots.push({ ...o, n: 1, name: o.route || streets.where(o.x, o.y)[0] }); }
  return { km: metres / 1000, bridge: bridge / 1000, tris, spots };
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { km, bridge, tris, spots } = await checkRide(process.argv[2]), by = {}; for (const s of spots) by[s.k] = (by[s.k] || 0) + 1; console.log(`${km.toFixed(0)} km ridden, ${bridge.toFixed(1)} km of it on bridges, over ${tris} drawn triangles.`, by);
  for (const k of Object.keys(by)) for (const s of spots.filter((o) => o.k === k).slice(0, +process.env.SHOW || 12)) console.log(`${s.k.padEnd(8)} ${s.val.toFixed(2)} m  at ${s.x}, ${s.y} (z ${s.z}${s.deck ? ', bridge' : ''}) x${s.n}  ${s.name || ''}`); console.log(spots.length ? `${spots.length} places to fix` : 'Every street can be ridden.'); process.exitCode = spots.length ? 1 : 0;
}
