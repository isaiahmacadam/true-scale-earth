// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Is every object about as big as the real thing? The normal sizes are in tools/classes.json.
// usage: node tools/check-sizes.mjs [city]          lists everything outside its row and exits with an error if there is any
import { existsSync, readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { pathToFileURL } from 'node:url';
import { Box3, Scene } from 'three';
import { parse } from '../src/city/format.js';
import { STYLE } from '../src/city/styles.js';
import { CAR_KINDS, carModels } from '../src/world/cars.js';
import { readBoats } from '../src/world/fleet.js';
import { propModels } from '../src/world/props.js';
import { VEHICLES } from '../src/play/vehicles.js'; import '../src/play/boating.js';
import { covers, readExceptions } from './exceptions.mjs';

export const CLASSES = JSON.parse(readFileSync(new URL('classes.json', import.meta.url)));
const TREES = ['broad', 'conifer', 'column', 'small', 'open', 'cedar', 'old conifer', 'weeping tree'], BOAT = ['motorboat', 'sailboat', 'yacht'];       // order of the kinds in the tile data

// what lies outside its row: [{ what, measure, value, limit }]
export function outside(row, name, size, tallest = Infinity) {
  if (!row) return [{ what: name, measure: 'class', value: NaN, limit: 'a row in tools/classes.json' }];
  return Object.entries(size).flatMap(([k, v]) => {
    if (!row[k]) return []; const [lo, hi] = row[k].map((l) => l === 'tallest' ? tallest : l);
    return v >= lo && v <= hi ? [] : [{ what: name, measure: k, value: +v.toFixed(1), limit: `${lo} to ${hi}` }];
  });
}

// longest distance across an outline, in any direction
function across(points) {
  let best = 0; for (let a = 0; a < 12; a++) { const c = Math.cos(a * Math.PI / 12), s = Math.sin(a * Math.PI / 12); let lo = 1e9, hi = -1e9; for (const [x, y] of points) { const t = x * c + y * s; lo = Math.min(lo, t); hi = Math.max(hi, t); } best = Math.max(best, hi - lo); }
  return best;
}
const area = (r) => Math.abs(r.reduce((a, [x, y], i) => { const [u, v] = r[(i + 1) % r.length]; return a + x * v - u * y; }, 0)) / 2;
const box = (geometry) => { geometry.computeBoundingBox(); const { min, max } = geometry.boundingBox; return { length: Math.max(max.x - min.x, max.z - min.z), width: Math.min(max.x - min.x, max.z - min.z), height: max.y }; };

// models that every city shares
export function checkModels() {
  const bad = [], street = propModels(), known = Object.values(CLASSES.traffic).flatMap((c) => c.is);
  carModels().forEach(([m], i) => { const [, row] = Object.entries(CLASSES.traffic).find(([, c]) => c.is.includes(CAR_KINDS[i])) || []; bad.push(...outside(known.includes(CAR_KINDS[i]) && row, CAR_KINDS[i], box(m))); });
  for (const [name, row] of Object.entries(CLASSES.street)) bad.push(...outside(street[name] && row, name, street[name] ? box(street[name]) : {}));
  return bad;
}

// what players ride: only the listed ones, and no exceptions
export async function checkRideable() {
  const bad = [], list = CLASSES.rideable, had = globalThis.document;
  const pen = new Proxy({}, { get: (_, k) => String(k).startsWith('create') ? () => ({ addColorStop() {}, data: new Uint8ClampedArray(4) }) : k === 'measureText' ? () => ({ width: 1 }) : () => {}, set: () => true });
  globalThis.document ||= { createElement: () => ({ getContext: () => pen, style: {} }) };       // the display on the handlebar is drawn on a canvas
  for (const [name, v] of Object.entries(VEHICLES)) {
    if (!list[name]) { bad.push({ what: name, measure: 'class', value: NaN, limit: `one of ${Object.keys(list).filter((k) => k !== '_help').join(', ')}` }); continue; }
    const model = Object.values(await import(`../src/play/${name}.js`))[0], ride = new model(new Scene()), g = ride.g, b = new Box3(); ride.detail?.(true, true); g.updateMatrixWorld(true); g.traverse((o) => { if (o.isMesh && o.visible) b.expandByObject(o); });
    const size = { length: Math.max(b.max.x - b.min.x, b.max.z - b.min.z), width: Math.min(b.max.x - b.min.x, b.max.z - b.min.z), mass: v.mass, ...(v.fast ? { speed: v.fast * 3.6 } : { wheel: v.wheel, speed: Math.max(...Object.keys(v.power), ...Object.keys(v.boostPush)) }) };        // an aircraft states its fastest speed instead of a power for every mode
    bad.push(...outside(list[name], name, size));
  }
  globalThis.document = had; return bad;
}

export function checkSizes(city = 'vancouver') {
  const base = new URL(`../public/data/${city}/`, import.meta.url), man = JSON.parse(readFileSync(new URL('city.json', base))), { tallest } = JSON.parse(readFileSync(new URL(`../cities/${city}/city.json`, import.meta.url)));
  const found = [], count = { buildings: 0, trees: 0, boats: 0 }, see = (row, name, size, at) => { for (const o of outside(row, name, size, tallest?.metres ?? 0)) found.push({ ...o, at: at.map(Math.round) }); };
  for (const [i, j] of man.tiles) {
    const b = gunzipSync(readFileSync(new URL(`tiles/${i}_${j}.bin`, base))), d = parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)), X = man.grid[0] + i * man.tile, Y = man.grid[1] + j * man.tile;
    const all = Array.from(d.bstyle, (style, k) => ({ style, front: d.bz[k * 4], top: 0, area: 0, points: [] })); let q = 0, o = 0;
    for (let p = 0; p < d.pb.length; p++) {
      const t = all[d.pb[p]]; t.top = Math.max(t.top, d.pz[p * 2 + 1]);
      for (let r = 0; r < d.pr[p]; r++) { const ring = []; for (let n = d.rn[q++]; n > 0; n--, o += 2) ring.push([d.xy[o] / 50, d.xy[o + 1] / 50]); if (!r) { t.area = Math.max(t.area, area(ring)); t.points.push(...ring); } }
    }
    for (const t of all) {
      if (!t.points.length) continue; count.buildings++; const kind = t.style === STYLE.house ? 'house' : 'building', xs = t.points.map((p) => p[0]), ys = t.points.map((p) => p[1]);
      see(CLASSES.buildings[kind], kind, { height: (t.top - t.front) / 100, length: across(t.points), area: t.area }, [X + (Math.min(...xs) + Math.max(...xs)) / 2, Y + (Math.min(...ys) + Math.max(...ys)) / 2]);
    }
    for (let k = 0; k < d.th.length; k++) { count.trees++; const name = TREES[d.tk[k] & 7]; see(CLASSES.trees[name], `${name} tree`, { height: d.th[k] / 10 }, [X + d.txy[k * 2] / 50, Y + d.txy[k * 2 + 1] / 50]); }
  }
  const docks = new URL('marinas.bin', base); if (existsSync(docks)) { const b = gunzipSync(readFileSync(docks)); Object.assign(man, readBoats(parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)))); }
  for (let k = 0; k < man.boats.length; k += 6) { count.boats++; const [x, y, , length, width, kind] = man.boats.slice(k, k + 6), name = BOAT[kind]; see(CLASSES.boats[name], name, { length, width }, [x, y]); }
  const allowed = readExceptions(city); return { count, excused: found.filter((o) => allowed.some((e) => covers(e, 'size', o.what, o.at, o.value))).length, bad: found.filter((o) => !allowed.some((e) => covers(e, 'size', o.what, o.at, o.value))) };
}

export const say = (o) => `${o.what}${o.at ? ` at ${o.at.join(', ')}` : ''}: ${o.measure} ${o.value}, normal is ${o.limit}`;

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { count, excused, bad } = checkSizes(process.argv[2]), all = [...checkModels(), ...await checkRideable(), ...bad];
  console.log(`${count.buildings} buildings, ${count.trees} trees and ${count.boats} boats measured. ${excused} explained exceptions, ${all.length} outside their normal size.`); for (const o of all) console.log(say(o)); process.exitCode = all.length ? 1 : 0;
}
