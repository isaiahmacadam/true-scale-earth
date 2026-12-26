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
