// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The animals along the real shore: they stay where they belong, move without jumps, keep their distance and are never hurt.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { around } from './world.js';
import { settle } from '../src/world/swell.js';
import { SeaLife } from '../src/life/sealife.js';
import { cook } from '../src/sound/kitchen.js';

const place = JSON.parse(readFileSync(new URL('../cities/vancouver/wildlife.json', import.meta.url))), { min, max, hypot } = Math, STEP = 1 / 30;
const visit = async (x, y, reach = 200) => { const { T, city, sky } = await around({ x, y }, [], reach); city.near = () => [...city.tiles.values()]; city.version = 1; settle(sky); return { L: new SeaLife({ city, terrain: T, sky }, place), T, sky, me: { x, y, z: T.surface(x, y, 99), v: 0 } }; };
const play = (V, seconds, when, each) => { for (let i = 0; i < seconds / STEP; i++) { V.L.update(STEP, V.me, when, V.boats?.map((b) => [...b])); each?.(i * STEP); } }, all = (L) => [...L.seals.list, ...L.birds.list, ...L.herons.list, ...L.orcas.list];
const ROCKS = [-2690, 1460], LAGOON = [-1400, 1010], BAY = [-1650, 400];

test('at the rocks of Stanley Park, in January: nobody jumps, sinks into the ground or swims on land', async () => {
  const V = await visit(...ROCKS), { L, T } = V, W = L.waters, was = new Map(), seen = new Set(); let fast = 0;
  play(V, 240, { hour: 13, month: 1 }, () => { for (const o of all(L)) {
    const w = was.get(o); if (w) fast = max(fast, hypot(o.x - w[0], o.y - w[1], o.z - w[2]) / STEP / (o.state === 'fly' ? 4 : 1)); was.set(o, [o.x, o.y, o.z]); seen.add(o.state); assert.ok([o.x, o.y, o.z, o.a, o.pitch].every(Number.isFinite));
    if (['up', 'cruise', 'swim', 'under', 'tip'].includes(o.state) || o.on === 'water' && o.state !== 'fly') { assert.notEqual(W.level(o.x, o.y), null, `${o.state} on land`); assert.ok(o.z > W.bed(o.x, o.y) - .02, `${o.state} in the ground: ${[o.x, o.y, o.z, W.bed(o.x, o.y), o.deep, o.v, o.t].map((v) => v.toFixed(2))}`); } } });
  for (const s of ['rest', 'up', 'swim', 'under', 'nap', 'stand']) assert.ok(seen.has(s), `none ever: ${s}`); assert.ok(fast < 7, `${fast.toFixed(1)} m/s`);
  for (const s of L.seals.list.filter((s) => s.rock)) assert.ok(s.z > W.sea + .2, 'a seal rests under water'), assert.ok(T.surface(s.x + 3, s.y, 2) < W.sea || T.surface(s.x - 3, s.y, 2) < W.sea, 'a seal rests on the beach');
});
test('the seasons change who is there, and inland there is nobody', async () => {
  const count = async (at, month) => { const V = await visit(...at); play(V, 12, { hour: 13, month }); return V.L; }, winter = await count(ROCKS, 1), summer = await count(ROCKS, 7), kinds = (L) => new Set(L.birds.flocks.map((f) => f.kind));
  assert.ok(kinds(winter).has('goldeneye') || kinds(winter).has('scoter')); assert.ok(!kinds(summer).has('goldeneye') && !kinds(summer).has('scoter'));
  const lagoon = await count(LAGOON, 6); assert.ok(kinds(lagoon).has('mallard') || kinds(lagoon).has('goose')); assert.equal(lagoon.seals.list.length, 0, 'no seals in the lake'); assert.equal(all(await count([-60, 60], 6)).length, 0);
});
test('there are never more birds than allowed, also when you race along the shore', async () => {
  const V = await visit(...BAY, 500); play(V, 40, { hour: 13, month: 6 }, () => { V.me.x += 12 * STEP; V.me.v = 12; assert.ok(V.L.birds.list.length <= 34 && V.L.seals.list.length <= 14 && V.L.herons.list.length <= 6); });
});
test('all keep their distance: seals slip off their rock, birds and herons leave', async () => {
  const V = await visit(...ROCKS), { L } = V, when = { hour: 13, month: 1 }, far = { ...V.me }; play(V, 12, when); const seal = L.seals.list.find((s) => s.rock); assert.ok(seal);
  const come = (o, d, v, t) => { Object.assign(V.me, { x: o.x + d, y: o.y, z: o.z, v }); play(V, t, when); }; come(seal, 5, 1, 3); assert.ok(!seal.rock, 'still on its rock'); Object.assign(V.me, far); play(V, 5, when);
  const bird = L.birds.list.find((b) => b.on === 'water' && b.state !== 'fly' && b.state !== 'under'), from = [bird.x, bird.y]; come(bird, 3, 9, 14); assert.ok(hypot(bird.x - from[0], bird.y - from[1]) > 12, 'the duck stayed'); Object.assign(V.me, far); play(V, 40, when);
  const heron = L.herons.list.find((h) => h.state !== 'fly'); if (heron) { const at = [heron.x, heron.y]; come(heron, 4, 1, 6); assert.ok(hypot(heron.x - at[0], heron.y - at[1]) > 12, 'the heron stayed'); }
});
test('orcas come when called, in deep open water, breathe, and pass within sight', async () => {
  for (const at of [[-2578, 2050], BAY, [-1540, 3390]]) {
    const V = await visit(...at, 60), { L } = V, was = new Map(); play(V, 1, { hour: 14, month: 5 }); assert.equal(L.orcas.here, false); assert.ok(L.call('orcas')); let near = 1e9, first = null, breaths = 0, fast = 0;
    play(V, 200, { hour: 14, month: 5 }, (t) => { breaths += L.orcas.events.filter((e) => e[0] === 'breath').length; L.orcas.events.length = 0; for (const o of L.orcas.list) { near = min(near, hypot(o.x - at[0], o.y - at[1])); assert.ok(L.waters.open(o.x, o.y) && L.waters.depth(o.x, o.y) > 4, `${o.x} ${o.y}`); if (o.deep < .7) first ??= t; const w = was.get(o); if (w) fast = max(fast, hypot(o.x - w[0], o.y - w[1], o.z - w[2]) / STEP); was.set(o, [o.x, o.y, o.z]); } });
    assert.ok(near > 60 && near < 420, `${near} m`); assert.ok(first < 9, `first seen after ${first} s`); assert.ok(breaths >= 20, `${breaths} breaths`); assert.ok(fast < 7, `${fast} m/s`);
  }
});
test('orcas are rare by themselves, and dive away from a boat that comes close', async () => {
  const V = await visit(-2578, 2050, 60), { L } = V, O = L.orcas; play(V, .1, { hour: 14, month: 5 }); let times = 0; for (let i = 0; i < 3600 * 60; i++) { const on = O.here; O.update(1, V.me); if (!on && O.here) times++; } assert.ok(times > 0 && times < 20, `${times} times in 60 hours`);
  O.list = []; assert.ok(L.call('orcas')); const seen = () => O.list.some((o) => o.deep < 1); V.boats = []; play(V, 7, { hour: 14, month: 5 }); assert.ok(seen()); const m = O.list[0]; V.boats = [[m.x + 40, m.y, .35, 6]]; play(V, 12, { hour: 14, month: 5 }); play(V, 15, { hour: 14, month: 5 }, () => assert.ok(!seen(), 'up beside the boat'));
  assert.equal(new SeaLife({ city: V.L.waters.city, terrain: V.T, sky: V.sky }, {}).call('orcas'), false);
});
test('every animal says where its numbers come from', () => { for (const o of [place.seals, ...place.birds, place.herons, place.orcas]) assert.match(o.source, /https:\/\/|as above/); for (const b of place.birds) assert.equal(b.months.length, 12); });
// A player saw a seal hang above the water beside a beach, turning on the spot: it was in water too shallow for it.
const SHORES = [['English Bay', [-1680, 560]], ['Second Beach', [-2340, 900]], ['Third Beach', [-2590, 2050]], ['Stanley Park', ROCKS], ['Sunset Beach', [-1000, -330]], ['Kitsilano Beach', [-1650, -950]], ['False Creek', [300, -1277]], ['Coal Harbour', [-505, 794]], ['North Vancouver', [-740, 3400]]];
const spots = (W, x, y, good, n = 6) => { const out = []; for (let r = 2; r < 130 && out.length < n; r += 1.7) for (let k = 0; k < 24 && out.length < n; k++) { const u = x + Math.cos(k * .262 + r) * r, v = y + Math.sin(k * .262 + r) * r; if (good(u, v) && out.every((p) => hypot(p[0] - u, p[1] - v) > 8)) out.push([u, v]); } return out; };
test('whatever swims leaves the shallows, stays in the water and never turns on the spot, at every kind of shore', async () => {
  let seals = 0, ducks = 0; for (const [name, at] of SHORES) {
    const V = await visit(...at, 140), { L } = V, W = L.waters, S = L.seals, B = L.birds; W.around(...at, 1);
    for (const [x, y] of spots(W, ...at, (u, v) => W.level(u, v) === W.sea && W.depth(u, v) > .15 && W.depth(u, v) < .8)) {
      const s = S.fresh_(x, y); s.deep = .3; s.z = W.sea - .3; s.d = 40; W.threats.length = 0; let out = false, high = 0, turned = 0, a = s.a, p = [x, y]; seals++;
      for (let i = 0; i < 45 / STEP; i++) { S.t = (S.t || 0) + STEP; S.step(s, STEP, { x: x + 30, y, z: 2, v: 0 }, 13); out ||= W.depth(s.x, s.y) > .9; if (s.state === 'swim' && s.pitch < .4 && s.land < .1) high = max(high, s.z + .16 * s.size - W.sea);
        turned += Math.atan2(Math.sin(s.a - a), Math.cos(s.a - a)); a = s.a; if (hypot(s.x - p[0], s.y - p[1]) > 1.2 || s.state === 'up') { p = [s.x, s.y]; turned = 0; } assert.ok(Math.abs(turned) < 7, `${name}: a seal turns on the spot at ${s.x.toFixed(1)}, ${s.y.toFixed(1)}`); }
      assert.ok(out || s.stray, `${name}: a seal is stuck at ${s.x.toFixed(1)}, ${s.y.toFixed(1)}, ${W.depth(s.x, s.y).toFixed(2)} m deep`); assert.ok(high < .2, `${name}: a seal hangs ${high.toFixed(2)} m too high`);
    }
    // a beach that is loaded after the ducks: nobody stays sitting in the sand
    const place_ = place.birds.find((b) => b.kind === 'mallard'); for (const [x, y] of spots(W, ...at, (u, v) => W.level(u, v) === null && !W.stone(u, v) && !W.sky.dock(u, v) && W.find(u, v, 45, 140, (p, q) => W.open(p, q, 5), 40), 2)) {
      const f = { p: place_, kind: 'mallard', K: { swim: .34, shy: 3.2, tips: 1, apart: 1.5 }, x, y, on: 'water', goal: null, rest: 9, birds: [] }, b = { f, x, y, z: 0, a: 1, v: 0, ox: 0, oy: 0, sp: 0, size: 1, neck: 0, neckTo: 0, yaw: 0, yawTo: 0, pitch: 0, flap: null, step: 0, deep: 0, state: 'idle', t: 3, on: 'water', d: 30, tone: .5 }; f.birds.push(b); W.threats.length = 0; ducks++;
      for (let i = 0; i < 60 / STEP; i++) { B.t += STEP; B.flock(f, STEP, { x: x + 30, y, z: 2, v: 0 }, 13); } assert.ok(b.state === 'fly' || W.level(b.x, b.y) !== null || W.stone(b.x, b.y), `${name}: a duck sits on land at ${b.x.toFixed(1)}, ${b.y.toFixed(1)}`);
    }
  } assert.ok(seals > 20 && ducks > 8, `${seals} seals, ${ducks} ducks`);
});
test('the line of the orcas is deep enough for the largest of them all along it', async () => { const V = await visit(-99999, -99999, 0), O = V.L.orcas, W = V.L.waters; for (const [x, y, , a] of O.path) for (const side of [-35, 0, 35]) { const u = x - Math.sin(a) * side, v = y + Math.cos(a) * side; assert.ok(W.level(u, v) !== null && W.depth(u, v) > 4, `${u} ${v}`); } });          // 35 m: how far they turn aside for a boat
