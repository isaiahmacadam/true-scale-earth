// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { parse } from '../src/city/format.js';
import { Pace } from '../src/core/steady.js';
import { Network } from '../src/life/network.js';
import { Traffic } from '../src/life/traffic.js';
import { experiments, ordinary } from '../src/experimental.js';
import { drivingShare, parkedShare } from '../src/life/day.js';
import { PEOPLE } from '../src/settings.js';
import { Wind } from '../src/world/wind.js';
import { VEHICLES, drive } from '../src/play/vehicles.js';

const usual = { quality: 'auto', people: 'light', traffic: 'light', sharp: 900 };
const chosen = { ...usual, experimental: true, quality: 'xultra', distance: 3, people: 'chaotic', traffic: 'chaotic' };
const level = Object.freeze({ far: 1e6, reach: 1.5, people: [5, 26, 160] });
test('unlocking keeps all four choices and the original drawing instructions', () => {
  const e = experiments(false, 8), state = { ...usual, experimental: true };
  e.restore(state, false);
  assert.deepEqual(state, { ...usual, experimental: true });
  assert.equal(e.detail(state, level), level);
  assert.deepEqual(e.count(state, level.people), level.people);
  for (const key of ['quality', 'traffic', 'people', 'distance']) {
    assert.equal(e.allowed(usual, key, chosen[key]), false);
    assert.equal(e.allowed(state, key, chosen[key]), true);
  }
  assert.equal(e.allowed(state, 'distance', 4), false);
  assert.equal(e.allowed(state, 'distance', 1.5), false);
});
test('a clean restart keeps the choices, switching off or an interrupted visit removes them together', () => {
  const e = experiments(false, 8), s = { ...chosen };
  e.restore(s, false); assert.deepEqual(s, chosen);
  const normal = { ...usual, quality: 'ultra', people: 'heavy', traffic: 'heavy' };
  ordinary(s); assert.deepEqual(s, normal);
  const again = { ...chosen }; e.restore(again, true); assert.deepEqual(again, normal);
  e.restore(again, false); assert.deepEqual(again, normal);
  const stale = { ...chosen, experimental: false }; e.restore(stale, false); assert.deepEqual(stale, normal);
});
test('a phone rejects the heavy choices even on a shared saved visit', () => {
  const e = experiments(true), s = { ...chosen }; e.restore(s, false);
  assert.deepEqual(s, { ...usual, experimental: true, people: 'heavy', traffic: 'heavy' });
  for (const key of ['quality', 'people', 'traffic', 'distance']) assert.equal(e.allowed(s, key, chosen[key]), false);
  assert.ok(e.allowed(s, 'distance', 1));
  assert.equal(experiments(false, 4).allowed(s, 'distance', 3), false);
});
test('distance leaves people alone, traffic follows the hour and parking never exceeds capacity', () => {
  const e = experiments(false, 8), s = { ...chosen }; e.restore(s, false);
  const far = e.detail({ ...usual, distance: 3 }, level);
  assert.equal(far.reach, 3); assert.equal(far.people, level.people);
  assert.deepEqual(e.count(s, level.people), [5, 26, 300]);
  assert.ok(PEOPLE.chaotic > PEOPLE.heavy);
  assert.equal(drivingShare('chaotic', 17), 1.6);
  for (let h = 0; h < 24; h++) {
    assert.ok(drivingShare('chaotic', h) > drivingShare('heavy', h));
    assert.ok(parkedShare('chaotic', h) >= parkedShare('heavy', h) && parkedShare('chaotic', h) <= 1);
  }
  const drive = { pools: [[{ cap: 24 }, { cap: 110 }]], wheels: { cap: 160 }, places: { cap: 12 }, taxis: { cap: 40 }, poles: { cap: 40 }, contact: { cap: 90 }, beams: { cap: 60 } };
  const before = structuredClone(drive); e.cars(drive, true); e.cars(drive, true);
  assert.equal(drive.wheels.cap, 864); assert.equal(drive.pools[0][0].cap, 216);
  e.cars(drive, false); assert.deepEqual(drive, before);
});
test('XUltra and the longest view can be chosen separately, Best quality borrows both', () => {
  const e = experiments(false, 8), s = { ...usual, experimental: true };
  const x = e.detail({ ...s, quality: 'xultra' }, level);
  assert.equal(x.reach, level.reach); assert.equal(x.forest.far, 330); assert.equal(x.forest.most, 3400);
  assert.equal(x.shadows, 500); assert.equal(x.finish.shade, 60); assert.equal(x.finish.air, 48);
  const far = e.detail({ ...s, quality: 'ultra', distance: 3 }, level);
  assert.equal(far.finish, undefined); assert.equal(far.forest.own, 42); assert.equal(far.forest.far, 660);
  const best = e.detail(s, level, true);
  assert.equal(best.finish, x.finish); assert.equal(best.reach, far.reach); assert.equal(best.forest.far, far.forest.far);
  assert.equal(e.detail(s, level), level); assert.deepEqual(s, { ...usual, experimental: true });
  assert.equal(experiments(true).detail(s, level, true), level);
});
test('a second destination or a closed map cannot take the player to the first one', async () => {
  const e = experiments(false, 8), ui = { mapEl: {} };
  let x;
  const city = { buildings: 2800, update(a) { x = a; }, ready: () => +(x === 2), near: () => [] };
  const first = e.prepare({ city, ui }, 1, 0);
  assert.ok(await e.prepare({ city, ui }, 2, 0));
  const last = e.prepare({ city, ui }, 3, 0); ui.mapEl = null;
  assert.equal(await first, false); assert.equal(await last, false);
});

