// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The templates that contributors copy have to work, and stay within the same limits as everything else.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs'; import { Scene } from 'three';
import * as landmark from '../templates/landmark.js'; import { noticeBoard } from '../templates/prop.js'; import surface from '../templates/surface.js'; import type from '../templates/building-type.js'; import { KickBike, spec } from '../templates/vehicle.js';
import * as room from '../templates/room.js'; import { Room } from '../src/world/rooms.js'; import { Site } from '../src/world/site.js'; import { SURFACES } from '../src/core/surfaces.js'; import { BAY, STYLE } from '../src/city/styles.js'; import { VEHICLES, drive } from '../src/play/vehicles.js'; import { weigh } from '../tools/check-landmarks.mjs';

const LIMIT = JSON.parse(readFileSync(new URL('../tools/limits.json', import.meta.url))), read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');

test('the landmark stands on the ground, is light, and has walls where it is visible', () => {
  const s = new Site({ ground: () => 5 }); landmark.build(s); assert.equal(s.walls.length / 5, 4); const { x, y } = landmark.at; for (let i = 0; i < s.walls.length; i += 5) assert.deepEqual([Math.abs(s.walls[i] - x), Math.abs(s.walls[i + 1] - y)], [3, 2]);
  const w = weigh(s.finish()); assert.ok(w.triangles < 1000 && w.calls <= LIMIT.landmark.calls, JSON.stringify(w));
});
test('the prop is one shape with its origin on the ground', () => { const g = noticeBoard(); g.computeBoundingBox(); assert.ok(Math.abs(g.boundingBox.min.y) < 1e-4); assert.ok(g.boundingBox.max.y < 2.5 && g.index.count / 3 < 200); });
test('the surface has the form of the others and a name of its own', () => { assert.deepEqual(surface.map((v) => typeof v), SURFACES[0].map((v) => typeof v)); assert.ok(!SURFACES.some(([n]) => n === surface[0])); assert.match(surface[3], /\bc = [^]*\bh = /); });
test('the building type uses a surface that exists', () => { assert.ok(!(type.name in STYLE)); let used; type.facade(BAY.length, (n) => { used = n; return '0.'; }); assert.ok(SURFACES.some(([n]) => n === used)); assert.match(read('src/core/materials.js'), /else if \(st == 7\)/); });
test('the three files that hold the building types match', () => { const py = Object.fromEntries([...read('pipeline/styles.py').match(/^STYLES = dict\((.*)\)/m)[1].matchAll(/(\w+)=(\d+)/g)].map(([, k, v]) => [k, +v])); assert.deepEqual(py, STYLE); assert.equal(BAY.length, Object.keys(STYLE).length); });
test('the vehicle has every number the physics needs, moves, and stops', () => {
  for (const k of Object.keys(VEHICLES.bike)) assert.ok(k in spec, k); let v = 0; for (let i = 0; i < 1200; i++) v += drive(spec, { v, throttle: 1, slope: 0, limit: 30 }) / 60; assert.ok(v > 5 && v <= 30 / 3.6 + .1, String(v)); assert.ok(drive(spec, { v, throttle: -1, slope: 0, limit: 30 }) < -2);
  const m = new KickBike(new Scene()); m.pose({ x: 1, y: 2, z: 3, a: 0, lean: 0, pitch: 0, v: 3 }, .1); assert.deepEqual(m.g.position.toArray(), [1, 3, -2]);
});
test('the room has light, a seat, somebody in it and a wall behind the counter', () => { const r = new Room({ x: 0, y: 0, t: [1, 0], o: [0, -1], W: 8, z: 5, top: 8.5 }, { sign: 'Come In', no: 1, deep: 7, high: 3.2 }); room.build(r); assert.equal(r.lamps.length, 2); assert.equal(r.seats.length, 1); assert.equal(r.people.length, 1); assert.ok(r.panes.length && r.walls.length > 8); assert.ok(r.walls.every((w) => w.every(Number.isFinite))); for (const _ of r.shades()); assert.ok(r.kit.build().index.count / 3 < 5000); });
