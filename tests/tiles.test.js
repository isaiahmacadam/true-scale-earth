// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { readFileSync } from 'node:fs';

// The worker and the materials need a browser. Here the worker is played by the test.
const asked = [];
registerHooks({
  resolve: (s, c, next) => s.endsWith('?worker') ? { url: 'fake:worker', shortCircuit: true } : s.endsWith('materials.js') ? { url: 'fake:materials', shortCircuit: true } : next(s, c),
  load: (u, c, next) => !u.startsWith('fake:') ? next(u, c) : { format: 'module', shortCircuit: true, source: u === 'fake:worker' ? 'export default class { postMessage(m) { if (!m.init) globalThis.asked.push([this, m]); } terminate() {} }' : 'export const groundMaterial = () => ({}), paintMaterial = groundMaterial, railingMaterial = groundMaterial, facadeMaterial = groundMaterial;' },
});
globalThis.asked = asked; globalThis.location = { href: 'http://localhost/' };
const { City } = await import('../src/world/city.js'), { tuck } = await import('../src/city/tuck.js'), { blockOf, tipsOf } = await import('../src/city/box.js');

const card = { createBuffer: () => ({}), getParameter() {}, bindVertexArray() {}, bindBuffer() {}, bufferData() {}, bufferSubData() {}, deleteBuffer() {} }, trees = { tileMesh: (l) => ({ geometry: { dispose() {} }, n: l.length / 6 }) };      // a graphics card that takes everything
const mesh = (o = {}) => ({ pos: new Float32Array(9), nor: new Int8Array(12), mat: new Uint8Array(12), fac: new Uint16Array(12), sty: new Uint8Array(12), col: new Uint8Array(12), idx: new Uint32Array([0, 1, 2]), ...o });
const none = () => new Float32Array(0);
function answer({ id, near, body, full, walls, fineGrass }) {
  const [i, j] = id.split('_').map(Number), idx = new Uint32Array(6), d = { id, x: i * 400, y: j * 400, bytes: 1 };
  if (near) Object.assign(d, { masks: fineGrass ? new Uint32Array([1, 7]) : undefined, ground: tuck(mesh({ idx: idx.subarray(0, 3), mid: idx.subarray(3), part: new Uint32Array(64), box: new Float32Array(96) })), paint: mesh(), road: new Uint8Array(1), rough: new Uint8Array(1), foot: new Uint8Array(160000).fill(255), fore: null });
  if (body) Object.assign(d, { light: tuck(mesh()), blocks: { at: new Float32Array(4), dim: new Float32Array(4), sty: new Uint8Array(4), tint: new Uint8Array(4), lid: new Uint8Array(4) }, balc: none(), trees: none(), objs: none(), cars: none(), signs: [], walls: none(), roofs: none(), rails: none(), pier: null });
  if (full || walls) d.build = [tuck(mesh())];
  return d;
}
function world(phone = false) {
  asked.length = 0; const tiles = []; for (let i = 0; i < 20; i++) tiles.push([i, 0]);
  const city = new City({ add() {}, remove() {} }, { tiles, grid: [0, 0], extent: [0, 0, 8000, 400], tile: 400, seaLevel: 0 }, '', null, trees, null, card, 3, !phone), log = [];
  const settle = (x, up = 0) => { city.update(x, 200, 0, 0, up); while (asked.length) { const [w, m] = asked.shift(); log.push(m); w.onmessage({ data: answer(m) }); } city.update(x, 200, 0, 0, up); };
  return { city, log, settle, exact: () => city.index.filter((t) => t.near).map((t) => t.i) };
}

test('every tile comes once, and only the ones close by with exact ground', () => {
  const { city, log, settle, exact } = world(); settle(200);
  assert.equal(log.length, 20); assert.equal(city.tiles.size, 20); assert.deepEqual(exact(), [0, 1, 2]); assert.equal(city.ready(200, 200, 600), 1);
});

