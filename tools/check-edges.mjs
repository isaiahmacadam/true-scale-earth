// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Nobody falls off an open edge: wherever a walk, a plaza, a street or a deck ends above water or above lower ground, there is
// a railing, a wall, a stone edge or planting. Looks at every square metre of the map that somebody can stand on, finds the
// nearest drop beside it, and what stands in between. A ramp, a stair or a gangway needs no exception: the ground goes on there.
// Real edges without a railing are named in cities/<city>/open-edges.json, with the reason and how long they may be.
// On the way it notes hollow places: squares beside a hand-made model, on land, where neither the map nor the model has laid any
// ground, although one can stand next to them. There one looks through the ground, below a building or down to the sea.
// usage: node tools/check-edges.mjs [city]        SHOW=40 lists more, NEAR=x,y,r only there, JSON=file writes everything
import { existsSync, readFileSync, writeFileSync } from 'node:fs'; import { pathToFileURL } from 'node:url'; import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { within } from '../src/play/resume.js'; import { LOW } from '../src/play/rider.js'; import { world } from './check-roam.mjs';

export const DROP = .7, REACH = 1.25, GUARD = .3, LEAST = 1.5;        // m: how deep, how far beside the feet, how high a guard must be, and how long an opening counts
const DIRS = Array.from({ length: 8 }, (_, k) => [Math.cos(k * Math.PI / 4), Math.sin(k * Math.PI / 4)]), HALO = 24;

// Which kind of ground lies where, in half metres: 1 for walks, plazas and streets, 2 for grass, sand and rock, 3 for land the map says nothing about.
const SOFT = new Set([2, 4, 8, 9, 10, 31, 32]), kindOf = (m) => (m === 11 ? 3 : SOFT.has(m) ? 2 : 1), CELLS = 800;                      // material numbers of tile.worker.js
function laid(d) {
  const { pos, mat, idx } = d.ground, out = new Uint8Array(CELLS * CELLS); for (let q = 0; q < idx.length; q += 3) {
    const X = [0, 1, 2].map((k) => pos[idx[q + k] * 3] * 2), Y = [0, 1, 2].map((k) => -pos[idx[q + k] * 3 + 2] * 2), w = (X[1] - X[0]) * (Y[2] - Y[0]) - (X[2] - X[0]) * (Y[1] - Y[0]), m = kindOf(mat[idx[q] * 4]); if (Math.abs(w) < 1e-6) continue;
    for (let j = Math.max(0, Math.ceil(Math.min(...Y) - .5)); j < CELLS && j + .5 <= Math.max(...Y); j++) for (let i = Math.max(0, Math.ceil(Math.min(...X) - .5)); i < CELLS && i + .5 <= Math.max(...X); i++) { const x = i + .5, y = j + .5, u = ((X[1] - x) * (Y[2] - y) - (X[2] - x) * (Y[1] - y)) / w, v = ((X[2] - x) * (Y[0] - y) - (X[0] - x) * (Y[2] - y)) / w; if (u >= 0 && v >= 0 && u + v <= 1) out[j * CELLS + i] = m; }
  }
  return out;
}

const cross = (ax, ay, bx, by, w, slack = .01) => { const ux = bx - ax, uy = by - ay, vx = w.bx - w.ax, vy = w.by - w.ay, k = ux * vy - uy * vx; if (Math.abs(k) < 1e-9) return false; const px = w.ax - ax, py = w.ay - ay, s = (px * vy - py * vx) / k, t = (px * uy - py * ux) / k; return s >= 0 && s <= 1 && t >= -slack && t <= 1 + slack; };

