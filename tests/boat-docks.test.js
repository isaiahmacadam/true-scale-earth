// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The boats to take in the real city, among the private boats: at each of their places there is room, one can be boarded from the dock and
// left again, and gets out to open water. They all lie there at once. And driven at random through False Creek a boat is never stuck.
// That there is one at every dock that people can walk onto is checked by tools/find-berths.mjs.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib'; import { Scene } from 'three';
import { Garage } from '../src/play/garage.js'; import { Rider } from '../src/play/rider.js'; import { VEHICLES } from '../src/play/vehicles.js'; import { moorings, room, settle } from '../src/play/boating.js'; import { parse } from '../src/city/format.js'; import { readBoats } from '../src/world/fleet.js';
import { around, man } from './world.js'; import { covered, wayOut } from '../tools/find-berths.mjs';

const { berths } = JSON.parse(readFileSync(new URL('../cities/vancouver/boats.json', import.meta.url))), S = VEHICLES.motorboat, KEYS = { go: 0, turn: 0, sharp: 0, fast: false }, { abs, cos, hypot, max, sin } = Math, raw = gunzipSync(readFileSync(new URL('../public/data/vancouver/marinas.bin', import.meta.url)));
Object.assign(man, readBoats(parse(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength)))); const W = await around((x, y, s) => (x + s > -770 && x < 950 && y + s > -2000 && y < -700) || berths.some(([X, Y]) => X > x - 70 && X < x + s + 70 && Y > y - 70 && Y < y + s + 70), man.models), sea = W.sky.sea;
const model = (o) => ({ g: { visible: false }, pose() {}, moor(b, z) { this.at = b; this.z = z; }, ...o }), visit = ({ T, city, sky }) => { const r = new Rider(city, T); r.sky = sky; sky.man = man; r.limit = 45; return r; }, garage = (r, more) => new Garage({ bike: model(), scooter: model(), ...more }, r, 'bike');
const place = ([x, y, a]) => ({ x: x + sin(a) * 1.2, y: y - cos(a) * 1.2, a, z: sea }), on = ([x, y, a], d) => [x - sin(a) * d, y + cos(a) * d], label = ([x, y, , name]) => name || `${x}, ${y}`;

