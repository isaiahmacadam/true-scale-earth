// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import test from 'node:test';
import assert from 'node:assert/strict';
import { People } from '../src/life/people.js';
import { Manners } from '../src/life/manners.js';

const dt = 1 / 30, { hypot, min, max, abs } = Math;
const path = { line: { L: 100, at: (s, l, o) => Object.assign(o, { x: s, y: -l, a: 0 }) },
  area: {}, z: [2, 2], room: [2, 2, 2, 2], roads: [] };

// On a straight path a scooter comes from behind. For a late turn the rider
// comes up a side street and turns onto the path just behind the two walkers.
function ride(kmh, offset, lat, role, corner) {
  const P = new People({ city: { step: () => .15, wallsNear: () => [] }, terrain: { surface: () => 2 }, place: {}, man: {} });
  const manners = new Manners(P);
  P.set('heavy'); P.gather = () => {}; P.near = [];
  P.feet = { react: (...args) => manners.react(...args), step() {} };
  const p = P.add('walk', path, 30, 1), q = P.add(role, path, 30, 1);
  p.lat = -.36 + lat; q.beside = .68; q.with = p;
  p.y = p.py = -p.lat; q.y = q.py = p.y - q.beside;
  p.pace = q.pace = 1.05;
  const me = { x: 30 - 2.6 * kmh / 3.6, y: offset, z: 2, a: 0, v: kmh / 3.6, walk: false, high: 0 };
  if (corner) { me.x = 29.8; me.y = -7; me.a = Math.PI / 2; }
  let nearest = 9, between = 9, fastest = 0, yielded = false, turn = 0;
  for (let i = 0; i < 195; i++) {
    if (corner && me.y >= offset) me.a = 0;
    if (kmh < 25 && (hypot(p.x - me.x, p.y - me.y) < 2 || i * dt > 2.2)) me.v = max(0, me.v - 5 * dt);
    me.look = me.a; me.push = null;
    const before = [p, q].map(o => [o.ox, o.oy, o.draw[0][3]]);
    P.update(dt, me, { hour: 13, day: 175, rain: 0 });
    // Same half-metre limit as Passersby.yield on an empty path.
    if (me.push) {
      const { x, y, keep } = me.push, k = min(1, .5 / (hypot(x, y) || 1));
      me.x += x * k; me.y += y * k; me.v *= keep; yielded = true;
    }
    for (const [j, o] of [p, q].entries()) {
      const [ox, oy, a] = before[j];
      nearest = min(nearest, hypot(o.x + o.ox - me.x, o.y + o.oy - me.y));
      fastest = max(fastest, hypot(o.ox - ox, o.oy - oy) / dt);
      const change = o.draw[0][3] - a;
      turn = max(turn, abs(Math.atan2(Math.sin(change), Math.cos(change))) / dt);
      assert.ok(!o.jolt);
    }
    between = min(between, p.y + p.oy - q.y - q.oy);
    me.x += Math.cos(me.a) * me.v * dt; me.y += Math.sin(me.a) * me.v * dt;
  }
  return { nearest, between, fastest, turn, yielded };
}

test('a scooter passes a child or elder and their companion without splitting them, even after a late turn', () => {
  const runs = [];
  for (const role of ['child', 'elder']) for (const speed of [8, 14, 25]) for (const off of [-.5, -.25, 0, .25, .5])
    for (const lat of [0, .4]) for (const corner of speed === 25 ? [false, true] : [false]) runs.push(ride(speed, off, lat, role, corner));
  const stats = { contact: runs.filter(r => r.nearest < .8).length, crossed: runs.filter(r => r.between < 0).length,
    gap: min(...runs.map(r => r.between)), fastest: max(...runs.map(r => r.fastest)), turn: max(...runs.map(r => r.turn)),
    yielded: runs.filter(r => r.yielded).length };
  if (process.env.SHOW) console.log(stats);
  assert.equal(stats.contact, 0, JSON.stringify(stats));
  assert.ok(stats.gap >= .44 && stats.fastest <= 3.001 && stats.turn <= 3.401 && stats.yielded, JSON.stringify(stats));
});

