// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// A robot cyclist that goes everywhere by itself, with the real physics: down every street, path, crossing, ramp and dock in the
// network, and from there off the path in all directions, across plazas and lawns, until something stops it.
// It pedals, steers and backs up like a player, so what it can't get out of, a player can't either. It logs:
//   trapped   it can't get away in any direction, not even by backing up
//   blocked   a street or path that can't be followed, also not by going around what is in the way
//   water     a street or path that ends in the water
//   through   it falls through the ground, or land that lies below the sea
//   drop      the ground falls away along a street or path
//   step      a jolt: the ground jumps by more than a kerb
// and, for information only: detour (furniture or a car in the way, with room to pass) and ledge (an open drop off the path).
// usage: node tools/check-roam.mjs [city]        SHOW=30 lists more, KIND=blocked only one kind, NEAR=x,y,r only there, JSON=file writes everything
import { existsSync, readFileSync, writeFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib'; import { pathToFileURL } from 'node:url'; import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { runsOf, stops } from '../src/world/seawall.js'; import { held, stops as pondStops } from '../src/world/ponds.js'; import { sidesOf } from '../src/world/rough.js'; import { afloat, lakesOf, read } from '../src/world/trails.js'; import { lay, stand } from '../src/world/trailside.js'; import { whole } from '../src/core/bits.js'; import { Gardens } from '../src/world/gardens.js'; import { place } from '../src/world/parks.js'; import { Porches } from '../src/world/porches.js'; import { Beach, beaches } from '../src/world/beach.js'; import { parse } from '../src/city/format.js'; import { landOf } from './rock.mjs'; import { Network } from '../src/life/network.js'; import { Rider } from '../src/play/rider.js'; import { within } from '../src/play/resume.js'; import { Solid } from '../src/world/solid.js'; import { Site } from '../src/world/site.js'; import { KINDS } from '../src/world/props.js';

const DT = 1 / 60, CELL = 16, INFO = new Set(['detour', 'ledge']);
export const WAYS = ['trapped', 'through', 'blocked', 'water', 'drop', 'step', 'detour', 'ledge'];
export const LIMIT = { step: .18, drop: .6, ledge: 1.5, free: 3 };        // m between two moments; m along a way; m off it; m that count as having got away
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), clamp = (v, a, b) => Math.min(b, Math.max(a, v)), copy = (r) => Object.assign(Object.create(Robot.prototype), r, { trunks: r.trunks?.map((q) => q.slice()) });      // each ride refreshes its own list in place

// Nothing around the robot moves, so what it could touch is only gathered anew after every half metre.
class Robot extends Rider { gather() { if (this.boxes && Math.hypot(this.x - this.gx, this.y - this.gy) < .5) return; super.gather(); this.boxes = this.boxes.filter((b) => Math.hypot(b.x - this.x, b.y - this.y) < 6); } }

// The walls near a point, remembered by 4 m square and only the ones that reach within 2 m of it: the same answers, much faster.
class Walls extends Solid {
  addWalls(a, id, kind) {
    this.close = new Map(); for (let n = kind === 2 || kind === 4 ? 6 : 5, i = 0; i < a.length; i += n) if (!(Math.hypot(a[i + 2] - a[i], a[i + 3] - a[i + 1]) < 500)) throw new Error(`${id}: a wall of kind ${kind} runs from ${a[i]}, ${a[i + 1]} to ${a[i + 2]}, ${a[i + 3]}`);
    return super.addWalls(a, id, kind);
  }
  wallsNear(x, y) {
    const i = Math.floor(x / 4), j = Math.floor(y / 4), k = i * 100000 + j; let l = this.close.get(k); if (l) return l; l = []; const cx = i * 4 + 2, cy = j * 4 + 2;
    for (const w of super.wallsNear(cx, cy, true)) { const dx = w.bx - w.ax, dy = w.by - w.ay, t = clamp(((cx - w.ax) * dx + (cy - w.ay) * dy) / (dx * dx + dy * dy || 1), 0, 1); if (Math.hypot(cx - w.ax - dx * t, cy - w.ay - dy * t) < 4.9) l.push(w); } this.close.set(k, l); return l;
  }
}