// Only the path from the feet to this drop can be blocked. Another side
// of the same square may have a different guard or lead inside a building.
function guarded(W, x, y, z, [ux, uy], d) {
  for (const w of W.wallsNear(x, y)) if (w.top > z + GUARD && w.bot < z + 1.2 && cross(x, y, x + ux * d, y + uy * d, w, 0)) return true;
  for (const t of W.near(x, y, 5)) for (let i = 0, o = t.objs; i < o.length; i += 5) {
    const k = LOW[o[i + 4]];
    if (!k || o[i + 2] + k[2] < z + GUARD || o[i + 2] > z + 1.2) continue;
    const px = o[i] - x, py = o[i + 1] - y;
    if (px * px + py * py > 25) continue;
    const c = Math.cos(o[i + 3]), s = Math.sin(o[i + 3]), half = k[1] * Math.abs(t.scales?.[i / 5] ?? 1);
    // Intersect the segment with the rider's rotated box. Compare projections
    // on both box axes and on the perpendicular to the segment.
    const a = c * px + s * py, b = c * py - s * px, u = c * ux + s * uy, v = c * uy - s * ux;
    if (Math.abs(a - u * d / 2) <= k[0] + Math.abs(u) * d / 2 && Math.abs(b - v * d / 2) <= half + Math.abs(v) * d / 2 &&
        Math.abs(a * v - b * u) <= k[0] * Math.abs(v) + half * Math.abs(u)) return true;
  }
  return false;
}

export function nearestOpen(W, x, y, z, falls) {
  if (!falls.length || within(W, x, y, z)) return null;
  let best = null;
  for (const f of falls) {
    if (best && best.d <= f.d) continue;
    if (within(W, x + f.u[0] * f.d, y + f.u[1] * f.d, z - f.deep) || guarded(W, x, y, z, f.u, f.d)) continue;
    best = f;
  }
  // Report the strip outside a continuous rail separately. Otherwise the
  // grouping below can hide a hole in that rail inside a longer open strip.
  if (!best) return null;
  return { ...best, behind: guarded(W, x, y, z, [-best.u[0], -best.u[1]], REACH) };
}