test('an elder does not cross the rider’s line into a gap too narrow to finish the dodge', () => {
  const P = new People({ city: { step: () => .15, wallsNear: () => [] }, terrain: { surface: () => 2 }, place: {}, man: {} });
  const M = new Manners(P), p = P.add('elder', path, 30, 1), q = P.add('walk', path, 30, 1);
  p.y = .15; q.y = .76;
  const mind = { mild: true }, approach = { t: 1.7, e: .15, now: .15, drift: 0, room: 1.5, ux: 1, uy: 0, own: 1 };
  P.free = (x, y) => y > -.8;
  M.choose(p, mind, approach);
  assert.equal(mind.way, 1);
  P.free = () => true;
  M.choose(p, mind, approach);
  assert.equal(mind.way, -1);
});

test('a landing ends the hop and a side step leaves room for the next person', () => {
  const P = new People({ city: { step: () => .15, wallsNear: () => [] }, terrain: { surface: () => 2 }, place: {}, man: {} });
  const M = new Manners(P), p = P.add('walk', path, 30, 1), q = P.add('walk', path, 30, 1);
  const me = { ghost: true, x: 32, y: 2, z: 2, v: 0, a: 0 };
  p.y = 0; q.y = .54; P.pose(p, 0); P.pose(q, 0);
  M.react(p, dt, me);
  assert.equal(M.shift(p, null, 0, .08), false);
  assert.equal(p.oy, 0);
  p.leap = { long: .3, t: .29, vx: 0, vy: -3 };
  p.mind.vy = -3;
  M.react(p, dt, me);
  assert.equal(p.leap, null);
  assert.equal(p.mind.vy, 0);
  assert.equal(p.oy, 0);
});

test('the companion struck by a rider has time to stumble and recover', () => {
  const P = new People({ city: { step: () => .15, wallsNear: () => [] }, terrain: { surface: () => 2 }, place: {}, man: {} });
  const M = new Manners(P), p = P.add('walk', path, 30, 1), q = P.add('walk', path, 30, 1);
  p.elder = q.elder = false; p.lat = -.36; q.beside = .68; q.with = p;
  P.join(q, { ghost: true });
  const me = { x: 30, y: q.y, z: 2, a: 0, v: 6, walk: false };
  M.react(p, dt, me);
  assert.ok(q.jolt && !p.jolt);
  const duration = q.jolt.long;
  me.x += 20;
  let frames = 0;
  for (let i = 0; i < 120; i++) {
    if (q.jolt) { frames++; assert.equal(q.asked, 'bumped'); }
    M.react(p, dt, me);
    assert.ok(!p.jolt);
  }
  assert.equal(frames, Math.ceil(duration / dt));
  assert.ok(!q.asked && !q.jolt);
});

test('a bump finishes even when the rider leaves before the first recovery step', () => {
  const P = new People({ city: { step: () => .15, wallsNear: () => [] }, terrain: { surface: () => 2 }, place: {}, man: {} });
  const manners = new Manners(P);
  P.set('heavy'); P.gather = () => {}; P.near = [];
  P.feet = { react: (...args) => manners.react(...args), step() {} };
  const p = P.add('walk', path, 30, 1);
  p.elder = false;
  P.free = () => false;      // no room for the immediate step
  const me = { x: 30, y: p.y, z: 2, a: 0, look: 0, v: 6, walk: false, high: 0 };
  manners.react(p, dt, me);
  assert.ok(p.jolt && !p.ox && !p.oy && !p.halt);
  me.x += 60;
  for (let i = 0; i < 120; i++) P.update(dt, me, { hour: 13, day: 175, rain: 0 });
  assert.ok(P.list.includes(p) && !p.jolt && !p.asked);
});

test('a walker can return when the kerb narrows alongside a step away from the player', () => {
  const P = new People({ city: { step: (x, y) => y > .45 ? 0 : .15, wallsNear: () => [] },
    terrain: { surface: () => 2 }, place: {}, man: {} });
  const M = new Manners(P), p = P.add('walk', path, 30, 1);
  p.y = 0; p.oy = 1; p.v = 1;
  const me = { ghost: true, x: 20, y: 0, z: 2, a: 0, v: 0 };
  assert.equal(M.shift(p, null, 0, .01), false);
  let outside = 0;
  for (let i = 0; i < 666; i++) {
    M.react(p, dt, me);
    if (p.oy > .45) outside++;
  }
  assert.ok(outside * dt < 1.6, `${outside * dt} s beyond the kerb`);
  assert.equal(p.oy, 0);
});