// The city as the physics sees it, with every landmark. Tiles are built when the robot gets near them.
// What the game builds round the rider while they ride, and what stops them too: garden fences and hedges, porches, things in parks, the low walls behind a beach
// It gives back what has to be done when tiles have come: the slabs of a front walk lie on the lawn as it is drawn, which only its tile knows
async function extras(city, base, raw, man, T, W) {
  let laid = () => {};
  const there = (n) => existsSync(new URL(n, base)), none = { add: () => null };
  if (there('gardens.bin')) { const g = Object.assign(Object.create(Gardens.prototype), { city: W, terrain: T, man, tiles: [], laid: new Set() }); g.take(raw('gardens.bin')); if (there('yards.bin')) g.take(raw('yards.bin'), 'y'); for (const t of g.tiles) g.make(t); laid = walks(g, T, W, man); }
  const dirty = new URL(`../cities/${city}/rough-walls.json`, import.meta.url); if (existsSync(dirty)) W.addWalls(Float32Array.from(sidesOf(JSON.parse(readFileSync(dirty)).things, (x, y) => T.ground(x, y))), 'rough', 0);
  if (there('parks.json')) for (const [i, o] of JSON.parse(readFileSync(new URL('parks.json', base))).fields.entries()) W.addWalls(Float32Array.from(place(o, (x, y) => T.ground(x, y) + .15).solid), `p${i}`, 0);
  if (there('porches.bin')) { const p = new Porches({ facades: none, addWalls: (...a) => W.addWalls(...a) }, T, raw('porches.bin')); for (const c of p.cells.values()) p.fill(c, 1); }
  if (there('trails.bin')) stand(whole(lay(read(raw('trails.bin')), { terrain: T, water: afloat(lakesOf(man)) })), { terrain: T, city: W });      // bridges, lookouts, stumps and signs along the trails
  const sand = new URL(`../cities/${city}/beaches.json`, import.meta.url);
  if (there('beaches.bin') && existsSync(sand)) Beach.prototype.walls.call({ city: W, t: T }, beaches(raw('beaches.bin')).wall || [], JSON.parse(readFileSync(sand)).walls?.[0] || {});
  return laid;
}

// The slabs of all gardens under the feet, as Gardens does it for those around a player. Here every garden is there, so they are looked up by tile
export function walks(g, T, W, man) {
  const S = man.tile, [X0, Y0] = man.grid, at = new Map(), slim = (t) => { t.made.lines = t.made.lines.filter((o) => o.k === 6); t.made.things = t.made.poles = []; };
  for (const t of g.tiles) { slim(t); const [a, b, c, d] = t.box.map((v, k) => Math.floor((v + (k > 1 ? 3 : -3) - (k & 1 ? Y0 : X0)) / S)); for (let i = a; i <= c; i++) for (let j = b; j <= d; j++) { const k = i * 100000 + j; if (!at.has(k)) at.set(k, { laid: [] }); at.get(k).laid.push(t); } }
  T.paving = (x, y, z) => { const l = at.get(Math.floor((x - X0) / S) * 100000 + Math.floor((y - Y0) / S)); return l ? g.top.call(l, x, y, z) : null; };
  return () => { W.floors = W.tiles.size; g.settle(); for (const t of g.tiles) if (t.stale) { g.make(t); slim(t); } };
}

