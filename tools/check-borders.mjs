// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Where two tiles meet, compare what the graphics card gets, including the simpler triangles seen on the way up.
// node tools/check-borders.mjs [city]     TILES=5_7,6_7 for one pair, JSON=file for all places
import { readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { pathToFileURL } from 'node:url';
import { availableParallelism } from 'node:os';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { parse } from '../src/city/format.js';
import { Terrain } from '../src/city/terrain.js';
import { BLOCK } from '../src/city/tuck.js';

const GAP = .02;     // metres
// Materials in tile.worker.js. A road lies a kerb below its neighbours. Kerbs, quay caps, concrete, docks,
// rails, bridge slabs and the beach below the seawall have their own levels and do not continue the land.
const road = (m) => m === 0 || m >= 26 && m <= 30;
const land = (m) => m < 12 || m >= 18 && m <= 30;
const folder = (city) => new URL(`../public/data/${city}/`, import.meta.url);
const manifest = (base) => JSON.parse(readFileSync(new URL('city.json', base)));

// West, east, south, north. Positions in the buffer are east, up, south, relative to the tile.
export function profiles({ place, table, mat, idx, mid }, size) {
  const at = (i, k) => { const b = Math.floor(i / BLOCK) * 4; return table[b + k] + place[4 * i + k] * table[b + 3]; };
  const x = (i) => at(i, 0), y = (i) => -at(i, 2);
  function sides(list) {
    const out = Array.from({ length: 4 }, () => new Map());
    for (let t = 0; t < list.length; t += 3) for (let e = 0; e < 3; e++) {
      const i = list[t + e], j = list[t + (e + 1) % 3], k = list[t + (e + 2) % 3];
      const u = x(i), v = y(i), vertical = (u === 0 || u === size) && x(j) === u;
      if (!vertical && !((v === 0 || v === size) && y(j) === v)) continue;
      const side = vertical ? u / size : 2 + v / size, a = vertical ? v : u, b = vertical ? y(j) : x(j);
      const inside = (vertical ? x(k) - u : y(k) - v) * (side % 2 ? -1 : 1);
      if (a === b || inside < 0) continue;
      const m = mat[4 * list[t + 2]];
      // A real riser has an upright edge. Three different cuts on the border can also make
      // a vertical triangle when the ground bends. That triangle is part of the fault.
      if (!inside) {
        const c = vertical ? y(k) : x(k);
        if (!(c === a && at(k, 1) !== at(i, 1) || c === b && at(k, 1) !== at(j, 1))) continue;
      } else if (!land(m) || (a < b) !== (side === 1 || side === 2)) continue;    // only upward faces
      const edge = a < b ? [a, b, at(i, 1), at(j, 1)] : [b, a, at(j, 1), at(i, 1)];
      edge.push(inside ? m : -1);
      out[side].set(edge.join(), edge);    // one triangle may be listed in two drawing squares
    }
    return out.map((edges) => [...edges.values()].sort((a, b) => a[0] - b[0]));
  }
  return [sides(idx), sides(mid)];
}

async function look({ city, ids }) {
  const base = folder(city), man = manifest(base), b = gunzipSync(readFileSync(new URL('terrain.bin', base)));
  const terrain = new Terrain(parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)), man.extent).parts();
  let got;
  globalThis.fetch = async (u) => new Response(readFileSync(new URL(u)));
  globalThis.postMessage = (o) => { if (o.ground || o.error) got = o; };
  await import('../src/city/tile.worker.js');
  await globalThis.onmessage({ data: { init: { terrain, extent: man.extent, sea: man.seaLevel, own: man.ownDecks, tuck: true } } });
  const tiles = [];
  for (const id of ids) {
    got = null;
    await globalThis.onmessage({ data: { id, url: new URL(`tiles/${id}.bin`, base).href, near: true, body: false } });
    if (got?.id !== id || got.error) throw new Error(`${id}: ${got?.error || 'missing ground'}`);
    tiles.push([id, profiles(got.ground, man.tile)]);
  }
  return tiles;
}

async function readTiles(city, ids, of) {
  const parts = await Promise.all(Array.from({ length: Math.min(ids.length, of) }, (_, p) => new Promise((ok, no) => {
    const w = new Worker(new URL(import.meta.url), { workerData: { borders: true, city, ids: ids.filter((_, k) => k % of === p) } });
    const stopped = (code) => no(new Error(`Tile worker exited before returning ground (code ${code})`));
    w.once('exit', stopped); w.once('error', no);
    w.once('message', (tiles) => { w.off('exit', stopped); ok(tiles); });
  })));
  return new Map(parts.flat());
}
if (!isMainThread && workerData?.borders) parentPort.postMessage(await look(workerData));

