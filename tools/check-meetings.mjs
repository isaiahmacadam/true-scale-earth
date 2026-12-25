// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Looks straight down on the whole city, four points to the metre, for the ugliest places where two surfaces meet:
//   ragged  teeth, slivers and scraps: what is left of one surface inside another and narrower than somebody would lay it
//   cliff   a lawn, path or sidewalk that ends in the air above water, with a bare drop below it
//   drowned a lawn, path or sidewalk that lies below the water beside it
//   crease  paving and the ground beside it meet in a sharp fold, as if one were cut into the other
//   tilt    paving that leans more than anybody would build it, close to where it ends
//   corner  a pond with straight sides and sharp corners at its shore, although nobody built it as a basin
// What lies inside a building doesn't count (indoors.mjs). Each find is worth as much as somebody sees of it, and finds that lie close together count as one place, worst first. A real garden wall or a
// raised bed can look like a fault from above, so the list says where to look first, and the number in tools/limits.json only goes down.
// usage: node tools/check-meetings.mjs [city]        SHOW=40 lists more places, KIND=cliff only one kind, TILES=3_7,4_8 only these, NEAR=x,y,r only there, JSON=file writes everything
import { readFileSync, writeFileSync } from 'node:fs'; import { cpus } from 'node:os'; import { gunzipSync } from 'node:zlib'; import { pathToFileURL } from 'node:url'; import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { parse } from '../src/city/format.js'; import { landOf } from './rock.mjs'; import { Walled, hulls, indoors, outlines } from './indoors.mjs'; import { above } from './check-paving.mjs'; import { banksOf } from '../src/world/banks.js';

const CELL = .25, NONE = 255, WATER = 200, NAMES = 'road sidewalk grass path sand alley bike plaza gravel forest turf paved curb granite concrete planks metal deck seawalk band brickwalk pebble brick fan slab boards setts blockroad brickroad stripe crossbrick shorerock shoresand'.split(' ');
export const LIMIT = { ragged: .5, cliff: .45, drowned: .06, crease: .45, tilt: .25, corner: 25, side: 2.5, long: 1.5, place: 14 };      // m2 of a scrap; m of a drop; m under water; change of slope, 1 = 45 degrees; slope; degrees between two sides, and how long both are, m; m of drops, folds and leaning paving; m within which finds count as one place
// what looks alike belongs together: a sidewalk beside a plaza of the same stone has no edge that anybody sees. 0: lines, curbs and the tops of walls, which are narrow by design
const LOOK = { road: 1, alley: 1, bike: 1, path: 1, deck: 1, sidewalk: 2, plaza: 2, paved: 2, seawalk: 2, slab: 2, brickwalk: 3, brick: 3, fan: 3, setts: 3, blockroad: 3, brickroad: 3, pebble: 5, grass: 4, forest: 4, turf: 4, gravel: 5, sand: 6, shoresand: 6, shorerock: 7, planks: 8, boards: 8, metal: 8 };
const LOOKS = 'line asphalt stone brick green gravel sand rock wood water'.split(' '), look_ = new Uint8Array(256); for (const [k, v] of Object.entries(LOOK)) look_[NAMES.indexOf(k)] = v; look_[WATER] = 9;
const SOFT = new Set(['grass', 'forest', 'turf', 'path', 'bike', 'sidewalk', 'road', 'alley', 'plaza', 'paved', 'gravel'].map((k) => NAMES.indexOf(k)));      // what never ends in the air by design: quays of granite and concrete, piers and rocks do
const WILD = new Set([7, 8]);      // stones lie as they like, and planks and railway ties are narrow
const PAVED = new Set(['road', 'sidewalk', 'path', 'alley', 'bike', 'plaza', 'paved', 'brickwalk', 'brick', 'seawalk'].map((k) => NAMES.indexOf(k)));

