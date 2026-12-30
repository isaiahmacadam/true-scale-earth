// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The same approach on level ground, through the two sets of legs. Measure the shoes after posing.
import test from 'node:test';
import assert from 'node:assert/strict';
import { People } from '../src/life/people.js';
import { Footwork } from '../src/life/footwork.js';
import { JOINT } from '../src/life/gait.js';
import { pose } from '../src/world/person-motion.js';
import { rig } from '../src/world/person-rig.js';
import { catalog, lowest, motions } from './person-way.js';
import { place as joint, Slides } from './person-feet.js';
import { place, points } from './feet.js';

const { min, max, abs, hypot, PI } = Math;

function approach(hz, seconds, distance, n, more = {}, edge, recovery = .2, kmh = 45) {
  const person = catalog.find(c => c.name === (more.child ? 'male-child-02' : 'male-adult-01'));
  const motion = motions.get(person), R = rig(motion, person), slides = new Slides();
  const dt = 1 / hz, v = kmh / 3.6, states = [{ person }, { person }], out = new Float32Array(428);
  const P = new People({ city: { step: () => 1, wallsNear: () => [] }, terrain: { surface: () => 0 }, place: {}, man: {} });
  const p = { n, x: 0, y: 0, z: 0, ox: 0, oy: 0, a: PI, d: distance, v: 0, height: 1, grow: 1, phase: .2, clip: 'stand', still: 'stand', look: 0, draw: [[0, 0, 0, PI], [], [], [], [], [0]], ...more };
  const pace = p.v, across = p.a === PI / 2;
  p.draw[0][3] = p.a;
  if (pace) {
    if (across) p.y = -(seconds + .55) * pace;
    else p.x = (seconds + .55) * pace;
    p.pace = pace; p.still = null; p.clip = p.was = P.moving(p);
  }
  P.list.push(p); P.feet = new Footwork(P);
  if (more.pair) {
    const q = { ...p, with: p, phase: .62, n: n + 1, y: .75, draw: structuredClone(p.draw) };
    P.list.push(q); P.companions.set(p, q);
  }
  if (edge === 'road') P.city.step = (_, y) => +(abs(y) <= .7);
  if (edge === 'water') P.skyline = { water: (_, y) => abs(y) > .7 ? 0 : -1 };
  if (edge === 'wall') P.city.wallsNear = () => [-.92, .92].map(y => ({ ax: -1, bx: 1, ay: y, by: y, top: 2, bot: 0 }));
  if (edge === 'person') for (const y of [-1.22, 1.22]) P.list.push({ x: 0, ox: 0, y, oy: 0, z: 0 });
  const walkers = more.pair ? P.list : [p], rows = walkers.flatMap(() => [[], []]);
  let start, clearance = 9;
  for (let f = -Math.round(.55 * hz); f < (seconds + recovery) * hz; f++) {
    const t = f * dt, rider = { x: v * (t - seconds), y: 0, z: 0, v, a: 0, walk: kmh === 5, ghost: f < 0 };
    p.v = max(0, min(pace, p.v + (p.halt ? -3 : 2.2) * dt));
    if (across) p.y += p.v * dt;
    else p.x -= p.v * dt;
    if (more.pair) { P.list[1].x = p.x; P.list[1].v = p.v; }
    P.feet.react(p, dt, rider);
    for (const q of walkers) P.pose(q, dt);
    P.feet.step(dt, walkers, rider);
    if (p.leap) start ??= f;
    clearance = min(clearance, hypot(rider.x - p.x, p.oy));
    for (const [i, p] of walkers.entries()) {
      const state = states[i];
      const shoes = points(p);
      rows[i * 2].push({ f, shoes, span: place(p, 10, JOINT[10])[2] - place(p, 7, JOINT[7])[2], hip: place(p, 0, JOINT[0])[1], feet: [0, 2].map(i => min(shoes[i][2], shoes[i + 1][2])) });
      if (more.reveal && (start === undefined || f - start < more.reveal)) continue;
      pose(out, 0, state, p, t + 1, motion, 1);
      if (recovery > 1 && start !== undefined) {
        const feet = [p.feet?.legs, state.feet?.legs];
        if (abs(p.oy) > .05) assert.ok(feet.every(Boolean), 'the walker is still returning');
        if (t > seconds + recovery - .1) assert.ok(feet.every(v => !v), 'the distant walk should be back');
      }
      if (edge && start !== undefined) {
        const fits = (x, y) => edge === 'person' && !p.leap ? hypot(x, 1.22 - abs(y)) >= .52 : abs(y) <= .7;
        assert.ok(fits(p.x + p.ox, p.y + p.oy), edge);
        for (const body of [state.feet, p.feet]) for (const g of body.legs) {
          if (g.on) assert.ok(fits(g.x, g.y), edge + ' ' + g.y);
        }
      }
      rows[i * 2 + 1].push({ f, span: joint(out, 0, 24, R.joint[24])[1] - joint(out, 0, 10, R.joint[10])[1], shoes: slides.points(out, 0, R, p), hip: joint(out, 0, 0, R.joint[0])[2], feet: [0, 1].map(i => lowest(person, out, p.height, i)) });
    }
  }
  return { start, rows, clearance };
}