test('a new walking party leaves an occupied place for the next attempt', () => {
  const P = new People({ city: { step: () => .15, wallsNear: () => [] }, terrain: { surface: () => 2 }, place: {}, man: {} });
  const w = { ...path, area: { who: { dog: 1 } } }, p = P.add('walk', path, 30, 1);
  p.y = 0;
  assert.equal(P.vacant(w, 30, 30, 0), false);
  assert.equal(P.vacant(w, 36, 36, 0), true);
  assert.equal(P.vacant({ ...w, z: [8, 8] }, 30, 30, 0), true);
  P.arrive(w, 30, { ghost: true });
  assert.equal(P.list.length, 1);
  assert.equal(P.dogs.length, 0);
  P.arrive(w, 36, { ghost: true });
  assert.equal(P.list.length, 2);
  assert.equal(P.dogs.length, 1);
});

test('a road at the start of the next path stops a walker before the join, in either direction', () => {
  for (const dir of [1, -1]) for (const speed of [1.4, 3.2]) {
    const edge = dir > 0 ? 0 : 10;
    const road = { ...path, area: { busy: 1 }, kind: 1, ctrl: 0, roads: [[0, 10]], ok: true, a: dir > 0 ? 1 : 2, b: dir > 0 ? 2 : 1,
      line: { L: 10, at: (s, l, o) => Object.assign(o, { x: 100 + dir * (s - edge), y: -l * dir, a: dir > 0 ? 0 : Math.PI }) } };
    const walk = { ...path, a: 0, b: 1 }, net = { wout: [[walk], [walk, road], [road]] };
    const P = new People({ net, city: { step: x => x >= 100 ? 0 : .15, wallsNear: () => [] },
      terrain: { surface: () => 2 }, place: {}, man: {} });
    const p = P.add('walk', walk, 97, 1);
    p.v = p.pace = speed;
    let green = false;
    P.signal = w => { assert.equal(w, road); return green; };
    for (let i = 0; i < 100; i++) {
      P.walk(p, .05, { ghost: true });
      assert.ok(p.w === walk && p.x < 100, 'entered on red');
    }
    assert.ok(p.x > 98 && p.v === 0 && p.wait > 0);
    green = true;
    for (let i = 0; i < 80 && p.x < 102; i++) P.walk(p, .05, { ghost: true });
    assert.ok(p.w === road && p.ready === road.roads[0] && p.x >= 102);
  }
});

test('a late car can close the chosen crossing before the walker reaches it', () => {
  const road = { ...path, ok: true, roads: [[0, 12]], line: { ...path.line,
    at: (s, l, o) => Object.assign(o, { x: 100 + s, y: -l, a: 0 }) } };
  const P = new People({ city: { step: x => x >= 100 ? 0 : .15, wallsNear: () => [] },
    terrain: { surface: () => 2 }, place: {}, man: {} });
  let choices = 0;
  P.next = () => { choices++; return [road, 1]; };
  const p = P.add('walk', path, 99, 1);
  p.v = p.pace = 1.5;
  P.walk(p, dt, { ghost: true });
  assert.equal(choices, 1);
  P.cars = [{ x: 100, y: -8, v: 5, a: Math.PI / 2 }];
  for (let i = 0; i < 60; i++) P.walk(p, dt, { ghost: true });
  assert.ok(p.w === path && p.x < 100 && p.wait > 0);
  P.cars = [];
  for (let i = 0; i < 60; i++) P.walk(p, dt, { ghost: true });
  assert.ok(p.w === road && p.ready === road.roads[0] && p.x > 101);
  assert.equal(choices, 1);
});

test('turning back at a dead end gives no permission to cross back', () => {
  const road = { ...path, a: 0, b: 1, roads: [[0, 100]] };
  const P = new People({ net: { wout: [[road], [road]] }, city: { step: () => 0, wallsNear: () => [] },
    terrain: { surface: () => 2 }, place: {}, man: {} });
  const p = P.add('walk', road, .5, -1);
  p.v = p.pace = 1.5;
  p.ready = road.roads[0];
  P.may = () => false;
  for (let i = 0; i < 60; i++) P.walk(p, .05, { ghost: true });
  assert.ok(p.dir === 1 && p.s === 0 && !p.ready && p.wait > 0);
  P.may = () => true;
  for (let i = 0; i < 60; i++) P.walk(p, .05, { ghost: true });
  assert.ok(p.ready && p.s > 1);
});