// the look that most of the square around each point has, `r` points to each side
export function around(look, n, r = 3) {
  const best = new Uint8Array(n * n), most = new Uint16Array(n * n), row = new Uint8Array(n * n), all = new Uint16Array(n), used = new Set(look);
  for (const k of used) {
    if (!k) continue;
    for (let v = 0; v < n; v++) { let s = 0; const o = v * n; for (let u = 0; u < r; u++) s += look[o + u] === k; for (let u = 0; u < n; u++) { if (u + r < n) s += look[o + u + r] === k; if (u > r) s -= look[o + u - r - 1] === k; row[o + u] = s; } }
    all.fill(0); for (let v = 0; v < r; v++) for (let u = 0; u < n; u++) all[u] += row[v * n + u];
    for (let v = 0; v < n; v++) for (let u = 0, o = v * n; u < n; u++) { if (v + r < n) all[u] += row[o + r * n + u]; if (v > r) all[u] -= row[o - (r + 1) * n + u]; if (all[u] > most[o + u]) { most[o + u] = all[u]; best[o + u] = k; } }
  }
  return best;
}

// what somebody sees at each point: the ground, or the water that stands above it. `lakes`: [{ z, p }], p in metres from the tile's corner
export function flood({ n, top, what }, lakes, sea, open) {
  const seen = Uint8Array.from(what), level = new Float32Array(n * n).fill(NaN);
  const fill = (p, z) => {
    const rows = new Map(); for (let a = 0, b = p.length - 2; a < p.length; b = a, a += 2) { const y0 = Math.min(p[a + 1], p[b + 1]) / CELL - .5, y1 = Math.max(p[a + 1], p[b + 1]) / CELL - .5; for (let v = Math.max(0, Math.ceil(y0)); v < n && v < y1; v++) { const x = ((p[b] - p[a]) * ((v + .5) * CELL - p[a + 1]) / (p[b + 1] - p[a + 1]) + p[a]) / CELL - .5, l = rows.get(v); l ? l.push(x) : rows.set(v, [x]); } }
    for (const [v, xs] of rows) { xs.sort((a, b) => a - b); for (let q = 0; q + 1 < xs.length; q += 2) for (let u = Math.max(0, Math.ceil(xs[q])); u < n && u <= xs[q + 1]; u++) { const s = v * n + u; if (what[s] === NONE || top[s] < z) { seen[s] = WATER; level[s] = z; } } }
  };
  for (const p of open) fill(p, sea); for (const l of lakes) fill(l.p, l.z); return { seen, level };
}

// Whether the land ends at a bank of earth there: src/world/banks.js draws its slope down into the water, which no tile knows of. lakes: as in city.json
const BANK = 1.2;      // m: how far from the line of a bank its lawn may end
export function sloped(lakes) {
  const near = new Map(), key = (x, y) => Math.floor(x / 4) * 65536 + Math.floor(y / 4); for (const { q } of banksOf({ lakes })) for (let i = 1; i < q.length; i++) { const l = [...q[i - 1].slice(0, 2), ...q[i].slice(0, 2)]; for (let x = Math.min(l[0], l[2]) - 4; x < Math.max(l[0], l[2]) + 8; x += 4) for (let y = Math.min(l[1], l[3]) - 4; y < Math.max(l[1], l[3]) + 8; y += 4) { const k = key(x, y); near.has(k) ? near.get(k).push(l) : near.set(k, [l]); } }
  return (x, y) => (near.get(key(x, y)) || []).some(([a, b, c, d]) => { const u = c - a, v = d - b, t = Math.max(0, Math.min(1, ((x - a) * u + (y - b) * v) / (u * u + v * v || 1))); return Math.hypot(a + u * t - x, b + v * t - y) < BANK; });
}

