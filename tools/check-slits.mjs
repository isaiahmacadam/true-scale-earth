// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Finds narrow slits in the hand-made models: two upright edges with nothing beside them, 8 to 30 cm apart, where one looks
// between them into the building or right through it. They come about where a wall that is set back meets one that is not.
// What is left of them, below the ground or open on purpose, is counted for each model in cities/<city>/open-backs.json.
// usage: node tools/check-slits.mjs [city] [model...]
import * as THREE from 'three'; import { existsSync, readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib'; import { pathToFileURL } from 'node:url';
import { parse } from '../src/city/format.js'; import { landOf } from './rock.mjs'; import { Site } from '../src/world/site.js'; import { whole } from '../src/world/later.js'; import { panes } from '../src/world/oldshops.js';

const NARROW = .08, WIDE = .3, TALL = 1.2, CELL = 2, TOUCH = .02;        // metres: width of a slit, least height, search grid, how close a surface has to be to close an edge
const key = (x, y, z) => ((x + 4096) * 8192 + y + 4096) * 512 + z + 64;

// Every triangle of a model, as three corners [x, y, z] in city metres
function triangles(site) {
  const out = panes(site);
  for (const kit of [site.kit, site.glass, site.thin]) if (kit.parts.length) { const g = kit.build(), a = g.attributes.position, ix = g.index, n = ix ? ix.count : a.count, at = (i) => { const v = ix ? ix.getX(i) : i; return [a.getX(v), -a.getZ(v), a.getY(v)]; }; for (let i = 0; i < n; i += 3) out.push([at(i), at(i + 1), at(i + 2)]); }
  return out;
}

export function slits(site) {
  const list = triangles(site), grid = new Map(), edges = new Map(), T = new THREE.Triangle(), P = new THREE.Vector3(), Q = new THREE.Vector3(), cm = (v) => Math.round(v * 200);
  list.forEach((t, i) => {
    const lo = [0, 1, 2].map((k) => Math.floor((Math.min(t[0][k], t[1][k], t[2][k]) - .04) / CELL)), hi = [0, 1, 2].map((k) => Math.floor((Math.max(t[0][k], t[1][k], t[2][k]) + .04) / CELL));
    for (let x = lo[0]; x <= hi[0]; x++) for (let y = lo[1]; y <= hi[1]; y++) for (let z = lo[2]; z <= hi[2]; z++) { const k = key(x, y, z), l = grid.get(k); if (l) l.push(i); else grid.set(k, [i]); }
    // an upright edge that belongs to one triangle alone is the end of a wall
    for (let j = 0; j < 3; j++) { let a = t[j], b = t[(j + 1) % 3]; if (a[2] > b[2]) [a, b] = [b, a]; const h = b[2] - a[2]; if (h < TALL || Math.hypot(a[0] - b[0], a[1] - b[1]) > h * .05) continue; const k = [...a, b[2]].map(cm).join(), e = edges.get(k); if (e) e.n++; else edges.set(k, { a, b, n: 1, i }); }
  });
  const near = (p, own, far) => { P.set(...p); for (const i of grid.get(key(...p.map((v) => Math.floor(v / CELL)))) || []) { if (i === own) continue; const t = list[i]; T.set(P.clone().set(...t[0]), P.clone().set(...t[1]), P.clone().set(...t[2])); if (T.getArea() > 1e-6 && T.closestPointToPoint(P, Q).distanceTo(P) < far) return true; } return false; };
  const free = [...edges.values()].filter((e) => e.n === 1 && [.25, .5, .75].filter((t) => !near(e.a.map((v, k) => v + (e.b[k] - v) * t), e.i, TOUCH)).length > 1), spots = [];
  for (let i = 0; i < free.length; i++) for (let j = i + 1; j < free.length; j++) {
    const { a, b } = free[i], { a: c, b: d } = free[j], w = Math.hypot(a[0] - c[0], a[1] - c[1]), z0 = Math.max(a[2], c[2]), z1 = Math.min(b[2], d[2]); if (w < NARROW || w > WIDE || z1 - z0 < TALL) continue;
    // open if one can look more than a metre in on either side, straight or at an angle
    const m = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2, (z0 + z1) / 2 + .13], way = Math.atan2(c[0] - a[0], a[1] - c[1]);
    const clear = (back) => [-.8, -.4, 0, .4, .8].some((turn) => { const r = way + turn + back; for (let u = 0; u < 1.2; u += .05) if (near([m[0] + Math.cos(r) * u, m[1] + Math.sin(r) * u, m[2]], -1, .04)) return false; return true; });
    if (clear(0) && clear(Math.PI) && !spots.some((o) => Math.hypot(o.at[0] - m[0], o.at[1] - m[1]) < 1)) spots.push({ at: m, w, h: z1 - z0 });
  }
  return spots;
}

export async function checkSlits(city = 'vancouver', only = []) {
  const root = new URL('../', import.meta.url), data = new URL(`public/data/${city}/`, root), b = gunzipSync(readFileSync(new URL('terrain.bin', data))), man = JSON.parse(readFileSync(new URL('city.json', data)));
  const terrain = landOf(parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)), man, data), open = new URL(`cities/${city}/open-backs.json`, root), may = existsSync(open) ? JSON.parse(readFileSync(open))._slits || {} : {}, out = [];
  for (const name of man.models || []) { if (only.length && !only.includes(name)) continue; const site = new Site(terrain); (await import(new URL(`cities/${city}/models/${name}.js`, root).href)).build(site); out.push({ name, spots: slits(whole(site)), may: may[name] || 0 }); }
  return out;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) for (const r of await checkSlits(process.argv[2], process.argv.slice(3))) if (r.spots.length || r.may) console.log(`${r.name}: ${r.spots.length} slits, at most ${r.may}  ${r.spots.map((o) => `${(o.w * 100).toFixed(0)} cm x ${o.h.toFixed(1)} m at ${o.at.map((v) => v.toFixed(1)).join(', ')}`).join('; ')}`);
