// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The rabbits in the real parks: always on open lawn, never caught, and nowhere but on their few lawns.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { around } from './world.js';
import { settle } from '../src/world/swell.js';
import { COATS, HOW, Rabbits } from '../src/life/rabbits.js';
import { Waters } from '../src/life/waters.js';
import { ShaderLib } from 'three';
import { rabbitShade } from '../src/world/rabbits.js';

const place = JSON.parse(readFileSync(new URL('../cities/vancouver/wildlife.json', import.meta.url))).rabbits, { cos, sin, hypot, max, min, abs, PI } = Math, STEP = 1 / 30, NOON = { hour: 13, month: 7 };
const visit = async ([x, y, r]) => { const { T, city, sky } = await around({ x, y }, [], r + 60); city.near = () => [...city.tiles.values()]; city.version = 1; settle(sky); const W = new Waters({ city, terrain: T, sky }); return { W, T, sky, city, L: new Rabbits(W, place), me: { x: x - r - 60, y, z: 3, v: 0 } }; };
const play = (V, seconds, each, when = NOON) => { for (let i = 0; i < seconds / STEP; i++) { V.W.threats.length = 0; V.W.threats.push([V.me.x, V.me.y, V.me.z, V.me.v, 0]); V.L.update(STEP, V.me, when); each?.(i * STEP); } };

