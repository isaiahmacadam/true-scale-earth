// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Wherever the helicopter can set down, one can also get out. Tried on the real map: the forest of Stanley Park, its shore, streets, roofs, a beach and the suburbs.
import test from 'node:test'; import assert from 'node:assert/strict';
import { VEHICLES } from '../src/play/vehicles.js'; import { beside, climbOut, settle } from '../src/play/hover.js'; import { ashore, docked, float } from '../src/play/flight.js'; import { KEEL, floor } from '../src/play/contact.js'; import { within as indoors } from '../src/play/resume.js'; import { Rider } from '../src/play/rider.js'; import { around, man } from './world.js';

// the middle of the lake in the forest, 4 ha: not a place for a plane, so the maps call its bed land
const POND = [-1314, 2168], QUAY = [-1025, -1150], KEYS = { go: 0, turn: 0, sharp: 0, fast: false, pitch: 0, side: 0 }, { hypot, max } = Math, HALF = 90, EACH = +process.env.SPOTS || 36, PLACES = [['the forest of Stanley Park', -1500, 2000], ['the east of Stanley Park', -950, 1800], ['the shore of the forest', -2350, 1700], ['downtown', 300, 0], ['the West End and its beach', -1000, 350], ['the lake in the forest', ...POND], ['a quiet neighbourhood', -1500, -2200], ['a neighbourhood with many trees', -3900, -2500]];
let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, S = man.tile, W = await around((x, y) => [...PLACES, ['', ...QUAY]].some(([, u, v]) => x < u + HALF + 20 && x + S > u - HALF - 20 && y < v + HALF + 20 && y + S > v - HALF - 20), []), { T, city, sky } = W;
const copter = (x, y, z) => { const r = new Rider(city, T); r.sky = sky; r.spec = VEHICLES.helicopter; r.walk = false; settle(r, x, y, rnd() * 6.28); Object.assign(r, { x, y, z }); Object.assign(r.fl, { up: true, ground: false, wet: null, gas: .5, power: 1, hold: z, bar: null, look: 0 }); return r; };
// down with S held, until it stands or hangs still. Says how it ended and how it slowed down
const down = (r) => { let still = 0, t = 0, was = 0, jerk = 0; for (; t < 40 && r.fl.up && still < 1.5; t += 1 / 30) { r.update(1 / 30, { ...KEYS, go: -1 }); if (r.fl.up) { if (!r.bump && r.fl.bar !== null) jerk = max(jerk, Math.abs(r.fl.vz - was) * 30); was = r.fl.vz; } still = Math.abs(r.fl.vz) < .06 && t > 1 ? still + 1 / 30 : 0; } return { t, jerk }; };