async function look({ city, part, of, only }) {
  const base = new URL(`../public/data/${city}/`, import.meta.url), raw = (n) => { const b = gunzipSync(readFileSync(new URL(n, base))); return parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); }, man = JSON.parse(readFileSync(new URL('city.json', base))), bank = sloped(man.lakes || []), terr = raw('terrain.bin'), T = landOf(terr, man, base), found = [], closed = [];
  for (const name of man.models) { const s = new Walled(T); try { (await import(`../cities/${city}/models/${name}.js`)).build(s); } catch { continue; } if (s.tiles.length) T.addLand(s.tiles); closed.push(...hulls(s, (x, y) => T.level(x, y))); }      // one that fails vanishes from the game too: check-landmarks names it
  let got = null; globalThis.postMessage = (o) => { if (o.ground || o.error) got = o; }; globalThis.fetch = async (u) => new Response(readFileSync(new URL(u))); await import('../src/city/tile.worker.js'); await globalThis.onmessage({ data: { init: { terrain: terr, extent: man.extent, sea: man.seaLevel } } });
  for (const [k, [i, j]] of man.tiles.entries()) {
    const id = `${i}_${j}`; if (k % of !== part || (only && !only.includes(id))) continue; await globalThis.onmessage({ data: { id, url: new URL(`tiles/${id}.bin`, base).href } }); const d = got; if (d.error) throw new Error(d.error);
    const pic = above(d.ground), { n, top, what, dx, dy } = pic, W = n * CELL, here = (p) => p.map((v, q) => v - (q % 2 ? d.y : d.x)), inside = (p) => { let a = 1e9, b = -1e9, c = 1e9, e = -1e9; for (let q = 0; q < p.length; q += 2) { a = Math.min(a, p[q]); b = Math.max(b, p[q]); c = Math.min(c, p[q + 1]); e = Math.max(e, p[q + 1]); } return b > 0 && a < W && e > 0 && c < W; };
    const { seen, level } = flood(pic, man.lakes.map((l) => ({ z: l.z, p: here(l.p) })).filter((l) => inside(l.p)), man.seaLevel, man.water.map(here).filter(inside));
    const looks = new Uint8Array(n * n), kind = new Uint8Array(n * n), size = new Float32Array(n * n); for (let s = 0; s < n * n; s++) looks[s] = seen[s] === NONE ? 0 : look_[seen[s]]; const plain = around(looks, n), housed = indoors([...outlines(raw(`tiles/${id}.bin`), (x, y) => T.level(d.x + x, d.y + y)), ...closed.map((l) => [l.map(([x, y]) => [x - d.x, y - d.y])]).filter(([l]) => l.some(([x, y]) => x > 0 && y > 0 && x < n * CELL && y < n * CELL))], n, CELL);
    for (let v = 3; v < n - 3; v++) for (let u = 3; u < n - 3; u++) {
      const s = v * n + u, m = what[s]; if (housed[s]) continue; if (looks[s] && plain[s] && plain[s] !== looks[s] && !WILD.has(looks[s]) && !WILD.has(plain[s])) { kind[s] = 1; continue; } if (seen[s] === WATER || m === NONE) continue;
      if (SOFT.has(m)) { let z = NaN, low = 0; for (const q of [s + 1, s - 1, s + n, s - n]) { if (seen[q] === WATER && !(level[q] < z)) z = level[q]; } if (z === z) { low = top[s] - z; if (low > LIMIT.cliff && low < 6 && !bank(d.x + (u + .5) * CELL, d.y + (v + .5) * CELL)) { kind[s] = 2; size[s] = low; continue; } } }
      if (seen[s] !== WATER && !Number.isNaN(level[s]) && SOFT.has(m)) { kind[s] = 3; continue; }
      if (!PAVED.has(m)) continue; let edge = false; for (const q of [s + 3, s - 3, s + 3 * n, s - 3 * n]) if (looks[q] && looks[q] !== looks[s]) { edge = true; if (looks[q] !== 9 && looks[q] !== 8 && looks[q] !== 7 && Math.abs(top[q] - top[s]) < .5) { const h = Math.abs(q - s) < n, f = Math.abs((h ? dx : dy)[q] - (h ? dx : dy)[s]); if (f > LIMIT.crease && f < 3) { kind[s] = 4; size[s] = f; } } }
      if (edge && !kind[s]) { const g = Math.hypot(dx[s], dy[s]); if (g > LIMIT.tilt && g < 3) { kind[s] = 5; size[s] = g; } }
    }
    // land that lies below the water beside it, outside the water's own outline
    for (let v = 3; v < n - 3; v++) for (let u = 3; u < n - 3; u++) { const s = v * n + u; if (housed[s] || seen[s] === WATER || kind[s] === 1 || !SOFT.has(what[s])) continue; for (const q of [s + 1, s - 1, s + n, s - n]) if (seen[q] === WATER && level[q] - top[s] > LIMIT.drowned) { kind[s] = 3; size[s] = level[q] - top[s]; } }
    const land = (x, y) => { const u = Math.floor((x - d.x) / CELL), v = Math.floor((y - d.y) / CELL); return u < 0 || v < 0 || u >= n || v >= n || (seen[v * n + u] !== WATER && seen[v * n + u] !== NONE); };
    for (const { p } of man.lakes) for (const c of corners(p)) if (c.x >= d.x && c.x < d.x + W && c.y >= d.y && c.y < d.y + W && ashore(p, c.i, land)) found.push({ kind: 'corner', x: c.x, y: c.y, sight: +(Math.min(c.long, 6) * c.turn / 90).toFixed(2), long: +c.long.toFixed(1), high: 0, names: `${c.turn.toFixed(0)} degrees, water` });
    const done = new Uint8Array(n * n), next = [];
    for (let s = 0; s < n * n; s++) {
      if (!kind[s] || done[s]) continue; const K = kind[s], beside = {}, tall = []; let c = 0, sx = 0, sy = 0, made = 0, u0 = n, u1 = 0, v0 = n, v1 = 0; next.push(s); done[s] = 1;
      while (next.length) {
        const q = next.pop(), u = q % n, v = q / n | 0; c++; sx += u; sy += v; tall.push(size[q]); u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); if (c % 4 === 1 && T.land?.at(d.x + (u + .5) * CELL, d.y + (v + .5) * CELL) != null) made++;
        for (let b = Math.max(0, v - 1); b <= Math.min(n - 1, v + 1); b++) for (let a = Math.max(0, u - 1); a <= Math.min(n - 1, u + 1); a++) { const r = b * n + a; if (kind[r] === K && !done[r]) { done[r] = 1; next.push(r); } const m = looks[r]; if (m) beside[m] = (beside[m] || 0) + 1; }
      }
      if (made > c / 8) continue; const m2 = c * CELL * CELL, long = Math.hypot(u1 - u0 + 1, v1 - v0 + 1) * CELL; if (K === 1 ? m2 < LIMIT.ragged : long < LIMIT.long) continue; tall.sort((a, b) => a - b); const high = tall[tall.length >> 1];      // a hand-made place brings its own ground
      const names = Object.entries(beside).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([m]) => LOOKS[m]).join(' and ');
      // how much of it somebody sees, in square metres of something wrong: scraps as large as they are, the others by length and height
      const sight = K === 1 ? Math.min(m2, 12) : K === 2 || K === 3 ? Math.min(long, c * CELL) * (K === 2 ? high : 1) : m2 * high;
      found.push({ kind: ['ragged', 'cliff', 'drowned', 'crease', 'tilt'][K - 1], x: +(d.x + (sx / c + .5) * CELL).toFixed(1), y: +(d.y + (sy / c + .5) * CELL).toFixed(1), sight: +sight.toFixed(2), long: +long.toFixed(1), high: +high.toFixed(2), names });
    }
  }
  return found;
}

