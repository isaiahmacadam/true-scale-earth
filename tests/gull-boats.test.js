// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The gull and whatever floats: it comes down on decks, roofs and rails as they are drawn, goes along with a boat under way, hops about
// on board, and is left alone by the boats it only flies over.
import test from 'node:test'; import assert from 'node:assert/strict'; import * as THREE from 'three';
import { Rider } from '../src/play/rider.js'; import { Solid } from '../src/world/solid.js'; import { soar, perch } from '../src/play/wings.js'; import { Shape, deck, float, tide } from '../src/world/decks.js'; import { where } from '../src/world/hitch.js';
import { BOATS } from '../src/world/boats.js'; import { KINDS, littleFerry } from '../src/world/little-ferries.js'; import { plain } from '../src/world/motorboat.js'; import { SHIPS, ship } from '../src/world/ships.js'; import { boat } from '../cities/vancouver/models/seabus.js';

const { cos, sin, hypot, abs, max, PI } = Math, SEA = .35, FLOOR = -6, NONE = { go: 0, turn: 0, glance: [0, 0] };
const KIND = [...BOATS.map(([make], i) => [`moored boat ${i}`, () => make(true), .2, () => make()]), ...Object.keys(KINDS).map((k) => [`${k} ferry`, () => littleFerry(k, true), .15, () => littleFerry(k)]), ['boat to take', plain, .2], ['SeaBus', boat, .3], ...Object.keys(SHIPS).map((k) => [`${k} at anchor`, () => ship(k, 'solid'), 1, () => ship(k)])];
let there = null; float({ near: (x, y, reach, see) => { if (there && hypot(there.x - x, there.y - y) < 400) see(there, there.shape, there); } });
const shapes = new Map(), lay = ([name, make, cell], o) => { let s = shapes.get(name); if (!s) shapes.set(name, s = new Shape(make, cell)); s.work(); there = { x: 0, y: 0, z: SEA, a: .7, p: 0, q: 0, shape: s, ...o }; for (let i = 0; i < 25; i++) tide(); return there; };
const kind = (name) => KIND.find((k) => k[0] === name);
function gull(x, y, a, z) {
  const city = new Solid({ seaLevel: SEA, extent: [-900, -900, 900, 900], grid: [-900, -900, 900, 900], tile: 250 }); city.near = () => []; const r = new Rider(city, { surface: () => FLOOR, ground: () => FLOOR });
  r.sky = { water: () => SEA, sea: SEA, e: [-900, -900, 900, 900], deck: () => null, top: () => SEA }; r.spec = { bird: true, move: soar }; r.walk = false; r.obstacles = []; perch(r, x, y, a, z); return r;
}
const run = (r, seconds, inp, each) => { for (let i = 0; i < seconds * 60; i++) { each?.(i / 60); r.update(1 / 60, { ...NONE, ...(typeof inp === 'function' ? inp(i) : inp) }); } };
const local = (b, r) => { const c = cos(b.a), s = sin(b.a), x = r.x - b.x, y = r.y - b.y; return [c * x + s * y, c * y - s * x, r.z - b.z]; }, sail = (b, v, w = 0) => { b.a += w / 60; b.x += cos(b.a) * v / 60; b.y += sin(b.a) * v / 60; b.z = SEA + .1 * sin(b.x); };
const ray = new THREE.Raycaster(), foot = (mesh, u, v, h) => { let best = 9; for (const p of [-.12, -.05, 0, .05, .12]) for (const q of [-.12, -.05, 0, .05, .12]) { ray.set(new THREE.Vector3(u + p, h + .5, v + q), new THREE.Vector3(0, -1, 0)); for (const hit of ray.intersectObject(mesh)) best = Math.min(best, abs(hit.point.y - h)); } return best; };

test('it lands on every kind of boat, and its feet are on what is drawn', () => {
  const bad = []; let all = 0; for (const k of KIND) {
    const b = lay(k), S = b.shape, mesh = new THREE.Mesh((k[3] || k[1])(), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })), high = max(...S.columns.filter(Boolean).map((c) => c.at(-1))), far = Math.min(S.far * .5, 6); mesh.updateMatrixWorld(); let on = 0;
    for (let i = 0; i < 16; i++) {
      const a = i / 16 * 2 * PI, r = gull(b.x - cos(a) * (far + 9), b.y - sin(a) * (far + 9), a, SEA + max(S.top(0, 0, 12), Math.min(high, 1 + i % 4 * 4)) + 2.5); r.fl.up = true; r.v = 7;
      run(r, 16, () => ({ go: r.fl.up && hypot(r.x - b.x, r.y - b.y) < far + 4 ? -1 : 0 })); if (r.fl.up || r.fl.wet !== null) continue; const [f, l, h] = local(b, r), miss = foot(mesh, f, -l, h); on++; all++; if (miss > .12) bad.push(`${k[0]}: ${miss.toFixed(2)} m at ${f.toFixed(2)}, ${l.toFixed(2)}, ${h.toFixed(2)}${r.fl.perch ? ' on an edge' : ''}`);
    } assert.ok(on >= 8, `${k[0]}: ${on} of 16 came down on it`);
  }
  assert.ok(bad.length <= all * .01, `${bad.length} of ${all} stand on nothing: ${bad.join('; ')}`);
});