test('a walker who coasts past the kerb leaves the crossing queue', () => {
  const P = new People({ city: { step: () => 0, wallsNear: () => [] }, terrain: { surface: () => 2 }, place: {}, man: {} });
  const p = P.add('walk', { ...path, roads: [[30, 40]] }, 29.98, 1);
  P.may = () => false;
  p.v = 1.8;
  P.walk(p, dt, { ghost: true });
  assert.ok(p.hold > 0);
  for (let i = 0; i < 5; i++) P.walk(p, dt, { ghost: true });
  assert.ok(p.s > 30.1);
  assert.equal(p.hold, 0);
});

test('a walker waiting at a crossing keeps their place and the next walker queues behind', () => {
  const P = new People({ city: { step: () => 0, wallsNear: () => [] }, terrain: { surface: () => 2 }, place: {}, man: {} });
  const p = P.add('walk', path, 30, 1), q = P.add('walk', path, 29, 1);
  p.y = q.y = 0;
  for (let i = 0; i < 300; i++) {
    for (const o of [p, q]) { o.px = o.x; o.py = o.y; }
    if (i >= 150) p.x += .05;
    q.x += .05; q.s += .05;
    P.giveWay({ ghost: true }, .05);
    assert.ok(p.x - q.x >= .44);
    assert.ok(abs(q.s - q.x) < .001);
    assert.equal(p.y, 0); assert.equal(q.y, 0);
  }
  assert.ok(q.x > 36);
});

test('a walker clears a narrowing edge before continuing beside water or a car', () => {
  for (const water of [true, false]) {
    const beyond = (x, y) => x > 30.3 && y < -.45;
    const P = new People({ city: { step: (x, y) => !water && beyond(x, y) ? 0 : .15, wallsNear: () => [] },
      terrain: { surface: (x, y) => water && beyond(x, y) ? -1 : 2 }, place: {}, man: { seaLevel: 0 } });
    const M = new Manners(P);
    P.set('heavy'); P.gather = () => {}; P.near = [];
    P.feet = { react: (...args) => M.react(...args), step() {} };
    const p = P.add('walk', path, 30, 1);
    p.y = p.py = p.lat = 0; p.oy = -1.2; p.pace = 1.2;
    for (let i = 0; i < 180; i++) {
      P.update(dt, { x: 0, y: 0, a: 0, z: 2, v: 0, high: 0, look: 0, walk: true },
        { hour: 13, day: 175, rain: 0, cars: water ? [] : [{ x: p.x, y: -3, a: 0, v: 0 }] });
      assert.ok(!beyond(p.x + p.ox, p.y + p.oy));
    }
    assert.ok(p.x > 33);
  }
});

test('an elder walking past the end of a crossing can dodge on clear road ground', () => {
  const P = new People({ city: { step: (x, y) => y < 0 ? .15 : 0, wallsNear: () => [] },
    terrain: { surface: () => 2 }, place: {}, man: {} });
  const M = new Manners(P), p = P.add('elder', path, 30, 1);
  p.v = 1.35; p.y = -.01;
  assert.equal(M.clear(p, 0, .03), false, 'do not step off the kerb');
  p.y = .01; p.hold = 1;
  assert.equal(M.clear(p, 0, .03), false, 'waiting for the light');
  p.hold = 0; p.queued = true;
  assert.equal(M.clear(p, 0, .03), false, 'queued behind another walker');
  p.queued = false;
  P.cars = [{ x: 30, y: 3, v: 1, a: 0 }];
  assert.equal(M.clear(p, 0, .03), false, 'car alongside');
  P.cars = [];
  assert.ok(M.shift(p, null, 0, .03));
  assert.equal(p.oy, .03);
  assert.ok(!p.ready);
});