test('wind can be still or strong, with the same direction and shelter for riders and walkers', () => {
  const e = experiments(false, 8), wind = new Wind(), rider = { wind, x: 0, y: 0, a: wind.toward }, crowd = { people: {} };
  const state = { ...usual, experimental: true, wind: 'windy', windSpeed: 0, rainAmount: 0 };
  e.restore(state, false); e.weather(state, rider, crowd);
  wind.blow(5, 'rain', 1, { pick: state.windSpeed }); assert.equal(wind.mean, 0);
  state.windSpeed = 20; wind.blow(5, 'clear', 1, { pick: state.windSpeed });
  assert.equal(wind.mean, 20); assert.equal(rider.tailwind(rider), 20);
  rider.a += Math.PI; wind.shelter = () => .25;
  assert.equal(crowd.people.tailwind(rider), -5);
  const ride = { v: 5, throttle: .5, slope: 0, limit: 30 };
  assert.ok(drive(VEHICLES.bike, { ...ride, air: ride.v - rider.tailwind(rider) }) < drive(VEHICLES.bike, ride));
  assert.equal(state.rainAmount, 0);
  ordinary(state); e.weather(state, rider, crowd);
  assert.equal(rider.tailwind, null); assert.equal(crowd.people.tailwind, null);
  assert.deepEqual(state, { ...usual, wind: 'windy' });
  wind.blow(5, 'clear', 1, { pick: state.wind }); assert.equal(wind.mean, 12);
});
test('weather sliders reject invalid saved values and stay unavailable until unlocked', () => {
  const e = experiments(false), state = { ...usual, experimental: true, windSpeed: 21, rainAmount: -1 };
  e.restore(state, false); assert.deepEqual(state, { ...usual, experimental: true });
  for (const [k, max] of [['windSpeed', 20], ['rainAmount', 1]]) {
    assert.ok(e.allowed(state, k, 0) && e.allowed(state, k, max));
    for (const v of [Infinity, NaN, -1, '1', max + .01]) assert.equal(e.allowed(state, k, v), false);
    assert.equal(e.allowed(usual, k, 0), false);
  }
});
test('turning on causes no redraw and switching off restores the presets and redraws once', () => {
  const e = experiments(false, 8), state = { ...usual, wind: 'calm' }, g = { state, rider: { wind: new Wind() }, crowd: { people: {} } };
  let drawings = 0, counts = 0;
  function set(k, v) {
    assert.ok(e.allowed(state, k, v));
    e.change(g, k, v, () => counts++, () => drawings++);
    state[k] = v;
  }
  set('experimental', true); assert.equal(drawings + counts, 0);
  set('windSpeed', 5); assert.equal(typeof g.rider.tailwind, 'function');
  set('wind', 'windy'); assert.equal(state.windSpeed, undefined); assert.equal(g.rider.tailwind, null);
  set('windSpeed', 12); set('rainAmount', .4); set('distance', 3); set('people', 'chaotic'); set('quality', 'xultra');
  assert.equal(drawings, 1); assert.equal(counts, 1);
  set('experimental', false);
  assert.equal(drawings, 2); assert.equal(g.rider.tailwind, null);
  assert.deepEqual(state, { ...usual, wind: 'windy', experimental: false });
});

