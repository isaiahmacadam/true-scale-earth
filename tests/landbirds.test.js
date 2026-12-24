// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The birds of the streets and parks in the real city: they are where such birds are, fly clear of every building, and make way.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { around } from './world.js';
import { settle } from '../src/world/swell.js';
import { KIND, LandBirds } from '../src/life/landbirds.js';
import { Murmuration } from '../src/life/roost.js';
import { Waters } from '../src/life/waters.js';

const place = JSON.parse(readFileSync(new URL('../cities/vancouver/wildlife.json', import.meta.url))).land, { hypot, max, min } = Math, STEP = 1 / 30, where = { lat: 49.2827, lon: -123.1207, tz: 'America/Vancouver' };
const visit = async (x, y, reach = 200) => { const { T, city, sky } = await around({ x, y }, [], reach); city.near = () => [...city.tiles.values()]; city.version = 1; settle(sky); const W = new Waters({ city, terrain: T, sky }); return { W, T, sky, city, L: new LandBirds(W, place, { where }), me: { x, y, z: T.surface(x, y, 99), v: 0 } }; };
const play = (V, seconds, when, each) => { for (let i = 0; i < seconds / STEP; i++) { V.W.threats.length = 0; V.W.threats.push([V.me.x, V.me.y, V.me.z, V.me.v]); V.L.update(STEP, V.me, when); each?.(i * STEP); } };
const PLACES = [['Granville and Georgia', [209, -234], 'pigeon'], ['Pigeon Park', [1212, -348], 'pigeon'], ['the lawn at English Bay', [-1560, 330], null], ['the lawns by Lost Lagoon', [-1180, 1010], null]];