test('a pair can finish a dodge after the crossing path ends on a road cell', () => {
  const beyond = (x, y) => x > 100.5 && y > .7;
  const P = new People({ city: { step: () => 0, wallsNear: () => [] },
    terrain: { surface: (x, y) => beyond(x, y) ? 1 : 2 }, place: {}, man: {} });
  const M = new Manners(P);
  P.set('heavy'); P.gather = () => {}; P.near = [];
  P.feet = { react: (...args) => M.react(...args), step() {} };
  const road = { ...path, roads: [[0, 100]] }, next = { ...path, ok: true,
    line: { ...path.line, at: (s, l, o) => Object.assign(o, { x: 100 + s, y: -l, a: 0 }) } };
  P.next = () => [next, 1];
  const p = P.add('walk', road, 99.9, 1), q = P.add('walk', road, 99.9, 1);
  p.ready = road.roads[0]; p.lat = -.34; q.beside = .68; q.with = p;
  P.join(q, { ghost: true });
  p.oy = q.oy = 1.04; p.v = p.pace = q.pace = 1.2;
  const me = { x: 92, y: 0, a: 0, z: 2, v: 0, high: 0, look: 0, walk: true };
  for (let i = 0; i < 180; i++) {
    P.update(dt, me, { hour: 13, day: 175, rain: 0 });
    for (const o of [p, q]) assert.ok(!beyond(o.x + o.ox, o.y + o.oy));
  }
  assert.ok(p.w === next && !p.ready);
  for (const o of [p, q]) assert.ok(o.oy === 0 && o.x > 103);
});

test('two shuffling walkers close together still pick a side and pass', () => {
  const P = new People({ city: { step: () => .15, wallsNear: () => [] }, terrain: { surface: () => 2 }, place: {}, man: {} });
  const p = P.add('walk', path, 30, 1), q = P.add('walk', path, 30.48, -1);
  p.y = 0; q.y = .005; p.v = q.v = .3;
  for (let i = 0; i < 180; i++) {
    for (const o of [p, q]) { o.px = o.x; o.py = o.y; o.x += o.dir * o.v * dt; }
    P.giveWay({ ghost: true }, dt);
    assert.ok(hypot(p.x - q.x, p.y - q.y) >= .44);
    assert.ok(abs(p.y - p.py) <= .6 * dt && abs(q.y - q.py) <= .6 * dt);
  }
  assert.ok(p.x > 31 && q.x < 29.5);
});

test('a runner returning from a dodge can shorten a stride at the actual point of contact', () => {
  const P = new People({ city: { step: () => .15, wallsNear: () => [] }, terrain: { surface: () => 2 }, place: {}, man: {} });
  const p = P.add('jog', path, 30, 1), q = P.add('walk', path, 30.38, -1);
  p.y = .6; p.oy = -.6; p.py = 0; p.px = p.x - .11; p.mind = { act: null };
  q.y = q.py = 0; q.still = 'stand';
  P.giveWay({ ghost: true }, .05);
  assert.ok(p.x >= p.px && hypot(p.x - q.x, p.y + p.oy - q.y) >= .44);
  assert.equal(p.oy, -.6);
});

test('giving way to another person does not undo the room left for an elder', () => {
  const P = new People({ city: { step: () => .15, wallsNear: () => [] }, terrain: { surface: () => 2 }, place: {}, man: {} });
  const M = new Manners(P), p = P.add('elder', path, 30, 1);
  const me = { x: 29.38, y: 0, z: 2, a: 0, v: 0, walk: true };
  p.y = 0; p.elder = true;
  M.react(p, dt, me);
  me.push = { x: .10, y: .03, keep: .75 };
  M.yieldRoom(me);
  assert.ok(hypot(me.x + me.push.x - p.x, me.y + me.push.y - p.y) > .61);
  assert.equal(me.push.keep, .75);
});