export async function world(city, look = null) {
  const base = new URL(`../public/data/${city}/`, import.meta.url), raw = (n) => { const b = gunzipSync(readFileSync(new URL(n, base))); return parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); }, man = JSON.parse(readFileSync(new URL('city.json', base))), terr = raw('terrain.bin'), T = landOf(terr, man, base), W = new Walls(man), S = man.tile, [X0, Y0] = man.grid;
  let got = null; globalThis.postMessage = (o) => { got = o; }; globalThis.fetch = async (u) => new Response(readFileSync(new URL(u))); await import('../src/city/tile.worker.js'); await globalThis.onmessage({ data: { init: { terrain: terr, extent: man.extent, sea: man.seaLevel } } });
  T.step = (x, y) => W.step(x, y); T.pier = (x, y) => W.pier(x, y); T.shore = (x, y) => W.shore(x, y);
  for (const name of man.models) { const s = new Site(T); W.addPanels(s.exterior((await import(`../cities/${city}/models/${name}.js`)).build)); W.addWalls(new Float32Array(s.walls), 'model', 0); W.addWalls(new Float32Array(s.rails), 'model', 2); W.addRoofs(new Float32Array(s.roofs), 'model'); if (s.tiles.length) T.addLand(s.tiles); for (const f of s.floors) T.addFloor(f); }
  if (existsSync(new URL('seawall.bin', base))) W.addWalls(stops(runsOf(raw('seawall.bin')).walls), 'seawall', 2);      // the game loads these a moment after the start
  W.addWalls(pondStops(held(man), (x, y) => T.ground(x, y)), 'ponds', 2);
  const laid = await extras(city, base, raw, man, T, W);
  const have = new Set(man.tiles.map(([i, j]) => `${i}_${j}`)), done = new Set(), cells = new Map(), put = (list, a, stride = 5, scales) => { for (let i = 0; i < a.length; i += stride) { const k = `${Math.floor(a[i] / CELL)},${Math.floor(a[i + 1] / CELL)}`; let c = cells.get(k); if (!c) cells.set(k, c = { objs: [], cars: [], trees: [], scales: [] }); for (let q = 0; q < stride; q++) c[list].push(a[i + q]); if (list === 'objs') c.scales.push(scales?.[i / 5] ?? 1); } };
  W.near = (x, y, r) => { const out = [], i = Math.floor((x - r) / CELL), j = Math.floor((y - r) / CELL); for (let b = j; b * CELL <= y + r; b++) for (let a = i; a * CELL <= x + r; a++) { const c = cells.get(`${a},${b}`); if (c) out.push(c); } return out; };
  const need = async (x0, y0, x1, y1) => {
    const n = W.tiles.size;
    for (let j = Math.floor((y0 - Y0) / S); j <= (y1 - Y0) / S; j++) for (let i = Math.floor((x0 - X0) / S); i <= (x1 - X0) / S; i++) {
      const id = `${i}_${j}`; if (!have.has(id) || done.has(id)) continue; done.add(id); await globalThis.onmessage({ data: { id, url: new URL(`tiles/${id}.bin`, base).href } }); const d = got; if (d.error) throw new Error(d.error);
      W.settle(d, T.land);
      W.tiles.set(id, { road: d.road, rough: d.rough, soft: d.soft, rise: d.rise, pier: d.pier, fore: d.fore }); look?.(id, d); W.addWalls(d.walls, id, 0); W.addWalls(d.rails, id, 2); W.addWalls(d.raised, id, 4); W.addRoofs(d.roofs, id); put('objs', d.objs, 5, d.scales); put('cars', d.cars); put('trees', d.trees, 6);
    }
    if (W.tiles.size > n) laid();
  };
  const wet = (x, y) => { let c = false; for (const p of [...man.water, ...(man.lakes || []).map((l) => l.p)]) { for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if ((p[i + 1] > y) !== (p[j + 1] > y) && x < (p[j] - p[i]) * (y - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) c = !c; } return c; };
  return { man, T, W, need, wet, terr, net: new Network(raw('network.bin')) };
}

// a rock face, not a jolt: the ground goes on falling just as steeply for a metre and a half
const sheer = (T, r) => [0, 1, 2, 3, 4, 5, 6, 7].some((k) => {
  const c = Math.cos(k * Math.PI / 8) * .3, s = Math.sin(k * Math.PI / 8) * .3, h = [-3, -2, -1, 0, 1, 2, 3].map((t) => T.surface(r.x + c * t, r.y + s * t, r.z)), d = h.slice(1).map((z, i) => z - h[i]);
  return Math.max(d.filter((v) => v > .25).length, d.filter((v) => v < -.25).length) >= 5;
});

