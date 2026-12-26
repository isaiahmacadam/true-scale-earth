// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Carrying on after a reload: exactly where you were, in the air as well, and never in the water, in a building or under the ground.
import { KEEL, loosen } from '../src/play/contact.js'; import test from 'node:test';
import assert from 'node:assert/strict';
import { Rider } from '../src/play/rider.js'; import { VEHICLES } from '../src/play/vehicles.js'; import '../src/play/flight.js'; import { Garage } from '../src/play/garage.js'; import { capture, deckAt, dry, latest, refuge, resume, stands, within } from '../src/play/resume.js'; import { around, man } from './world.js';

const W = await around({ x: 270, y: 670 }, ['convention-centre-grounds', 'harbour-flight-centre', 'convention-centre-west']), { T, city, berth, sky, streets } = W, sea = man.seaLevel, KINDS = ['walk', 'bike', 'scooter', 'seaplane'];
const NONE = { go: 0, turn: 0, sharp: 0, fast: false, pitch: 0 }, model = (o) => ({ g: { visible: false }, pose() {}, moor() {}, ...o });
const fresh = () => { const r = new Rider(city, T); r.sky = sky; r.berth = berth; r.refuge = (x, y) => { const n = dry(r, streets, x, y); return n && [n.x, n.y, n.a]; }; const garage = new Garage({ bike: model(), scooter: model(), seaplane: model({ stays: true }) }, r, 'bike'); return { r, garage }; };
const save = (o) => ({ when: Date.now(), kind: 'bike', land: 'bike', x: 0, y: 0, z: 5, a: 0, v: 0, up: false, good: null, moored: null, ...o });
const run = (r, s, each) => { for (let t = 0; t < s; t += 1 / 60) { r.update(1 / 60, NONE); if (r.lost) return t; each?.(t); } return null; };
// comes back, waits two seconds with no key held, and says what is wrong with the place
function wrong(s) {
  const { r, garage } = fresh(), how = resume(r, garage, streets, s); if (!how) return 'nowhere to go'; const x = r.x, y = r.y, plane = !r.walk && r.spec.move; if (!plane && !stands(r, r.x, r.y, r.z)) return `stands at ${r.x} ${r.y} ${r.z}`;
  const lost = run(r, 2); if (lost !== null) return `lost after ${lost.toFixed(1)} s`; if (plane) return r.fl.out ? 'hit something' : r.fl.up || sky.water(r.x, r.y) !== null ? null : 'a plane on land';
  if (Math.hypot(r.x - x, r.y - y) > 1) return `pushed ${Math.hypot(r.x - x, r.y - y).toFixed(1)} m`; const g = T.surface(r.x, r.y, r.z + .6); return g < sea + .2 ? 'in the water' : r.z < g - .2 ? 'under the ground' : within(city, r.x, r.y, r.z) ? 'in a building' : null;
}