test('switching off restores each last ordinary choice, also after reloading or an interruption', () => {
  const start = { ...usual, quality: 'low', traffic: 'none', people: 'light' };
  const g = { state: { ...start }, drive: { pools: [], wheels: {}, places: {}, taxis: {}, poles: {}, contact: {}, beams: {} }, rider: {} };
  let e = experiments(false, 8);
  function set(k, v) {
    assert.ok(e.allowed(g.state, k, v));
    e.change(g, k, v, () => {}, () => {});
    g.state[k] = v;
  }
  set('experimental', true);
  for (const k of ['quality', 'people', 'traffic']) { set(k, chosen[k]); set(k, chosen[k]); }
  const saved = JSON.stringify(g.state);
  set('experimental', false);
  assert.deepEqual(g.state, { ...start, experimental: false });
  const interrupted = JSON.parse(saved); experiments(false).restore(interrupted, true);
  assert.deepEqual(interrupted, start);
  const phone = JSON.parse(saved); experiments(true).restore(phone, false);
  assert.deepEqual(phone, { ...start, experimental: true });
  e = experiments(false); g.state = JSON.parse(saved); e.restore(g.state, false);
  for (const k of ['quality', 'people', 'traffic']) assert.equal(g.state[k], chosen[k]);
  set('quality', 'medium'); set('quality', 'xultra');
  set('people', 'none'); set('people', 'chaotic');
  set('traffic', 'light');
  set('experimental', false);
  assert.deepEqual(g.state, { ...start, experimental: false, quality: 'medium', traffic: 'light', people: 'none' });
});

test('Chaotic puts more cars on the same streets and keeps the lanes and lights', () => {
  experiments(false).restore({ ...chosen }, false);
  const b = gunzipSync(readFileSync(new URL('../public/data/vancouver/network.bin', import.meta.url)));
  const net = new Network(parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)));
  const here = { x: 330, y: 430, a: 0, v: 0 }, t = new Traffic(net, { ground: () => 0, surface: () => 0 });
  t.max = 135; t.reach = 429; t.set('chaotic');
  let lights = 0;
  for (let i = 0; i < 240; i++) {
    const before = t.cars.filter(v => !v.t && v.e.sig >= 0 && v.s + v.nose < v.e.stop).map(v => [v, v.e]);
    t.update(1 / 30, here);
    for (const v of t.cars) assert.ok(v.lane >= 0 && v.lane < v.e.lanes);
    for (const [v, e] of before) if ((v.t || v.e !== e || v.s + v.nose >= e.stop) && v.nt.angle > -.6) {
      lights++;
      assert.ok(net.light(e.sig, e.phase, t.time - 1)[0] !== 2 || net.light(e.sig, e.phase, t.time)[0] !== 2);
    }
  }
  assert.ok(lights > 0); assert.ok(t.cars.length > t.max && t.cars.length <= 216);
});

