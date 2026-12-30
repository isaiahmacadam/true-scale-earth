// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Finds parts of a hand-made model that come out through its own outer wall: a ceiling that is longer than its storey, a fin that leaves a
// room at a slant. Follows every edge of every surface from the inside to the outside of a wall. What is meant to stand out, an eave, a slab, a beam,
// crosses the wall at a right angle, and a wing that stands askew reaches far out. So an edge counts when it crosses at a slant and only its tip comes out.
// Only what one can see from outside counts. Small copies of one shape (`instances`, `copies`) are not looked at, and neither are round rods.
// What is left in a model is counted in cities/<city>/poking.json; a model that is not named there may have none.
// usage: node tools/check-poking.mjs [city] [model...]        lists every place: model, east, north, height, metres it stands out, degrees off a right angle, edges
import { existsSync, readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib'; import { pathToFileURL } from 'node:url'; import { availableParallelism } from 'node:os'; import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { parse } from '../src/city/format.js'; import { landOf } from './rock.mjs'; import { Site } from '../src/world/site.js'; import { whole } from '../src/world/later.js';

const IN = .25, OUT = .05, WALL = .4, MOST = 3, CORNERS = 8, SLANT = 12, RIM = .03, CELL = 2, FREE = 12, APART = 1.5, LOW = [.3, 1.5];        // metres: how deep the edge begins inside, how far it comes out, at least and at most, with how many corners, m2 of the smallest wall, degrees off a right angle, distance from the rim of a wall, search grid, how far it is open in front, places closer than this are one, and what lies this low is a step, or a floor that goes on indoors
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], len = (a) => Math.hypot(...a);
const key = (x, y, z) => ((x + 4096) * 8192 + y + 4096) * 512 + z + 64;

// where the line from p along d meets a triangle: how many times d, and how far that is from the rim; null if it misses
function meet(t, p, d) {
  const s = dot(t.n, d); if (Math.abs(s) < 1e-9) return null; const k = dot(t.n, sub(t.p[0], p)) / s, c = [p[0] + d[0] * k, p[1] + d[1] * k, p[2] + d[2] * k]; let rim = Infinity;
  for (let i = 0; i < 3; i++) { const a = t.p[i], e = sub(t.p[(i + 1) % 3], a), r = dot(cross(t.n, e), sub(c, a)) / (len(e) || 1); if (r < 0) return null; rim = Math.min(rim, r); } return { k, c, rim };
}

// every place where a site's shapes come through its own walls: { at, out: metres it stands out }
export function poking(site, ground = () => -99) {
  const tris = [], edges = [], grid = new Map(), mm = (v) => Math.round(v * 500);
  for (const kit of [site.kit, site.glass, site.thin]) for (const g of kit.parts) {
    const a = g.attributes.position, ix = g.index, n = ix ? ix.count : a.count, at = (i) => { const v = ix ? ix.getX(i) : i; return [a.getX(v), -a.getZ(v), a.getY(v)]; }, own = new Map(), to = new Map(), link = (h, k, v) => { const l = to.get(h); if (!l) to.set(h, new Map([[k, v]])); else l.set(k, v); };
    for (let i = 0; i < n; i += 3) {
      const p = [at(i), at(i + 1), at(i + 2)], c = cross(sub(p[1], p[0]), sub(p[2], p[0])), l = len(c); if (l < 1e-6) continue; const t = { p, n: c.map((v) => v / l), area: l / 2 }; tris.push(t); if (g.userData.thick) continue;
      for (let j = 0; j < 3; j++) { const [u, v] = [p[j], p[(j + 1) % 3]], [h, k] = [u, v].map((q) => q.map(mm).join()), id = h < k ? `${h};${k}` : `${k};${h}`, e = own.get(id); link(h, k, v); link(k, h, u); if (e) { e.n++; if (Math.abs(dot(e.t.n, t.n)) < .999) e.flat = false; } else own.set(id, { a: u, b: v, ends: [h, k], to, t, n: 1, flat: true }); }
    }
    for (const e of own.values()) if ((e.n === 1 || !e.flat) && len(sub(e.a, e.b)) > IN + OUT) edges.push(e);      // not the line between two halves of one flat face
  }
  tris.forEach((t) => { const [lo, hi] = [Math.min, Math.max].map((f) => [0, 1, 2].map((k) => Math.floor(f(t.p[0][k], t.p[1][k], t.p[2][k]) / CELL))); for (let x = lo[0]; x <= hi[0]; x++) for (let y = lo[1]; y <= hi[1]; y++) for (let z = lo[2]; z <= hi[2]; z++) { const c = [(x + .5) * CELL, (y + .5) * CELL, (z + .5) * CELL]; if (Math.abs(dot(t.n, sub(c, t.p[0]))) > CELL * .87) continue; const k = key(x, y, z), l = grid.get(k); if (l) l.push(t); else grid.set(k, [t]); } });
  // the triangles near a line, every one once
  let turn = 0; function* along(p, d) { turn++; const m = Math.ceil(len(d) / CELL * 4) || 1; let was; for (let i = 0; i <= m; i++) { const k = key(...p.map((v, j) => Math.floor((v + d[j] * i / m) / CELL))); if (k === was) continue; was = k; for (const t of grid.get(k) || []) if (t.seen !== turn) { t.seen = turn; yield t; } } }
  const open = (p, n) => { const d = n.map((v) => v * FREE); for (const t of along(p.map((v, k) => v + n[k] * .01), d)) { const m = meet(t, p, d); if (m && m.k > .0015 && m.k < 1) return false; } return true; };
  // the ways out of a wall straight and at an angle, so that a neighbour in front of it doesn't hide what everybody sees
  const seen = (p, n) => [0, .7, -.7].some((a) => open(p, [n[0] * Math.cos(a) - n[1] * Math.sin(a), n[0] * Math.sin(a) + n[1] * Math.cos(a), n[2]]));
  // a screen or a parapet has the open sky on both sides: what crosses it doesn't come out of a room
  const roofed = (p, n) => { const q = p.map((v, k) => v - n[k] * .15), hit = (d) => { for (const t of along(q, d)) { const m = meet(t, q, d); if (m && m.k > 0 && m.k < 1) return true; } return false; }; return hit([.01, .01, 200]) && hit(n.map((v) => v * -60)); };
  // the tip goes back in after a few corners; a balcony, a canopy or a whole wing goes on outside
  const tip = (e, end, c, n) => { const was = new Set([e.ends[end]]), next = [...was]; while (next.length) for (const [k, p] of e.to.get(next.pop())) { const out = dot(sub(p, c), n); if (was.has(k) || out < OUT / 2) continue; if (out > MOST || was.size >= CORNERS) return false; was.add(k); next.push(k); } return true; };
  const spots = [];
  for (const e of edges) {
    if (Math.max(e.a[2], e.b[2]) < ground(...e.a) + LOW[+(e.n === 1 && e.t.n[2] > .9)]) continue; const d = sub(e.b, e.a), l = len(d), found = []; for (const t of along(e.a, d)) {
      if (t.area < WALL || Math.abs(t.n[2]) > .3) continue; const m = meet(t, e.a, d); if (!m || m.k <= 0 || m.k >= 1 || m.rim < RIM) continue; const s = dot(d, t.n), out = Math.abs(s) * (s > 0 ? 1 - m.k : m.k), deep = Math.abs(s) - out; if (out < OUT || out > MOST || out > deep || deep < IN) continue;
      found.push([out, t, m, s]);
    }
    for (const [out, t, m, s] of found) {
      const level = Math.hypot(d[0], d[1]), flat = Math.hypot(t.n[0], t.n[1]), slant = level < l * .1 ? 0 : Math.acos(Math.min(1, Math.abs(d[0] * t.n[0] + d[1] * t.n[1]) / level / flat)) * 180 / Math.PI; if (slant < SLANT) continue;
      if (!tip(e, s > 0 ? 1 : 0, m.c, t.n)) continue;
      const near = (s > 0 ? e.b : e.a).map((v, k) => v + (m.c[k] - v) * Math.min(.9, .02 / l / Math.abs(s > 0 ? 1 - m.k : m.k))); if (!seen(near, t.n) || !seen(m.c, t.n) || !roofed(m.c, t.n)) continue;
      const o = spots.find((q) => len(sub(q.at, m.c)) < APART); if (o) { o.n++; if (out > o.out) Object.assign(o, { at: m.c, out }); } else spots.push({ at: m.c, out, slant, n: 1 }); break;
    }
  }
  return spots;
}