const height = ([a, b, h, z], t) => h + (z - h) * ((t - a) / (b - a));

// A bridge can carry exactly the same paving as the street below it. Pair the lowest continuing floors.
// Where an extra layer ends (also the short strips closing a crack), take the closest pair at this cut.
function floors(left, right, t) {
  const byHeight = (a, b) => height(a, t) - height(b, t);
  const l = left.filter((e) => e[4] >= 0).sort(byHeight), r = right.filter((e) => e[4] >= 0).sort(byHeight);
  if (!l.length || !r.length) return;
  if (l.length === r.length) return [l[0], r[0]];
  let pair, best = Infinity;
  for (const a of l) for (const b of r) {
    const d = Math.abs(byHeight(a, b));
    if (d < best) { best = d; pair = [a, b]; }
  }
  return pair;
}

// Between consecutive cuts of either side the difference is linear. Its largest size is at one end,
// but it can cross BOTH +2 cm and -2 cm. Keep separate stretches on either side of that crossing.
export function splits(left, right, coverage) {
  const cuts = [...new Set([...left, ...right].flatMap(([a, b]) => [a, b]))].sort((a, b) => a - b), found = [];
  let i = 0, j = 0;
  for (let k = 1; k < cuts.length; k++) {
    const a = cuts[k - 1], b = cuts[k];
    while (left[i]?.[1] <= a) i++;
    while (right[j]?.[1] <= a) j++;
    const here = (side, n) => {
      const edges = [];
      for (; n < side.length && side[n][0] <= a; n++) if (side[n][1] >= b) edges.push(side[n]);
      return edges;
    };
    const l = here(left, i), r = here(right, j), pair = floors(l, r, (a + b) / 2);
    if (!pair) continue;    // water, a cutout for a model, or no continuing surface
    const [p, q] = pair;
    if (road(p[4]) !== road(q[4])) { if (coverage) coverage.curb += b - a; continue; }
    if (coverage) coverage.metres += b - a;
    const x = height(p, a) - height(q, a), y = height(p, b) - height(q, b);
    if (Math.max(Math.abs(x), Math.abs(y)) <= GAP) continue;
    const walls = [...l, ...r].filter((e) => e[4] < 0);
    if (walls.length && [a, b].every((t) => {
      const z = walls.map((e) => height(e, t));
      return Math.min(...z) <= Math.min(height(p, t), height(q, t)) && Math.max(...z) >= Math.max(height(p, t), height(q, t));
    })) { if (coverage) coverage.wall += b - a; continue; }
    for (const sign of x < 0 ? [-1, 1] : [1, -1]) {
      const h = x * sign, z = y * sign;
      if (Math.max(h, z) <= GAP) continue;
      const cross = h === z ? a : a + (b - a) * (GAP - h) / (z - h);
      const from = h >= GAP ? a : cross, to = z >= GAP ? b : cross;
      const last = found.at(-1), run = last?.to === from ? last : { from, high: 0 };
      if (run !== last) found.push(run);
      run.to = to;
      if (Math.max(h, z) > run.high) Object.assign(run, { high: Math.max(h, z), at: h >= z ? a : b, materials: [p[4], q[4]] });
    }
  }
  return found;
}

const levels = ['near', 'mid'];
const idOf = (i, j) => `${i}_${j}`;

// At a corner two small steps can add up to a larger one across the diagonal. Require one
// unambiguous floor in each quadrant. A curb or a wall ending here may separate two real levels.
function corner(sides, k, size) {
  const east = 1 - (k & 1), north = 1 - (k >> 1), heights = new Set(), roads = new Set();
  for (const [side, t] of [[east, north * size], [2 + north, east * size]]) {
    for (const e of sides[side]) if (e[0] === t || e[1] === t) {
      if (e[4] < 0) return;
      heights.add(height(e, t)); roads.add(road(e[4]));
    }
  }
  if (heights.size === 1 && roads.size === 1) return { z: [...heights][0], road: [...roads][0] };
}

