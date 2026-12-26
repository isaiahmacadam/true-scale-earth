// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Feet that hold the ground (life/footwork.js) and how people make room for you (life/manners.js), measured without a screen: whatever somebody
// does, a foot that stands doesn't slide, the legs stay in one piece, whoever sits stays seated, and a bump is a small push and a step, never a fall. A new walk in life/gait.js is measured here by itself.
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
import { low, seated } from '../src/life/manners.js';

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

test('a hop landing just before the next walking footfall keeps its place', () => {
  const one = new Alone('broad'), { p } = one, frames = 26, v = CLIPS.broad.far / .97;
  p.phase = (stands('broad').land[0] + 1 - (frames + .5) * DT / .97) % 1;
  for (let i = 0; i < frames + 30; i++) {
    p.leap = i < frames ? { t: i * DT, long: (frames - .4) * DT } : null;
    one.step(v);
  }
  assert.ok(one.slides.far[0] < .05);
});

test('what somebody holds is where the hand is, with and without feet that hold', async () => {
  const { Scenes } = await import('../src/life/scenes.js'); for (const clip of ['stand', 'walk', 'standCup', 'throwDisc']) { const one = new Alone(clip); for (let i = 0; i < 40; i++) one.step(CLIPS[clip].far ? 1.2 : 0); const { p } = one, a = Scenes.prototype.hand(p), live = p.live; p.live = null; const b = Scenes.prototype.hand(p); p.live = live; assert.ok(hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) < .08, `${clip}: ${a} ${b}`); }
});

async function passCrowd(seed, rides) {
  const net = new Network(read('network')), robson = [-60, 60], { T, city, streets } = await around({ x: robson[0], y: robson[1] }, [], 200), now = { hour: 13, day: 357, rain: 0 }, me = (o) => ({ x: robson[0], y: robson[1], z: T.ground(...robson), a: 0, look: 0, v: 0, walk: true, high: 0, ...o }), acts = new Set();
  for (const [kmh, walk, least] of rides) {
    for (const w of net.walks) w.done = w.ok = false; const P = new People({ net, city, terrain: T, streets, place: people, man, seed }), S = new Slides(), q = {}; P.set('heavy'); P.feet = new Footwork(P); for (let i = 0; i < 60; i++) P.update(DT, me(), now); const spared = (p) => P.feet.manners.spared(p); let close = 9, hops = 0, looks = 0, n = 0;
    for (const { line } of net.around(net.wgrid, ...robson, 80).filter((v) => v.kind !== 1 && v.line.L > 40 && v.ok).slice(0, kmh < 10 ? 3 : 6)) for (let s = 0; s < line.L; s += kmh / 3.6 * DT) {
      line.at(s, 0, q); P.update(DT, me({ x: q.x, y: q.y, z: T.ground(q.x, q.y), a: q.a, look: q.a, v: kmh / 3.6, walk }), now);
      for (const p of P.list) { if (p.live) S.see(p, DT, p.mind?.act || ''); else S.last.delete(p); if (p.leap && p.leap.t <= DT) hops++; if (p.mind?.act) { acts.add(p.mind.act); if (p.aside) { n++; if (p.lookTo) looks++; } } if (spared(p) && abs(p.z - T.ground(q.x, q.y)) < 2) close = min(close, hypot(p.x + p.ox - q.x, p.y + p.oy - q.y)); }
    }
    assert.ok(close >= least, `${close.toFixed(2)} m from a child or an elder at ${kmh} km/h`); assert.ok(S.share < .02, `at ${kmh} km/h feet slide ${(S.share * 100).toFixed(1)}% of the time`); assert.ok(S.far[0] < .25, `at ${kmh} km/h a foot slides ${(S.far[0] * 100).toFixed(0)} cm: ${S.far[1]}`); if (kmh > 60) assert.ok(hops > 3, `${hops} hops`); assert.ok(looks > n * .55, `only ${looks} of ${n} look over`);
  }
  return acts;
}

test('people see you coming and make room with real steps, each in their own way, and children and elders are never touched', async () => {
  const acts = await passCrowd(7, [[6, true, .55], [18, true, .55], [40, false, .8], [100, false, .8]]);
  assert.ok(acts.size >= 4, `everybody does the same: ${[...acts]}`);
});