test('at the edge of a boat under way it goes along, turns with it and stays at the same spot', () => {
  let n = 0; for (const name of ['bikes ferry', 'SeaBus', 'boat to take']) for (let i = 0; i < 12; i++) {
    const b = lay(kind(name), { a: .3 }), a = i / 12 * 2 * PI, r = gull(b.x - cos(a) * 8, b.y - sin(a) * 8, a, SEA + 5); run(r, 12, () => (r.fl.up ? { go: -1 } : {}), () => sail(b, 1.5, .05)); if (r.fl.up || r.fl.wet !== null) continue; run(r, 1, NONE, () => sail(b, 3, .1)); n++;
    const was = local(b, r), turned = r.a - b.a; run(r, 20, NONE, () => sail(b, 5, .1)); const now = local(b, r); assert.ok(!r.fl.up, `${name}: thrown off`); assert.ok(hypot(now[0] - was[0], now[1] - was[1]) < .15, `${name}: slid from ${was} to ${now}`); assert.ok(abs(now[2] - was[2]) < .12, `${name}: ${was[2]} to ${now[2]} high`); assert.ok(abs(Math.atan2(sin(r.a - b.a - turned), cos(r.a - b.a - turned))) < .1, `${name}: turned`);
  } assert.ok(n > 8, `${n} landed`);
});

test('on board it hops, on a boat under way as well, and comes down on board', () => {
  let n = 0; for (const name of ['SeaBus', 'moored boat 3', 'boat to take']) for (let i = 0; i < 10; i++) {
    const b = lay(kind(name), { a: .3 }), S = b.shape, u = (i / 9 - .5) * 3, top = S.top(u, 0, 99); if (!(top > .2)) continue; const r = gull(b.x + cos(b.a) * u, b.y + sin(b.a) * u, i, b.z + top); if (r.fl.up || r.fl.wet !== null) continue; run(r, .5, NONE, () => sail(b, 5, .1)); const was = local(b, r); run(r, 2, (k) => ({ hop: k < 6 }), () => sail(b, 5, .1)); const now = local(b, r); n++;
    assert.ok(!r.fl.up, `${name}: still in the air`); assert.ok(r.fl.wet === null, `${name}: in the water from ${was}`); assert.ok(hypot(now[0] - was[0], now[1] - was[1]) < 2.6, `${name}: ${was} to ${now}`); assert.ok(abs(deck(r.x, r.y, r.z + .2) - r.z) < .1, `${name}: stands on nothing`);
  } assert.ok(n > 12, `${n} hops`);
});

test('a boat that it only flies over leaves it alone', () => {
  const fly = (v) => { const b = lay(kind('SeaBus'), { a: 1.2, x: -4 }), r = gull(0, 0, 0, SEA + 14); r.fl.up = true; r.v = 4; run(r, 3, { go: 1 }, () => { b.x += v / 60; b.a += v * .01 / 60; }); return [r.x, r.y, r.a]; }; const a = fly(0), c = fly(6); for (let i = 0; i < 3; i++) assert.ok(abs(a[i] - c[i]) < 1e-6, `${a} and ${c}`);
});

test('swimming beside a boat it never gets into the hull', () => {
  for (const name of ['moored boat 0', 'moored boat 3', 'SeaBus', 'boat to take']) for (let i = 0; i < 8; i++) { const b = lay(kind(name)), a = i / 8 * 2 * PI, d = b.shape.far + 1, r = gull(b.x - cos(a) * d, b.y - sin(a) * d, a, SEA); assert.ok(r.fl.wet !== null); let deep = 0; run(r, 8, { go: 1 }, () => { if (r.fl.wet !== null && deck(r.x, r.y, 99) > r.z + .3) deep++; }); assert.ok(deep < 1, `${name}: ${deep} steps inside`); }
});
