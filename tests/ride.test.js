// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The ride and the jump, on a flat test ground.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Rider } from '../src/play/rider.js';
import { Solid } from '../src/world/solid.js';
import { FOOT } from '../src/settings.js';
import { parkedShare, drivingShare } from '../src/life/day.js';
import { isParked } from '../src/world/cars.js';

const wall = (x, top) => ({ ax: x, ay: -50, bx: x, by: 50, top, bot: -10 });
function rider({ walls = [], ground = () => 0 } = {}) {
  const r = new Rider({ near: () => [], wallsNear: () => walls, man: { extent: [-1e4, -1e4, 1e4, 1e4] } }, { ground, surface: ground }); r.place(0, 0, [10, 0]); return r;
}
const run = (r, s, go, each) => { for (let t = 0; t < s; t += 1 / 60) { r.update(1 / 60, { go, turn: 0 }); each?.(t); } };

for (const [mode, top] of [[30, 30], [45, 45], [60, 60], [100, 100]]) test(`reaches ${top} km/h on the flat and no more`, () => { const r = rider(); r.limit = mode; run(r, 40, 1); assert.ok(r.v * 3.6 > top - 3 && r.v * 3.6 < top + .5, `${r.v * 3.6}`); });

for (const walk of [false, true]) test(`a jump ${walk ? 'on foot' : 'on the bike'} rises about 0.6 m and comes down`, () => {
  const r = rider(); r.walk = walk; r.jump(); let up = 0, air = 0; run(r, 1.5, 0, () => { up = Math.max(up, r.z); if (r.air) air += 1 / 60; }); assert.ok(up > .55 && up < .66, `${up}`); assert.ok(air > .6 && air < .8, `${air}`); assert.equal(r.air, false); assert.ok(Math.abs(r.z) < .02);
});
test('a jump keeps the momentum, and pedalling or braking in the air does nothing', () => { const r = rider(); run(r, 8, 1); const v = r.v; r.jump(); run(r, .5, -1); assert.ok(r.air); assert.ok(Math.abs(r.v - v) < .15, `${v} ${r.v}`); });
test('holding on does not jump twice', () => { const r = rider(); r.jump(); run(r, .3, 0); r.jump(); let n = 0, was = true; run(r, 2, 0, () => { if (r.air && !was) n++; was = r.air; }); assert.equal(n, 0); });
for (const top of [1.5, 30]) for (const walk of [false, true]) test(`nobody jumps over a ${top} m wall ${walk ? 'on foot' : 'on the bike'}`, () => { const r = rider({ walls: [wall(12, top)] }); r.walk = walk; run(r, 12, 1, () => r.jump()); assert.ok(r.x < 12, `${r.x}`); });
test('riding off an edge falls with gravity', () => { const r = rider({ ground: (x) => x < 20 ? 3 : 0 }); let t = 0, up = 0; run(r, 8, 1, () => { if (r.air) t += 1 / 60; up = Math.max(up, r.z); }); assert.ok(Math.abs(t - Math.sqrt(6 / 9.81)) < .1, `${t}`); assert.ok(up < 3.05); });
const radius = (v, go, turn, sharp = 0) => { const r = rider(); r.limit = 100; r.v = v; let a = 0, d = 0; for (let t = 0; t < 1.2; t += 1 / 60) { const b = r.a, x = r.x, y = r.y; r.update(1 / 60, { go, turn, sharp }); if (t > .5) { a += Math.abs(Math.atan2(Math.sin(r.a - b), Math.cos(r.a - b))); d += Math.hypot(r.x - x, r.y - y); } } return d / a; };
for (const kmh of [15, 30, 45]) test(`braking into a turn at ${kmh} km/h is much tighter`, () => { const wide = radius(kmh / 3.6, .3, 1), tight = radius(kmh / 3.6, -1, 1); assert.ok(tight < wide * .6, `${wide} ${tight}`); });
for (const kmh of [15, 30, 45, 70]) test(`a sharp turn at ${kmh} km/h with the pedals held is much tighter`, () => { const wide = radius(kmh / 3.6, 1, 1), tight = radius(kmh / 3.6, 1, 1, 1); assert.ok(tight < wide * .6, `${wide} ${tight}`); });
test('stopped, the bike turns round on the spot in about two seconds', () => { const r = rider(); let t = 0, sum = 0, last = r.a; while (sum < Math.PI && t < 5) { r.update(1 / 60, { go: 0, turn: 1 }); sum += Math.abs(Math.atan2(Math.sin(r.a - last), Math.cos(r.a - last))); last = r.a; t += 1 / 60; } assert.ok(t > 1.2 && t < 2.6, `${t}`); assert.ok(Math.hypot(r.x, r.y) < .2); });
test('the fast boost gets to 95 km/h within ten seconds and keeps its speed over a wall-free street', () => { const r = rider(); r.limit = 100; let t = 0; while (r.v * 3.6 < 95 && t < 30) { run(r, .1, 1); t += .1; } assert.ok(t < 10, `took ${t.toFixed(1)} s`); });