test('a late dodge loads a foot, leaves the ground briefly and lands on one foot, near and far', () => {
  for (const hz of [15, 30, 60, 120]) for (const d of [4, 51]) for (const n of [2, 5]) {
    const { rows, start, clearance } = approach(hz, .68, d, n);
    assert.ok(clearance > .85);
    for (const [rig, all] of rows.entries()) {
      const note = [hz, d, n, rig].join(', '), before = all.find(q => q.f === start - 1).hip;
      const frames = all.filter(q => q.f >= start && q.f < start + .45 * hz);
      const air = frames.filter(q => min(...q.feet) > .02);
      assert.ok(min(...frames.map(q => q.hip)) < before - .01, note);
      assert.ok(max(...frames.map(q => q.hip)) < before + .055, note);
      assert.ok(air.length && air.length / hz <= .18, note);
      assert.ok(air.length / hz >= .08, note);
      const first = frames.find(q => q.f > air.at(-1).f);
      assert.ok(first && abs(first.feet[0] - first.feet[1]) > .02, note);
      assert.ok(min(...frames.flatMap(q => q.feet)) > -.012, note);
    }
  }
});

test('with time to step, or with a pushchair, a shoe stays down', () => {
  for (const [seconds, more] of [[1.23, {}], [.68, { cart: true }], [.68, { elder: true }]]) {
    const { start, rows } = approach(60, seconds, 4, 2, more);
    assert.ok(start >= 0);
    for (const frames of rows) for (const q of frames) {
      if (q.f >= start && q.f < start + 25) assert.ok(min(...q.feet) < .02, JSON.stringify(q));
    }
  }
});

test('the leading shoe leaves room at a kerb, at the water, against a wall and beside another person', () => {
  for (const edge of ['road', 'water', 'wall', 'person']) {
    const { start, clearance } = approach(60, .68, 4, 2, {}, edge, 1);
    assert.ok(start >= 0 && clearance > .5, edge);
  }
});

test('a short step clears the ground even at low frame rates, and the landing holds at a distance', () => {
  for (const [hz, seconds, d, who] of [[15, 1.23, 4, { child: true, height: .64, v: 1 }], [30, 1.23, 4, { child: true, height: .64, v: 1 }], [15, .68, 4, { pair: true }], [60, .68, 51, {}]]) {
    const { start, rows } = approach(hz, seconds, d, 2, { phase: .23, v: 1.25, role: 'walk', ...who });
    assert.ok(start >= 0);
    for (const frames of rows) {
      let last;
      for (const { f, shoes, feet } of frames) {
        if (f < start || f >= start + .57 * hz) continue;
        if (who.child && f < start + .4 * hz) assert.ok(min(...feet) < .02, [hz, d, f].join(', '));
        if (last) shoes.forEach(([x, y, z], i) => {
          const [u, v, w] = last[i];
          if (max(z, w) < .012) assert.ok(hypot(x - u, y - v) < .04, [hz, d, f, i].join(', '));
        });
        last = shoes;
      }
    }
  }
});