async function walk({ city, part, of }) {
  const kinds = new Map(), { man, T, W, need, terr } = await world(city, (id, d) => kinds.set(id, laid(d))), S = man.tile, [X0, Y0] = man.grid, [ex0, ey0, ex1, ey1] = man.extent, only = process.env.NEAR?.split(',').map(Number), open = [], hollow = [];
  // the sea by the exact mask of the terrain, from 0.7 m past the shore line on; the outline in city.json is only good enough for the map
  const { rw, rh, rcell } = terr.meta, sheet = terr.water, open_ = (x, y) => {
    if (sheet) { const i = Math.floor((x - ex0) / rcell), j = Math.floor((y - ey0) / rcell), k = j * rw + i; return i >= 0 && j >= 0 && i < rw && j < rh && !!(sheet[k >> 3] & (128 >> (k & 7))); }
    let c = false; for (const p of man.water) for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if ((p[i + 1] > y) !== (p[j + 1] > y) && x < (p[j] - p[i]) * (y - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) c = !c; return c;
  };
  const ground = (x, y) => { const i = Math.floor((x - X0) / S), j = Math.floor((y - Y0) / S), a = kinds.get(`${i}_${j}`), k = a?.[Math.min(CELLS - 1, (y - Y0 - j * S) * 2 | 0) * CELLS + Math.min(CELLS - 1, (x - X0 - i * S) * 2 | 0)]; return ['none', 'paved', 'soft', 'bare'][k || 0]; };
  // what somebody at height z stands on, and what kind of ground that is
  const stand = (x, y, z) => { const s = T.surface(x, y, z), f = T.shore(x, y); if (f !== null && s < f + .02) return [f, 'shore']; if (s > T.ground(x, y) + W.step(x, y) + .02 || T.land?.at(x, y, z, 0) != null) return [s, 'built']; return open_(x, y) ? [man.seaLevel, 'water'] : [s, ground(x, y)]; };
  const rails = (x, y, z) => { const d = T.deck(x, y); return d !== null && !T.rideable(x, y) && z > d - .3 && z < d + 1.6; };       // a viaduct and its platforms, for trains only: nobody gets up there
  const tiles = man.tiles.filter(([i, j]) => !only || (only[0] > X0 + i * S - only[2] && only[0] < X0 + (i + 1) * S + only[2] && only[1] > Y0 + j * S - only[2] && only[1] < Y0 + (j + 1) * S + only[2])).sort((a, b) => a[0] - b[0] || a[1] - b[1]); let area = 0;
  for (const [ti, tj] of tiles.slice(Math.floor(tiles.length * part / of), Math.floor(tiles.length * (part + 1) / of))) {
    const x0 = X0 + ti * S, y0 = Y0 + tj * S; await need(x0 - HALO, y0 - HALO, x0 + S + HALO, y0 + S + HALO);
    const N = S + 6, sea = new Uint8Array(N * N), some = new Uint8Array(N * N);                  // open water, and where something is built or water is near: only there can an edge be
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) sea[j * N + i] = open_(x0 - 2.5 + i, y0 - 2.5 + j);
    for (let j = 2; j < N - 2; j++) for (let i = 2; i < N - 2; i++) { let n = 0; for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) n += sea[(j + b) * N + i + a]; const x = x0 - 2.5 + i, y = y0 - 2.5 + j; if ((n && n < 25) || T.rideable(x, y) || T.land?.cells.has(Math.floor(x / 4) * 65536 + Math.floor(y / 4)) || T.floors.some((f) => x > f.x0 - 1 && x < f.x1 + 1 && y > f.y0 - 1 && y < f.y1 + 1)) some[j * N + i] = 1; }
    for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
      const x = x0 + i + .5, y = y0 + j + .5; if (!some[(j + 3) * N + i + 3]) { area += !sea[(j + 3) * N + i + 3]; continue; } if (x < ex0 + 20 || x > ex1 - 20 || y < ey0 + 20 || y > ey1 - 20 || (only && Math.hypot(x - only[0], y - only[1]) > only[2])) continue; let last = null, dry = true; for (let b = -4; b <= 4 && dry; b += 2) for (let a = -4; a <= 4; a += 2) if (open_(x + a, y + b)) dry = false;      // the bank below a shore line lies under the water
      for (const from of [99, T.ground(x, y) + .5]) {
        const [z, kind] = stand(x, y, from);
        if (kind === 'none' && z > man.seaLevel + 1 && dry && !within(W, x, y, z) && DIRS.some((u) => { const X = x + u[0] * 1.5, Y = y + u[1] * 1.5, [q, on] = stand(X, Y, z + 1.5); return on !== 'none' && on !== 'water' && Math.abs(q - z) < 1.5 && !within(W, X, Y, q) && ![...W.wallsNear(x, y), ...W.wallsNear(X, Y)].some((w) => w.top > z + 1 && w.bot < z + 1 && cross(x, y, X, Y, w)); })) hollow.push({ x, y, z, deep: 0, kind, on: kind });
        if (kind === 'water' || kind === 'shore' || kind === 'none' || z < man.seaLevel + DROP || (last !== null && last - z < 1.8) || rails(x, y, z)) continue; last = z; area++; const falls = [];
        for (const u of DIRS) for (let d = .25, h = z; d <= REACH + .5; d += .25) { const [q, on] = stand(x + u[0] * d, y + u[1] * d, h + .35); if (h - q > DROP - .1 && z - q > DROP && (d <= REACH || on === 'water')) { falls.push({ d, u, deep: z - q, on }); break; } h = q; }
        const best = nearestOpen(W, x, y, z, falls);
        if (best) open.push({ x, y, z, deep: best.deep, kind, on: best.on, behind: best.behind });
      }
    }
  }
  return { open, hollow, area };
}