for (const [name, X, Y] of PLACES) test(`${name}: every landing has a way out, and where there is none it stays in the air`, (t) => {
  const bad = [], n = { stand: 0, hang: 0, float: 0, slide: 0 }; for (let i = 0; i < EACH; i++) {
    const x = X + (rnd() * 2 - 1) * HALF, y = Y + (rnd() * 2 - 1) * HALF, tops = [0, 1, 2, 3, 4, 5, 6, 7].map((k) => sky.top(x + Math.cos(k * .785) * 5, y + Math.sin(k * .785) * 5)), r = copter(x, y, max(sky.top(x, y), ...tops) + 9), { t: s, jerk } = down(r), f = r.fl, check = (ok, what) => { if (!ok) bad.push(`${x.toFixed(1)}, ${y.toFixed(1)}: ${what}`); return ok; };
    if (f.up) { const free = f.bar === null; n[free ? 'slide' : 'hang']++; check(!r.lost && (s < 39 || free), `neither down nor at rest, ${r.z}, ${f.bar}`); check(free || jerk < 14, `stops with a jerk, ${jerk} m/s²`); const g = T.ground(r.x, r.y), top = sky.top(r.x, r.y); if (!free && !sky.hard(r.x, r.y) && top > g + 8) check(r.z > top - 3.5 || r.z < g + 4, `in the crowns at ${r.z}, which reach ${top}`); continue; }
    if (f.wet !== null) { n.float++; continue; } n.stand++; check(sky.pond(r.x, r.y, r.z) === null, 'stands on a lake'); for (let k = 0; k < 60 && Math.abs(r.v) > .1; k++) r.update(1 / 30, KEYS); if (f.up) { n.stand--; n.slide++; continue; } const z = r.z, from = [r.x, r.y]; if (!check(climbOut(r), `stands at ${z}, and nobody gets out, ${r.v} m/s, ${f.up}`)) continue; check(beside(r), 'nobody gets in again from there'); check(!shut(r.x, r.y, r.z), `out ${shut(r.x, r.y, r.z)}, at ${r.x.toFixed(1)}, ${r.y.toFixed(1)}, ${r.z.toFixed(1)}`); const far = hypot(r.x - from[0], r.y - from[1]); check(far < 6.1 && Math.abs(r.z - z) < 1.7, `out ${far} m away, at ${r.z} instead of ${z}`);
    for (let k = 0; k < 30; k++) r.update(1 / 30, KEYS); check(!r.lost && Math.abs(r.z - z) < 2.2, `nobody can stand there: ${r.z} instead of ${z}, out at ${r.x.toFixed(1)}, ${r.y.toFixed(1)}`);
  }
  t.diagnostic(`${name}: ${n.stand} stand, ${n.hang} stay above, ${n.float} on water, ${n.slide} slide off an edge`); assert.deepEqual(bad, []);
});
// inside a building: below its roof, within its outline, or with a wall closer than a shoulder
const shut = (x, y, z) => { const top = city.roof(x, y, 1e4); return top > z + 1.1 && indoors(city, x, y, z) || !(Math.abs(top - z) < 1.1) && indoors(city, x, y, z) ? 'inside a building' : city.atWall(x, y, z) ? 'into a wall' : ''; };
const tight = (r) => (hypot(...r.collide(r.x, r.y, .33)) > .06 ? 'against something' : '');
test('out of the seaplane beside a tower you stand on the street, not inside of it', () => {
  for (const [x, y] of [[210, -9]]) for (let k = 0; k < 8; k++) { const r = new Rider(city, T); r.sky = sky; r.spec = VEHICLES.seaplane; r.walk = false; float(r, x, y, k * Math.PI / 4); r.z = T.ground(x, y) + KEEL; Object.assign(r.fl, { ground: true, up: false, wet: null }); assert.ok(ashore(r)); assert.equal(shut(r.x, r.y, r.z), '', `turned ${k}: out at ${r.x.toFixed(1)}, ${r.y.toFixed(1)}, ${r.z.toFixed(2)}`); }
});
test('from any roof, also a lower one inside of a higher building, one gets out into the open', (t) => {
  const bad = []; let n = 0, none = 0, home = 0; const go = (x, y, a, z) => { const r = new Rider(city, T); r.sky = sky; r.spec = VEHICLES.seaplane; r.walk = false; float(r, x, y, a); r.z = z + KEEL; Object.assign(r.fl, { ground: true, up: false, wet: null }); n++; if (!ashore(r)) { none++; return; } if (!r.moored) home++; const at = `${x.toFixed(1)}, ${y.toFixed(1)}, ${z.toFixed(1)}: out at ${r.x.toFixed(1)}, ${r.y.toFixed(1)}, ${r.z.toFixed(1)}`; const wrong = () => shut(r.x, r.y, r.z) || (docked(r) || !r.moored ? '' : 'nobody gets in again'); let what = wrong(); if (!what) { for (let k = 0; k < 30; k++) r.update(1 / 30, KEYS); what = wrong(); } if (what) bad.push(`${at}, ${what}`); };
  for (let k = 0; k < 8; k++) for (const z of [151.8, city.roof(190, 137.4, 1e4)]) go(190, 137.4, k * Math.PI / 4, z); for (let k = 0; k < 8; k++) go(108.9, 13.5, k * Math.PI / 4, 34.35 - KEEL);
  for (const [, X, Y] of PLACES) for (let i = 0; i < 1200; i++) { const x = X + (rnd() * 2 - 1) * HALF, y = Y + (rnd() * 2 - 1) * HALF; for (let z = city.roof(x, y, 1e4), k = 0; k < 3 && z > T.ground(x, y) + 2; z = city.roof(x, y, z - .5), k++) go(x, y, rnd() * 6.28, z); }
  t.diagnostic(`${n} roofs, ${none} without a way out, ${home} from where the plane goes back to its dock`); assert.ok(n > 1500 && !none && home < n * .04); assert.deepEqual(bad, []);
});
test('a gull and a plane at the shore put nobody into a wall', async () => {
  Object.assign(globalThis, { matchMedia: () => ({ matches: false, addEventListener() {} }), addEventListener() {}, innerWidth: 1280, innerHeight: 800, devicePixelRatio: 1 }); const { Seagull } = await import('../src/play/seagull.js'), bad = []; let gulls = 0, planes = 0;
  // aimed so that the first place each of them tries lies right on a wall or a rail: the gull beside houses, the plane on False Creek
  const walls = (X, Y) => { const all = new Set(); for (let u = -HALF; u < HALF; u += 8) for (let v = -HALF; v < HALF; v += 8) for (const q of city.wallsNear(X + u, Y + v)) if (q.kind !== 3) all.add(q); return [...all].filter((_, i, l) => i % Math.ceil(l.length / 1500) === 0); };
  for (const kind of ['gull', 'plane']) for (const [X, Y] of kind === 'gull' ? [[300, 0], [-1000, 350]] : [QUAY]) for (const q of walls(X, Y)) for (let k = 0; k < 4; k++) {
    const a = k * Math.PI / 2 + .3, d = kind === 'gull' ? .7 : 6, u = (q.ax + q.bx) / 2, v = (q.ay + q.by) / 2, x = u - Math.cos(a) * d, y = v - Math.sin(a) * d, z = T.surface(x, y, T.ground(x, y) + 1); if (kind === 'gull' ? shut(x, y, z) || sky.water(x, y) !== null : sky.water(x, y) === null) continue;
    const r = new Rider(city, T); r.sky = sky; r.walk = false; r.spec = VEHICLES.seaplane; float(r, x, y, kind === 'gull' ? a + Math.PI : a); if (kind === 'gull') { r.z = z; Object.assign(r.fl, { ground: true, up: false, wet: null, perch: null }); }
    if (!(kind === 'gull' ? Seagull.prototype.leave.call({ game: { ui: { cut() {} } }, stall: {}, done() {} }, r) : ashore(r))) continue; if (kind === 'gull') gulls++; else planes++; const what = shut(r.x, r.y, r.z) || tight(r); if (what) bad.push(`${kind} from ${x.toFixed(1)}, ${y.toFixed(1)}: ${what}`);
  }
  for (let i = 0; i < 1500; i++) { const x = QUAY[0] + (rnd() * 2 - 1) * HALF, y = QUAY[1] + (rnd() * 2 - 1) * HALF; if (sky.water(x, y) === null) continue; const r = new Rider(city, T); r.sky = sky; r.walk = false; r.spec = VEHICLES.seaplane; float(r, x, y, rnd() * 6.28); if (!ashore(r)) continue; planes++; const what = shut(r.x, r.y, r.z) || tight(r); if (what) bad.push(`plane from ${x.toFixed(1)}, ${y.toFixed(1)}: ${what}`); }
  assert.deepEqual(bad, []); assert.ok(gulls > 50 && planes > 50, `${gulls} gulls, ${planes} planes`);
});
// the seaplane stops where its floats come to rest, also on land, so there it always finds a way out, between trees too
test('the seaplane on land: you get out wherever it has come to rest', (t) => {
  const bad = []; let n = 0; for (const [, X, Y] of PLACES) for (let i = 0; i < EACH; i++) {
    const x = X + (rnd() * 2 - 1) * HALF, y = Y + (rnd() * 2 - 1) * HALF; if (sky.water(x, y) !== null) continue; const r = new Rider(city, T); r.sky = sky; r.spec = VEHICLES.seaplane; r.walk = false; const z = floor(r, x, y, sky.hard(x, y) ? sky.top(x, y) + 1 : T.ground(x, y) + 1); float(r, x, y, rnd() * 6.28); r.z = z + KEEL; Object.assign(r.fl, { ground: true, up: false, wet: null }); n++;
    if (!ashore(r)) { bad.push(`${x.toFixed(1)}, ${y.toFixed(1)}: stands at ${z}, and nobody gets out`); continue; } const out = r.z, what = shut(r.x, r.y, r.z); if (what) bad.push(`${x.toFixed(1)}, ${y.toFixed(1)}: out ${what} at ${r.x.toFixed(1)}, ${r.y.toFixed(1)}, ${r.z.toFixed(1)}`); for (let k = 0; k < 30; k++) r.update(1 / 30, KEYS); if (sky.pond(r.x, r.y, r.z) !== null) bad.push(`${x.toFixed(1)}, ${y.toFixed(1)}: out into a lake`); if (!docked(r) && r.moored) bad.push(`${x.toFixed(1)}, ${y.toFixed(1)}: nobody gets in again`); if (hypot(r.x - x, r.y - y) > 200) bad.push(`${x.toFixed(1)}, ${y.toFixed(1)}: thrown far away`); if (Math.abs(r.z - out) > 2.2) bad.push(`${x.toFixed(1)}, ${y.toFixed(1)}: nobody can stand there: ${r.z} instead of ${out}`);
  }
  t.diagnostic(`the seaplane: ${n} places on land`); assert.deepEqual(bad, []);
});
test('a gull and a plane that end on a small lake put you on its shore, and wait where they belong', async () => {
  Object.assign(globalThis, { matchMedia: () => ({ matches: false, addEventListener() {} }), addEventListener() {}, innerWidth: 1280, innerHeight: 800, devicePixelRatio: 1 }); const { Seagull } = await import('../src/play/seagull.js');
  let n = 0; for (let i = 0; i < 40; i++) {
    const x = POND[0] + (rnd() * 2 - 1) * HALF, y = POND[1] + (rnd() * 2 - 1) * HALF, z = T.surface(x, y, T.ground(x, y) + 1); if (sky.pond(x, y, z) === null) continue; n++;
    for (const kind of ['gull', 'plane']) {
      const r = new Rider(city, T); r.sky = sky; r.walk = false; r.spec = VEHICLES.seaplane; float(r, x, y, 1); r.z = kind === 'gull' ? z : z + KEEL; Object.assign(r.fl, { ground: true, up: false, wet: null, perch: null }); const stall = { left: null };
      assert.ok(kind === 'gull' ? Seagull.prototype.leave.call({ game: { ui: { cut() {} } }, stall, done() {} }, r) : ashore(r), `${kind} at ${x}, ${y}`); assert.equal(kind === 'gull' ? stall.left : r.moored, null);
      for (let k = 0; k < 30; k++) r.update(1 / 30, KEYS); assert.ok(r.walk && !r.lost && sky.pond(r.x, r.y, r.z) === null && hypot(r.x - x, r.y - y) < 160, `${kind} at ${x.toFixed()}, ${y.toFixed()}: out at ${r.x.toFixed()}, ${r.y.toFixed()}`);
    }
  }
  assert.ok(n > 15, `${n} places on the lake`);
});
