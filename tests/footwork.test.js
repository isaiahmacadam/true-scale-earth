// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Feet that hold the ground (life/footwork.js) and how people make room for you (life/manners.js), measured without a screen: whatever somebody
// does, a foot that stands doesn't slide, the legs stay in one piece, and nobody is ever touched. A new walk in life/gait.js is measured here by itself.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { parse } from '../src/city/format.js';
import { around, man } from './world.js';
import { Slides, place } from './feet.js';
import { Network } from '../src/life/network.js';
import { People } from '../src/life/people.js';
import { BONES, CLIPS, JOINT } from '../src/life/gait.js';
import { Footwork, stands } from '../src/life/footwork.js';

const read = (name) => { const b = gunzipSync(readFileSync(new URL(`../public/data/vancouver/${name}.bin`, import.meta.url))); return parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); };
const people = JSON.parse(readFileSync(new URL('../cities/vancouver/people.json', import.meta.url))), DT = 1 / 60, { hypot, cos, sin, abs, max, min } = Math;
const UPRIGHT = Object.keys(CLIPS).filter((c) => stands(c).upright), WALKS = UPRIGHT.filter((c) => CLIPS[c].far);

// one person on level ground, moved by hand
class Alone {
  constructor(clip, height = 1) { this.feet = new Footwork({ terrain: { surface: () => 0 }, list: [] }); this.p = { clip, was: clip, blend: 0, phase: 0, old: 0, x: 0, y: 0, z: 0, ox: 0, oy: 0, a: 0, v: 0, d: 5, n: 1, height, look: 0, draw: [[0, 0, 0, 0], [0, 0, 0, 1], [], [], [], [0]] }; this.slides = new Slides(); this.gap = 0; }
  to(clip) { const p = this.p; if (p.clip === clip) return; Object.assign(p, { was: p.clip, old: p.phase, clip, blend: 1 }); }
  // forward and sideways in metres a second, turning in radians a second
  step(go, side = 0, turn = 0, note = '') {
    const p = this.p, c = CLIPS[p.clip]; p.a += turn * DT; p.x += (cos(p.a) * go - sin(p.a) * side) * DT; p.y += (sin(p.a) * go + cos(p.a) * side) * DT; p.v = go; p.phase = (p.phase + (c.far ? go / (c.far * p.height * (p.stride || 1)) : 1 / c.secs) * DT) % 1; p.blend = max(0, p.blend - DT * 3.2); p.draw[0][3] = p.a;
    this.feet.step(DT, [p]); this.slides.see(p, DT, note); for (const s of 'LR') for (const [up, low] of [['thigh', 'shin'], ['shin', 'foot']]) { const [u, l] = [up, low].map((n) => BONES.indexOf(n + s)), J = JOINT[l], a = place(p, u, J), b = place(p, l, J); this.gap = max(this.gap, hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])); }
  }
}

test('a foot that stands stays where it is: straight on, in a curve, starting, stopping, aside and on the spot', () => {
  assert.ok(WALKS.length >= 10 && UPRIGHT.length >= 20, `${WALKS.length} walks, ${UPRIGHT.length} upright movements`);
  for (const clip of WALKS) {
    const v = CLIPS[clip].far / (stands(clip).runs ? .72 : .97), tries = { 'straight on': (f, i) => f.step(v), 'in a curve': (f, i) => f.step(v, 0, .7), slowly: (f, i) => f.step(v * .45), 'veering aside': (f, i) => f.step(v, i > 60 && i < 110 ? .9 : 0), 'starting and stopping': (f, i) => { const go = v * min(1, max(0, i < 40 ? 0 : i < 150 ? (i - 40) / 30 : 1 - (i - 150) / 25)); f.to(go > .12 ? clip : 'stand'); f.step(go); } };
    for (const [what, f] of Object.entries(tries)) for (const height of [.62, 1, 1.09]) { const one = new Alone(what.startsWith('starting') ? 'stand' : clip, height); for (let i = 0; i < 240; i++) f(one, i); const [far, name] = one.slides.far; assert.ok(far < .05, `${name}, ${what}, ${height}: a foot slides ${(far * 100).toFixed(0)} cm`); assert.ok(one.slides.share < .03, `${clip}, ${what}: feet slide ${(one.slides.share * 100).toFixed(0)}% of the time`); assert.ok(one.gap < .002, `${clip}, ${what}: a leg comes apart`); }
  }
  for (const clip of UPRIGHT.filter((c) => !CLIPS[c].far)) for (const [what, side, go, turn] of [['aside', 1.1, 0, 0], ['back', 0, -1, 0], ['turning', 0, 0, 1.6], ['back in a turn', .5, -.7, 1]]) {
    const one = new Alone(clip); for (let i = 0; i < 200; i++) { const on = i > 40 && i < 95; one.step(on ? go : 0, on ? side : 0, on ? turn : 0); } const [far, name] = one.slides.far; assert.ok(far < .05, `${name}, ${what}: a foot slides ${(far * 100).toFixed(0)} cm`); assert.ok(one.gap < .002, `${clip}, ${what}: a leg comes apart`);
  }
});

