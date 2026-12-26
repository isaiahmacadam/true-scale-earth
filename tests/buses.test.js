// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Buses stop at the shelters beside their street and drive on; trolley buses follow the wires; every car has its lamps.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib';
import { parse } from '../src/city/format.js'; import { whole } from '../src/core/bits.js'; import { Network } from '../src/life/network.js'; import { Traffic } from '../src/life/traffic.js'; import { HIGH, Wires, wire } from '../src/world/wires.js'; import { Drive } from '../src/world/drive.js'; import { Scene } from 'three';
import { PLACES, busSigns, BUS, CAR_AXLES, CAR_KINDS, CAR_LENGTH, CAR_SIZE, TAXI, carKind, carModels, carShape, carTone, drivenKind } from '../src/world/cars.js';

const DATA = new URL('../public/data/vancouver/', import.meta.url), read = (n) => { const b = gunzipSync(readFileSync(new URL(`${n}.bin`, DATA))); return parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); };
const net = new Network(read('network')), man = JSON.parse(readFileSync(new URL('city.json', DATA))), flat = { ground: () => 0, surface: () => 0 }; whole(wire(net, JSON.parse(readFileSync(new URL('wires.json', DATA)))));
let shelters = 0; for (const [i, j] of man.tiles) { const d = read(`tiles/${i}_${j}`); for (let k = 0; k < d.ok.length; k++) if ((d.ok[k] & 63) === 3) { shelters++; net.shelter(d.oxy[k * 2] / 50 + man.grid[0] + i * man.tile, d.oxy[k * 2 + 1] / 50 + man.grid[1] + j * man.tile); } }

test('most shelters belong to a street, and streets with wires are found', () => {
  const stops = net.edges.reduce((s, e) => s + (e.stops?.length || 0), 0), km = net.edges.filter((e) => e.wired).reduce((s, e) => s + e.L, 0) / 1000; assert.ok(stops > shelters * .7, `${stops} stops for ${shelters} shelters`); assert.ok(km > 30, `${km.toFixed(1)} km of lanes with wires`);
});
test('buses wait at their stops, not between them, and drive on', () => {
  let waits = 0, left = 0, wired = 0, off = 0; for (const [x, y] of [[-150, -250], [300, -200], [620, -620]]) {
    const t = new Traffic(net, flat), me = { x, y, a: 0, v: 0, ghost: true }, seen = new Map(); t.set('heavy');
    for (let f = 0; f < 3000; f++) { t.update(1 / 30, me); for (const v of t.cars) { if (v.kind !== BUS) continue; if (v.dwell > .5) { waits++; const s = v.e.stops.find((q) => Math.abs(q - v.s - v.nose) < 3); assert.ok(s !== undefined, 'waits beside a stop'); assert.ok(v.dwell < 11, 'does not wait for ever'); } if (v.served && seen.get(v.id) !== v.served) { seen.set(v.id, v.served); left++; } if (v.trolley) v.wire ? wired++ : off++; assert.ok(!v.wire || v.t || v.e.wired, 'a bus on the wires is under wires'); } }
  }
  assert.ok(waits > 0 && left > 5, `${left} stops served`); assert.ok(wired > off * 4, 'trolley buses keep to the wires');
});
test('every kind of vehicle has its measures, lamps and wheels', () => {
  assert.equal(CAR_KINDS[TAXI], 'taxi'); const models = carModels(); CAR_KINDS.forEach((name, k) => {
    const [hi, lo] = models[carShape(k)], [[f, w, h], [r, wr, hr]] = hi.userData.lamps; assert.ok(f > CAR_LENGTH[k] * .4 && r < -CAR_LENGTH[k] * .4, `${name}: lamps at both ends`); assert.ok(w > .3 && wr > .3 && h > .25 && hr > .4 && h < 1.4, `${name}: lamps at a sensible height`); assert.ok(lo.userData.lamps.flat().every(Number.isFinite), `${name}: lamps from afar`);
    assert.ok(hi.userData.body < hi.index.count, 'wheels come last'); assert.ok(CAR_AXLES[k][0] > 0 && CAR_AXLES[k][1] < 0 && CAR_SIZE[k][0] === CAR_LENGTH[k]); assert.equal(carTone(k, 12345).length, 4);
  }); for (let i = 0; i < 1000; i++) { assert.ok(CAR_KINDS[drivenKind(i / 1000)]); assert.ok(![BUS, 7, TAXI].includes(carKind(i)), 'no bus, truck or taxi is parked at the curb'); }
});
test('the words on the bus signs fit their plate and are told apart by their number', () => {
  const g = busSigns(), p = g.attributes.position, k = g.attributes.kit, seen = new Set(); for (let i = 0; i < p.count; i++) { assert.ok(Math.abs(p.getZ(i)) < .95 && Math.abs(p.getY(i) - 2.66) < .15, 'on the plate'); seen.add(Math.round(k.getY(i) * 10) - 1); } assert.deepEqual([...seen].sort(), PLACES.map((_, i) => i));
});
test('a street below a bridge does not get the wires of the bridge', () => {
  const on = [], q = {}; for (const e of net.edges) if (e.deck && e.wired) for (let s = 0; s <= e.L; s += 5) { e.line.at(s, 0, q); on.push([q.x, q.y, q.a]); } assert.ok(on.length > 50, 'there are bridges with wires');
  for (const e of net.edges) if (!e.deck && e.wired) { let n = 0, below = 0; for (let s = 2; s < e.L; s += 5) { e.line.at(s, 0, q); n++; if (on.some(([x, y, a]) => Math.hypot(x - q.x, y - q.y) < 5 && Math.abs(Math.sin(a - q.a)) < .3)) below++; } assert.ok(below <= n * .5 || e.L < 15, `near ${Math.round(q.x)}, ${Math.round(q.y)}`); }
});
test('no street has wires before the poles of a trolley bus know how high they hang', () => {
  const own = new Network(read('network')), wires = JSON.parse(readFileSync(new URL('wires.json', DATA))), drive = Object.assign(Object.create(Drive.prototype), { net: own, scene: new Scene(), terrain: flat, city: {} }), work = drive.hang(wires, { HIGH, Wires, wire }), marked = () => own.edges.filter((e) => e.wired).length; let steps = 0;
  for (;;) { const { done } = work.next(); steps++; if (done) break; assert.equal(marked(), 0, `after step ${steps}`); assert.equal(drive.pair, undefined); }
  assert.ok(steps > 20, `${steps} steps`); assert.equal(marked(), net.edges.filter((e) => e.wired).length); assert.ok(marked() > 100 && drive.pair === HIGH && drive.wires);
});