for (const at of place.at) test(`${at[3]}: rabbits graze, hop and sit up on open lawn, and whoever rides at them never catches one`, async () => {
  const V = await visit(at), H = V.L.homes.find((h) => h.x === at[0]), was = new Map(), did = new Set(); let close = 99, fast = 0, jump = 0; const look = () => {
    for (const b of H.list) {
      assert.ok([b.x, b.y, b.z, b.a, b.pose, b.ear, b.hop, b.step, b.tilt, b.yaw].every(Number.isFinite)); assert.ok(V.L.lawn(b.x, b.y), `a rabbit left the lawn at ${b.x.toFixed(1)}, ${b.y.toFixed(1)}`); assert.ok(abs(b.z - V.T.surface(b.x, b.y, b.z + .4)) < .35, 'off the ground'); assert.ok(b.coat < COATS && abs(b.yaw) < 1.3); did.add(b.state);
      const w = was.get(b); if (w) { const v = hypot(b.x - w[0], b.y - w[1]) / STEP; fast = max(fast, v); if (v > 16) jump++; } was.set(b, [b.x, b.y]); close = min(close, hypot(b.x - V.me.x, b.y - V.me.y)); } };
  play(V, 90, look); const n = H.list.length; assert.ok(n >= 4 && n <= 9, `${n} rabbits`); assert.ok(H.list.every((b) => b.state !== 'bolt'), 'they ran from nobody');
  // straight at one of them, from every side, at the pace of a walker, a cyclist and the fastest scooter
  for (const v of [1.4, 8, 27]) for (let k = 0; k < 8; k++) {
    const b = H.list[k % H.list.length], a = k * PI / 4 + .3; Object.assign(V.me, { x: b.x - cos(a) * max(12, v * 2.5), y: b.y - sin(a) * max(12, v * 2.5), z: b.z, v }); V.L.last = null; close = 99; play(V, max(16, v * 4) / v, () => { V.me.x += cos(a) * v * STEP; V.me.y += sin(a) * v * STEP; look(); }); assert.ok(close > .45, `${close.toFixed(2)} m from a rabbit at ${v} m/s, side ${k}`);
    Object.assign(V.me, { x: at[0] - at[2] - 60, y: at[1], v: 0 }); play(V, 12, look);
  }
  for (const s of ['graze', 'lope', 'stare', 'bolt', 'up', 'wash']) assert.ok(did.has(s), `never: ${s}`); assert.equal(jump, 0); assert.ok(fast < 16, `${fast.toFixed(1)} m/s`); assert.equal(H.list.length, n);
  play(V, 40, look); assert.ok(H.list.every((b) => hypot(b.x - at[0], b.y - at[1]) < at[2] + 30), 'one ran out of the park');
});
test('a slow walker is stared at first, and one that bolts takes its neighbours along', async () => {
  const V = await visit(place.at[1]); play(V, 5); const H = V.L.homes[1], b = H.list.reduce((a, b) => a.x < b.x ? a : b), far = { ...V.me }; b.t = 99; b.state = 'graze'; Object.assign(V.me, { x: b.x - 4, y: b.y, z: b.z, v: .5 }); play(V, 1); assert.equal(b.state, 'stare'); const a = Math.atan2(V.me.y - b.y, V.me.x - b.x) - b.a; assert.ok(cos(a) < .4 || cos(a - b.yaw) > .9, 'it looks somewhere else');
  Object.assign(V.me, { x: b.x - 1.8, y: b.y }); play(V, 1.2); assert.equal(b.state, 'bolt'); Object.assign(V.me, far); play(V, 25); assert.notEqual(b.state, 'bolt');
});
test('they keep clear of people and dogs on the lawn', async () => {
  const at = place.at[0], V = await visit(at); play(V, 5); const H = V.L.homes[0], b = H.list[0], p = { x: b.x + 9, y: b.y, z: b.z, v: 1.2 }, dog = { x: b.x + 14, y: b.y, z: b.z, v: 2.5, dog: true }; V.L.crowd = () => [p, dog]; let near = 99, ran = false;
  play(V, 20, () => { for (const o of [p, dog]) o.x -= o.v * STEP; for (const o of [p, dog]) for (const r of H.list) near = min(near, hypot(o.x - r.x, o.y - r.y)); ran ||= b.state === 'bolt'; }); assert.ok(ran); assert.ok(near > .4, `${near.toFixed(2)} m`);
  Object.assign(p, { x: H.list[1].x + 2, y: H.list[1].y, v: 0 }); dog.x = 1e6; play(V, 60, () => { near = hypot(H.list[1].x - p.x, H.list[1].y - p.y); assert.ok(near > 1, 'on somebody\'s lap'); }); assert.ok(H.list.every((r) => r.state !== 'bolt'), 'somebody who sits there scares them for good');
});
test('nobody sees one appear, and far away there are none', async () => {
  const at = place.at[0], V = await visit(at), H = V.L.homes[0]; Object.assign(V.me, { x: at[0] - at[2] - HOW.seen - 5 }); play(V, 3); assert.equal(V.L.list.length, 0); while (!H.met) { V.me.x += 1; const n = H.list.length; play(V, STEP); for (const b of H.list.slice(n)) assert.ok(hypot(b.x - V.me.x, b.y - V.me.y) >= HOW.hidden); }
  assert.ok(H.list.length >= 4); V.me.x = at[0] - at[2] - HOW.gone - 5; play(V, 1); assert.equal(V.L.list.length, 0);
});
test('only a few parks have rabbits, each with a name, and the file says what is a guess', () => { assert.ok(place.at.length <= 5); for (const p of place.at) assert.ok(p.length === 4 && p[2] <= 80 && p[3]); assert.equal(place.months.length, 12); assert.match(place.source, /https:\/\//); assert.ok(place.guess); });
test('their shadow begins at their feet and moves as they do', () => {      // a new three.js could make it do nothing, and they would seem to float again
  const q = { uniforms: {}, vertexShader: ShaderLib.depth.vertexShader }; rabbitShade().onBeforeCompile(q); for (const part of ['attribute vec4 tone', 'swing_(transformed', 'mvPosition.z +=']) assert.ok(q.vertexShader.includes(part), part); assert.ok(q.vertexShader.indexOf('mvPosition.z +=') > q.vertexShader.indexOf('#include <project_vertex>')); assert.ok(q.uniforms.uTime);
});
