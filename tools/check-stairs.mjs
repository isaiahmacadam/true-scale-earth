// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Walls and stairs belong together: a terrace and the steps beside it come from different sources, the laser scan and the lines of the map,
// and where the two were never compared, a wall runs right across the steps, ends bare over a lawn, or waves along its top. Looks at every
// terrace wall and every outdoor flight of the map. Five kinds of fault:
//   crossed   a terrace wall that cuts through a flight of steps
//   bare      a terrace wall that ends in the open, more than .9 m above the ground on both sides, at no building, model, steps or other wall
//   wavy      a terrace wall whose top, as src/city/tops.js draws it, rises and falls again by more than 25 cm within 14 m
//   dips      the same for the floor of the terrace right behind the wall
//   free      a flight that stands free: more than .8 m above the ground on both sides along most of its length
// usage: node tools/check-stairs.mjs [city]        SHOW=40 lists more, NEAR=x,y,r only there, JSON=file writes everything
import { existsSync, readFileSync, writeFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib'; import { pathToFileURL } from 'node:url';
import { parse } from '../src/city/format.js'; import { landOf } from './rock.mjs'; import { Site, KERB } from '../src/world/site.js'; import { flight } from '../src/world/stairs.js'; import { tops } from '../src/city/tops.js';

const TERRACE = new Set([2, 6, 7]), BARE = .9, REACH = 1.6, WAVE = .25, ACROSS = 14, FREE = .8, CELL = 8, { hypot, min, max, floor, round } = Math;      // metres; kinds of `dedge` in tile.worker.js

// upright things that a wall may end at: lines from [x, y] to [x, y], by the square they lie in
class Lines {
  constructor() { this.cells = new Map(); }
  add(ax, ay, bx, by, of) { const n = max(1, Math.ceil(hypot(bx - ax, by - ay) / 4)), l = [ax, ay, bx, by, of], seen = new Set(); for (let i = 0; i <= n; i++) { const k = `${floor((ax + (bx - ax) * i / n) / CELL)},${floor((ay + (by - ay) * i / n) / CELL)}`; if (seen.has(k)) continue; seen.add(k); const c = this.cells.get(k); if (c) c.push(l); else this.cells.set(k, [l]); } }
  far(x, y, but = null) { let far = 99; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const [ax, ay, bx, by, of] of this.cells.get(`${floor(x / CELL) + i},${floor(y / CELL) + j}`) || []) { if (of === but && of !== null) continue; const u = bx - ax, v = by - ay, t = max(0, min(1, ((x - ax) * u + (y - ay) * v) / (u * u + v * v || 1))); far = min(far, hypot(ax + u * t - x, ay + v * t - y)); } return far; }
}
// points along a line, one every metre, with the direction of the line
function along(p, step = 1) { const out = []; for (let i = 1; i < p.length; i++) { const [a, b] = [p[i - 1], p[i]], l = hypot(b[0] - a[0], b[1] - a[1]); if (l < .01) continue; const n = max(1, round(l / step)); for (let k = i > 1 ? 1 : 0; k <= n; k++) out.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n, (b[0] - a[0]) / l, (b[1] - a[1]) / l]); } return out; }
// where the top of a wall goes up and down again, or down and up, on a short way: the middle of each such place and how much
export function waves(z, long, most = WAVE, within = ACROSS) {
  const out = []; for (let i = 1; i < z.length - 1; i++) for (const s of [1, -1]) {
    let a = 0, b = 0; for (let k = i - 1; k >= 0 && long[i] - long[k] <= within / 2; k--) a = max(a, s * (z[i] - z[k])); for (let k = i + 1; k < z.length && long[k] - long[i] <= within / 2; k++) b = max(b, s * (z[i] - z[k]));
    const h = min(a, b); if (h > most) { const o = out.at(-1); if (o && long[i] - long[o.i] < within / 2 && o.s === s) { if (h > o.h) Object.assign(o, { i, h }); } else out.push({ i, h, s }); }
  }
  return out;
}