// what the robot is touching, in words
function touching(W, r) {
  let best = null, d = .8; const c = Math.cos(r.a), s = Math.sin(r.a);
  for (const b of r.boxes || []) for (const o of [.62, -.3]) { const x = r.x + c * o - b.x, y = r.y + s * o - b.y, p = Math.cos(b.a), q = Math.sin(b.a), e = Math.hypot(Math.max(0, Math.abs(p * x + q * y) - b.l), Math.max(0, Math.abs(p * y - q * x) - b.w)); if (e < d && Math.abs(b.z - r.z) < 2) { d = e; best = b.car ? 'parked car' : 'thing'; for (const t of W.near(b.x, b.y, 1)) for (let i = 0; i < t.objs.length; i += 5) if (t.objs[i] === b.x && t.objs[i + 1] === b.y) best = KINDS[t.objs[i + 4]]?.[0] || best; } }
  for (const w of W.wallsNear(r.x, r.y)) { if (w.top < r.z + .35 || w.bot > r.z + 1.6) continue; const dx = w.bx - w.ax, dy = w.by - w.ay, L = dx * dx + dy * dy || 1; for (const o of [.62, -.3]) { const x = r.x + c * o, y = r.y + s * o, t = clamp(((x - w.ax) * dx + (y - w.ay) * dy) / L, 0, 1), e = Math.hypot(x - w.ax - dx * t, y - w.ay - dy * t); if (e < d) { d = e; best = `${w.id === 'model' ? 'a landmark\'s ' : 'a '}${w.kind === 2 ? 'railing' : 'wall'}`; } } }
  return best || (r.pitch > .2 ? `a slope of ${Math.round(Math.tan(r.pitch) * 100)}%` : 'nothing solid');
}