test('a pair turning back into the walk keeps the landing shoe facing where it came down', () => {
  const { start, rows } = approach(15, 1.23, 4, 2, { phase: .23, v: 1.25, role: 'walk', pair: true });
  assert.ok(start >= 0);
  for (const frames of rows) {
    const landing = frames.filter(q => q.f >= start && q.f < start + 9);
    let contacts = 0;
    for (let f = 1; f < landing.length; f++) {
      landing[f].shoes.forEach(([x, y, z], i) => {
        const [u, v, w] = landing[f - 1].shoes[i];
        if (max(z, w) >= .012) return;
        contacts++;
        assert.ok(hypot(x - u, y - v) < .012, [f, i, hypot(x - u, y - v)].join(', '));
      });
    }
    assert.ok(contacts > 0);
  }
});

test('distant walkers finish stepping back onto the path before returning to the simpler walk', () => {
  for (const more of [{}, { v: 1.25, pair: true }]) {
    const { start, rows } = approach(30, .68, 51, 2, more, null, 7.5);
    assert.ok(start >= 0);
    for (const frames of rows) {
      for (let f = 1; f < frames.length; f++) {
        if (frames[f].f <= start) continue;
        frames[f].shoes.forEach(([x, y, z], i) => {
          const [u, v, w] = frames[f - 1].shoes[i];
          if (max(z, w) < .012) assert.ok(hypot(x - u, y - v) < .07, [f, i, hypot(x - u, y - v)].join(', '));
        });
      }
    }
  }
});

test('a walking approach gets a step and free arms help balance an urgent jump', () => {
  const walk = approach(60, .68, 4, 2, {}, null, .2, 5);
  assert.ok(walk.start >= 0);
  for (const frames of walk.rows) for (const q of frames) {
    if (q.f >= walk.start && q.f < walk.start + 24) assert.ok(min(...q.feet) < .02);
  }
  for (const cart of [false, true]) {
    const { rows, start } = approach(60, .68, 4, 2, cart ? { cart, clip: 'standPush', still: 'standPush' } : {});
    assert.ok(start >= 0);
    for (const frames of rows) {
      const before = frames.find(q => q.f === start - 1).span;
      const spread = max(...frames.filter(q => q.f >= start && q.f < start + 22).map(q => q.span)) - before;
      assert.ok(cart ? spread < .04 : spread > .15 && spread < .55, String(spread));
      assert.ok(abs(frames.at(-1).span - before) < .05);
    }
  }
});

test('the last catch step lands flat even when the next walking heel strike is one frame away', () => {
  const { start, rows } = approach(15, .68, 4, 2, { v: 1.25, phase: .23, role: 'walk' });
  assert.ok(start >= 0);
  for (const frames of rows) {
    const landing = frames.filter(q => q.f >= start && q.f <= start + 9);
    assert.ok(min(...landing.flatMap(q => q.feet)) > -.003);
  }
});

test('crossing the rider’s path, a shoe that landed flat stays flat until the heel comes up', () => {
  const { start, rows } = approach(60, 1.23, 51, 2, { a: PI / 2, v: 1.25, phase: .23, role: 'walk' });
  assert.ok(start >= 0);
  for (const frames of rows) {
    const low = min(...frames.filter(q => q.f >= start && q.f < start + 34).flatMap(q => q.feet));
    assert.ok(low > -.0015, String(low));
  }
});

test('turning to see someone at the end of a dodge does not restart the jump', () => {
  const { rows, start } = approach(60, .68, 4, 2, { reveal: 17 });
  assert.ok(start >= 0 && rows[1].length > 15);
  for (const q of rows[1]) assert.ok(min(...q.feet) < .02);
});