test('exact ground follows the rider and is given back behind', () => {
  const { city, log, settle, exact } = world(); settle(200); log.length = 0; settle(4200);
  assert.deepEqual(exact(), [8, 9, 10, 11, 12]); assert.ok(log.every((m) => (m.near || m.walls) && !m.body), 'nothing comes twice'); assert.equal(new Set(log.map((m) => m.id)).size, log.length);
  const old = city.tiles.get('0_0'); assert.equal(old.road, null); assert.equal(old.foot, null); assert.ok(old.group.userData.ground.light.visible); assert.ok(!old.group.userData.ground.near);
});

test('whoever flies on while walls and ground of a tile are being built loses neither the tile nor the ones behind it', () => {
  const { city, settle, exact } = world(); city.radius = 1500; settle(200); city.update(1400, 200); const late = asked.splice(0); assert.ok(late.some(([, m]) => !m.body), 'walls or ground of a tile that is there');
  city.update(7800, 200); for (const [w, m] of late) w.onmessage({ data: answer(m) }); settle(7800); settle(7800); assert.equal(city.busy, 0); assert.deepEqual([...city.tiles.keys()].map((id) => parseInt(id)).sort((a, b) => a - b), [15, 16, 17, 18, 19]);
  settle(200); settle(200); assert.deepEqual(exact(), [0, 1, 2]); assert.equal(city.ready(200, 200, 1200), 1); assert.ok(city.index.every((t) => (t.state === 2) === city.tiles.has(t.id)));
});

test('a thread that lacks a part of its program is replaced, and its tiles come from the next one without counting as tried', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] }); const say = console.error; console.error = () => {}; try {
    const { city, settle } = world(); city.update(200, 200); const first = [...asked.splice(0)]; for (const [w, m] of first) w.onmessage?.({ data: { id: m.id, error: 'no part', lame: true } });
    assert.equal(city.workers.length, 0); assert.equal(city.failed, 0); assert.equal(city.busy, 0); t.mock.timers.tick(5000); assert.ok(city.workers.length); settle(200); settle(200); assert.equal(city.tiles.size, 20); assert.ok(city.index.every((q) => !q.tries));
  } finally { console.error = say; }
});

test('a tile that failed three times holds nobody up, and comes when the connection is back', (t) => {
  let now = 1000; t.mock.method(performance, 'now', () => now); const say = console.error; console.error = () => {}; try {
    const { city, settle } = world(), bad = () => { city.update(200, 200); while (asked.length) { const [w, m] = asked.shift(); w.onmessage({ data: m.id === '1_0' ? { id: m.id, error: 'none' } : answer(m) }); } }; for (let i = 0; i < 4; i++) bad();
    assert.equal(city.failed, 1); assert.ok(city.bare(200, 200, 300)); assert.ok(city.there(600, 200)); assert.equal(city.ready(200, 200, 600), 1); settle(200); assert.ok(!city.tiles.has('1_0'), 'not at once'); now += 61000; city.update(200, 200); assert.ok(city.there(600, 200), 'nobody waits for the next try'); settle(200); settle(200);
    assert.ok(city.tiles.has('1_0')); assert.equal(city.failed, 0); assert.ok(!city.bare(200, 200, 300));
  } finally { console.error = say; }
});

test('a small step back and forth fetches nothing again', () => { const { log, settle } = world(); settle(2000); log.length = 0; for (let k = 0; k < 6; k++) settle(2000 + 150 * (k % 2)); assert.ok(log.length <= 1); });

test('from a plane exact ground, and with it the lines on the road, comes from further away than on the street', () => { const low = world(), high = world(); low.settle(1240); high.settle(1240, 200); assert.deepEqual(low.exact(), [1, 2, 3, 4]); assert.deepEqual(high.exact(), [0, 1, 2, 3, 4, 5]); });

