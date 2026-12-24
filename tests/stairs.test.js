// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Outdoor stairs (src/world/stairs.js): steps follow the ground, none of it shows through them, and landings stay level.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib';
import { parse } from '../src/city/format.js'; import { landOf } from '../tools/rock.mjs'; import { Site } from '../src/world/site.js'; import { flight, stairs } from '../src/world/stairs.js';

// 3 m up in 6 m, 2 m level, and again 1.5 m up in 3 m, with 4 m of level street before it
const hill = ([x]) => x < 4 ? 0 : x < 10 ? (x - 4) / 2 : x < 12 ? 3 : x < 15 ? 3 + (x - 12) / 2 : 4.5;

test('a flight begins at its first step, rises evenly, and has its landing where the ground is level', () => {
  const f = flight(hill, [0, 3, 0, 0, 18, 0]), gaps = f.risers.slice(1).map((d, i) => d - f.risers[i]); assert.equal(f.risers.length, 27); assert.ok(f.risers[0] > 3.4 && f.risers[0] < 4.2, `${f.risers[0]}`); assert.ok(f.L < 15.6);
  assert.equal(gaps.filter((g) => g > 1).length, 1); assert.ok(gaps.every((g) => g > .2)); assert.ok(Math.abs(f.z1 - 4.5) < .02);
  assert.deepEqual(flight(hill, [0, 3, 18, 0, 0, 0]).risers.map((d) => d.toFixed(2)), f.risers.map((d) => d.toFixed(2)), 'the way the line is drawn makes no difference');
  assert.equal(flight(() => 2, [0, 3, 0, 0, 9, 0]), null, 'no steps on level ground');
});

test('whoever walks up the stairs stands on them, not in them', () => {
  const s = new Site({ level: (x, y) => hill([x, y]) - .15 }); stairs(s, [[0, 3, 0, 0, 18, 0]]); let was = -1;
  assert.ok(s.tiles.length, 'the game takes the ground to walk on from the tiles of a model');
  for (let x = 4.2; x < 14.5; x += .1) { const z = s.land.at(x, .5, was + .5); assert.ok(z !== null && z >= was - .01, `${x}`); assert.ok(z > hill([x]) - .02 && z < hill([x]) + .4, `${x}: ${z}`); was = z; }
});

test('a flight up to a bridge climbs to the height it is given, not along the ground', () => {
  const s = new Site({ level: () => 12 }), [f] = stairs(s, [], [[0, 2.4, 1, 20, 12.2, 0, 0, 14, 0]]); assert.ok(Math.abs(f.z0 - 12.2) < .1 && Math.abs(f.z1 - 20) < .1, `${f.z0} to ${f.z1}`);
  const z = s.land.at(7, 0, 17); assert.ok(z > 15.5 && z < 16.8, `half way up one stands at ${z}`);
});

test('a flight that another model stands on by the time you come back is left out, and nothing breaks', () => {
  let built = false; const land = { level: (x, y) => built && x > 6 && x < 9 ? 20 : hill([x, y]) - .15 }, s = new Site(land); assert.equal(stairs(s, [[0, 3, 0, 0, 18, 0]]).length, 1);
  const makes = s.extra.flatMap((o) => o.userData.makes || []), parts = () => { const d = new Site(land); for (const make of makes) make(d); return d.kit.parts.length; };
  assert.ok(parts() > 0, 'it is drawn while there is room for it'); built = true; assert.equal(parts(), 0);
});

test('a folded ramp is walked up run by run, and its railings stop whoever leaves it', () => {
  const plates = [[[0, 0, 10], [10, 0, 10.5], [10, 2, 10.5], [0, 2, 10]], [[0, 2, 11], [10, 2, 10.5], [10, 4, 10.5], [0, 4, 11]]], s = new Site({ level: () => 8 }); stairs(s, [], [], [{ plates, rails: [[[0, 0, 10], [10, 0, 10.5]]] }]);
  assert.ok(Math.abs(s.land.at(5, 1, 10.6) - 10.25) < .02); assert.ok(Math.abs(s.land.at(5, 3, 11) - 10.75) < .02, 'the run beside it lies higher'); assert.ok(s.rails.length, 'a railing to bump into');
});

test('in the city no ground shows through the steps', () => {
  const base = new URL('../public/data/vancouver/', import.meta.url), man = JSON.parse(readFileSync(new URL('city.json', base))), b = gunzipSync(readFileSync(new URL('terrain.bin', base))), s = new Site(landOf(parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)), man, base)), h = ([x, y]) => s.height([x, y]);
  const list = JSON.parse(readFileSync(new URL('../cities/vancouver/models/outdoor-stairs.json', import.meta.url))).flights, made = list.map((r) => flight(h, r)).filter(Boolean); assert.ok(made.length > 200, `${made.length} flights`);
  for (const f of made) f.risers.forEach((d, k) => { const e = f.risers[k + 1] ?? f.L; for (const t of [.1, .5, .9]) for (const u of [-.45, 0, .45]) { const p = f.at(d + (e - d) * t, u * f.wide); assert.ok(h(p) < f.z0 + (k + 1) * f.rise + .12, `step ${k + 1} at ${p.map((v) => v.toFixed(1))}`); } });
});