test('birds walk on firm ground, fly over the roofs and never jump, whatever chases them', async () => {
  const seen = new Set(), did = new Set(); for (const [name, at, must] of PLACES) {
    const V = await visit(...at), was = new Map(); let inside = 0, air = 0, fast = 0, most = 0;
    play(V, 150, { hour: 12, month: 11 }, (t) => {
      const b = V.L.list.find((b) => !b.path); if (t % 25 > 20 && b) { const d = hypot(b.x - V.me.x, b.y - V.me.y); V.me.v = 8; if (d > .5) { V.me.x += (b.x - V.me.x) / d * 8 * STEP; V.me.y += (b.y - V.me.y) / d * 8 * STEP; } V.me.z = b.z; } else { V.me.v = 0; if (t % 25 < .1) [V.me.x, V.me.y] = at; }
      most = max(most, V.L.list.length); for (const b of V.L.list) {
        assert.ok([b.x, b.y, b.z, b.a, b.pitch, b.bank].every(Number.isFinite)); seen.add(b.f.kind); did.add(b.path ? 'fly' : b.f.on === 'lamp' ? 'lamp' : b.state); const w = was.get(b); if (w) { const v = hypot(b.x - w[0], b.y - w[1], b.z - w[2]) / STEP; if (v > fast) fast = v; } was.set(b, [b.x, b.y, b.z]);
        if (b.path) { air++; if (b.z < V.T.ground(b.x, b.y) - .1 || (V.sky.roofed(b.x, b.y) && b.z < V.sky.top(b.x, b.y) - .5)) inside++; } else if (b.f.on !== 'lamp') { assert.ok(Math.abs(b.z - V.T.surface(b.x, b.y, b.z + .4)) < .3, `${name}: a ${b.f.kind} is off the ground`); assert.equal(V.W.surface(b.x, b.y), null); if (b.f.on === 'square') assert.ok(V.city.step(b.x, b.y) > 0, `${name}: a ${b.f.kind} on the roadway`); }
      } });
    assert.ok(air > 300, `${name}: nobody flew`); assert.ok(inside / air < .002, `${name}: ${inside} of ${air} in a wall`); assert.ok(fast < 26, `${name}: ${fast.toFixed(1)} m/s`); assert.ok(most <= 40); if (must) assert.ok([...was.keys()].some((b) => b.f.kind === must), `${name}: no ${must}`);
  }
  for (const k of ['crow', 'pigeon', 'robin', 'starling']) assert.ok(seen.has(k), `never a ${k}`); for (const s of ['fly', 'go', 'peck', 'stand']) assert.ok(did.has(s), `never: ${s}`);
});
test('a slow walker may come close, a quick rider makes the whole flock fly up', async () => {
  const V = await visit(209, -234); play(V, 6, { hour: 12, month: 5 }); const f = V.L.flocks.find((f) => f.kind === 'pigeon'); assert.ok(f && f.birds.length > 3); const far = { ...V.me };
  const come = (d, v) => { const b = f.birds.reduce((a, b) => a.x < b.x ? a : b); Object.assign(V.me, { x: b.x - d, y: b.y, z: b.z, v }); }; f.rest = 99; come(4.5, 1); play(V, 1, { hour: 12, month: 5 }); assert.ok(f.birds.every((b) => !b.path), 'they fled from a slow walker'); come(4.5, 7); play(V, 1.5, { hour: 12, month: 5 }); assert.ok(f.birds.every((b) => b.path), 'some stayed'); Object.assign(V.me, far);
});
test('the season and the hour decide who is there', async () => {
  const V = await visit(-1400, 1010), kinds = (month, hour) => { V.L.flocks = []; V.L.at = [1e9, 0]; const s = new Set(); play(V, 25, { hour, month }, () => V.L.list.forEach((b) => s.add(b.f.kind))); return s; };
  assert.ok(!kinds(1, 12).has('swallow')); assert.ok(kinds(6, 12).has('swallow')); assert.equal(kinds(6, 2).size, 0, 'birds in the middle of the night');
});
test('on fall evenings the crows fly to Burnaby above the roofs, in the morning they come back, at noon and in May nobody does', async () => {
  const V = await visit(209, -234, 60), C = V.L.crows, set = V.L.light(11).set, rise = V.L.light(11).rise, [rx, ry] = place.commute.roost, run = (month, hour) => { C.list = []; C.asked = 0; C.was = false; let way = 0, n = 0, low = 0, all = 0, most = 0; play(V, 60, { hour, month }, () => { most = max(most, C.list.length); for (const b of C.list) { all++; if (b.z < V.sky.top(b.x, b.y) + .5) low++; const d = Math.atan2(ry - b.y, rx - b.x); way += Math.cos(b.a - d); n++; } }); return { way: n ? way / n : 0, low: low / max(1, all), n, most }; };
  const eve = run(11, set - .3), morn = run(11, rise + .2); assert.ok(eve.n > 5000 && eve.way > .9, JSON.stringify(eve)); assert.ok(morn.n > 5000 && morn.way < -.9, JSON.stringify(morn)); assert.ok(eve.low < .001 && morn.low < .001, 'crows in a tower'); assert.ok(eve.most <= 70);
  assert.equal(run(11, 12).n, 0); assert.equal(run(5, V.L.light(5).set - .3).n, 0); assert.ok(V.L.call()); play(V, 20, { hour: 12, month: 5 }); assert.ok(C.list.length > 5, 'they did not come when called');
});
test('the starlings turn as one flock above everything, and leave when it is dark', async () => {
  const [p] = place.dances, V = await visit(...p.at, 100), M = new Murmuration(V.W, p, KIND.starling), sun = { rise: 8, set: 17 }, me = { x: p.at[0], y: p.at[1] - 60, z: 5, v: 0 }, was = new Map(); let fast = 0, low = 0, size = 0;
  for (let i = 0; i < 60 / STEP; i++) { M.update(STEP, me, { month: 12, hour: 16.6, sun }); let cx = 0, cy = 0; for (const b of M.list) { cx += b.x / M.list.length; cy += b.y / M.list.length; if (b.z < V.sky.top(b.x, b.y) + 3) low++; const w = was.get(b); if (w && i > 2) fast = max(fast, hypot(b.x - w[0], b.y - w[1], b.z - w[2]) / STEP); was.set(b, [b.x, b.y, b.z]); } size = max(size, ...M.list.map((b) => hypot(b.x - cx, b.y - cy))); }
  assert.equal(M.list.length, M.max); assert.equal(low, 0); assert.ok(fast < 26, `${fast.toFixed(1)} m/s`); assert.ok(size < 45, `${size.toFixed(0)} m wide`); for (let i = 0; i < 20 / STEP; i++) M.update(STEP, me, { month: 12, hour: 17.3, sun }); assert.equal(M.list.length, 0); M.update(STEP, me, { month: 6, hour: 16.6, sun }); assert.equal(M.list.length, 0);
});
test('whoever comes near the starlings at dusk from any distance finds a flock or none, and the game goes on', async () => {
  const [p] = place.dances, V = await visit(...p.at, 100), sun = { rise: 8, set: 17 }; for (const d of [980, 899, 870, 851, 849, 700]) { const M = new Murmuration(V.W, p, KIND.starling), me = { x: p.at[0] + d, y: p.at[1], z: 5, v: 0 }; for (let i = 0; i < 5; i++) M.update(STEP, me, { month: 12, hour: 16.6, sun }); assert.equal(M.list.length > 0, d < 850, `${d} m away`); }
});
test('every bird has twelve months, a source and a kind that can be drawn', () => { for (const p of place.birds) { assert.ok(KIND[p.kind], p.kind); assert.equal(p.months.length, 12); assert.match(p.source, /https:\/\/|as above/); assert.ok(p.guess); } for (const p of [place.commute, ...place.dances]) { assert.equal(p.months.length, 12); assert.match(p.source, /https:\/\//); assert.ok(p.guess); } });