async function ride({ city, part, of }) {
  const { man, T, W, need, wet, net } = await world(city), S = man.tile, [x0, y0, x1, y1] = man.extent, found = [], q = {}, only = process.env.NEAR?.split(',').map(Number); let metres = 0, off = 0, rides = 0, seconds = 0;
  const say = (kind, r, size, what) => found.push({ kind, x: +r.x.toFixed(1), y: +r.y.toFixed(1), z: +r.z.toFixed(1), size: +size.toFixed(2), what }), inside = (x, y, m = 20) => x > x0 + m && x < x1 - m && y > y0 + m && y < y1 - m;
  // One moment of riding towards a heading. Writes down jolts, falls and drops. Returns false when the ride is over.
  const go = (r, to, fast, way, log = true) => {
    const da = wrap(to - r.a), v0 = Math.abs(da) > .35 ? 2.2 : fast, base = r.base, air = r.air, from = r.z; seconds += DT;
    r.update(DT, { go: r.v > v0 + .5 ? -.4 : r.v > v0 ? 0 : .8, turn: clamp(-da * 2.5, -1, 1), sharp: 0 }); if (!log) return !r.lost;
    if (r.lost) { const sea = r.lost.wet && wet(r.x, r.y); if (!r.lost.wet) say('through', r, 1, 'falls through the ground, and the game puts you back'); else if (!sea) say('through', r, 1, 'land that lies below the sea'); else if (way) say('water', r, 1, `${way} ends in the water`); return false; }
    if (!air && r.air) r.top0 = from; if (air && !r.air && r.top0 !== undefined) { const h = r.top0 - r.z; if (h > (way ? LIMIT.drop : LIMIT.ledge)) say(way ? 'drop' : 'ledge', r, h, way ? `${way} drops` : 'open edge'); r.top0 = undefined; }
    if (!air && !r.air && !r.on && !r.was && Math.abs(r.base - base) > LIMIT.step) { const cliff = sheer(T, r); say(cliff ? 'ledge' : 'step', r, Math.abs(r.base - base), cliff ? 'slides down a cliff' : 'the ground jumps'); } r.was = r.on; return true;
  };
  // Can it get out of here? Backs up while turning, then pedals away, in every direction.
  const away = (r) => { let far = 0; for (let k = 0; k < 16 && far < LIMIT.free; k++) for (const back of [0, .8]) { const t = copy(r), a = r.a + k * Math.PI / 8 * (k % 2 ? 1 : -1); let ok = true; for (let i = 0; i < back * 60 && ok; i++) { t.update(DT, { go: -1, turn: k % 2 ? 1 : -1, sharp: 0 }); ok = !t.lost; } for (let i = 0; i < 240 && ok && far < LIMIT.free; i++) { ok = go(t, a, 4, null, false); far = Math.max(far, Math.hypot(t.x - r.x, t.y - r.y)); } if (!ok) far = LIMIT.free; } return far; };
  // follow a line from end to end; `seeds` collects places to wander off from
  const follow = (line, side, fast, way, high, seeds) => {
    const out = found.length, at = (s, o = 0) => { line.at(clamp(s, 0, line.L), side + o, q); return q; }, r = new Robot(W, T); r.limit = 45; at(0); r.place(q.x, q.y, null, high ? T.deck(q.x, q.y) : undefined); r.a = q.a; r.good = [r.x, r.y, r.a, r.z]; let s = 0, idle = 0, next = 8;
    while (s < line.L - .5) {
      at(s + 2.5); if (!inside(q.x, q.y)) break; const d = Math.hypot(q.x - r.x, q.y - r.y); if (d < 2.6 && s + 2.5 < line.L) { s += .25; idle = 0; continue; } if (s + 2.5 >= line.L && d < 1.6) break; idle += DT;
      if (!go(r, Math.atan2(q.y - r.y, q.x - r.x), fast, way)) { const z = r.good?.[3]; s += 8; if (s >= line.L) break; at(s); r.place(q.x, q.y, null, z); r.a = q.a; r.lost = null; idle = 0; continue; }
      if (s > next) { next += 20; seeds?.push(copy(r)); }
      if (idle < 3 + d / fast) continue;
      // stuck: like a player, back up a little and go around it
      let past = null; for (const o of [0, 1.2, -1.2, 2.4, -2.4, 4, -4]) { const t = copy(r); let ok = true; for (let i = 0; i < 45 && ok; i++) { t.update(DT, { go: -1, turn: Math.sign(o), sharp: 0 }); ok = !t.lost; } for (let i = 0; i < 480 && ok && !past; i++) { at(s + 5, i < 200 ? o : 0); if (Math.hypot(q.x - t.x, q.y - t.y) < 1.5 && Math.abs(t.z - r.z) < 3) past = t; else ok = go(t, Math.atan2(q.y - t.y, q.x - t.x), 3, null, false); } if (past) break; }
      at(s + 4); const by = touching(W, r); say(past || by === 'parked car' ? 'detour' : 'blocked', r, 1, `${way}: ${by}${within(W, q.x, q.y, r.z) ? ', the map leads it into a building' : ''}`); s += 5; idle = 0; if (past) Object.assign(r, past); else if (s < line.L) { at(s); r.place(q.x, q.y, null, r.z); r.a = q.a; r.good = [r.x, r.y, r.a, r.z]; }
    }
    metres += line.L; rides++; return found.splice(out);
  };
  const wander = (r, a, long) => {
    let idle = 0, x = r.x, y = r.y, turns = 0, k = Math.round(r.x * 7 + r.y * 13); const rnd = () => { k = (k * 16807 + 11) % 2147483647; return Math.abs(k) / 2147483647; }; r.top0 = undefined;
    for (let t = 0; t < long; t += DT) {
      if (!inside(r.x, r.y) || !go(r, a, 5, null)) break; if (Math.hypot(r.x - x, r.y - y) > 1.5) { off += 1.5; x = r.x; y = r.y; idle = 0; turns = 0; continue; } if ((idle += DT) < 1.2) continue;
      idle = 0; turns++; a = r.a + (rnd() < .5 ? -1 : 1) * (.8 + rnd() * 2); if (turns > 5) { const far = away(r); if (far < LIMIT.free) say('trapped', r, LIMIT.free - far, touching(W, r)); break; }
    }
  };
  const ways = [...net.edges.filter((e) => e.L > 5).map((e) => ({ line: e.line, side: net.lane(e, Math.max(0, e.lanes - 1)), fast: 11, way: e.deck ? 'bridge' : 'street', deck: e.deck })), ...net.walks.filter((w) => w.line.L > 3).map((w) => ({ line: w.line, side: 0, fast: 6, way: ['sidewalk', 'crossing', 'path'][w.kind] || 'path' })), ...(man.quays || []).map((o) => ({ line: { quay: o.line }, side: 0, fast: 4.5, way: 'seawall' }))];
  for (const w of ways) { if (w.line.quay) w.line = new (net.edges[0].line.constructor)(new Float32Array(w.line.quay.flat())); w.line.at(0, 0, q); w.i = Math.floor((q.x - x0) / S); w.j = Math.floor((q.y - y0) / S); w.x = q.x; w.y = q.y; }
  const order = ways.filter((w) => inside(w.x, w.y) && (!only || Math.hypot(w.x - only[0], w.y - only[1]) < only[2])).sort((a, b) => a.i - b.i || a.j - b.j), total = order.reduce((s, w) => s + w.line.L + 25, 0), been = new Set(); let sum = 0;
  for (const w of order) {
    const mine = Math.min(of - 1, Math.floor(sum / total * of)) === part; sum += w.line.L + 25; if (!mine) continue;
    let a = 1e9, b = 1e9, c = -1e9, d = -1e9; const p = w.line.p; for (let i = 0; i < p.length; i += 2) { a = Math.min(a, p[i]); c = Math.max(c, p[i]); b = Math.min(b, p[i + 1]); d = Math.max(d, p[i + 1]); } await need(a - 90, b - 90, c + 90, d + 90);
    // where a bridge passes overhead, the way may be on it or under it: the level that can be ridden counts
    const up = T.rideable(w.x, w.y) && T.deck(w.x, w.y) !== null && T.deck(w.x, w.y) > T.ground(w.x, w.y) + 1.5; let seeds = [], got = follow(w.line, w.side, w.fast, w.way, w.deck || false, seeds); const real = (l) => l.filter((o) => !INFO.has(o.kind)).length;
    if (up && !w.deck && real(got)) { const s2 = [], g2 = follow(w.line, w.side, w.fast, w.way, true, s2); if (real(g2) < real(got)) { got = g2; seeds = s2; } } found.push(...got);
    if (!w.deck) for (const s of seeds) { const k = `${Math.round(s.x / 20)},${Math.round(s.y / 20)},${Math.round(s.z / 4)}`; if (been.has(k)) continue; been.add(k); wander(copy(s), s.a + (been.size % 2 ? .6 : -.6) * Math.PI, 6); }
  }
  return { found, metres, off, rides, seconds };
}

