// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Whatever floats is solid: nobody walks through a hull or a cabin, everybody can stand on what is drawn, and a boat under way takes
// along who stands on it.
import test from 'node:test'; import assert from 'node:assert/strict';
import * as THREE from 'three';
import { readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib'; import { parse } from '../src/city/format.js'; import { Fleet, readBoats } from '../src/world/fleet.js';
import { Rider } from '../src/play/rider.js'; import { Solid } from '../src/world/solid.js'; import { BOATS } from '../src/world/boats.js'; import { KINDS, littleFerry } from '../src/world/little-ferries.js'; import { plain } from '../src/world/motorboat.js'; import { SHIPS, ship } from '../src/world/ships.js';
import { Shape, deck, float, tide, walls } from '../src/world/decks.js'; import { afloat } from '../src/play/contact.js'; import { boat } from '../cities/vancouver/models/seabus.js'; import { boathouses } from '../src/world/boathouses.js'; import { Site } from '../src/world/site.js';

const { cos, sin, hypot, max } = Math, SEA = .35, FLOOR = -6, STILL = { go: 0, turn: 0, fast: false };
const KIND = [...BOATS.map(([make], i) => [`moored boat ${i}`, () => make(true), .2]), ...Object.keys(KINDS).map((k) => [`${k} ferry`, () => littleFerry(k, true), .15]), ['boat to take', plain, .2], ['SeaBus', boat, .3]];
let there = null; float({ near: (x, y, reach, see) => { if (there && hypot(there.x - x, there.y - y) < 250) see(there, there.shape, there); } });
const lay = (shape, o) => { shape.work(); there = { x: 0, y: 0, z: SEA, a: .7, p: 0, q: 0, sx: 1, sy: 1, sz: 1, shape, ...o }; for (let i = 0; i < 25; i++) tide(); return there; };
const walker = () => { const city = new Solid({ seaLevel: SEA, extent: [-500, -500, 500, 500], grid: [-500, -500, 500, 500], tile: 250 }); city.near = () => []; const r = new Rider(city, { surface: () => FLOOR, ground: () => FLOOR }); r.walk = true; r.obstacles = []; r.a = 0; return r; };
const put = (r, x, y, z) => { r.x = x; r.y = y; r.z = r.floor = r.base = z; r.v = r.vz = 0; r.air = true; r.on = false; r.lost = r.lift = null; };
// what is drawn at a place, seen from above
const ray = new THREE.Raycaster(), over = (mesh, u, v) => { ray.set(new THREE.Vector3(u, 60, v), new THREE.Vector3(0, -1, 0)); return ray.intersectObject(mesh)[0]?.point.y; };

for (const [name, make, cell] of KIND) test(`${name}: whoever comes down on it stands on what is drawn`, () => {
  const shape = new Shape(make, cell), b = lay(shape, { p: .02, q: .03, sx: 1.1, sy: .95, sz: 1.05 }), mesh = new THREE.Mesh(make(), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })), r = walker(); mesh.updateMatrixWorld(); let n = 0, off = 0;
  for (let u = -shape.far; u < shape.far; u += max(.53, shape.far / 16)) for (let v = -3.5; v < 3.5; v += .41) {
    const at = [-.12, 0, .12].flatMap((p) => [-.12, 0, .12].map((q) => over(mesh, u + p, v + q))); if (at.some((h) => h === undefined || Math.abs(h - at[4]) > .15) || at[4] < .1) continue;      // flat enough to say
    const x = b.x + cos(b.a) * u * 1.1 + sin(b.a) * v * 1.05, y = b.y + sin(b.a) * u * 1.1 - cos(b.a) * v * 1.05, h = b.z + at[4] * .95 + .02 * u * 1.1 - .03 * v * 1.05; n++;
    put(r, x, y, h + 1.2); for (let t = 0; t < 1; t += 1 / 60) { tide(); r.update(1 / 60, STILL); } if (r.z < h - .3 && hypot(r.x - x, r.y - y) < .3) off++;      // who lands on a rail or against a mast may be pushed over the side
  }
  assert.ok(n > 5, `${n} places`); assert.equal(off, 0, `${off} of ${n} places let somebody through`);
});

for (const [name, make, cell] of KIND) test(`${name}: nobody gets into its hull or cabin from the side`, () => {
  const shape = new Shape(make, cell), b = lay(shape), r = walker(); let into = 0, n = 0;
  for (let k = 0; k < 24; k++) {      // on a quay as low as a dock, straight at the boat from all sides
    const h = SEA + .5, a = k / 24 * 6.283; r.t = { surface: () => h, ground: () => h }; put(r, b.x + cos(a) * (shape.far + 1), b.y + sin(a) * (shape.far + 1), h); r.air = false; r.a = a + Math.PI;
    for (let t = 0; t < 12; t += 1 / 60) { r.update(1 / 60, { ...STILL, go: 1 }); const top = deck(r.x, r.y, 99); if (top > r.z + .6 && deck(r.x, r.y, r.z + 1.5) > r.z + .6) { into++; break; } } n++;
  }
  assert.equal(into, 0, `${into} of ${n} got in`);
});