test('the nearest tile comes first, and far away one neighbour after the other', () => {
  const city = { dist: City.prototype.dist, man: { tile: 400 } }, all = []; for (let i = -12; i < 12; i++) for (let j = -12; j < 12; j++) all.push({ cx: i * 400 + 200, cy: j * 400 + 200, state: 0 });
  const rank = new Map(all.map((t) => [t, City.prototype.rank.call(city, t, 0, 0, 0, 0)])), order = [...all].sort((a, b) => { const p = rank.get(a), q = rank.get(b); return p[0] - q[0] || p[1] - q[1] || p[2] - q[2]; }), off = order.map((t) => city.dist(t, 0, 0)), n = off.findIndex((d) => d >= 1200);
  assert.ok(n > 20 && off.slice(n).every((d) => d >= 1200), 'everything within 1200 m is first'); for (let k = 1; k < n; k++) assert.ok(off[k] >= off[k - 1]);
  const steps = order.slice(n + 1).map((t, k) => Math.hypot(t.cx - order[n + k].cx, t.cy - order[n + k].cy)).sort((a, b) => a - b); assert.ok(steps[Math.floor(steps.length / 2)] < 1500, `usually ${steps[Math.floor(steps.length / 2)]} m to the next one`);
  assert.ok(City.prototype.rank.call(city, { cx: 700, cy: 0, state: 2 }, 0, 0, 0, 0)[0] < 1 && City.prototype.rank.call(city, { cx: 350, cy: 0, state: 2 }, 0, 0, 0, 0)[0] === 0, 'walls close by are not kept waiting');
  const ring = (t) => City.prototype.rank.call(city, { cy: 0, state: 2, ...t }, 0, 0, 0, 0)[0]; assert.equal(ring({ cx: 600 }), 0, 'nor is the exact ground, or a jump shows lawn for a sidewalk'); assert.ok(ring({ cx: 600, near: true }) > 0 && ring({ cx: 700 }) > 0, 'further off new tiles go first');
});

test('from high up no exact ground is needed', () => { const { settle, exact } = world(); settle(2000, 1600); assert.deepEqual(exact(), []); });

test('after a jump across the map the rider waits for the ground', () => {
  const { city, settle } = world(); settle(200); assert.equal(city.here(200, 200, 0), true); assert.equal(city.here(6000, 200, 0), false); settle(6000); assert.equal(city.here(6000, 200, 0), true);
});

test('on a map that reaches further than its tiles, trees of a landmark and the ground underfoot still belong to the tile they stand on', async () => {
  asked.length = 0; const tiles = []; for (let i = 0; i < 20; i++) tiles.push([i, 0]); const man = { tiles, grid: [0, 0], extent: [-800, -400, 8000, 400], tile: 400, seaLevel: 0 }, city = new City({ add() {}, remove() {} }, man, '', null, trees, null, card); city.terrain = { ground: () => 0 };
  city.plant([[4100, 100, 9, 3, 0]]); assert.deepEqual(Object.keys(city.planted), ['10_0']);
  const { Around } = await import('../src/sound/around.js'), looked = [], ear = Object.assign(Object.create(Around.prototype), { man, t: {}, sky: { deck: () => null }, city: { tiles: { get: (id) => { looked.push(id); return { group: { userData: { ground: { light: {} } } } }; } }, step: () => 1 } });
  assert.equal(ear.ground(4100, 100), 1, 'ground that has not arrived yet is no crash'); assert.deepEqual(looked, ['10_0']);
});

test('a landmark that comes while somebody rides concerns only the tiles that it reaches', async () => {
  const { Patches } = await import('../src/city/patches.js'), { city, settle } = world(); let drawn = 0; const was = trees.tileMesh; trees.tileMesh = (l) => { drawn++; return was(l); }; settle(200); const all = [...city.tiles.values()]; assert.equal(all.length, 20);
  for (const t of all) { t.trees = new Float32Array([t.ref.i * 400 + 100, 100, 2, 9, 3, 0]); city.regrow(t); } city.update(200, 200); assert.equal(drawn, 4, 'five tiles share one'); drawn = 0; let version = city.version, came = city.came;
  const land = [[[4050, 50, 5], [4150, 50, 5], [4100, 150, 5]]], l = new Patches(); for (const q of land) l.add(...q); city.terrain = { land: l, ground: () => 0 }; city.resettle(land); city.update(200, 200);
  assert.equal(drawn, 1); assert.equal(city.came, came + 1); assert.equal(city.version, version, 'nobody near has to begin anew'); assert.equal(city.tiles.get('10_0').trees[2], 5); assert.equal(city.tiles.get('9_0').trees[2], 2);
  city.resettle([[[390, 50, 5], [399.5, 50, 5], [395, 150, 5]]]); assert.equal(city.version, version + 2, 'its own tile and the one it touches'); city.update(200, 200); drawn = 0; city.plant([[4110, 100, 9, 3, 0], [4120, 100, 9, 3, 0]]); city.update(200, 200); assert.equal(drawn, 1); assert.equal(city.tiles.get('10_0').trees.length, 18, 'planted trees show without any land'); trees.tileMesh = was;
});