test('at every dock: aboard, out to open water, back again and ashore', () => {
  const wrong = []; for (const b of berths) {
    const r = visit(W), home = place(b), g = garage(r, { motorboat: model({ stays: true }) }), say = (ok, text) => ok || wrong.push(`${label(b)}: ${text}`); r.stall('motorboat').home = home; g.use('walk'); say(room(r, home.x, home.y, home.a), 'no room for it'); say(!covered(W.T, sea, b[0], b[1], b[2]), 'below a pier');
    const dock = on(b, .7), up = W.T.surface(...dock, sea + 3); r.place(...dock, [home.x, home.y], up); say(up > sea + .3 && up < sea + 2, `the dock is ${up} m high`); say(g.offer() === 'motorboat' && g.next() === 'motorboat' && hypot(r.x - home.x, r.y - home.y) < .1, 'not aboard');
    const far = wayOut({ t: W.T, city: W.city, sky: W.sky }, { x: b[0], y: b[1], a: b[2] }); say(far >= 25, `only ${far.toFixed(1)} m away from the dock`);
    settle(r, home.x, home.y, home.a); say(g.use('walk') === 'walk' && hypot(r.x - home.x, r.y - home.y) < 6 && abs(r.z - up) < .5, `ashore at ${r.z}`); for (let t = 0; t < 1; t += 1 / 60) r.update(1 / 60, KEYS); say(!r.lost && r.stall('motorboat').left === null, 'fell in');
  } assert.deepEqual(wrong, []); assert.ok(berths.length > 40);
});
test('a quarter of an hour at random among docks and boats', () => {
  let n = 9; const rnd = () => (n = (n * 16807) % 2147483647) / 2147483647, r = visit(W); r.walk = false; r.spec = S; settle(r, 100, -1500, 1); let k = {}, still = 0, worst = 0, aground = 0, at, back = 0, hits = 0; for (let i = 0; i < 900 * 30; i++) {
    if (i % 75 === 0) { if (hypot(r.x - 90, r.y + 1370) > 1000) settle(r, 100, -1500, rnd() * 6); k = { ...KEYS, go: rnd() < .8 ? 1 : -1, turn: Math.round(rnd() * 2 - 1), sharp: rnd() < .3 ? 1 : 0, fast: rnd() < .25 }; r.limit = k.fast ? S.top : 45; } if (still > 4 && !k.other) k = { ...KEYS, go: k.go > 0 ? -1 : 1, turn: k.turn, other: true }; r.update(1 / 30, k); if (r.note === 'bump') hits++;
    if (r.fl.load > .6 && hypot(r.v, r.fl.sway) < .1) { aground++; r.v = 0; settle(r, 100, -1500, rnd() * 6); }      // up on a beach, where it stays
    if (r.lost) { back++; settle(r, r.lost.x, r.lost.y, r.lost.a); } still = abs(r.v) < .12 ? still + 1 / 30 : 0; if (still > worst) { worst = still; at = [r.x, r.y]; } assert.ok(W.sky.water(r.x, r.y) !== null || r.fl.load > .5, `on land at ${r.x}, ${r.y}`); } assert.ok(!back && worst < 9, `still for ${worst} s at ${at}, ${back} times put back, ${hits} bumps`);
});
test('all of them lie there at once, you take the one beside you, and a tap on a marked dock puts you beside its boat', async () => {
  const ink = new Proxy({}, { get: (o, k) => o[k] ?? (() => ink), set: (o, k, v) => { o[k] = v; return true; } }); globalThis.document ||= { createElement: () => ({ getContext: () => ink }) };
  const marked = berths.filter((b) => b[4]), planks = marked.map((b) => W.T.surface(...on(b, 1), sea + 3)), r = visit(W), g = garage(r), each = [], ride = moorings({ scene: new Scene(), garage: g, rider: r, ripples: { height: () => 0, press() {}, knock() {}, churn() {} }, moving: each, sound: { learn() {}, asleep: () => true } }, berths), q = r.stall('motorboat'), tick = () => { for (let i = 0; i < 40; i++) each[0](1 / 30); };
  assert.ok(marked.length === 2 && q.all.length === berths.length); g.use('walk'); const calm = () => { for (let t = 0; t < 1; t += 1 / 60) { r.update(1 / 60, KEYS); assert.ok(!r.lost, 'in the water'); } };
  for (const [i, b] of marked.entries()) { const { x, y, z } = ride.meet(place(b)), h = q.home; assert.ok(hypot(h.x - place(b).x, h.y - place(b).y) < .01 && abs(z - planks[i]) < .12, `${label(b)}: ${z} m, the planks are at ${planks[i]}`); r.place(x, y, [h.x, h.y], z); calm(); assert.equal(g.offer(), 'motorboat', label(b)); }
  // one taken and left elsewhere stays there while another is taken, and is back at its dock once you are far away
  const [a, b] = [...berths].sort((p, o) => hypot(p[0] - marked[0][0], p[1] - marked[0][1]) - hypot(o[0] - marked[0][0], o[1] - marked[0][1])), beside = (p) => { r.place(...on(p, .7), [p[0], p[1]], sea + .6); tick(); assert.ok(hypot(q.home.x - place(p).x, q.home.y - place(p).y) < .01, label(p)); assert.equal(g.offer(), 'motorboat', label(p)); };
  beside(a); const first = q.home; q.left = { x: first.x + 4, y: first.y + 3, a: 1, z: sea }; beside(b); assert.ok(first.left && q.home !== first && !q.left, 'it waits where it was left'); r.place(berths[0][0], berths[0][1] + 5, null, sea + .6); if (hypot(first.x - r.x, first.y - r.y) < 700) r.x -= 900; tick(); assert.ok(!first.left, 'back at its dock');
});
test('a boat with nobody on board is drawn in one simple shape from 120 m on, and in full before you are close', async () => {
  const { Motorboat } = await import('../src/play/motorboat.js'), { U } = await import('../src/core/shared.js'), s = new Motorboat(new Scene()); s.moor({ x: 0, y: 0, a: 0, dry: true }, 0);
  for (const [metres, full] of [[60, true], [115, true], [125, false], [137, false]]) { U.uEye.value.set(metres, 0, 0); for (let i = 0; i < 5; i++) s.rest(1 / 60); assert.ok(s.near.visible === full && s.far.visible === !full, `${metres} m`); }
});