test('a flight goes on at the same place, height, heading and speed, level, with no key held', () => {
  const { r, garage } = fresh(); r.walk = false; r.spec = VEHICLES.seaplane; garage.last = 'seaplane'; assert.equal(resume(r, garage, streets, save({ kind: 'seaplane', land: 'scooter', up: true, x: 300, y: 1100, z: 140, a: .4, v: 88 })), 'same');
  const s = JSON.parse(JSON.stringify(capture(r, garage, { hour: 21, weather: 'rain' }))), b = fresh(); assert.equal(resume(b.r, b.garage, streets, s), 'same'); assert.deepEqual([b.r.x, b.r.y, b.r.z, b.r.a, b.r.v, b.garage.now, b.garage.land], [300, 1100, 140, .4, 88, 'seaplane', 'scooter']); assert.deepEqual([s.hour, s.weather], [21, 'rain']);
  let low = 1e9, high = -1e9; assert.equal(run(b.r, 20, () => { low = Math.min(low, b.r.z); high = Math.max(high, b.r.z); }), null); assert.ok(b.r.fl.up && high - low < 4 && Math.abs(b.r.lean) < .05, `between ${low} and ${high} m`); assert.ok(Math.abs(b.r.v - VEHICLES.seaplane.fast) < 4, `flies on at ${b.r.v}`);
});
test('over water on the way down, right in front of a tower or lower than a roof, the plane still flies on', () => {
  assert.equal(wrong(save({ kind: 'seaplane', up: true, x: 300, y: 1100, z: sea + 3, v: 60 })), null); let n = 0; for (let x = -300; x < 900; x += 75) for (let y = 0; y < 600; y += 75) for (const a of [0, 2, 4]) { const bad = wrong(save({ kind: 'seaplane', up: true, x, y, z: 45, a, v: 70 })); assert.equal(bad, null, `${x} ${y} ${a}: ${bad}`); n++; } assert.ok(n > 300);
});
test('what was reported: flying over the harbour, back on a scooter', () => { for (const kind of ['walk', 'bike', 'scooter']) for (const z of [NaN, -3, sea, 120]) { const s = save({ kind, x: 300, y: 1100, z }), { r, garage } = fresh(); assert.equal(resume(r, garage, streets, s), 'moved'); assert.equal(wrong(s), null); assert.equal(garage.now, kind); } });
test('no note or a bad one: every start anywhere on the map, in every vehicle, is dry and clear', () => {
  const [x0, y0, x1, y1] = man.extent; let seed = 5, moved = 0; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, bad = [];
  for (let i = 0; i < 600; i++) { const near = i % 2, s = save({ kind: KINDS[i % 4], up: i % 8 === 3, x: near ? -130 + rnd() * 800 : x0 - 400 + rnd() * (x1 - x0 + 800), y: near ? 270 + rnd() * 800 : y0 - 400 + rnd() * (y1 - y0 + 800), z: rnd() * 60 - 5, a: rnd() * 6, v: rnd() * 90 }), w = wrong(s); if (w) bad.push(`${s.kind} ${s.x.toFixed()} ${s.y.toFixed()} ${s.z.toFixed()}: ${w}`); }
  assert.deepEqual(bad, []);
});
test('docks, ramps, bridges and roofs keep the height you were at', () => {
  const deck = streets.list.find((s) => s.deck && s.n > 2 && T.deck(s.p[2], s.p[3]) - T.ground(s.p[2], s.p[3]) > 12), up = T.deck(deck.p[2], deck.p[3]);
  for (const [name, x, y, z] of [['dock', 344.2, 662, .97], ['ramp', 305.6, 634.4, 2.2], ['platform', 316, 616, 3.5], ['bridge', deck.p[2], deck.p[3], up]]) for (const kind of ['walk', 'bike', 'scooter']) { const { r, garage } = fresh(); assert.equal(resume(r, garage, streets, save({ kind, x, y, z })), 'same', name); assert.ok(Math.abs(r.z - z) < .4, `${name}: ${r.z}`); assert.equal(run(r, 2), null, name); assert.ok(Math.abs(r.z - z) < .4, `${name} after a while: ${r.z}`); }
});
const OVER = (() => { for (const s of streets.list) if (s.deck && s.half > 5) for (let i = 0; i < s.n - 1; i++) for (let k = 0; k < 1; k += .1) { const x = s.p[i * 2] + (s.p[i * 2 + 2] - s.p[i * 2]) * k, y = s.p[i * 2 + 1] + (s.p[i * 2 + 3] - s.p[i * 2 + 1]) * k; if (T.ground(x, y) < sea - 1 && T.deck(x, y) > sea + 8 && T.rideable(x, y)) return [x, y]; } })();      // the middle of a bridge over water
test('the last good spot on a bridge is up on the bridge, not in the water below it', () => {
  const [x, y] = OVER, z = T.deck(x, y), { r, garage } = fresh(); resume(r, garage, streets, save({ x, y, z })); r.good = null; run(r, 1); assert.ok(r.good, 'remembers the bridge'); const good = r.good; assert.ok(refuge(r, streets, 0, 0, good) && Math.abs(r.z - z) < .5, `${r.z} instead of ${z}`);
  Object.assign(r, { good, z: sea - 1, base: sea - 1, floor: sea - 1 }); r.update(1 / 60, NONE); assert.ok(r.lost && Math.abs(r.lost.z - z) < .5, 'and the way back out of the water leads up there');
});
test('without a good spot to go back to, the water still lets nobody go', () => { const { r } = fresh(); r.place(300, 1100); r.good = undefined; r.update(1 / 60, NONE); assert.ok(r.lost?.wet && stands(r, r.lost.x, r.lost.y, T.ground(r.lost.x, r.lost.y) + .3)); });
test('afloat it stays afloat, and a plane left at a shore still waits there', () => {
  const { r, garage } = fresh(); assert.equal(resume(r, garage, streets, save({ kind: 'seaplane', x: 300, y: 1100, z: sea })), 'same'); assert.ok(!r.fl.up && garage.now === 'seaplane'); const w = fresh(); resume(w.r, w.garage, streets, save({ kind: 'walk', x: 344.2, y: 662, z: .97, moored: { x: 300, y: 1100, a: 1 } })); assert.deepEqual(w.r.moored, { x: 300, y: 1100, a: 1 });
});
test('only a recent, whole note counts, and the newest one wins', () => {
  const now = Date.now(), a = save({ x: 1, when: now - 5000 }), b = save({ x: 2, when: now - 1000 }); assert.equal(latest([a, null, b], now), b); assert.equal(latest([save({ when: now - 3 * 3600e3 }), save({ x: null }), { x: 3, y: 4, a: 0, playing: true }, undefined], now), null);
  const { r, garage } = fresh(); r.walk = false; r.spec = VEHICLES.seaplane; resume(r, garage, streets, save({ kind: 'seaplane', up: true, x: 300, y: 1100, z: 140, v: 60 })); loosen(r, r.fl); const s = capture(r, garage); assert.ok(s.up && s.v > 40, 'knocked about in the air counts as flying');
  r.place(300, 1100); r.fl.ground = true; r.z = T.ground(-500, -300) + KEEL; r.x = -500; r.y = -300; r.v = 0; const g = fresh(); assert.equal(resume(g.r, g.garage, streets, capture(r, garage)), 'same'); assert.ok(g.r.fl.ground && Math.abs(g.r.z - r.z) < .5, 'and on land it stays on land');
});
test('a tap on a bridge on the map puts you on its deck, beside the traffic, and a tap beside it does not', () => {
  const { r } = fresh(), high = {}; for (const s of streets.list) for (let i = 0; s.deck && s.name && i < s.n - 1; i++) {
    const [ax, ay, bx, by] = s.p.subarray(i * 2, i * 2 + 4), L = Math.hypot(bx - ax, by - ay); for (let d = 10; d < L; d += 40) {
      const x = ax + (bx - ax) * d / L, y = ay + (by - ay) * d / L, up = T.surface(x, y, 1e3) - T.ground(x, y); if (up < 6 || streets.near(x, y, 60).some((e) => !e.s.deck && e.d < 14)) continue;
      for (const side of [-4, 4]) { const q = deckAt(r, streets, x + (by - ay) / L * side, y - (bx - ax) / L * side), o = high[s.name] ||= { n: 0, path: 0 }; assert.ok(q, `${s.name}: no place on the bridge at ${x.toFixed()} ${y.toFixed()}`);
        assert.ok(q.z > T.ground(q.x, q.y) + 2 && Math.hypot(q.x - x, q.y - y) < 60, `${s.name}: a tap at ${x.toFixed()} ${y.toFixed()} ends at ${q.x.toFixed()} ${q.y.toFixed()} ${q.z.toFixed(1)}`); for (const walk of [true, false]) { r.walk = walk; r.place(q.x, q.y, null, q.z); assert.ok(Math.abs(r.z - q.z) < .3, `${s.name}: put at ${r.z}, not at ${q.z}`); }
        o.n++; const e = streets.near(q.x, q.y, 30).find((e) => e.s === s); if (e && e.d > s.half) o.path++; } } }
  for (const n of ['Lions Gate Bridge', 'Burrard Street Bridge', 'Granville Bridge', 'Cambie Street Bridge', 'Georgia Viaduct', 'Dunsmuir Viaduct']) assert.ok(high[n]?.n > 9 && high[n].path > high[n].n * .6, `${n}: ${JSON.stringify(high[n])}`);
  assert.equal(deckAt(r, streets, 180, 250), null); assert.equal(deckAt(r, streets, NaN, 0), null);
});
