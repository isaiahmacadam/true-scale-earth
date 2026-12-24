// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The table of cases: the plane against every kind of thing it can meet, slow and fast, head on and grazing, with the nose, a wing
// tip, the floats and the tail. In each case it must not pass through, stick, jump, shake or be put back without need.
import test from 'node:test'; import assert from 'node:assert/strict';
import { SHORE, SPEC, plane, fly, maps, block, terrain, mode } from './bay.js';
import { SPIN } from '../src/play/contact.js';

const DEG = 57.3, posts = [], cars = []; for (let i = 0; i < 9; i++) posts.push(-1200 + i * 30, -800, 5, 0, 8); for (let i = 0; i < 9; i++) cars.push(-1200 + i * 9, -1000, 5, 0, 0);
block(-900, -800, -840, -780, 12); block(-1500, -1100, -1300, -1060, 60);      // a low roof and a tall wall
// moored things in the bay: a boat, a parked plane and a cruise ship, as the map of heights knows them
const moor = (r) => { r.sky.stamp(-600, 400, 6, 4); r.sky.stamp(-300, 400, 7, 5); for (let i = 0; i < 14; i++) r.sky.stamp(300 + i * 20, 1000, 16, 45); r.city.near = () => [{ objs: posts, cars }]; r.city.parked = 1; return r; };
const V = { slow: 27, cruise: SPEC.cruise, fast: SPEC.fast };
// what: where it meets it (x, y, heading, height of the plane, null on the floats), how it sinks, banks and points its nose in
// degrees, and what must be true besides
const N = Math.PI / 2, S = -N, CASES = [
  ['a wall, head on', [-1400, -1056, S, 40], { stops: true }], ['a wall, grazing', [-1490, -1052, -.12, 40]], ['a wall, with a wing tip', [-1294.5, -1058, S, 40]],
  ['the edge of a roof', [-870, -776, S, 15.5]], ['a flat roof from above', [-870, -785, S, 18.5, -9]],
  ['a cruise ship, head on', [440, 980, N, 20], { stops: true }], ['a cruise ship, grazing', [320, 976, .1, 20]],
  ['a moored boat, on the floats', [-600, 392, N, null]], ['a moored boat, in the air', [-600, 392, N, 3]], ['a parked plane, with a wing tip', [-312, 394, N, 1.4]],
  ['a dock, on the floats', [-14, SHORE + 25, 0, null]], ['a dock, in the air', [-13, SHORE + 25, 0, 1, -1]],
  ['a bridge from below', [712, 300, 0, 35.5, 12]], ['a bridge from above', [712, 300, 0, 41.8, -14]], ['a bridge, head on', [696, 300, 0, 40], { stops: true }],
  ['a lamp post, with a wing tip', [-1194, -800, N, 8.5]], ['a lamp post, head on', [-1170, -804, N, 8.5]],
  ['a parked car, from the air', [-1164, -998, S, 5.9, -6]], ['trees', [-1595, -1360, 0, 15]],
  ['the seawall, on the floats', [-1700, SHORE + 4, S, null]], ['the seawall, in the air', [-1700, SHORE + 4, S, 2.5]], ['a street, steeply', [-1700, -760, 0, 5.4, -20]], ['a street, on a wing tip', [-1700, -760, 0, 7.6, -5, 50]],
  ['the water, steeply', [-1000, 1200, 0, .5, -25]], ['the water, on a wing tip', [-1000, 1200, 0, 2.6, -4, 55]], ['the water, on the tail', [-1000, 1200, 0, .1, -6, 0, 20]],
];
function trial(at, v) {
  const [mx, my, a, mz, sink = 0, bank = 0, nose] = at, back = v * (mz === null ? 1 : .3), x = mx - Math.cos(a) * back, y = my - Math.sin(a) * back, z = mz === null ? null : mz - back * Math.sin(sink / DEG), r = moor(plane(x, y, a, z ?? undefined)); r.v = v; if (z !== null) { r.pitch = (nose ?? sink) / DEG; r.lean = bank / DEG; Object.assign(r.fl, { vz: v * Math.sin(sink / DEG), hold: null, ask: sink / DEG, bank: r.lean, gas: .5 }); }
  const o = { r, turn: 0, jump: 0, flips: 0, deep: 0, met: false, back: 0, idle: 0, after: null }; let was = [r.x, r.y, r.z, r.a, r.pitch, r.lean], way = null, stay = 0, dir = 0, hot = v;
  fly(r, 25, {}, (t) => {
    const now = [r.x, r.y, r.z, r.a, r.pitch, r.lean], step = Math.hypot(now[0] - was[0], now[1] - was[1], now[2] - was[2]), B = r.fl.body; if (r.fl.hits || (z !== null && !r.fl.up)) o.met = true; if (r.lost) { o.lost = t; o.turned = r.lean; return true; }
    if (o.met) { o.jump = Math.max(o.jump, step - Math.max(Math.abs(r.v), hot) / 60 - SPIN * 1.8 / 60); if (Math.abs(now[4]) < 1.2 && Math.abs(was[4]) < 1.2) o.turn = Math.max(o.turn, Math.abs(Math.atan2(Math.sin(now[3] - was[3]), Math.cos(now[3] - was[3]))) * Math.cos(now[4])); if (B) o.spin = Math.max(o.spin || 0, Math.hypot(...B.w)); }
    const up = Math.sign(now[2] - was[2]); if (o.met && Math.abs(now[2] - was[2]) > .02 && up !== dir) { o.flips++; dir = up; } hot = Math.abs(r.v); was = now;
    const [cx, cy, cz] = B?.C || now, h = r.sky.hard(cx, cy) ? r.sky.top(cx, cy) : -99; stay = cz < h - .5 ? stay + 1 / 60 : 0; o.deep = Math.max(o.deep, stay); const d = r.sky.deck(cx, cy); if (d && cz > d[0] + .2 && cz < d[0] + 1.5) o.deep = Math.max(o.deep, .3);
    if (o.met && o.after === null) { o.after = -1; way = t; } if (way !== null && t > way + .5 && o.after < 0) o.after = r.v; return false;
  }); o.mode = mode(r); o.back = r.back || 0; return o;
}
for (const [name, at, want = {}] of CASES) test(name, () => {
  for (const [pace, v] of Object.entries(V)) { const o = trial(at, v), here = `${name}, ${pace}`; const row = [here, o.met ? 'touched' : 'free', o.mode + (o.lost ? ` lost ${o.lost.toFixed(1)}` : ''), 'v', o.after?.toFixed(0), 'turn', (o.turn * DEG).toFixed(1), 'jump', o.jump.toFixed(2), 'flips', o.flips, 'in', o.deep.toFixed(2)]; if (process.env.TABLE) console.log(row.join(' '));
    assert.ok(o.met, `${here}: went through it`);
    assert.ok(o.deep < .25, `${here}: inside it for ${o.deep.toFixed(2)} s`); assert.ok(o.jump < .35, `${here}: jumped ${o.jump.toFixed(2)} m`); assert.ok(o.turn < (SPIN / 60) * 1.05, `${here}: turned ${(o.turn * DEG).toFixed(1)}° in one frame`);
    assert.ok((o.spin || 0) <= SPIN + .01, `${here}: spun at ${o.spin}`); assert.ok(o.flips < 30, `${here}: shook, ${o.flips} times up and down`); if (want.stops && pace !== 'slow') assert.ok(o.met && o.after < v * .6, `${here}: still ${o.after} m/s after it`);
    if (o.lost) assert.ok(o.lost > 2.5 , `${here}: put back after ${o.lost} s`); else assert.ok(o.mode !== 'thrown', `${here}: never came to rest`); }
});