test('the setting for every tree draws all of them anew, and the game asks the city for nothing it lacks', () => {
  const { city, settle } = world(); let drawn = 0; const was = trees.tileMesh; trees.tileMesh = (l) => { drawn++; return was(l); }; settle(200); for (const t of city.tiles.values()) { t.trees = new Float32Array([t.ref.i * 400 + 100, 100, 2, 9, 3, 0]); city.regrow(t); } city.update(200, 200); drawn = 0; const { version } = city;
  city.redrawTrees(); assert.equal(drawn, 4, 'five tiles share one, twenty in all'); assert.equal(city.version, version + 1); trees.tileMesh = was;
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8'), asked = [...new Set([...main.matchAll(/\bcity\.(\w+)\(/g)].map((m) => m[1]))]; assert.ok(asked.includes('redrawTrees') && asked.length > 8); assert.deepEqual(asked.filter((k) => typeof city[k] !== 'function'), []);
});

test('shapes are given up once the graphics card has them, and the sounds still know what lies underfoot', async () => {
  const { city, settle } = world(); settle(200); const t = city.tiles.get('0_0'), { near } = t.group.userData.ground; for (const m of [near]) for (const a of [...Object.values(m.geometry.attributes), m.geometry.index]) { a.onUploadCallback(); assert.equal(a.array.length, 0); }
  const { Around } = await import('../src/sound/around.js'), ear = Object.assign(Object.create(Around.prototype), { man: city.man, t: {}, sky: { deck: () => null }, city });
  t.foot[20 * 400 + 30] = 4; assert.deepEqual([ear.ground(30.5, 20.5), ear.ground(31.5, 20.5), ear.ground(30.5, 21.1)], [4, null, null]);
});

test('far buildings are boxes, and real ones come before you are near', () => {
  const { city, log, settle } = world(), real = () => city.index.filter((t) => t.full).map((t) => t.i), seen = (id) => { const t = city.tiles.get(id), q = city.boxes.square(t); return [!!t.stone, q.tiles.has(t) && !!q.mesh]; };
  settle(200); assert.deepEqual(real(), [0, 1, 2, 3]); assert.deepEqual(seen('3_0'), [true, false]); assert.deepEqual(seen('12_0'), [false, true]);
  settle(1900); assert.deepEqual(seen('0_0'), [true, false], 'some slack before they go');
  settle(3600); assert.deepEqual(seen('12_0'), [true, false]); assert.deepEqual(seen('0_0'), [false, true]);
  settle(7000); assert.deepEqual(seen('0_0'), [false, true]); log.length = 0; for (let k = 0; k < 6; k++) settle(7000 + 150 * (k % 2)); assert.ok(log.length <= 1);
});

test('a box stands where its building stands, turned and as large as its floor', () => {
  const c = Math.cos(.4), s = Math.sin(.4), at = ([x, y]) => [50 + x * c - y * s, 70 + x * s + y * c], b = blockOf([[-10, -4], [10, -4], [10, 4], [-10, 4]].map(at), 3, 33, 4); assert.deepEqual([...b.at, ...b.dim].map((v) => +v.toFixed(3)), [50, 3, -70, .4, 20, 30, 8, 1]);
  const l = blockOf([[0, 0], [20, 0], [20, 5], [5, 5], [5, 20], [0, 20]], 0, 9, 0); assert.ok(Math.abs(l.dim[0] * l.dim[2] - 175) < 1e-6);
});