export async function checkStairs(city = 'vancouver', base = new URL(`../public/data/${city}/`, import.meta.url)) {
  const raw = (n) => { const b = gunzipSync(readFileSync(new URL(n, base))); return parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); }, man = JSON.parse(readFileSync(new URL('city.json', base))), T = landOf(raw('terrain.bin'), man, base);
  const models = new URL(`../cities/${city}/models/`, import.meta.url), list = new URL('outdoor-stairs.json', models), solid = new Lines(), mine = new Site(T), spots = [], say = (kind, x, y, size, more = '') => spots.push({ kind, x: round(x * 10) / 10, y: round(y * 10) / 10, size: round(size * 100) / 100, more });
  for (const name of man.models || []) { if (name === 'outdoor-stairs') continue; const s = new Site(T); try { (await import(new URL(`${name}.js`, models))).build(s); } catch { continue; } for (const [a, b, c, u] of s.tiles) mine.land.add(a, b, c, u !== null); for (let i = 0; i < s.walls.length; i += 5) solid.add(s.walls[i], s.walls[i + 1], s.walls[i + 2], s.walls[i + 3], null); }
  const land = (p) => T.level(p[0], p[1]) + KERB, ground = (x, y) => mine.land.at(x, y) ?? T.ground(x, y) + KERB, open = (x, y) => min(ground(x, y), T.rideable(x, y) ? T.deck(x, y) ?? 1e9 : 1e9);

  // the flights, each as its middle line with the height of every step
  const flights = existsSync(list) ? JSON.parse(readFileSync(list)).flights.map((r) => flight(land, r)).filter(Boolean) : [];
  for (const f of flights) for (const u of [-f.wide / 2, f.wide / 2]) for (let k = 0; k < f.risers.length; k++) solid.add(...f.at(f.risers[k], u), ...f.at(f.risers[k + 1] ?? f.L, u), null);

  // the walls of all tiles
  const walls = []; for (const [i, j] of man.tiles) {
    const d = raw(`tiles/${i}_${j}.bin`), ox = d.meta?.x ?? man.grid[0] + i * man.tile, oy = d.meta?.y ?? man.grid[1] + j * man.tile; let k = 0; if (!d.dedgen) continue;
    for (let q = 0; q < d.dedgen.length; q++) { const p = []; for (let m = 0; m < d.dedgen[q]; m++, k += 2) p.push([d.dedge[k] / 50 + ox, d.dedge[k + 1] / 50 + oy]); const kind = d.dedgek[q] & 63, w = { p, kind, edge: [ox, oy, ox + man.tile, oy + man.tile] }; walls.push(w); for (let m = 1; m < p.length; m++) solid.add(...p[m - 1], ...p[m], w); }
    // the buildings: a wall may end at one of them
    for (let q = 0, c = 0; q < d.rn.length; q++) { const n = d.rn[q]; for (let m = 0; m < n; m++) { const a = (c + m) * 2, b = (c + (m + 1) % n) * 2; solid.add(d.xy[a] / 50 + ox, d.xy[a + 1] / 50 + oy, d.xy[b] / 50 + ox, d.xy[b + 1] / 50 + oy, null); } c += n; }
  }

  const deck = (x, y) => T.rideable(x, y) ? T.deck(x, y) : null, terraces = walls.filter((w) => TERRACE.has(w.kind)); let km = 0;
  for (const w of terraces) {
    const l = along(w.p), long = [0]; for (let i = 1; i < l.length; i++) long.push(long[i - 1] + hypot(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1])); km += (long.at(-1) || 0) / 1000;
    const top = l.map(([x, y, u, v]) => { const h = [0, .3, -.3, .7, -.7].map((k) => deck(x - v * k, y + u * k)).filter((z) => z !== null); return h.length ? h[0] : null; });
    // waves, on every stretch with a height
    for (let a = 0; a < l.length;) { if (top[a] === null) { a++; continue; } let b = a; while (b < l.length && top[b] !== null) b++; const z = top.slice(a, b), way = long.slice(a, b), p = l.slice(a, b); for (const [kind, h] of [['wavy', tops(p, z, w.kind === 7 ? .25 : .6)], ['dips', z]]) for (const o of waves(h, way)) say(kind, p[o.i][0], p[o.i][1], o.h); a = b; }
    // steps that it cuts through: the wall passes between both sides and both ends of a flight
    for (const f of flights) {
      const m = f.at(f.L / 2); if (l.every(([x, y]) => hypot(x - m[0], y - m[1]) > f.L / 2 + f.wide)) continue; let n = 0, at = null;
      for (const [x, y] of l) { let best = 9e9, bd = 0; for (let d = .4; d < f.L - .3; d += .3) { const c = f.at(d), e = hypot(c[0] - x, c[1] - y); if (e < best) { best = e; bd = d; } } if (best < f.wide / 2 - .4 && bd > .4 && bd < f.L - .5) { n++; at ||= [x, y]; } }
      if (n) say('crossed', ...at, n, `${f.wide} m wide, ${f.risers.length} steps`);
    }
    // ends in the open
    if (l.length > 1 && hypot(w.p[0][0] - w.p.at(-1)[0], w.p[0][1] - w.p.at(-1)[1]) > .3) for (const [k, s] of [[0, -1], [l.length - 1, 1]]) {
      const [x, y, u, v] = l[k], z = top[k]; if (z === null) continue; const [a, b, c, e] = w.edge; if (min(x - a, y - b, c - x, e - y) < .3) continue;      // it goes on in the next tile
      const low = max(...[[1, 0], [.5, .9], [.5, -.9]].map(([q, r]) => open(x + (u * q - v * r) * s, y + (v * q + u * r) * s))), fall = z - low; if (fall < BARE || solid.far(x + u * s * .3, y + v * s * .3, w) < REACH) continue; say('bare', x, y, fall);
    }
  }
  for (const f of flights) {
    const n = f.risers.length; if (n < 5) continue; let up = 0, most = 0; for (let k = 0; k < n; k++) { const d = (f.risers[k] + (f.risers[k + 1] ?? f.L)) / 2, z = f.z0 + (k + 1) * f.rise, h = min(...[-1, 1].map((e) => { const q = f.at(d, e * (f.wide / 2 + .5)); return z - max(ground(...q), deck(...q) ?? -99); })); if (h > FREE) up++; most = max(most, h); }
    if (up > n * .4) say('free', ...f.at(f.L / 2), most, `${f.wide} m wide, ${n} steps`);
  }
  return { spots: spots.sort((a, b) => b.size - a.size), walls: terraces.length, km, flights: flights.length };
}
export const sayStairs = (o) => `${o.kind}, ${o.size}${o.kind === 'crossed' ? ' places' : ' m'} at ${o.x}, ${o.y}${o.more ? `: ${o.more}` : ''}`;
export const countStairs = (spots) => ({ crossed: 0, bare: 0, wavy: 0, dips: 0, free: 0, ...Object.fromEntries([...new Set(spots.map((o) => o.kind))].map((k) => [k, spots.filter((o) => o.kind === k).length])) });

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const r = await checkStairs(process.argv[2]), [nx, ny, nr] = (process.env.NEAR || '').split(',').map(Number), show = +(process.env.SHOW || 12); if (nr) r.spots = r.spots.filter((o) => hypot(o.x - nx, o.y - ny) < nr);
  console.log(`${r.walls} walls of terraces, ${r.km.toFixed(1)} km, and ${r.flights} flights of steps:`, countStairs(r.spots)); for (const k of ['crossed', 'bare', 'wavy', 'dips', 'free']) for (const o of r.spots.filter((o) => o.kind === k).slice(0, show)) console.log(`  ${sayStairs(o)}`);
  if (process.env.JSON) writeFileSync(process.env.JSON, JSON.stringify(r.spots));
}
