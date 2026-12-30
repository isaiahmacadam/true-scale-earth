// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Nobody takes steps longer than their legs, whatever disturbs the walk: somebody who runs about close by, a sharp corner, or a look away and back.
import test from 'node:test';
import assert from 'node:assert/strict';
import { People } from '../src/life/people.js';
import { Footwork } from '../src/life/footwork.js';
import { pose } from '../src/world/person-motion.js';
import { LEGS, borrow, rig } from '../src/world/person-rig.js';
import { place } from './person-feet.js';
import { catalog, go, motions, runner, street } from './person-way.js';

const { sin, cos, max, min, abs, hypot, atan2, PI } = Math, wrap = (a) => atan2(sin(a), cos(a)), clamp = (v, a, b) => min(b, max(a, v));
const who = (name) => catalog.find((c) => c.name === name), WALKERS = ['harbour', 'female-adult-01', 'male-adult-15', 'business-male-02'],
  CROWD = ['female-adult-06', 'male-adult-03', 'male-adult-06', 'male-adult-10', 'female-child-01', 'female-adult-11'];
// how far apart the ankles are, and how high the hips, in lengths of the leg, how each foot is tilted, in degrees, how high its heel or ball is, in centimetres, and how far the toes bend up against it, in degrees
function step(R, out) { const leg = R.long[0][0] + R.long[0][1], [l, r] = LEGS.map((g) => place(out, 0, g + 2, R.joint[g + 2])); return { tilt: LEGS.map((g) => { const [x, y, z] = R.joint[g + 2]; return Math.asin(clamp((place(out, 0, g + 2, [x, y, z + .1])[2] - place(out, 0, g + 2, [x, y, z])[2]) / .1, -1, 1)) * 180 / PI; }), toes: LEGS.map((g) => { const way = (j, y, z) => { const J = R.joint[j], a = place(out, 0, j, J); return place(out, 0, j, [J[0], J[1] + y, J[2] + z]).map((v, k) => v - a[k]); }, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], toe = way(g + 3, 0, .1); return atan2(dot(toe, way(g + 2, .1, 0)), dot(toe, way(g + 2, 0, .1))) * 180 / PI; }), low: LEGS.map((g) => { const [x, , z] = R.joint[g + 2], [u, , v] = R.joint[g + 3]; return min(place(out, 0, g + 2, [x, 0, z - .05])[2], place(out, 0, g + 3, [u, 0, v + .03])[2]) * 100; }), wide: hypot(l[0] - r[0], l[1] - r[1]) / leg, hips: place(out, 0, 0, R.joint[0])[2] / leg }; }