test('what somebody holds is where the hand is, with and without feet that hold', async () => {
  const { Scenes } = await import('../src/life/scenes.js'); for (const clip of ['stand', 'walk', 'standCup', 'throwDisc']) { const one = new Alone(clip); for (let i = 0; i < 40; i++) one.step(CLIPS[clip].far ? 1.2 : 0); const { p } = one, a = Scenes.prototype.hand(p), live = p.live; p.live = null; const b = Scenes.prototype.hand(p); p.live = live; assert.ok(hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) < .08, `${clip}: ${a} ${b}`); }
});

test('people see you coming and make room with real steps, each in their own way, and nobody is touched', async () => {
  const net = new Network(read('network')), robson = [-60, 60], { T, city, streets } = await around({ x: robson[0], y: robson[1] }, [], 200), now = { hour: 13, day: 357, rain: 0 }, me = (o) => ({ x: robson[0], y: robson[1], z: T.ground(...robson), a: 0, look: 0, v: 0, walk: true, high: 0, ...o }), acts = new Set();
  for (const [kmh, walk, least] of [[6, true, .55], [18, true, .55], [40, false, .8], [100, false, .8]]) {
    for (const w of net.walks) w.done = w.ok = false; const P = new People({ net, city, terrain: T, streets, place: people, man, seed: 7 }), S = new Slides(), q = {}; P.set('heavy'); P.feet = new Footwork(P); for (let i = 0; i < 60; i++) P.update(DT, me(), now); let close = 9, hops = 0, looks = 0, n = 0;
    for (const { line } of net.around(net.wgrid, ...robson, 80).filter((v) => v.kind !== 1 && v.line.L > 40 && v.ok).slice(0, kmh < 10 ? 2 : 4)) for (let s = 0; s < line.L; s += kmh / 3.6 * DT) {
      line.at(s, 0, q); P.update(DT, me({ x: q.x, y: q.y, z: T.ground(q.x, q.y), a: q.a, look: q.a, v: kmh / 3.6, walk }), now);
      for (const p of P.list) { if (p.live) S.see(p, DT, p.mind?.act || ''); else S.last.delete(p); if (p.leap && p.leap.t <= DT) hops++; if (p.mind?.act) { acts.add(p.mind.act); if (p.aside) { n++; if (p.lookTo) looks++; } } if (abs(p.z - T.ground(q.x, q.y)) < 2) close = min(close, hypot(p.x + p.ox - q.x, p.y + p.oy - q.y)); }
    }
    assert.ok(close >= least, `${close.toFixed(2)} m from somebody at ${kmh} km/h`); assert.ok(S.share < .02, `at ${kmh} km/h feet slide ${(S.share * 100).toFixed(1)}% of the time`); assert.ok(S.far[0] < .25, `at ${kmh} km/h a foot slides ${(S.far[0] * 100).toFixed(0)} cm: ${S.far[1]}`); if (kmh > 60) assert.ok(hops > 3, `${hops} hops`); assert.ok(looks > n * .55, `only ${looks} of ${n} look over`);
  }
  assert.ok(acts.size >= 4, `everybody does the same: ${[...acts]}`);
});