// jumping over and onto things
const car = { x: 60, y: 0, z: 0, a: 0, l: 2.35, w: .95, h: 1.45, car: true }, across = { ...car, a: Math.PI / 2 };
const leap = (kmh, box, hop, at) => { const r = rider(); r.obstacles = [box]; r.limit = 100; r.v = kmh / 3.6; let top = 0, on = false, done = false; for (let t = 0; t < 8 && r.x < 90; t += 1 / 60) { if (!done && r.x > at) { r.jump(); done = true; } r.update(1 / 60, { go: .5, turn: 0, hop }); top = Math.max(top, r.z); on ||= r.on; } return { r, top, on }; };
test('without a jump a parked car stops the bike', () => { const { r } = leap(40, across, false, 1e9); assert.ok(r.x < 60, `${r.x}`); });
test('a held jump at speed clears a car that stands across the way', () => { const { r, top } = leap(80, across, true, 47); assert.ok(r.x > 89, `${r.x}`); assert.ok(top > 1.3 && top < 1.9, `${top}`); });
test('the bike can land on a car and roll off the other end', () => { const { r, on } = leap(60, car, true, 47); assert.ok(on); assert.ok(r.x > 89 && Math.abs(r.z) < .05, `${r.x} ${r.z}`); });
test('faster means a longer jump', () => { const far = (kmh) => { const r = rider(); r.limit = 100; r.v = kmh / 3.6; r.jump(); r.update(1 / 60, { go: 0, turn: 0 }); const x = r.x; while (r.air) r.update(1 / 60, { go: 0, turn: 0 }); return r.x - x; }; assert.ok(far(30) > 5 && far(60) > 1.9 * far(30) && far(100) > 1.6 * far(60), `${far(30)} ${far(60)} ${far(100)}`); });
test('a crest throws a fast bike into the air, a slow one stays down', () => { const hill = (x) => x < 100 ? 0 : x < 140 ? (x - 100) * .12 : Math.max(0, 4.8 - (x - 140) * .12); for (const [kmh, want] of [[95, true], [20, false]]) { const r = rider({ ground: hill }); r.limit = want ? 100 : 30; r.v = kmh / 3.6; r.x = 60; let air = 0; run(r, 30, .6, () => { if (r.air) air += 1 / 60; if (r.x > 230) r.v = 0; }); assert.equal(air > .3, want, `${kmh}: ${air}`); } });
test('gentle street waves never lift the wheels at 100 km/h', () => { const r = rider({ ground: (x) => .06 * Math.sin(x / 6) }); r.limit = 100; r.v = 27; let air = 0; run(r, 6, 1, () => { if (r.air) air++; }); assert.equal(air, 0); });
test('a railing stops the wheels but not a good jump', () => { for (const hop of [false, true]) { const r = rider({ walls: [{ ...wall(60, 1), kind: 2, bot: -.8 }] }); r.limit = 60; r.v = 15; let j = false; for (let t = 0; t < 6; t += 1 / 60) { if (hop && !j && r.x > 52) { r.jump(); j = true; } r.update(1 / 60, { go: .6, turn: 0, hop }); } assert.equal(r.x > 61, hop, `${hop} ${r.x}`); } });
test('off the quay: into the water, then back on land facing away from it', () => { const r = rider({ ground: (x) => x < 40 ? 2 : -3 }); r.city.man.seaLevel = .35; let lost = null; run(r, 12, 1, () => { lost ||= r.lost; }); assert.ok(lost?.wet); assert.ok(lost.x < 40 - 2); assert.ok(Math.abs(Math.abs(lost.a) - Math.PI) < .1, `${lost.a}`); });