test('changing between Ultra and XUltra reuses the forest and restores its limits', async () => {
  const { Ultra } = await import('../src/world/ultra.js'), { Pool } = await import('../src/world/scatter.js');
  const { Scene, SphereGeometry, MeshBasicMaterial } = await import('three');
  const scene = new Scene(), p = new Pool(scene, new SphereGeometry(1), new MeshBasicMaterial(), 260);
  const trees = { near: [[p]] }, game = { scene, trees, sky: {}, skyline: { sea: 0 }, moving: [], detail: level };
  const u = new Ultra(game); u.on(); const original = u.forest;
  assert.equal(original.far, 165); assert.equal(p.cap, 780);
  game.detail = experiments(false, 8).detail(chosen, level);
  u.on(); assert.equal(u.forest, original); assert.equal(game.moving.length, 1);
  assert.equal(u.forest.far, 660); assert.equal(u.wide, 500); assert.equal(u.more, 3.8);
  assert.equal(p.cap, 3400); assert.equal(u.forest.near[0][0].cap, 3400);
  assert.equal(u.forest.fit([], 0, 0), 660);
  assert.ok(u.forest.fit(Array(4000).fill([90]), 1, 0) <= 85);
  game.detail = level; u.on(); assert.equal(u.forest.far, 165); assert.equal(u.wide, 250); assert.equal(p.cap, 780);
  u.off(); assert.equal(p.cap, 260); assert.equal(trees.near[0][0], p);
});

test('trying heavier settings cannot overwrite the level or sharpness learned in ordinary play', () => {
  const levels = { low: { dots: 1, dpr: 2 }, high: { dots: 2, dpr: 2 }, ultra: { dpr: 4 } };
  const e = experiments(false, 8), make = store => new Pace(levels, { first: 'high', store });
  for (const choice of [{ quality: 'xultra' }, { traffic: 'chaotic' }, { people: 'chaotic' }, { distance: 2 }, { windSpeed: 0 }, { rainAmount: 0 }, {}]) {
    const best = !Object.keys(choice).length, s = { ...usual, rate: 'auto', sharp: 0, experimental: true };
    const store = { get(k, d) { return { level: 'high', sharp: { high: 1.1 } }[k] ?? d; }, set() { assert.fail('a trial wrote to the ordinary settings'); } };
    const regular = make(store); regular.choose(s.rate);
    assert.equal(regular.use('auto', 1600, 900, 2), 1.1);
    assert.equal(e.switching(s, false), false);
    Object.assign(s, choice); assert.ok(e.switching(s, best));
    const trial = e.switchPace(regular, make, s, {});
    assert.equal(e.switching(s, best), false);
    trial.use(best || s.quality === 'xultra' ? 'ultra' : 'auto', 1600, 900, 2);
    for (let i = 0; i < 600; i++) if (trial.frame(60) === 'level') trial.use(trial.chosen, 1600, 900, 2);
    assert.ok(trial.steady.at < 1);
    assert.equal(regular.steady.at, 1.1); assert.equal(regular.name, 'high');
    ordinary(s); assert.ok(e.switching(s, false));
    assert.equal(e.switchPace(trial, make, s, {}), regular);
    assert.equal(e.switching(s, false), false);
  }
});
test('temporary 720 lines go back to 900 but a chosen resolution stays', () => {
  for (const picked of [true, false]) {
    const e = experiments(false), s = { ...chosen, rate: 30, sharp: 900 };
    const make = () => new Pace({ low: { dpr: 2 } }, { first: 'low' }), regular = make();
    const trial = e.switchPace(regular, make, s, {}); s.sharp = 720; s.rate = 60;
    const back = e.switchPace(trial, make, s, { sharp: picked });
    assert.equal(s.sharp, picked ? 720 : 900); assert.equal(back.rate.goal, 1000 / 60);
  }
});

test('choosing Rain again clears a dry or partial slider setting', () => {
  const e = experiments(false), state = { experimental: true, weather: 'rain', rainAmount: 0 };
  for (const weather of ['clear', 'rain']) {
    e.change({ state }, 'weather', weather); state.weather = weather;
    assert.equal(state.rainAmount, undefined);
  }
  state.rainAmount = .2; e.change({ state }, 'weather', 'rain');
  assert.equal(state.rainAmount, undefined);
});