test('a boat under way takes along who stands on it, turning too, and also through a jump', () => {
  const shape = new Shape(() => littleFerry('bikes', true), .15), b = lay(shape, { a: 0 }), r = walker(); let u = null; for (const [p, q] of [[0, 0], [-2, 0], [2, 0], [-3, 0], [3, 0]]) if (shape.top(p, q, 9) > .2) { u ??= [p, q]; }
  put(r, b.x + u[0], b.y - u[1], b.z + shape.top(...u, 9) + .3); for (let i = 0; i < 60; i++) r.update(1 / 60, STILL); const rel = () => { const c = cos(b.a), s = sin(b.a), dx = r.x - b.x, dy = r.y - b.y; return [c * dx + s * dy, c * dy - s * dx]; }, from = rel();
  for (let i = 0; i < 1200; i++) { b.a += .1 / 60; b.x += cos(b.a) * 3 / 60; b.y += sin(b.a) * 3 / 60; b.z = SEA + .1 * sin(i / 60); if (i === 500) r.jump(); r.update(1 / 60, STILL); assert.ok(!r.lost, `lost after ${i}`); }
  const to = rel(); assert.ok(hypot(to[0] - from[0], to[1] - from[1]) < .15, `slid ${from} to ${to}`); assert.ok(hypot(b.x, b.y) > 25);
});

test('beside a boat there is water, on its deck there is none', () => {
  const shape = new Shape(() => BOATS[3][0](true)), b = lay(shape), r = walker(), h = b.z + shape.top(0, 0, 9); r.sky = { water: () => SEA }; assert.equal(afloat(r, b.x, b.y, h + .3), null); assert.equal(afloat(r, b.x + 9, b.y + 9, h + .3), SEA);
});

test('the ships at anchor: a deck to land on, walls around it, and few walls at any one place', () => {
  for (const kind of Object.keys(SHIPS)) { const s = new Shape(() => ship(kind, 'solid'), 1), b = lay(s, { a: .3 }); let on = 0; for (let u = -SHIPS[kind].L * .4; u < SHIPS[kind].L * .4; u += 7) if (deck(b.x + cos(.3) * u, b.y + sin(.3) * u, 200) > SEA + 2) on++; assert.ok(on > 15, `${kind}: ${on}`); const n = [...walls(b.x + 4, b.y - 4)].length; assert.ok(n < 1200, `${kind}: ${n} walls`); }
});

test('every moored boat of the city carries whoever lands on it, and stops whoever walks at it', async () => {
  there = null; const raw = gunzipSync(readFileSync(new URL('../public/data/vancouver/marinas.bin', import.meta.url))), { boats, loose } = readBoats(parse(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength))), fleet = new Fleet(new THREE.Scene(), { boats, loose, seaLevel: SEA }); await fleet.ready; fleet.around(boats[0], boats[1], 5, () => {}); for (const s of fleet.shapes) s.work();
  const bad = []; for (let i = 0; i < boats.length; i += 6) { const [x, y] = [boats[i], boats[i + 1]]; for (let k = 0; k < 21; k++) tide(); if (!(deck(x, y, 99) > SEA)) bad.push(`${i / 6}: no deck`); const c = cos(boats[i + 2]), s = sin(boats[i + 2]), W = boats[i + 4] / 2; if (![...walls(x, y)].some((w) => { const m = [(w.ax + w.bx) / 2 - x, (w.ay + w.by) / 2 - y], v = Math.abs(m[0] * s - m[1] * c); return v < W + .4 && w.top > SEA + .2; })) bad.push(`${i / 6}: no sides`); }
  assert.ok(boats.length / 6 > 2000); assert.deepEqual(bad.slice(0, 5), [], `${bad.length} of ${boats.length / 6}`);
});

test('the roofs over covered moorings carry whoever lands on them, on both slopes', () => {
  there = null; const s = new Site({ ground: () => -3, surface: () => -3, level: () => 0 }), C = new Solid({ seaLevel: SEA, extent: [-5000, -5000, 5000, 5000], tile: 250 }), { rows } = JSON.parse(readFileSync(new URL('../cities/vancouver/boathouses.json', import.meta.url))); let n = 0;
  boathouses(s, rows, [{ top: '#ffffff', edge: '#ffffff' }]); C.addRoofs(Float64Array.from(s.roofs), 'x');
  for (const { a, b } of rows) for (const [x, y, w, , e, g] of b) for (const k of [-.4, .1, .4]) { const h = C.roof(x + cos(a) * w * k, y + sin(a) * w * k, g + 1), want = g - (g - e) * Math.abs(k) * 2; n++; assert.ok(h > want - .05, `${x}, ${y}: ${h}, drawn at ${want}`); } assert.ok(n > 200, `${n}`);
});