test('a stopped queue plants both feet and starts walking again when the way opens', () => {
  const P = new People({ city: { step: () => 0, wallsNear: () => [] }, terrain: { surface: () => 2 }, place: {}, man: {} });
  P.set('heavy'); P.gather = () => {}; P.near = [];
  const p = P.add('walk', path, 29, 1), q = P.add('walk', path, 30, 1);
  p.lat = p.sway = p.y = p.py = q.y = q.py = 0; p.pace = 1; q.still = 'stand';
  const me = { x: 0, y: 0, z: 2, a: 0, v: 0, ghost: true, high: 0 };
  const step = () => P.update(dt, me, { hour: 13, day: 175, rain: 0 });
  for (let i = 0; i < 90; i++) step();
  assert.equal(p.clip, P.standing(p));
  // Steering aims a stride ahead. While stopped neither the body nor its
  // route marker may creep forward, even after several seconds.
  const { s, x } = p;
  for (let i = 0; i < 180; i++) {
    step();
    assert.ok(q.x - p.x >= .44 && abs(p.x - x) < .001 && abs(p.s - s) < .01);
    assert.equal(p.clip, P.standing(p));
  }
  q.gone = true;
  for (let i = 0; i < 120; i++) step();
  assert.ok(p.x > 32);
  assert.equal(p.clip, P.moving(p));
});

test('changing streets keeps the landing clear without removing neighbours on a continuous ride', () => {
  const P = new People({ city: { step: () => .15, wallsNear: () => [] }, terrain: { surface: () => 2 }, place: {}, man: {} });
  P.set('heavy'); P.rain = 0;
  const me = { x: 0, y: 0, z: 2, high: 0, a: 0, v: 5, walk: true };
  const p = P.add('walk', path, 42, 1), q = P.add('walk', path, 42, 1), next = P.add('walk', path, 43, 1);
  p.lat = -.36; q.with = p; q.beside = .68; next.y = 0;
  P.populate(me, dt);
  me.x = 42; me.y = q.y;
  P.populate(me, dt);
  assert.deepEqual(P.list.map(o => o.n), [next.n]);
  me.y = 0;
  for (let i = 0; i < 6; i++) { me.x += me.v * dt; P.populate(me, dt); }
  assert.equal(P.list[0], next);
});

test('arriving at speed never shifts a party seen in the previous picture', () => {
  const P = new People({ city: { step: () => .15, wallsNear: () => [] }, terrain: { surface: () => 2 }, place: {}, man: {} });
  const M = new Manners(P), p = P.add('walk', path, 30, 1), q = P.add('child', path, 30, 1);
  p.lat = -.36; q.beside = .68; q.with = p;
  P.join(q, { ghost: true });
  const me = { x: 24, y: 0, z: 2, a: 0, v: 100 / 3.6, walk: false };
  for (const visible of [p, q]) {
    visible.seen = true;
    M.arrive(p, me);
    assert.deepEqual([p.ox, p.oy, q.ox, q.oy], [0, 0, 0, 0]);
    visible.seen = false;
  }
  M.arrive(p, me);
  assert.ok(p.oy && p.oy === q.oy);
});

test('a rider arriving between two unseen walkers leaves room for both to finish their step', () => {
  const P = new People({ city: { step: () => .15, wallsNear: () => [] }, terrain: { surface: () => 2 }, place: {}, man: {} });
  const M = new Manners(P), p = P.add('walk', path, 30, -1), q = P.add('elder', path, 30, -1);
  q.with = p; q.beside = .68; p.lat = -.34;
  P.join(q, { ghost: true });
  p.y = -.34; q.y = .34;
  p.v = q.v = 1;
  const me = { x: 27, y: 0, z: 2, a: 0, v: 100 / 3.6, walk: false };
  M.arrive(p, me);
  assert.equal(p.oy, q.oy);
  assert.ok(abs(p.oy) > .85 && abs(p.oy) <= .85 + .34);
});

test('on a road cell only walkers free to pass each other take a side step', () => {
  for (const obstacle of ['kerb', 'car', 'queue', 'each other']) {
    const P = new People({ city: { step: (x, y) => obstacle === 'kerb' && y === 0 ? .15 : 0, wallsNear: () => [] },
      terrain: { surface: () => 2 }, place: {}, man: {} });
    const p = P.add('walk', path, 30, 1), q = P.add('walk', path, 30.52, -1);
    for (const o of [p, q]) { o.y = o.py = 0; o.px = o.x - o.dir * dt; o.v = 1; }
    if (obstacle === 'car') P.cars = [{ x: 30, y: 2 }];
    if (obstacle === 'queue') q.queued = true;
    if (obstacle === 'each other') p.queued = q.queued = true;
    P.giveWay({ ghost: true }, dt);
    if (obstacle === 'each other') assert.ok(p.y * q.y < 0);
    else assert.equal(abs(p.y) + abs(q.y), 0, obstacle);
  }
});