test('a full distant tile cannot crowd out a nearby lamp or low wall on a longer view', async () => {
  const { Scatter, Levels, Pool } = await import('../src/world/scatter.js'), { KINDS } = await import('../src/world/props.js');
  const { Scene, BoxGeometry, MeshBasicMaterial } = await import('three');
  const scene = new Scene(), geo = new BoxGeometry(), mat = new MeshBasicMaterial();
  const pool = () => new Pool(scene, geo, mat, 2), pools = {}, far = [], near = [];
  for (const [name, cap] of [['lamp', 900], ['blocks', 360], ['lowWall', 360]]) {
    const k = KINDS.findIndex(([kind]) => kind === name); assert.ok(k >= 0, name);
    pools[name] = new Levels(scene, geo, mat, cap, [[0, 0]]);
    for (let i = 0; i < cap; i++) far.push(KINDS[k][1] * 2, 0, 0, 0, k);
    near.push(18, 0, 0, 0, k);
  }
  const city = { tiles: new Map(), version: 1, near: () => [far, near].map(objs => ({ objs, cars: [] })) };
  const scatter = Object.assign(Object.create(Scatter.prototype), { city, terrain: { ground: () => 0, deck: () => null, level: () => 0 },
    at: [1e9, 0], reach: 3, pools, panes: pool(), contact: pool(), cars: [[pool(), pool()]], block: { near: {}, end: {} }, balconies: { update() {} } });
  const marina = { pools: [pool()], edges: pool(), rails: pool(), lines: pool() }, porches = { at: [2, 3, 4] };
  const g = { scatter, marina, porches }, e = experiments(false);
  const lists = [...Object.values(pools).map(l => l.pools[0]), ...scatter.cars[0], ...marina.pools, marina.edges, marina.rails, marina.lines];
  const caps = lists.map(p => p.cap);
  e.room(g, 2); g.gardens = { pools: { grasses: pool() } }; e.room(g, 2);
  assert.ok(porches.at[0] > 1000); assert.ok(g.gardens.pools.grasses.cap > 2);
  assert.ok(lists.every((p, i) => p.cap > caps[i]));
  scatter.update(0, 0, 0);
  for (const [i, p] of lists.slice(0, 3).entries()) {
    assert.equal(p.n, caps[i] + 1);
    assert.equal(p.m.instanceMatrix.array[12], 18, 'the nearby object casts a shadow');
  }
  e.room(g, 1); assert.deepEqual(lists.map(p => p.cap), caps);
  assert.equal(g.gardens.pools.grasses.cap, 2);
});

test('a race or walk waits for its start and respects a cancelled jump', async () => {
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  const routes = main.slice(main.indexOf('async function lineUp('), main.indexOf('function showMap('));
  for (const [name, to] of [['lineUp', [36, 12]], ['setOut', [3, 4]]]) {
    let finish; const log = [];
    const env = { state: { distance: 2 }, game: {}, course: { now: [{ spots: [['start', 0, 50, 12, 0]] }] },
      map: { walk: { p: [[3, 4], [6, 8]] } }, rider: { walk: true, place() {} }, head: { reset() {} }, ui: { hint() {} },
      extra: { prepare: (_, x, y) => new Promise(resolve => { assert.deepEqual([x, y], to); finish = resolve; }) },
      walks: { label() {} }, showMap: on => log.push(on), travel: (...p) => log.push(p) };
    const go = new Function(...Object.keys(env), routes + ' return ' + name)(...Object.values(env));
    const cancelled = go(); finish(false); await cancelled; assert.deepEqual(log, []);
    const pending = go(); assert.deepEqual(log, []); finish(true); await pending; assert.deepEqual(log, [false, to]);
    env.state.distance = 0; log.length = 0; go(); assert.deepEqual(log, [false, to]);
  }
});