// A long straight way on level ground, and somebody who runs about within a few metres of the walker, stops and starts again
function chase(name, seed, hz, see) {
  let r = seed * 7919 + 13; const rnd = () => (r = r * 16807 % 2147483647) / 2147483647, dt = 1 / hz, person = who(name), motion = motions.get(person), R = rig(motion, person), state = { person }, out = new Float32Array(428);
  const line = { L: 4000, at(s, side, q) { q.x = s; q.y = -side; q.a = 0; return q; } }, w = { line, roads: [], kind: 0, area: {}, z: new Float32Array(3000), room: new Float32Array(6002).fill(3), ok: true };
  const P = new People({ net: {}, city: { step: () => 1, wallsNear: () => [] }, terrain: { surface: () => 0, ground: () => 0 }, place: {}, man: { seaLevel: -4 }, seed: 7 }), pace = [1.15, 1.3, 1.5][seed % 3];
  const p = { n: 2 + seed % 7, phase: .23, old: 0, height: 1, grow: 1, role: 'walk', w, s: 1000, dir: 1, lat: 0, off: 0, wait: 0, x: 1000, y: 0, ox: 0, oy: 0, z: 0, blend: 0, look: 0, lookTo: 0, d: 9, a: 0, v: pace, pace, wear: 0, holds: '', draw: [[0, 0, 0, 0], [0, 0, 0, 1], [], [], [], [0]] };
  p.clip = p.was = P.moving(p); P.list.push(p); P.feet = new Footwork(P); const me = { x: 1005, y: 7, z: 0, a: 0, v: 0, walk: true }; let to = null, wait = 0;
  for (let i = 0; i < 12 * hz; i++) {
    P.frame++; P.time += dt;
    if (wait > 0) { wait -= dt; me.v = max(0, me.v - 20 * dt); }
    else {
      if (!to || hypot(to[0] - me.x, to[1] - me.y) < .8) { if (to && rnd() < .35) wait = rnd() * 1.5; const b = rnd() * 2 * PI, far = 1 + rnd() * 5; to = [p.x + p.ox + p.v + cos(b) * far, p.y + p.oy + sin(b) * far]; }
      const off = wrap(atan2(to[1] - me.y, to[0] - me.x) - me.a); me.a += clamp(off, -9 * dt, 9 * dt); me.v += clamp((abs(off) < .7 ? 6.5 : 1) - me.v, -20 * dt, 12 * dt);
    }
    me.push = null; me.x += cos(me.a) * me.v * dt; me.y += sin(me.a) * me.v * dt; p.d = hypot(p.x - me.x, p.y - me.y);
    P.walk(p, dt, me); P.feet.react(p, dt, me); P.pose(p, dt); P.feet.step(dt, [p], me);
    if (me.push) { me.x += me.push.x; me.y += me.push.y; me.v *= me.push.keep; }
    pose(out, 0, state, p, i * dt + 1, motion, 1, { lend: (Q) => borrow(Q, runner(person)) }); see(step(R, out), p, i * dt, state.feet);
  }
}

test('with somebody running about close by, nobody lunges', () => {
  let all = 0, lunges = 0, worst = [0]; const snap = { 30: [0], 60: [0] }, fall = { 30: [0], 60: [0] }; const curl = { 30: [0], 60: [0] }; let hang = [0]; const met = { leap: 0, jolt: 0, act: 0 };
  const runs = CROWD.flatMap((name, k) => Array.from({ length: 10 }, (_, n) => [name, 400 + k * 10 + n, 30])).concat(WALKERS.flatMap((name, k) => [0, 1, 2, 3, 4].map((n) => [name, k * 5 + n, 60])), [['female-adult-13', 101, 60], ['female-adult-13', 105, 60], ['male-adult-03', 1, 60], ['delivery-male-01', 900, 60]]);
  for (const [name, seed, hz] of runs) {
    let now = {}, was = [];
    chase(name, seed, hz, ({ wide, tilt, low, toes }, p, t, F) => {
      for (const [k, on] of [['leap', p.leap], ['jolt', p.jolt], ['act', p.mind?.act]]) { if (on && !now[k]) met[k]++; now[k] = on; }
      const lost = max(...F.legs.map((g) => hypot(g.x - F.x, g.y - F.y))); assert.ok(lost < 1.1, `${name}, ${seed}, ${hz}: a foot is ${lost.toFixed(2)} m away at ${t.toFixed(2)} s`);
      F.legs.forEach((g, i) => { const o = was[i], by = o?.on && g.on && hypot(g.x - o.x, g.y - o.y) < .01 ? abs(tilt[i] - o.tilt) : 0; if (by > snap[hz][0]) snap[hz] = [by, name, seed, t.toFixed(2)];
        if (o && o.low - low[i] > fall[hz][0]) fall[hz] = [o.low - low[i], name, seed, t.toFixed(2)]; if (o && abs(toes[i] - o.toes) > curl[hz][0]) curl[hz] = [abs(toes[i] - o.toes), name, seed, t.toFixed(2)]; if (g.on && low[i] > hang[0]) hang = [low[i], name, seed, hz, t.toFixed(2)]; was[i] = { on: g.on, x: g.x, y: g.y, tilt: tilt[i], low: low[i], toes: toes[i] }; });
      if (/^jog/.test(p.clip)) return; all++; if (wide > 1.1) lunges++; if (wide > worst[0]) worst = [wide, name, seed, hz, t.toFixed(2), p.mind?.act];
    });
  }
  const say = `${lunges} of ${all}, worst ${worst[0].toFixed(2)} legs: ${worst.slice(1).join(', ')}. They dodged ${met.leap} times, were bumped ${met.jolt} times and reacted ${met.act} times. A foot on the ground tilted by up to ${[30, 60].map((h) => `${snap[h][0].toFixed(1)} degrees at ${h} pictures a second (${snap[h].slice(1).join(', ')})`).join(' and ')}. A shoe came down by up to ${[30, 60].map((h) => `${fall[h][0].toFixed(1)} cm (${fall[h].slice(1).join(', ')})`).join(' and ')}, and one that stood was ${hang[0].toFixed(1)} cm up (${hang.slice(1).join(', ')}). Toes bent by up to ${[30, 60].map((h) => `${curl[h][0].toFixed(1)} degrees (${curl[h].slice(1).join(', ')})`).join(' and ')} from one picture to the next`; if (process.env.SHOW) console.log(say);
  // without anybody to make room for, all of this would prove nothing
  assert.ok(met.leap > 150 && met.jolt > 12 && met.act > 120, say);
  // the captured run rolls a foot by up to 24 and 12 degrees from one picture to the next. More than a little on top of that is a snap
  assert.ok(snap[30][0] < 31 && snap[60][0] < 18, say);
  // nor does a shoe hang in the air while it should stand, and fall from there. The raised one of a runner who has to dodge comes down fast
  assert.ok(hang[0] < 10 && fall[30][0] < 20 && fall[60][0] < 10, say);
  // toes that lie flat under a raised heel straighten when the foot leaves, by about 60 degrees. More than that is a snap
  assert.ok(curl[30][0] < 65 && curl[60][0] < 65, say);
  assert.ok(worst[0] < 1.25, say); assert.ok(lunges / all < .001, say);
});