// ponds drawn with a ruler: every sharp corner between two straight sides. A basin somebody built has right angles, and may
export function corners(p) {
  const n = p.length / 2, out = []; let right = 0;
  for (let i = 0; i < n; i++) {
    const [a, b, c] = [(i + n - 1) % n, i, (i + 1) % n], ux = p[b * 2] - p[a * 2], uy = p[b * 2 + 1] - p[a * 2 + 1], vx = p[c * 2] - p[b * 2], vy = p[c * 2 + 1] - p[b * 2 + 1], l = Math.hypot(ux, uy), m = Math.hypot(vx, vy), turn = Math.abs(Math.atan2(ux * vy - uy * vx, ux * vx + uy * vy)) * 180 / Math.PI;
    if (turn < LIMIT.corner || Math.min(l, m) < LIMIT.side) continue; if (Math.abs(turn - 90) < 8) right++; out.push({ i: b, x: p[b * 2], y: p[b * 2 + 1], turn, long: Math.min(l, m) });
  }
  return right > out.length * .6 ? [] : out;
}
// Whether the shore itself bends at corner i: land lies outside of both sides. The map cuts a river into pieces, and a corner of the line where two of them meet lies in the water, where nobody sees it.
// land(x, y): whether ground is drawn there. It may begin as much as 2 m from the line, behind a bank of earth
export function ashore(p, i, land) {
  const n = p.length / 2, x = p[i * 2], y = p[i * 2 + 1]; let area = 0; for (let a = n - 1, b = 0; b < n; a = b++) area += p[a * 2] * p[b * 2 + 1] - p[b * 2] * p[a * 2 + 1];
  return [(i + n - 1) % n, (i + 1) % n].every((k, next) => { const u = p[k * 2] - x, v = p[k * 2 + 1] - y, l = Math.hypot(u, v), out = (area > 0) === (next === 1) ? 1 : -1; return [.75, 1.25, 2].some((d) => land(x + (u * 1.25 + out * v * d) / l, y + (v * 1.25 - out * u * d) / l)); });
}