// flying: speed carries on, whatever is lower than the wheels is cleared, and nothing leaves the bike hanging
const flight = (kmh, world, hopAt, s = 5) => { const r = rider(world); r.limit = 100; r.v = kmh / 3.6; let hung = 0, hopped = false, slowest = 1e9, high = 0; for (let t = 0; t < s; t += 1 / 60) { if (!hopped && r.x > hopAt) { r.jump(); hopped = true; } r.update(1 / 60, { go: .6, turn: 0, hop: hopped }); if (r.air) { slowest = Math.min(slowest, r.v * 3.6); high = Math.max(high, r.z); if (Math.abs(r.v) < .5 && Math.abs(r.vz) < .5) hung++; } if (r.lost) break; } return { r, hung, slowest, high }; };
const mound = (x) => x < 30 || x > 46 ? 0 : 1.6 * Math.sin((x - 30) / 16 * Math.PI) ** 2, bank = (x) => x < 30 ? 0 : x < 40 ? (x - 30) * .18 : 0;
for (const kmh of [30, 60, 100]) {
  test(`${kmh} km/h over a grass mound with a low wall behind it`, () => { const { r, hung, slowest } = flight(kmh, { ground: mound, walls: [wall(47, .4)] }, 36); assert.equal(hung, 0); assert.ok(r.x > 47.5 || kmh === 30, `${r.x}`); assert.ok(slowest > kmh * .85, `${slowest}`); });
  for (const hop of [36, 1e9]) test(`${kmh} km/h off a planted bank with a wall at its foot${hop < 1e9 ? ', jumping' : ''}`, () => { const { r, hung, slowest } = flight(kmh, { ground: bank, walls: [wall(40, 1.75)] }, hop); assert.equal(hung, 0); assert.ok(r.x > 45, `${r.x}`); assert.ok(slowest > kmh * .8, `${slowest}`); });
  test(`${kmh} km/h jump at a railing by the water`, () => { const { r, hung } = flight(kmh, { ground: (x) => x < 50 ? 3 : -3, walls: [{ ...wall(49.8, 4.08), kind: 2, bot: 2.6 }] }, 49.4 - kmh / 3.6 * .42, 8); assert.equal(hung, 0); assert.equal(r.x > 50, kmh > 30, `${r.x}`); });   // a slow hop is too low for a rail
  test(`${kmh} km/h into a high wall in the air bounces off and falls`, () => { const { r, hung } = flight(kmh, { walls: [wall(40, 30)] }, 40 - kmh / 3.6 * .3); assert.equal(hung, 0); assert.ok(r.x < 40 && !r.air && Math.abs(r.z) < .02, `${r.x} ${r.z}`); });
}
test('a glancing hit in the air slides along the wall', () => { const r = rider({ walls: [{ ax: -50, ay: 2, bx: 200, by: 2, top: 30, bot: -10 }] }); r.v = 16; r.a = .3; r.jump(); let x = 0; for (let t = 0; t < .6; t += 1 / 60) r.update(1 / 60, { go: 0, turn: 0, hop: true }); assert.ok(r.x > 8 && r.y < 2, `${r.x} ${r.y}`); assert.ok(r.v > 12, `${r.v}`); });
test('riding slowly down a low wall never catches the back wheel', () => { for (const v of [1, 2, 4]) { const r = rider({ ground: (x) => x < 20 ? .45 : 0, walls: [wall(20, .4)] }); r.x = 17; r.v = v; run(r, 8, .4); assert.ok(r.x > 22, `${v}: ${r.x}`); } });
test('a jump onto a low roof lands on it, and riding off the end falls', () => { const s = new Solid({ extent: [0, 0, 1, 1], tile: 1 }); s.near = () => []; s.man = { extent: [-1e4, -1e4, 1e4, 1e4], tile: 400 }; const ring = [[30, -5], [60, -5], [60, 5], [30, 5]]; s.addWalls(new Float32Array(ring.flatMap((a, i) => [...a, ...ring[(i + 1) % 4], .8])), 'a', 0); s.addRoofs(new Float32Array([.8, 1, 4, ...ring.flat(), 0]), 'a');
  const r = new Rider(s, { ground: () => 0, surface: () => 0 }); r.place(0, 0, [10, 0]); r.limit = 45; r.v = 12; let j = false, on = 0; for (let t = 0; t < 8; t += 1 / 60) { if (!j && r.x > 26) { r.jump(); j = true; } r.update(1 / 60, { go: .5, turn: 0, hop: true }); if (r.x > 40 && r.x < 58 && !r.air) { on++; assert.ok(Math.abs(r.z - .8) < .1, `${r.z}`); } } assert.ok(on > 20, `${on}`); assert.ok(r.x > 62 && Math.abs(r.z) < .02, `${r.x} ${r.z}`); s.dropRoofs('a'); assert.equal(s.roofs.size, 0); });