test('mid-crossing, walkers can separate only away from a stopped car', () => {
  const P = new People({ city: { step: () => 0, wallsNear: () => [] }, terrain: { surface: () => 2 }, place: {}, man: {} });
  const road = { ...path, roads: [[0, 100]] }, p = P.add('walk', road, 30, 1);
  p.y = 0;
  P.cars = [{ x: 30, y: 3, v: .00004 }];
  const step = y => P.safeStep(p, 30, y, { ghost: true }, true);
  assert.equal(step(-.02), false);
  p.ready = road.roads[0];
  assert.equal(step(.02), false);
  assert.equal(step(-.02), true);
  // With a stopped car on either side there is still room to brake.
  P.cars.push({ x: 30, y: -3, v: 0 });
  assert.equal(step(-.02), false);
  p.px = 29.94; p.py = 0;
  P.trim(p, .42, 0, .42, { ghost: true });
  assert.ok(p.x > p.px && p.x < 30 && p.y === 0);
  // Cutting a step short can bring the walker nearer to the stopped
  // car behind, but never behind the start of the step.
  p.x = 30;
  P.cars.push({ x: 27, y: 0, v: 0 });
  P.trim(p, .42, 0, .42, { ghost: true });
  assert.ok(p.x > p.px && p.x < 30 && p.y === 0);
  // The shuffling walker's route must also stop short, or only the body
  // brakes and the next step tries to make up the lost distance.
  p.x = p.s = 30; p.px = 29.985; p.v = .3; p.a = 0;
  P.shorten(p, 1, 0, .01, { ghost: true });
  assert.ok(p.x > p.px && p.x < 30 && p.s === p.x);
  P.cars.pop();
  P.cars.pop();
  p.x = 30;
  P.cars[0].v = 1;
  assert.equal(step(-.02), false);
});

test('a walker already across a moving car’s lane can shorten a step beside it', () => {
  const P = new People({ city: { step: () => 0, wallsNear: () => [] }, terrain: { surface: () => 2 }, place: {}, man: {} });
  const road = { ...path, roads: [[0, 100]] }, p = P.add('walk', road, 30, 1);
  p.px = 29.94; p.py = p.y = 0;
  const me = { ghost: true }, car = { x: 27, y: -1, v: .6, a: Math.PI / 2 };
  P.cars = [car];
  P.trim(p, .42, 0, .42, me);
  assert.equal(p.x, 30, 'no permission to cross');
  p.ready = road.roads[0];
  assert.equal(P.safeStep(p, 30, .02, me, true), false, 'no new side step');
  car.a = 0;
  P.trim(p, .42, 0, .42, me);
  assert.equal(p.x, 30, 'still in front of the car');
  car.a = Math.PI / 2;
  P.trim(p, .42, 0, .42, me);
  assert.ok(p.x > p.px && p.x < 30 && p.y === 0);
});

test('walkers can pass between stopped lanes without stepping into either one', () => {
  const P = new People({ city: { step: () => 0, wallsNear: () => [] }, terrain: { surface: () => 2 }, place: {}, man: {} });
  const road = { ...path, roads: [[0, 100]] };
  const p = P.add('walk', road, 29.75, 1), q = P.add('walk', road, 30.25, -1);
  p.y = q.y = 0; p.v = q.v = .3;
  P.cars = [-2.8, 2.8].map(y => ({ x: 30, y, v: 0, a: 0 }));
  const step = () => P.safeStep(p, p.x, -.02, { ghost: true }, true);
  assert.equal(step(), false, 'no permission to cross');
  p.ready = q.ready = road.roads[0];
  p.v = 1.35;
  assert.equal(step(), false, 'no new manoeuvre at full pace');
  p.v = .3;
  assert.equal(step(), true);
  for (let i = 0; i < 100; i++) {
    for (const o of [p, q]) { o.px = o.x; o.py = o.y; o.x += o.dir * o.v * .05; }
    P.giveWay({ ghost: true }, .05);
    assert.ok(hypot(p.x - q.x, p.y - q.y) >= .44);
    assert.ok(abs(p.y) < .8 && abs(q.y) < .8);
  }
  assert.ok(p.x > 30.5 && q.x < 29.5);
});

