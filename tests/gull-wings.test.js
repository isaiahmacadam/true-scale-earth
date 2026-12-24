// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Once the gull is down, its wings are folded: however it got into the air, whatever it stands or swims on, and at any picture rate.
import test from 'node:test'; import assert from 'node:assert/strict';
import { Rider } from '../src/play/rider.js'; import { Solid } from '../src/world/solid.js'; import { soar, perch, pose } from '../src/play/wings.js';

const { abs, cos, sin, hypot } = Math, SEA = 0, HIGH = 4, NONE = { go: 0, turn: 0, glance: [0, 0] };
// a quay 4 m high up to x = 0, sand below it, and the sea from x = 60 on
const ground = (x) => (x < 0 ? HIGH : x < 60 ? 1 : -5);
function world(x, a) {
  const city = new Solid({ seaLevel: SEA, extent: [-900, -900, 900, 900], grid: [-900, -900, 900, 900], tile: 250 }); city.near = () => []; const r = new Rider(city, { surface: ground, ground });
  r.sky = { water: (x) => (x < 60 ? null : SEA), sea: SEA, e: [-900, -900, 900, 900], deck: () => null, top: ground }; r.spec = { bird: true }; r.obstacles = []; perch(r, x, 0, a, ground(x)); return r;
}
const shape = () => ({ size: 1, open: 0, legs: 1, tread: 1, power: 0, beat: 0, bank: 0, pitch: 0, stride: 0, neck: .5, head: 0 });
// the ways into the air
const UP = { 'taking off': (go) => go(1.2, { hop: true }), 'a good run': (go, r) => { for (let i = 0; i < 90 && !r.fl.up; i++) go(1 / 30, { go: 1, fast: true }); }, 'over the edge': (go, r) => { for (let i = 0; i < 90 && !r.fl.up; i++) go(1 / 30, { go: 1, fast: r.x > -2.6 }); go(.5, { hop: true }); } };
for (let d = 1; d < 3; d += .25) UP[`running over the edge, ${d} m before it`] = (go, r) => { r.x = -d; for (let i = 0; i < 90 && !r.fl.up; i++) go(1 / 30, { go: 1, fast: true }); go(1.2, { hop: true }); };
// and what it comes down on. A lamp, somebody's head, a roof of a bus that drives
const spot = (r, move) => { const p = { x: r.x + cos(r.a) * 9, y: r.y + sin(r.a) * 9, z: r.z - 1.5 }, x0 = p.x; let t = 0; if (move) p.at = () => ({ x: p.x, y: p.y, z: p.z }); return { p, tick: (dt) => { t += dt; if (move) p.x = x0 + Math.min(t, 40) * move; } }; };
const DOWN = { 'a lamp': (r) => spot(r, 0), 'the head of somebody who walks on': (r) => spot(r, 1.4), 'the ground': () => null, 'the sea': (r) => { r.x = 75; r.z = 3; r.fl.perch = null; return null; } };

test('down on whatever it is, however it took off, the wings are folded and the body is at rest', () => {
  const bad = []; let n = 0; for (const fps of [60, 30, 11, 5]) for (const up in UP) for (const down in DOWN) {
    const r = world(-6, 0), g = shape(); let s = null; const go = (time, inp) => { for (let t = 0; t < time - 1e-6; t += 1 / fps) { s?.tick(1 / fps); soar(r, 1 / fps, { ...NONE, ...inp }); pose(r, g, 1 / fps); } };
    go(.2, {}); UP[up](go, r); const name = `${up}, then ${down}, at ${fps} pictures a second`; if (!r.fl.up) { bad.push(`${name}: never took off`); continue; } assert.ok(g.open > .3, `${name}: ${g.open} open in the air`); go(1.1, {}); s = DOWN[down](r); r.fl.spots = () => (s ? [s.p] : []); for (let i = 0; i < 20 * fps && r.fl.up; i++) go(1 / fps, { go: -1 });
    if (r.fl.up || !!s !== !!r.fl.perch) { bad.push(`${name}: ${r.fl.up ? 'never came down' : 'landed beside it'}`); continue; } n++; go(2.5, {}); const rest = { open: 0, legs: 1, tread: 1, power: 0, bank: 0, pitch: 0 }; for (const k in rest) if (abs(g[k] - rest[k]) > .03) bad.push(`${name}: ${k} is ${g[k].toFixed(2)}`); if (abs(g.v) > .02 + (down === 'the sea' ? .1 : 0)) bad.push(`${name}: ${g.v} m/s`);
  }
  assert.ok(n > 150, `${n} landings`); assert.deepEqual(bad, []);
});

test('put down somewhere else on the map it still finds lamps and heads to land on', () => {
  const r = world(-6, 0), spots = () => []; r.fl.spots = spots; perch(r, 20, 0, 0); assert.equal(r.fl.spots, spots);
});