// squares that touch, on the same level, are one opening
export function openings(cells) {
  const at = new Map(), key = (a, b) => `${a},${b}`; for (const c of cells) { const k = key(Math.floor(c.x), Math.floor(c.y)); at.get(k)?.push(c) ?? at.set(k, [c]); } const out = [];
  for (const c of cells) {
    if (c.seen) continue; c.seen = true; const l = [c]; for (let i = 0; i < l.length; i++) for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) for (const o of at.get(key(Math.floor(l[i].x) + a, Math.floor(l[i].y) + b)) || []) if (!o.seen && o.kind === c.kind && o.behind === c.behind && Math.abs(o.z - l[i].z) < 1.2) { o.seen = true; l.push(o); }
    let far = 0; for (const p of [l[0], l.reduce((s, o) => (Math.hypot(o.x - l[0].x, o.y - l[0].y) > Math.hypot(s.x - l[0].x, s.y - l[0].y) ? o : s), l[0])]) for (const o of l) far = Math.max(far, Math.hypot(o.x - p.x, o.y - p.y)); const m = l[l.length >> 1], count = (k) => l.reduce((s, o) => (s[o[k]] = (s[o[k]] || 0) + 1, s), {}), most = (k) => Object.entries(count(k)).sort((a, b) => b[1] - a[1])[0][0];
    out.push({ x: m.x, y: m.y, z: +m.z.toFixed(1), long: +Math.max(far + 1, l.length * .8).toFixed(1), deep: +Math.max(...l.map((o) => o.deep)).toFixed(1), behind: m.behind, kind: most('kind'), on: most('on'), cells: l.map((o) => [o.x, o.y]) });
  }
  return out.filter((o) => o.long >= LEAST).sort((a, b) => b.long - a.long);
}

export async function checkEdges(city = 'vancouver', n = 4) {
  const parts = await Promise.all(Array.from({ length: n }, (_, part) => new Promise((ok, no) => new Worker(new URL(import.meta.url), { workerData: { edges: true, city, part, of: n }, resourceLimits: { maxOldGenerationSizeMb: 3000 } }).once('message', ok).once('error', no))));
  const file = new URL(`../cities/${city}/open-edges.json`, import.meta.url), known = existsSync(file) ? JSON.parse(readFileSync(file)).edges : [], all = openings(parts.flatMap((p) => p.open)); for (const o of all) o.known = known.find((k) => Math.hypot(k.at[0] - o.x, k.at[1] - o.y) < k.reach && o.long <= k.long && (!k.on || k.on === o.on))?.name;
  return { spots: all, hollow: openings(parts.flatMap((p) => p.hollow)), area: parts.reduce((s, p) => s + p.area, 0) };
}
// beside a walk, a plaza, a street or a deck; along lawns, beaches and unmapped land an open shore is what people expect
export const isHard = (o) => o.kind === 'built' || o.kind === 'paved';
export const sayEdge = (o) => `${o.x}, ${o.y} (z ${o.z})  ${o.long} m long, ${o.deep} m down, from ${{ built: 'a deck or stairs', paved: 'paving', soft: 'grass or sand', bare: 'bare land' }[o.kind]} to ${{ built: 'what lies below', paved: 'paving', soft: 'grass', bare: 'the ground', none: 'the ground', shore: 'the rocks', water: 'the water' }[o.on]}`;

if (!isMainThread && workerData?.edges) walk(workerData).then((r) => { parentPort.postMessage(r); });
else if (isMainThread && import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const { spots, hollow, area } = await checkEdges(process.argv[2]), hard = spots.filter((o) => !o.known && isHard(o)), soft = spots.filter((o) => !o.known && !isHard(o)), sum = (l) => l.reduce((s, o) => s + o.long, 0).toFixed(0);
  console.log(`Looked at ${(area / 1e6).toFixed(1)} km2. Open edges beside paving: ${hard.length}, ${sum(hard)} m. Beside grass, sand and bare land: ${soft.length}, ${sum(soft)} m. Known and right: ${spots.length - hard.length - soft.length}.`); for (const l of [hard, soft]) { for (const o of l.slice(0, +process.env.SHOW || 25)) console.log(sayEdge(o)); console.log(); }
  console.log(`Hollow places, with no ground at all beside a model: ${hollow.length}.`); for (const o of hollow.slice(0, +process.env.SHOW || 25)) console.log(`${o.x}, ${o.y} (z ${o.z})  ${o.cells.length} m2`);
  if (process.env.JSON) writeFileSync(process.env.JSON, JSON.stringify([...spots, ...hollow]));
}
