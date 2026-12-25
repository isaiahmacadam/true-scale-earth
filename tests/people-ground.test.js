// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Landmarks bring their own ground, and on a slow line they come long after the first people. Whoever is there by then must come along:
// on the seawall beside the convention centre runners floated up to six metres above the path.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { around, man } from './world.js';
import { parse } from '../src/city/format.js';
import { Network } from '../src/life/network.js';
import { People } from '../src/life/people.js';
import { Footwork } from '../src/life/footwork.js';
import { Events } from '../src/life/events.js';

const read = (name) => { const b = gunzipSync(readFileSync(new URL(`../public/data/vancouver/${name}.bin`, import.meta.url))); return parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); };
const place = JSON.parse(readFileSync(new URL('../cities/vancouver/people.json', import.meta.url))), net = new Network(read('network'));
const { T, city, streets } = await around({ x: 200, y: 600 }, man.models.filter((n) => /convention|harbour-flight/.test(n)), 260);
const now = { hour: 13, day: 180, rain: 0 }, { land, floors } = T, built = T.built;
const crowd = (seed) => { for (const w of net.walks) { w.done = w.ok = false; w.knew = null; } const P = new People({ net, city, terrain: T, streets, place, man, seed }); P.set('heavy'); P.feet = new Footwork(P); return P; };
const off = (p) => p.z - T.surface(p.x + p.ox, p.y + p.oy, p.z + .7);

for (const [name, x, y] of [['on the seawall west of the convention centre', 236, 640], ['in the park beside it', 60, 580]]) test(`people come along when the ground of a landmark arrives after them, ${name}`, () => {
  for (const seed of [7, 11, 23]) {
    T.land = null; T.floors = []; T.built = []; const P = crowd(seed), me = { x, y, z: T.ground(x, y), a: 0, look: 0, v: 0, walk: true, high: 0 }, run = (s, see) => { for (let i = 0; i < s * 30; i++) { P.update(1 / 30, me, now); see?.(); } };
    run(6); assert.ok(P.list.length > 15, `only ${P.list.length} people`); T.land = land; T.floors = floors; T.built = built; const before = P.list.filter((p) => !p.moves && Math.abs(off(p)) > .3).length; run(4);
    let n = 0, high = 0, worst = 0; run(60, () => { if (P.frame % 10) return; for (const p of P.list) { if (p.moves && !p.run) continue; const d = Math.abs(off(p)); n++; if (d > .25) high++; worst = Math.max(worst, d); } });
    assert.ok(n > 1000, `${n} looks`); assert.ok(high / n < .002, `${high} of ${n} looks off the ground, up to ${worst.toFixed(2)} m (${before} people stood wrong when it came)`);
  }
});

test('a run club, whoever stands there and whoever walks by get onto ground that is built under them', () => {
  const P = crowd(7), me = { x: 141, y: 583, z: 5, a: 0, look: 0, v: 0, walk: true, high: 0 }; let first = null, n = 0, high = 0, again = false;
  P.scenes.events = new Events(P.scenes, { events: [{ what: 'run', name: 'Test', weekdays: [0, 1, 2, 3, 4, 5, 6], hours: [[0, 24]], people: [8, 10], places: [{ name: 'Coal Harbour', at: [141, 583] }] }] }, 2027);
  for (let i = 0; i < 60 * 30; i++) {
    if (i === 240) { first = P.scenes.events.on; assert.ok(first?.cast.length > 5, 'no run club'); const [a, b, c, d] = [[101, 543], [181, 543], [181, 623], [101, 623]].map((p) => [...p, 5.2]); T.addLand([[a, b, c, null], [a, c, d, null]]); }
    P.update(1 / 30, me, now); const run = P.scenes.events.on; if (run && run !== first) again = true; if (i < 330) continue; for (const p of P.list) { if (p.moves && p.run === undefined) continue; n++; if (Math.abs(off(p)) > .25) high++; }
  }
  assert.ok(again, 'the run club kept to its old way'); assert.ok(n > 1000, `${n} looks`); assert.ok(high / n < .002, `${high} of ${n} looks off the ground`);
});