// neighbouring reports of the same kind count as one place
export function places(found) { const out = []; for (const f of [...found].sort((a, b) => b.size - a.size)) { const p = out.find((o) => o.kind === f.kind && Math.hypot(o.x - f.x, o.y - f.y) < (f.kind === 'water' ? 60 : 8)); if (p) p.n++; else out.push({ ...f, n: 1 }); } return out; }

// how many places of each kind, without the ones that are only for information
export const countRoam = (spots) => Object.fromEntries(WAYS.filter((k) => !INFO.has(k)).map((k) => [k, spots.filter((s) => s.kind === k).length]));
export async function checkRoam(city = 'vancouver', n = 4) {
  const parts = await Promise.all(Array.from({ length: n }, (_, part) => new Promise((ok, no) => new Worker(new URL(import.meta.url), { workerData: { roam: true, city, part, of: n }, resourceLimits: { maxOldGenerationSizeMb: 3000 } }).once('message', ok).once('error', no)))), sum = (k) => parts.reduce((s, p) => s + p[k], 0);
  return { spots: places(parts.flatMap((p) => p.found)), km: sum('metres') / 1000, off: sum('off') / 1000, rides: sum('rides'), hours: sum('seconds') / 3600 };
}

if (!isMainThread && workerData?.roam) ride(workerData).then((r) => { parentPort.postMessage(r); });
else if (isMainThread && import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const { spots, km, off, rides, hours } = await checkRoam(process.argv[2]), bad = spots.filter((s) => !INFO.has(s.kind)).length;
  console.log(`The robot rode ${km.toFixed(0)} km of streets and paths in ${rides} rides and ${off.toFixed(0)} km off them, ${hours.toFixed(0)} hours in the saddle.`, Object.fromEntries(WAYS.map((k) => [k, spots.filter((s) => s.kind === k).length])));
  for (const k of WAYS) if (!process.env.KIND || process.env.KIND === k) for (const s of spots.filter((o) => o.kind === k).slice(0, +process.env.SHOW || (INFO.has(k) ? 4 : 12))) console.log(`${k.padEnd(8)} ${s.x}, ${s.y} (z ${s.z}) x${s.n}  ${s.size} m  ${s.what}`);
  if (process.env.JSON) writeFileSync(process.env.JSON, JSON.stringify(spots)); console.log(bad ? `${bad} places to fix` : 'The robot got everywhere.'); process.exitCode = bad ? 1 : 0;
}