// Each tile owns its east and north borders and its north-east corner, even when split among jobs.
export function compare(tiles, owners, { tile: size, grid, extent }) {
  const [x0, y0] = grid || extent, found = [];
  let borders = 0, corners = 0, shared = 0;
  const coverage = { metres: 0, curb: 0, wall: 0 };    // once, on the detailed pair
  for (const [i, j] of owners) {
    const ids = [idOf(i, j), idOf(i + 1, j), idOf(i, j + 1), idOf(i + 1, j + 1)];
    const group = ids.map((id) => tiles.get(id)), x = x0 + (i + 1) * size, y = y0 + (j + 1) * size;
    for (const axis of [0, 1]) {
      const other = axis + 1, offset = (axis ? x : y) - size;
      if (!group[other]) continue;
      borders++;
      for (const a of [0, 1]) for (const b of [0, 1]) {
        for (const s of splits(group[0][a][2 * axis + 1], group[other][b][2 * axis], a || b ? null : coverage)) {
          const at = offset + s.at;
          found.push({ tiles: [ids[0], ids[other]], detail: `${levels[a]}/${levels[b]}`, axis: 'xy'[axis], from: offset + s.from, to: offset + s.to,
            x: axis ? at : x, y: axis ? y : at, cm: 100 * s.high, materials: s.materials });
        }
      }
    }
    if (!group.every(Boolean)) continue;
    corners++;
    const points = group.map((tile, k) => tile.map((sides) => corner(sides, k, size)));
    if (!points.every((pair) => pair.some(Boolean)) || new Set(points.flat().filter(Boolean).map((p) => p.road)).size > 1) continue;
    shared++;
    let worst;
    for (const p of [0, 1]) for (const a of [0, 1]) for (const b of [0, 1]) {
      const q = 3 - p, u = points[p][a], v = points[q][b];
      if (!u || !v) continue;
      const cm = Math.abs(u.z - v.z) * 100;
      if (cm > (worst?.cm ?? GAP * 100)) worst = { tiles: [ids[p], ids[q]], detail: `${levels[a]}/${levels[b]}`, axis: 'corner', x, y, cm };
    }
    if (worst) found.push(worst);
  }
  return { borders, corners, shared, coverage, found: found.sort((a, b) => b.cm - a.cm) };
}

// Also load neighbours just outside this part. They own their other borders in a different job.
export function portion(all, part, of) {
  const owners = all.slice(Math.floor(part * all.length / of), Math.floor((part + 1) * all.length / of));
  const needed = new Set();
  for (const [i, j] of owners) for (const dx of [0, 1]) for (const dy of [0, 1]) needed.add(idOf(i + dx, j + dy));
  const ids = all.map(([i, j]) => idOf(i, j)).filter((id) => needed.has(id));
  return { owners, ids };
}

export async function checkBorders(city = 'vancouver', [part, of] = [0, 1], only) {
  const man = manifest(folder(city)), all = man.tiles.filter(([i, j]) => !only || only.includes(idOf(i, j)));
  const { owners, ids } = portion(all, part, of);
  const tiles = await readTiles(city, ids, of === 1 ? Math.min(4, availableParallelism()) : 1);
  return compare(tiles, owners, man);
}

export const borderSummary = ({ borders, corners, shared, coverage, found }) =>
  `${borders} borders, ${(coverage.metres / 1000).toFixed(2)} km of shared detailed ground, ${shared} of ${corners} four-tile corners, ${found.length} splits. ` +
  `Separate levels: ${coverage.curb.toFixed(2)} m of curbs, ${coverage.wall.toFixed(2)} m of closed steps. Open water, decks and edges without ground on both sides stay out.`;

export const sayBorder = (city, o) => `${city} tile ${o.axis === 'corner' ? 'corner' : 'border'} ${o.tiles.join('/')} ${o.detail} at ${+o.x.toFixed(3)}, ${+o.y.toFixed(3)}: ${o.cm.toFixed(3)} cm, limit ${GAP * 100} cm`;

if (isMainThread && import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const city = process.argv[2] || 'vancouver', result = await checkBorders(city, undefined, process.env.TILES?.split(','));
  if (process.env.JSON) writeFileSync(process.env.JSON, JSON.stringify(result));
  console.log(`${city}: ${borderSummary(result)}`);
  for (const o of result.found) console.log(`WRONG ${sayBorder(city, o)}`);
  process.exitCode = result.found.length ? 1 : 0;
}