test('the red lamps of a tall building stand on its roof, at two corners far from each other', () => {
  const L = [[0, 0], [20, 0], [20, 5], [5, 5], [5, 20], [0, 20]], round = Array.from({ length: 24 }, (_, i) => [50 + 12 * Math.cos(i * Math.PI / 12), 12 * Math.sin(i * Math.PI / 12)]);
  const on = (r, x, y) => r.reduce((c, [ax, ay], i) => { const [bx, by] = r[(i + 1) % r.length]; return (ay > y) !== (by > y) && x < ax + (y - ay) / (by - ay) * (bx - ax) ? !c : c; }, false);
  for (const [r, far] of [[L, 26], [round, 22]]) { const [a, b, c, d] = tipsOf(r); assert.ok(on(r, a, b) && on(r, c, d)); assert.ok(Math.hypot(a - c, b - d) > far); }
});

test('walls and roofs of a tile are sorted in when somebody comes near, once, and also from the tile next door', () => {
  const { city, settle } = world(), { wait } = city; city.wait = function (t, d) { const [x, y] = t.at; wait.call(this, t, { walls: new Float32Array([x + 390, y + 10, x + 420, y + 10, 5]), rails: d.rails, roofs: new Float32Array([5, 1, 4, x + 380, y, x + 420, y, x + 420, y + 40, x + 380, y + 40, 0]) }); };
  settle(200); assert.equal(city.walls.size, 0); assert.equal([...city.wallsNear(4410, 10)].filter((s) => s.id === '10_0').length > 0, true); assert.equal(city.roof(4410, 20, 9), 5); const n = city.walls.size;
  [...city.wallsNear(4410, 10)]; assert.equal(city.walls.size, n); assert.equal(city.asleep.size, 17); city.drop(city.tiles.get('10_0')); city.drop(city.tiles.get('3_0')); assert.equal([...city.wallsNear(4405, 10)].length, 0); assert.equal(city.asleep.size, 16);
});

test('the walls that begin high up are sorted in only while somebody flies like a gull', () => {
  const { city, settle } = world(), { wait } = city; city.wait = function (t, d) { const [x, y] = t.at; wait.call(this, t, { walls: d.walls, rails: d.rails, roofs: d.roofs, raised: new Float32Array([x + 390, y + 10, x + 396, y + 10, 40, 20]) }); };
  const up = () => [...city.wallsNear(4410, 10)].filter((s) => s.kind === 4 && s.id === '10_0'); settle(200); assert.equal(up().length, 0); city.high = true; assert.ok(up().length > 0); assert.equal(up()[0].bot, 20); const n = city.upper.size; up(); assert.equal(city.upper.size, n); city.drop(city.tiles.get('10_0')); assert.equal(up().length, 0);
});

test('a thread that dies gives its tile back, and another one takes its place', () => {
  const c = Object.create(City.prototype), t = { id: '1_1', state: 1 }, w = { has: 1, jobs: [t], terminate() { this.ended = true; } }; let hired = 0; Object.assign(c, { workers: [w], tiles: new Map(), busy: 1, failed: 0, lost: 6, hire: () => hired++ });
  let stale = 0; globalThis.loading = { stale: () => stale++, open() {} }; c.lose(w, 'gone'); delete globalThis.loading; assert.equal(w.ended, true); assert.equal(t.state, 0); assert.equal(c.busy, 0); assert.equal(stale, 1, 'the seventh time the page starts afresh'); c.lose(w, 'again'); assert.equal(stale, 1); assert.equal(t.tries, undefined, 'it never spoke, so the tile is not to blame');
});
test('only what changes near the eye, or near the place the title screen shows, is news for what stands around it', () => {
  const { city, settle } = world(); settle(200); const all = city.came, near = city.version; assert.equal(all, 20, 'each tile once'); assert.equal(near, 4, 'of tiles 400 m wide in a row, these begin within 1100 m');
  const at = (i) => city.tiles.get(`${i}_0`); city.news(at(12)); assert.deepEqual([city.came, city.version], [all + 1, near]); city.news(at(2)); assert.equal(city.version, near + 1);
  city.watch = [5000, 200, 60]; city.news(at(12)); assert.equal(city.version, near + 2); city.news(); assert.deepEqual([city.came, city.version], [all + 4, near + 3], 'what counts for the whole city counts everywhere');
});