// A person standing in the way of a dodge used to send a child and an
// elder back into the rider's path. Also start the rider on a new street.
for (const seed of [211, 212, 731, 1483, 2909]) test(`children and elders stay clear at 100 km/h (seed ${seed})`, async () => {
  await passCrowd(seed, [[100, false, .8]]);
});

// A place on Robson Street with people around you, and you as you ride: straight on, or after whoever is in front of you
let place_; const street = async () => place_ ||= around({ x: -60, y: 60 }, [], 200), net_ = () => { const n = new Network(read('network')); return n; };
const you = (T, o) => ({ x: -60, y: 60, z: T.ground(-60, 60), a: 0, look: 0, v: 0, walk: true, high: 0, ...o }), NOW = { hour: 13, day: 357, rain: 0 };

test('whoever sits or lies stays there, on every kind of seat, however you come: they only lean away', async () => {
  const net = net_(), { T, city, streets } = await street(), P = new People({ net, city, terrain: T, streets, place: people, man, seed: 3 }), seats = Object.keys(CLIPS).filter((c) => low(c) && !CLIPS[c].far); P.set('heavy'); P.feet = new Footwork(P); P.update(DT, you(T), NOW); assert.ok(seats.length >= 15, `${seats.length} ways to sit or lie`); for (const c of ['sit', 'sitPhone', 'sitTalk', 'floor', 'chairStill', 'sandSit', 'picnic', 'book']) assert.ok(seats.includes(c), c);
  const w = P.near.find((v) => v.ok && v.line.L > 40), q = w.line.at(20, 0, {}), x = q.x, y = q.y; P.max = 0; let leant = 0;
  for (const clip of seats) for (const [kmh, walk] of [[5, true], [18, true], [30, false], [100, false]]) for (const from of [0, 1.6, 3.1, 4.7]) for (const wall of [true, false]) {
    for (const o of P.list) o.gone = true; const p = P.add('walk', w, 20, 1); Object.assign(p, { x, y, z: T.ground(x, y), a: .4, face: .4, still: clip, grow: 1, child: false, gone: false }); P.clipTo(p, clip, true); P.list.splice(0, P.list.length, p); P.scenes.on.length = 0; P.feet.manners.seats.clear(); if (wall) P.feet.manners.seats.set(p, []);
    const v = kmh / 3.6, far = 2 + v * .5, me = you(T, { x: x - cos(from) * far, y: y - sin(from) * far, z: p.z, a: from, look: from, v, walk }); let least = 9; const chest = () => p.live ? place(p, BONES.indexOf('neck'), JOINT[BONES.indexOf('neck')]) : null; const rest = CLIPS[clip] && place({ ...p, live: null }, BONES.indexOf('neck'), JOINT[BONES.indexOf('neck')]);
    for (let t = 0; t < (2 * far) / v + .5; t += DT) { me.x += cos(from) * v * DT; me.y += sin(from) * v * DT; me.push = null; p.d = hypot(p.x - me.x, p.y - me.y); P.feet.react(p, DT, me); if (me.push) { me.x += me.push.x; me.y += me.push.y; } P.pose(p, DT); P.feet.step(DT, [p], me); assert.ok(p.ox === 0 && p.oy === 0 && p.x === x && p.y === y, `${clip} at ${kmh} km/h: moved while sitting`); assert.equal(p.clip, clip); least = min(least, hypot(p.x - me.x, p.y - me.y)); if (chest() && hypot(chest()[0] - rest[0], chest()[2] - rest[2]) > .05) leant++; }
    if (!wall && kmh < 20) assert.ok(least > .55, `${clip}: you stand ${least.toFixed(2)} m from their middle at ${kmh} km/h`);
  }
  assert.ok(leant > 1000, 'nobody leans away');
  // once you are gone they sit as before: exactly like somebody whom nobody came near. (Their pose stays in p.live at any distance, since a seat has its height there as well)
  P.feet.manners.seats.clear(); const p = P.list[0]; P.clipTo(p, 'sit', true); p.still = 'sit'; for (let i = 0; i < 120; i++) { p.d = 1; P.feet.step(DT, [p], you(T, { x: x + 1, y, z: p.z })); } assert.ok(p.live && p.shrink > .7, 'somebody close by changes nothing'); for (let i = 0; i < 120; i++) { p.d = 60; P.feet.step(DT, [p], you(T, { x: x + 60, y, z: p.z })); } const usual = new Float32Array(p.live.length); P.feet.base({ ...p, live: null, perch: undefined, raised: undefined, shrink: 0 }, usual); assert.ok(!p.shrink && p.live.every((v, i) => Math.abs(v - usual[i]) < 1e-6), 'they never sit back');
});

