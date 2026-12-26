// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import * as THREE from 'three';
import { Blur, glide, along, from, moments } from '../src/intro/film.js';
import { oneColour } from '../tools/one-colour.mjs';
import { Shot } from '../src/intro/shots.js';

test('the shutter is open for its share of a picture, in even steps', () => {
  const m = moments(30, 30, .5, 8); assert.equal(m.length, 8); assert.equal(m[0], 1); assert.ok(m[7] < 1 + .5 / 30); assert.ok(Math.abs(m[7] - m[0] - 7 / 8 * .5 / 30) < 1e-9);
  assert.deepEqual(moments(3, 30, .5, 1), [.1]);
});
test('the moments of a picture are copied from the screen into one of the same kind, or the card copies nothing and the film is black', () => {
  const shot = (alpha) => new Blur({ domElement: { width: 8, height: 8 }, getContext: () => ({ getContextAttributes: () => ({ alpha }) }) }).shot; assert.deepEqual([shot(false).format, shot(false).internalFormat], [THREE.RGBFormat, 'RGB8']); assert.equal(shot(true).format, THREE.RGBAFormat);
});
test('a picture on which nothing was drawn is noticed, and a dark night is not taken for one', async (t) => {
  let paint; Object.assign(globalThis, { Image: class { width = 120; height = 63; async decode() {} }, OffscreenCanvas: class { constructor(w, h) { this.n = w * h * 4; } getContext() { return { drawImage() {}, getImageData: () => ({ data: Uint8ClampedArray.from({ length: this.n }, (_, i) => i % 4 === 3 ? 255 : paint(i >> 2, i & 3)) }) }; } } }); t.after(() => { delete globalThis.Image; delete globalThis.OffscreenCanvas; });
  const one = (f) => { paint = f; return oneColour(''); };      // in a real browser, under the website's rules: tools/check-one-colour.mjs
  assert.equal(await one(() => 0), true, 'black'); assert.equal(await one((i, k) => [200, 120, 40][k]), true, 'orange');
  assert.equal(await one((i) => i === 700 ? 1 : 0), false, 'one dim lamp at night'); assert.equal(await one((i, k) => k === 2 ? i % 90 : 100), false, 'only one of the three colors changes');
});
test('days jump and hours glide', () => {
  const d = [[0, 95], [3, 296]]; assert.equal(from(d, 0), 95); assert.equal(from(d, 2.9), 95); assert.equal(from(d, 3), 296);
  assert.equal(along([19, 21], 0), 19); assert.equal(along([19, 21], .5), 20); assert.equal(along([19, 21], 7), 21); assert.equal(along([9], .3), 9);
});
test('every shot of every city can be filmed', () => {
  for (const city of readdirSync(new URL('../cities/', import.meta.url))) {
    const file = new URL(`../cities/${city}/shots.json`, import.meta.url); if (!existsSync(file)) continue; const { shots } = JSON.parse(readFileSync(file)), names = new Set();
    for (const s of shots) { assert.ok(!names.has(s.name), s.name); names.add(s.name); assert.ok(s.seconds > 0, s.name); assert.ok(!s.weather || ['clear', 'cloudy', 'fog', 'rain'].includes(s.weather), s.name); if (s.ride) assert.ok(s.line || s.from, s.name); else if (s.path) for (const v of [...new Shot(s).view(0).at, ...new Shot(s).view(s.seconds).to]) assert.ok(Number.isFinite(v), s.name); if (s.title) assert.ok(s.path, `${s.name}: the title screen needs a path`); }
  }
});
test('what a shot asks for exists, and an upright picture has a path of its own where the shot has one', () => {
  for (const city of readdirSync(new URL('../cities/', import.meta.url))) {
    const read = (f) => { const u = new URL(`../cities/${city}/${f}`, import.meta.url); return existsSync(u) ? JSON.parse(readFileSync(u)) : null; }, sites = read('special.json')?.sites || {}, halls = (read('rooms.json')?.buildings || []).map((b) => b.file);
    for (const s of read('shots.json')?.shots || []) for (const o of [s, ...(s.tall ? [{ ...s, ...s.tall }] : [])]) {
      if (o.path) for (const v of new Shot(o).view(o.seconds / 2).at) assert.ok(Number.isFinite(v), o.name); else assert.ok(o.ride || (o.follow === 'gull' && o.bird), `${o.name}: needs a path, a ride or a gull of its own to follow`);
      if (o.indoors) assert.ok(halls.includes(o.indoors), `${o.name}: no building ${o.indoors} to be in`);
      if (o.bird) { const { do: act, line, from, to, a } = o.bird; assert.ok(act === 'walk' ? line?.length > 1 : ['start', 'fly', 'land'].includes(act) && (act === 'land' ? to : from)?.length >= 2 && Number.isFinite(a), `${o.name}: what does the gull do?`); }
      if (o.ride) assert.ok(['walk', 'bike', 'scooter', 'seaplane', 'helicopter', 'motorboat'].includes(o.ride), o.name); if (o.call) assert.ok(o.call === 'orcas' || sites[o.call], `${o.name}: nothing called ${o.call}`);
      if (o.follow) assert.ok(['ride', 'orcas', 'gull', 'boat'].includes(o.follow), o.name); if (o.beside || o.gaze || o.go) assert.ok(o.follow, `${o.name}: beside what?`);
      for (const [a, b] of [o.gaze, o.go].filter(Boolean)) assert.ok(a < b && b < o.seconds, o.name);
    }
  }
});

test('eased keys move softly and never jump', () => {
  const keys = [[0, { turn: 0 }], [2, { turn: .5, pitch: .2 }], [3, { turn: .5 }]]; let last = glide(keys, 0).turn, most = 0;
  for (let t = 0; t <= 4; t += .02) { const v = glide(keys, t).turn; most = Math.max(most, Math.abs(v - last)); last = v; }
  assert.equal(glide(keys, -1).turn, 0); assert.equal(glide(keys, 9).turn, .5); assert.equal(glide(keys, 2).pitch, .2); assert.ok(most < .01, `one step of ${most.toFixed(3)}`);
});