test('an oncoming walker passes around a pair waiting at a light without moving the queue', () => {
  for (const y of [.15, .45, .75]) {
    const P = new People({ city: { step: () => 0, wallsNear: () => [] }, terrain: { surface: () => 2 }, place: {}, man: {} });
    const road = { ...path, roads: [[0, 100]] };
    const p = P.add('walk', road, 29.5, 1), q = P.add('walk', road, 30, -1), r = P.add('walk', road, 30, -1);
    p.y = y; p.v = .7; p.ready = road.roads[0];
    q.wait = 1; q.y = 0; r.y = .9; r.with = q; P.companions.set(q, r);
    for (let i = 0; i < 100; i++) {
      for (const o of [p, q, r]) { o.px = o.x; o.py = o.y; }
      p.x += p.v * .05; p.s += p.v * .05;
      P.giveWay({ ghost: true }, .05);
      for (const o of [q, r]) assert.ok(hypot(p.x - o.x, p.y - o.y) >= .44);
      assert.deepEqual([q.x, q.y, r.x, r.y], [30, 0, 30, .9]);
    }
    assert.ok(p.x > 31);
  }
});

test('oncoming walkers still separate after one turns towards a companion on the crossing', () => {
  const P = new People({ city: { step: () => 0, wallsNear: () => [] }, terrain: { surface: () => 2 }, place: {}, man: {} });
  const w = { ...path, roads: [[0, 100]] }, p = P.add('walk', w, 30, 1), q = P.add('walk', w, 30.46, -1);
  const leader = P.add('walk', w, 28, -1);
  q.with = leader;
  p.ready = leader.ready = w.roads[0];
  p.a = 0; q.a = -2.3;
  p.y = p.py = 0; q.y = q.py = -.12;
  p.px = p.x; q.px = q.x;
  p.queued = q.queued = true;
  p.v = .3; q.v = .43;
  P.cars = [{ x: 31.14, y: -2.78, v: 0 }];
  const gap = () => hypot(p.x - q.x, p.y - q.y), before = gap();
  P.giveWay({ ghost: true }, .05);
  assert.ok(gap() > before);
  assert.equal(q.y, -.12, 'the companion stays clear of the car');
});

test('at the lights, an oncoming walker passes while a walker behind queues', () => {
  for (const facing of [true, false]) for (const kerb of [-1, 0, 1]) {
    const step = (x, y) => y * kerb > 0 ? .15 : 0;
    const P = new People({ city: { step, wallsNear: () => [] }, terrain: { surface: () => 2 }, place: {}, man: {} });
    const p = P.add('walk', path, 29, 1), q = P.add('walk', path, 30, facing ? -1 : 1);
    p.y = q.y = 0; p.v = 1; q.hold = .2;
    for (let i = 0; i < 120; i++) {
      for (const o of [p, q]) { o.px = o.x; o.py = o.y; }
      if (i === 6) { q.hold = 0; q.wait = dt; }
      p.x += dt;
      P.giveWay({ ghost: true }, dt);
      assert.equal(q.x, 30); assert.equal(q.y, 0);
      assert.ok(hypot(p.x - q.x, p.y - q.y) >= .44);
      if (!facing) assert.equal(p.y, 0);
    }
    if (facing) assert.ok(p.x > 31);
    else assert.ok(p.x < 30);
  }
});

test('a delayed companion can catch up even after the leader has stopped', () => {
  const P = new People({ city: { step: () => .15, wallsNear: () => [] }, terrain: { surface: () => 2 }, place: {}, man: {} });
  const p = P.add('walk', path, 30, 1), q = P.add('child', path, 30, 1), me = { ghost: true };
  p.lat = -.36; p.sway = 0; q.with = p; q.beside = .68; p.pace = q.pace = 1.05;
  P.join(q, me);
  for (let i = 0; i < 300; i++) {
    q.ease = i < 120 ? 0 : 9;
    P.walk(p, dt, me); P.walk(q, dt, me);
    assert.ok(hypot(p.x - q.x, p.y - q.y) < 2.5);
  }
  assert.ok(q.x > 35 && abs(q.x - p.x) < .3);
});