// on foot
for (const [name, { go, boost }] of Object.entries(FOOT)) for (const pace of [go, boost]) test(`${name}: ${pace} km/h on foot`, () => { const r = rider(); r.walk = true; r.pace = pace; run(r, 4, 1); assert.ok(Math.abs(r.v * 3.6 - pace) < .2, `${r.v * 3.6}`); run(r, 1.5, 0); assert.ok(r.v < .1, 'stops when the key is let go'); });
test('a running jump carries its speed, also with the key let go', () => { const far = (pace) => { const r = rider(); r.walk = true; r.pace = pace; run(r, 3, 1); r.jump(); r.update(1 / 60, { go: 0, turn: 0 }); const x = r.x; while (r.air) r.update(1 / 60, { go: 0, turn: 0 }); return r.x - x; }; assert.ok(far(40) > 5.5, `${far(40)}`); assert.ok(far(40) > 5 * far(6)); });
test('parked cars follow the traffic setting and the hour', () => {
  for (const h of [3, 8, 12, 17.5, 23]) { const n = ['none', 'light', 'heavy'].map((l) => parkedShare(l, h)), d = ['none', 'light', 'heavy'].map((l) => drivingShare(l, h)); assert.ok(n[0] < .05 && n[0] < n[1] && n[1] < n[2] && n[2] <= 1); assert.equal(d[0], 0); assert.ok(d[1] < d[2]); }
  assert.ok(drivingShare('heavy', 17) > 3 * drivingShare('heavy', 2)); let k = 0; for (let i = 0; i < 4000; i++) { const s = Math.fround(i * 268435 % 1073741824); if (isParked(s, .45)) { k++; assert.ok(isParked(s, .8)); } } assert.ok(k > 1500 && k < 2100, `${k}`);
});