// finds that lie close together are one place to somebody who stands there; worst first
export function places(found, reach = LIMIT.place) {
  const at = new Map(), key = (x, y) => `${Math.floor(x / reach)},${Math.floor(y / reach)}`; for (const f of found) { const k = key(f.x, f.y); (at.get(k) ?? at.set(k, []).get(k)).push(f); }
  const out = [], used = new Set(); for (const f of [...found].sort((a, b) => b.sight - a.sight)) {
    if (used.has(f)) continue; const all = []; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const g of at.get(key(f.x + i * reach, f.y + j * reach)) ?? []) if (!used.has(g) && Math.hypot(g.x - f.x, g.y - f.y) <= reach) { used.add(g); all.push(g); }
    out.push({ x: f.x, y: f.y, sight: +all.reduce((s, g) => s + g.sight, 0).toFixed(1), finds: all.sort((a, b) => b.sight - a.sight) });
  }
  return out.sort((a, b) => b.sight - a.sight);
}

// -> { found }: every find in the whole city
export async function checkMeetings(city = 'vancouver', of = Math.min(4, cpus().length), only = process.env.TILES?.split(',')) {
  const parts = await Promise.all(Array.from({ length: of }, (_, part) => new Promise((ok, no) => { const w = new Worker(new URL(import.meta.url), { workerData: { meetings: true, city, part, of, only } }); w.once('message', ok); w.once('error', no); })));
  return { found: parts.flat().sort((a, b) => b.sight - a.sight) };
}

if (!isMainThread && workerData?.meetings) parentPort.postMessage(await look(workerData));
else if (isMainThread && import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  let { found } = await checkMeetings(process.argv[2]); if (process.env.JSON) writeFileSync(process.env.JSON, JSON.stringify(found));
  const near = process.env.NEAR?.split(',').map(Number); if (near) found = found.filter((f) => Math.hypot(f.x - near[0], f.y - near[1]) < near[2]); if (process.env.KIND) found = found.filter((f) => f.kind === process.env.KIND);
  const by = {}; for (const f of found) { const k = by[f.kind] ??= [0, 0]; k[0]++; k[1] += f.sight; } for (const [k, [c, s]] of Object.entries(by)) console.log(`${k}: ${c}, together ${s.toFixed(0)}`);
  const l = places(found); console.log(`places: ${l.length}, of them ${l.filter((p) => p.sight > 10).length} above 10`); for (const p of l.slice(0, +process.env.SHOW || 20)) console.log(`   ${p.x}, ${p.y}: ${p.sight}  ${p.finds.slice(0, 3).map((f) => `${f.kind} ${f.names} ${f.long} m${f.high ? `, ${f.high.toFixed(2)}` : ''}`).join('; ')}${p.finds.length > 3 ? ` and ${p.finds.length - 3} more` : ''}`);
}