async function recover(seed, rides) {
  const net = net_(), { T, city, streets } = await street();
  for (const [kmh, walk, reach] of rides) {
    for (const w of net.walks) w.done = w.ok = false; const P = new People({ net, city, terrain: T, streets, place: people, man, seed }), S = new Slides(), M = (P.feet = new Footwork(P)).manners, q = {}, at = new Map(); P.set('heavy'); for (let i = 0; i < 60; i++) P.update(DT, you(T), NOW); let bumps = 0, far = 0, head = 9, spared = 9, slow = 1, steps = 0;
    for (const { line } of net.around(net.wgrid, -60, 60, 80).filter((v) => v.kind !== 1 && v.line.L > 40 && v.ok).slice(0, kmh > 60 ? 8 : 4)) { let off = 0, kx = 0, ky = 0; for (let s = 0; s < line.L; s += kmh / 3.6 * DT) {
      line.at(s, 0, q); const c = cos(q.a), n = sin(q.a), g = P.list.find((p) => { const X = p.x - q.x, Y = p.y - q.y, f = X * c + Y * n; return f > 0 && f < reach && abs(Y * c - X * n) < 1.6; }), want = g ? (g.y + g.oy - q.y) * c - (g.x + g.ox - q.x) * n : 0; off += max(-5 * DT, min(5 * DT, want - off));
      const me = you(T, { x: q.x - n * off + kx, y: q.y + c * off + ky, z: T.ground(q.x, q.y), a: q.a, look: q.a, v: kmh / 3.6, walk }); P.update(DT, me, NOW); if (me.push) { kx += me.push.x; ky += me.push.y; me.x += me.push.x; me.y += me.push.y; slow = min(slow, me.push.keep); } kx *= 1 - DT; ky *= 1 - DT;
      for (const p of P.list) {
        if (p.live && !seated(p)) S.see(p, DT, p.jolt ? 'bumped' : ''); else S.last.delete(p); if (M.spared(p) && abs(p.z - me.z) < 2) { assert.ok(!p.jolt, 'a child or an elder was bumped'); spared = min(spared, hypot(p.x + p.ox - me.x, p.y + p.oy - me.y)); }
        if (p.jolt) { if (p.jolt.t <= DT) { bumps++; at.set(p, [p.ox, p.oy]); assert.ok(!seated(p)); } const [a, b] = at.get(p); far = max(far, hypot(p.ox - a, p.oy - b)); const i = BONES.indexOf('head'); if (p.live) { head = min(head, place(p, i, JOINT[i])[1]); if (p.feet.legs.some((l) => !l.on)) steps++; } }
      }
    } }
    P.clear();
    const what = `at ${kmh} km/h`; assert.ok(bumps >= 5, `${what}: only ${bumps} bumps`); assert.ok(far < 1.25, `${what}: pushed ${far.toFixed(2)} m`); assert.ok(head > 1.25, `${what}: a head as low as ${head.toFixed(2)} m`); assert.ok(steps > bumps * 5, `${what}: nobody takes a step`); assert.ok(spared >= (walk ? .55 : .3), `${what}: ${spared.toFixed(2)} m from a child or an elder`); assert.ok(slow >= .69 && slow < 1, `${what}: you keep ${slow.toFixed(2)} of your speed`); assert.ok(S.share < .02, `${what}: feet slide ${(S.share * 100).toFixed(1)}% of the time`);
  }
}

test('you may bump into people: a small push, a step to catch themselves, never a fall, at any speed', async () => {
  await recover(7, [[6, true, 1.5], [18, true, 2], [40, false, 3.6], [100, false, 9]]);
});

for (const seed of [211, 213]) test(`a bump at the end of a street finishes at 40 km/h (seed ${seed})`, async () => {
  await recover(seed, [[40, false, 3.6]]);
});
