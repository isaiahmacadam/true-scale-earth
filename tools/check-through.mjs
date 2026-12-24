// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Nothing sticks up through what people walk and ride on: no rock, log, tree, lamp, parked car or moored boat through a ramp, a gangway, a dock,
// a deck, a flight of steps or a bridge. Rocks also stay a hand's breadth below, so that nobody sees them touch.
// Looks at every tile as the game builds it, and at every surface of the landmark models. usage: node tools/check-through.mjs [city]
import { existsSync, readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib'; import { pathToFileURL } from 'node:url';
import { parse } from '../src/city/format.js'; import { landOf } from './rock.mjs'; import { KINDS, propModels } from '../src/world/props.js'; import { Site } from '../src/world/site.js'; import { Patches } from '../src/city/patches.js'; import { readBoats } from '../src/world/fleet.js';

const ROCKY = /^(rock|riprap|log)/, DOCK = .95, BELOW = .1, UP = .4;      // UP: this much of a foot may be in the paving, a bench on a slope or a post on a step

// heights of every surface at one place, not only the one that carries you
const surfaces = (all, x, y) => (all.get(Math.floor(x / 4) * 65536 + Math.floor(y / 4)) || []).flatMap(({ q, n, name }) => { const [X, Y, z, ux, uy, uz, vx, vy, vz] = q.subarray(n, n + 9), px = x - X, py = y - Y, w = ux * vy - vx * uy, u = (px * vy - vx * py) / w, v = (ux * py - px * uy) / w; return u < 0 || v < 0 || u + v > 1 ? [] : [[z + uz * u + vz * v, name]]; });      // the numbers are those of src/city/patches.js

// does something that reaches from z0 to z1 go through a surface at height s?
export const through = (z0, z1, s, rocky) => s > z0 + (rocky ? 0 : UP) && s < z1 + (rocky ? BELOW : 0);

export async function checkThrough(city = 'vancouver', base = new URL(`../public/data/${city}/`, import.meta.url)) {
  const raw = (n) => { const b = gunzipSync(readFileSync(new URL(n, base))); return parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); }, man = JSON.parse(readFileSync(new URL('city.json', base))), terr = raw('terrain.bin'), T = landOf(terr, man, base), all = new Map();
  for (const name of JSON.parse(readFileSync(new URL(`../cities/${city}/landmarks.json`, import.meta.url)))._models.files) {
    const site = new Site(T), one = new Patches(); (await import(`../cities/${city}/models/${name}.js`)).build(site); for (const [a, b, c] of site.tiles) one.add(a, b, c, true); for (const { poly, z } of site.floors) for (let k = 2; k < poly.length; k++) one.add(...[poly[0], poly[k - 1], poly[k]].map(([x, y]) => [x, y, z]), true);
    for (const [k, l] of one.cells) { const own = l.map((n) => ({ q: one.all, n, name })), o = all.get(k); if (o) o.push(...own); else all.set(k, own); }
  }
  let got = null; globalThis.postMessage = (o) => { got = o; }; const real = globalThis.fetch; globalThis.fetch = async (u) => new Response(readFileSync(new URL(u))); await import('../src/city/tile.worker.js'); await globalThis.onmessage({ data: { init: { terrain: terr, extent: man.extent, sea: man.seaLevel } } });
  const size = Object.fromEntries(Object.entries(propModels()).map(([k, g]) => { g.computeBoundingBox(); const b = g.boundingBox; return [k, [b.max.y, Math.max(b.max.x - b.min.x, b.max.z - b.min.z) / 2]]; })), wrong = []; let count = 0;
  for (const [i, j] of man.tiles) {
    await globalThis.onmessage({ data: { id: `${i}_${j}`, url: new URL(`tiles/${i}_${j}.bin`, base).href } }); const d = got; if (d.error) throw new Error(d.error);
    // the outline of the bridges as they are drawn: their heights in terrain.bin run on for some metres beside them
    const file = parse(gunzipSync(readFileSync(new URL(`tiles/${i}_${j}.bin`, base))).buffer), spans = new Patches(); for (const k of ['deck', 'rdeck']) { const v = file[k + 'v'], t = file[k + 'i'], p = (q) => [d.x + v[t[q] * 2] / 100, d.y + v[t[q] * 2 + 1] / 100, 0]; for (let q = 0; q < t.length; q += 3) spans.add(p(q), p(q + 1), p(q + 2)); }
    const pier = (x, y) => { const u = (x - d.x) * 2 | 0, v = (y - d.y) * 2 | 0; return !!d.pier && u >= 0 && v >= 0 && u < 800 && v < 800 && !!((d.pier[(v * 800 + u) >> 3] >> ((v * 800 + u) & 7)) & 1); };
    const above = (x, y) => { const l = surfaces(all, x, y), b = T.deck(x, y); if (pier(x, y)) l.push([DOCK, 'dock']); if (b !== null && spans.at(x, y) !== null) l.push([b, 'bridge']); return l; };
    const see = (name, x, y, z, high, r) => { count++; const at = [[0, 0], ...(r > .4 ? [0, 1, 2, 3, 4, 5, 6, 7].map((k) => [Math.cos(k * Math.PI / 4) * r, Math.sin(k * Math.PI / 4) * r]) : [])]; for (const [a, b] of at) for (const [s, what] of above(x + a, y + b)) if (through(z, z + high, s, ROCKY.test(name))) { wrong.push({ name, what, x: +x.toFixed(1), y: +y.toFixed(1), z, s }); return; } };
    for (let k = 0, o = d.objs; k < o.length; k += 5) { const name = KINDS[o[k + 4]]?.[0], [high, r] = size[name] || [1, .2]; see(name ?? `kind ${o[k + 4]}`, o[k], o[k + 1], o[k + 2], high, ROCKY.test(name) ? r : 0); }
    for (let k = 0, o = d.trees; k < o.length; k += 6) see('tree', o[k], o[k + 1], o[k + 2], o[k + 3], 0);
    for (let k = 0, o = d.cars; k < o.length; k += 5) see('parked car', o[k], o[k + 1], o[k + 2], 1.4, 0);
    // the rock of the shore itself, drawn from one height per metre and moved about by up to 20 cm; a beach may run up to a deck
    const f = file.fore; if (f?.length) for (let v = 0, k = 0; v < 401; v++) for (let u = 0, a = 0; u < 401; u++, k++) { a = (a + f[k]) & 65535; if (a && !(a & 3072)) see('rock of the shore', d.x + u, d.y + v, -1, (a & 1023) / 100 + .2, 0); }
  }
  globalThis.fetch = real;
  // and no moored boat lies in a gangway or a walkway: its hull and cabin take up the first two metres above the water
  const docks = new URL('marinas.bin', base), { boats } = existsSync(docks) ? readBoats(raw('marinas.bin')) : man;
  for (let k = 0; k < boats.length; k += 6) {
    const [x, y, a, l, w] = boats.slice(k, k + 5), c = Math.cos(a), s = Math.sin(a); count++;
    look: for (let u = -4; u <= 4; u++) for (let v = -1; v <= 1; v++) { const p = u * l * .1, q = v * w * .4; for (const [h, what] of surfaces(all, x + c * p - s * q, y + s * p + c * q)) if (h > man.seaLevel && h < man.seaLevel + 2) { wrong.push({ name: 'boat', what, x: +x.toFixed(1), y: +y.toFixed(1), z: man.seaLevel, s: h }); break look; } }
  }
  return { count, wrong };
}
export const sayThrough = (o) => `${o.name} through ${o.what} at ${o.x}, ${o.y}, ${o.s.toFixed(1)} m up`;

if (import.meta.url === pathToFileURL(process.argv[1]).href) { const r = await checkThrough(process.argv[2]); const by = {}; for (const o of r.wrong) (by[`${o.name} through ${o.what}`] ||= []).push(`${o.x},${o.y} (${o.z.toFixed(1)}/${o.s.toFixed(1)})`); for (const [k, l] of Object.entries(by)) console.log(`WRONG ${k}: ${l.length}, at ${l.slice(0, 10).join('  ')}`); console.log(`${r.count} things looked at, ${r.wrong.length || 'none'} through something that people walk on`); process.exitCode = r.wrong.length ? 1 : 0; }