// Heights under the front wheel, rear wheel and middle at two landings near railings in Vancouver.
// The upper surface can be reached from above but not from the path below it.
for (const [place, front, rear, middle] of [['Stanley Park', 8.50, 7.70, 7.57], ['Second Beach', 6.97, 6.97, 5.80]]) {
  test(`the bike stays on its wheels over a lower patch at ${place}`, () => {
    const r = rider({ ground: () => middle }), deck = (front + rear) / 2;
    r.t.surface = (x, y, z) => { const h = x > .3 ? front : x < -.3 ? rear : middle; return z > h - .3 ? h : middle; };
    r.place(0, 0, [1, 0], deck + .3);
    let landed = false;
    for (let i = 0; i < 120; i++) {
      r.update(1 / 120, { go: 0, turn: 0 });
      if (!r.air) landed = true;
      if (landed) assert.ok(!r.air && Math.abs(r.z - deck) < .06, `lost support at step ${i}, height ${r.z}`);
    }
    assert.ok(landed);
    // Leaving the deck still starts a fall.
    r.t.surface = () => middle;
    r.update(1 / 60, { go: 0, turn: 0 }); assert.ok(r.air);
    run(r, 1, 0); assert.ok(!r.air && Math.abs(r.z - middle) < .01);
  });
}

// Heights along a path that falls past the end of a bridge in North Vancouver: the front wheel just reaches the edge, the middle never does.
test('a front wheel on the high edge of a bridge beside the path does not lift the bike on to it', () => {
  const path = (x) => 12 - .16 * x, bridge = (x) => 12.9 + .16 * x, r = rider({ ground: path }); let touched = false;
  r.t.surface = (x, y, from) => x > 0 && from > bridge(x) - .3 ? bridge(x) : path(x);
  r.place(-6, 0, [1, 0], 13); r.v = 5.8;
  run(r, 2, .6, () => { touched ||= r.base > path(r.x) + .2; assert.ok(r.x < 1.5 || r.z < path(r.x) + .1, `on the bridge at ${r.x}, height ${r.z}`); });
  assert.ok(touched && r.x > 5);
});

for (const [place, surface, level] of [['kerb', (x) => x > 0 ? .15 : 0, .075], ['ramp', (x) => .12 * x, 0], ['deck edge', (x) => x > -.3 ? 2 : 0, 2]]) {
  test(`a landing on a ${place} keeps its support`, () => {
    const r = rider({ ground: surface }); r.jump(); run(r, 1.5, 0);
    assert.ok(!r.air && Math.abs(r.z - level) < .01, `height ${r.z}`);
  });
}

function slottedDeck(rail = 25) {
  const r = rider({ walls: [{ ...wall(rail, 4.1), bot: 2.6 }] });
  r.t.surface = (x, y, from) => from >= 2.7 && Math.abs(x - 5) > .15 ? 3 : 0;
  r.place(0, 0, [10, 0], 3); r.v = 15 / 3.6;
  return r;
}

test('after a 30 cm slit the bike is still on the bridge and the railing 20 m ahead stops it', () => {
  const r = slottedDeck(); let passed = false;
  run(r, 8, .6, () => {
    if (r.x > 5.2) { passed = true; assert.equal(r.floor, 3); }
  });
  assert.ok(passed && r.x > 23 && r.x < 25, `stopped at ${r.x}`);
  assert.equal(r.good[3], 3);
});

test('a clear street under a slit cannot become the last safe spot on the bridge', () => {
  const r = slottedDeck(); r.v = 0; run(r, .3, 0);
  const safe = r.good; assert.equal(safe[3], 3);
  r.x = 5; run(r, .4, 0);
  assert.equal(r.z, 3); assert.deepEqual(r.good, safe);
  r.city.man.seaLevel = 1; r.t.surface = () => 0; run(r, 1, 0);
  assert.ok(r.lost?.wet); assert.equal(r.lost.z, 3); assert.equal(r.lost.x, safe[0]);
});

test('the front wheel still meets a railing while the middle is over the slit', () => {
  const rail = 5.92, r = slottedDeck(rail);
  run(r, 3, .6, () => assert.ok(r.x + .62 + .34 <= rail + .001, `front of the wheel at ${r.x + .96}`));
  assert.ok(Math.abs(r.x - 4.96) < .01);
});