const open = (city) => { const root = new URL('../', import.meta.url), data = new URL(`public/data/${city}/`, root), man = JSON.parse(readFileSync(new URL('city.json', data))), b = gunzipSync(readFileSync(new URL('terrain.bin', data))); return { root, man, T: landOf(parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)), man, data) }; };
export async function checkPoking(city = 'vancouver', only = []) {
  const { root, man } = open(city), file = new URL(`cities/${city}/poking.json`, root), may = existsSync(file) ? JSON.parse(readFileSync(file)).models : {}, todo = (man.models || []).filter((n) => !only.length || only.includes(n)), out = [];
  await Promise.all(Array.from({ length: Math.min(4, todo.length, availableParallelism()) }, () => new Promise((done, fail) => { const w = new Worker(new URL(import.meta.url), { workerData: { poking: city } }), next = () => { const m = todo.shift(); if (m) w.postMessage(m); else w.terminate().then(done); }; w.on('error', fail); w.on('message', (m) => { if (m.name) out.push({ ...m, may: may[m.name]?.places || 0 }); next(); }); })));
  return out.sort((a, b) => a.name < b.name ? -1 : 1);
}
export const sayPoking = (r) => `${r.name}: ${r.spots.length} places, ${r.may} may; ${[...r.spots].sort((a, b) => b.out - a.out).slice(0, 6).map((o) => `${(o.out * 100).toFixed(0)} cm at ${o.at.map((v) => v.toFixed(1)).join(', ')}`).join('; ')}`;

if (!isMainThread && workerData?.poking) { const { root, T } = open(workerData.poking); parentPort.on('message', async (name) => { const s = new Site(T); (await import(new URL(`cities/${workerData.poking}/models/${name}.js`, root).href)).build(s); parentPort.postMessage({ name, spots: poking(whole(s), (x, y) => T.ground(x, y)) }); }); parentPort.postMessage({}); }
else if (isMainThread && import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const all = (await checkPoking(process.argv[2], process.argv.slice(3))).filter((r) => r.spots.length || r.may), over = (r) => r.spots.length - r.may; for (const r of all.sort((a, b) => over(b) - over(a) || b.spots.length - a.spots.length)) { console.log(`${r.name}: ${r.spots.length} places, ${r.may} may`); for (const o of r.spots) console.log([r.name, ...o.at.map((v) => v.toFixed(1)), o.out.toFixed(2), o.slant.toFixed(0), o.n].join('\t')); } process.exitCode = all.some((r) => over(r) > 0) ? 1 : 0;
}