test('round a sharp corner the steps get shorter, and the hips stay up', () => {
  let all = 0, low = 0;
  for (const name of WALKERS) for (const hz of [30, 60]) for (const pace of [1.1, 1.35, 1.6]) for (const turn of [1.6, 2.2, 3]) for (const start of [2, 2.17, 2.34, 2.51]) {
    let v = pace, wide = 0, hips = 9, usual = 9; const on = (t) => t > start && t < start + PI / 2 / turn;
    go(who(name), hz, 4.5, (t) => [v += clamp((on(t) ? .85 : 1) * pace - v, -2 / hz, 2 / hz), 0, on(t) ? turn : 0], (_, t, R, s, map, out) => { if (t < .8) return; const q = step(R, out); if (t < start) usual = min(usual, q.hips); else { wide = max(wide, q.wide); hips = min(hips, q.hips); } }, { clips: street(1) });
    all++; if (hips < usual - .09) low++;
    assert.ok(wide < 1.1, `${name}, ${pace} m/s, turning ${turn}, ${hz} pictures a second, from ${start}: ${wide.toFixed(2)} legs`);
  }
  if (process.env.SHOW) console.log(`the hips drop in ${low} of ${all} corners`);
  assert.ok(low / all < .125, `the hips drop in ${low} of ${all} corners`);
});

test('whoever was out of sight for a moment has taken their feet along', () => {
  for (const name of WALKERS) for (const hz of [30, 60]) for (const away of [.3, .45, .58]) for (const from of [1.5, 1.7, 1.9, 2.1]) {
    const person = who(name), motion = motions.get(person), R = rig(motion, person), state = { person }, out = new Float32Array(428), p = { n: 3, phase: .3, height: 1, grow: 1, d: 5, clip: 'walk', v: 1.35, look: 0, pace: 1.35, draw: [[0, 0, 0, 0]] }; let wide = 0;
    for (let i = 0; i < 4 * hz; i++) { const t = i / hz; p.draw[0][0] = 1.35 * t; if (t > from && t < from + away) continue; pose(out, 0, state, p, t, motion, 1); if (t > from) wide = max(wide, step(R, out).wide); }
    assert.ok(wide < 1.05, `${name}, ${hz} pictures a second, away for ${away} s: ${wide.toFixed(2)} legs`);
  }
});