test('extra draw distance brings both ground and walls ahead, then gives them back', () => {
  const { city, settle, exact } = world(), walls = () => city.index.filter(t => t.full).map(t => t.i);
  settle(200);
  const first = exact(), buildings = walls();
  city.distance = 2; settle(200);
  assert.deepEqual(exact(), [0, 1, 2, 3, 4]); assert.deepEqual(walls(), [0, 1, 2, 3, 4, 5, 6, 7]);
  city.distance = 1; settle(200);
  assert.deepEqual(exact(), first); assert.ok(walls().length <= buildings.length + 1, 'one extra tile can lie in the margin');
});

test('closing the map while a distant place is loading keeps the ground and walls under the rider', async () => {
  const { experiments } = await import('../src/experimental.js');
  for (const radius of [1e9, 1800]) {
    const { city, settle } = world(); city.radius = radius; city.distance = 1.25; settle(200);
    const home = city.tiles.get('0_0'), ground = home.group.userData.ground.near;
    const ui = { mapEl: {} }, e = experiments(false), first = e.prepare({ city, ui }, 5800, 200), next = e.prepare({ city, ui }, 7500, 200);
    function present() {
      assert.equal(city.tiles.get('0_0'), home); assert.ok(home.ref.full && home.ref.near);
      assert.ok(ground && home.group.userData.ground.near === ground);
    }
    present(); ui.mapEl = null;
    assert.deepEqual(await Promise.all([first, next]), [false, false]);
    present(); assert.deepEqual(city.eye, [200, 200, 0]); assert.ok(!city.watch);
    settle(200); present();
  }
});

test('the rider keeps the ground and its edges through a change from Low to Medium', async () => {
  const { U } = await import('../src/core/shared.js'), { Lawn } = await import('../src/world/lawn.js'), { Scene, PerspectiveCamera } = await import('three');
  const { Litter } = await import('../src/world/litter.js'), { city, settle } = world(), level = U.uLevel.value, map = U.uLitter.value;
  const l = new Lawn(new Scene(), city, { built: [], ground: () => 0, deck: () => null }), camera = new PerspectiveCamera();
  try {
    city.trees = { ...trees, litter: new Litter(false) }; U.uLevel.value = 0; settle(215);
    const tile = city.tiles.get('0_0'), foot = tile.foot, masks = tile.masks;
    assert.deepEqual([...masks], [1, 7]);
    for (const q of [0, 1, 0]) {
      U.uLevel.value = q; camera.position.set(215 + q, 1.6, -200);
      city.update(215 + q, 200); l.update(camera, 165);
      assert.equal(l.fine, !!q); assert.equal(city.here(215 + q, 200, 0), true);
      assert.equal(city.ready(215 + q, 200, 20), 1); assert.equal(asked.length, 0);
      assert.equal(tile.foot, foot); assert.equal(tile.masks, masks);
    }
    settle(3000); assert.ok(!tile.foot && !tile.masks);
    settle(215); assert.ok(tile.masks && tile.masks !== masks);
  } finally { U.uLevel.value = level; U.uLitter.value = map; }
});

test('only computers ask for lawn samples, even on Low', () => {
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  assert.match(main, /new City\(.*?, !phone\)/);
  const { city, log, settle } = world(true); settle(200);
  assert.ok(log.some((m) => m.near) && log.every((m) => m.fineGrass === false));
  assert.ok(!city.tiles.get('0_0').masks);
});

test('a late upper wall stops the player even while only the distant box is drawn', () => {
  for (const phone of [false, true]) {
    const { city, settle } = world(phone);
    const stop = () => [...city.wallsNear(200, 200, true)].some((w) => w.ax === 200 && w.bot === 10 && w.top === 45);
    assert.equal(city.here(200, 200, 0), false);
    assert.equal(stop(), false);
    while (asked.length) {
      const [worker, request] = asked.shift(), data = answer(request);
      if (request.id === '0_0' && request.body) data.raised = Float32Array.of(200, 190, 200, 210, 45, 10);
      worker.onmessage({ data });
    }
    assert.ok(city.here(200, 200, 0) && stop());
    settle(7800);
    assert.equal(city.tiles.get('0_0').ref.full, false);
    assert.ok(stop());
    settle(200);
    assert.ok(city.here(200, 200, 0) && stop());
  }
});
