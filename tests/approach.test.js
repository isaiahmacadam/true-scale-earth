// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// A busy flight: only the first step of each job fits in a picture. Distances count from the first edge we fly over.
import test from 'node:test'; import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Parks } from '../src/world/parks.js';
import { Gardens } from '../src/world/gardens.js';
import { Ponds } from '../src/world/ponds.js';
import { Levels, Scatter } from '../src/world/scatter.js';
import { KINDS } from '../src/world/props.js';
import { Rubble } from '../src/world/rubble.js';
import { Seawall } from '../src/world/seawall.js';
import { Trees, VARIANTS } from '../src/world/trees.js';
import { Aloft } from '../src/play/aloft.js';
import { U } from '../src/core/shared.js';

const scene = { add() {}, remove() {} }, terrain = { ground: () => 18 }, town = () => ({ high: true, mats: { ground: null }, floors: 1, addWalls: () => [], dropWalls() {} });
const row = JSON.parse(readFileSync(new URL('../public/data/vancouver/parks.json', import.meta.url))).fields.find(o => o.k === 'courts' && o.c.length === 4 && o.c[0][1] > -1400 && o.c[0][1] < -1200);
const speed = 92 / 3.6, length = Math.hypot(row.f[0] - row.f[2], row.f[1] - row.f[3]);
const metres = a => a.map(Math.round).join(' / ') + ' m';
function first(city, fps, see, start = 360) {
  for (let frame = 0; frame < fps * 20; frame++) {
    const d = start - speed * frame / fps; U.uTime.value += 1 / fps;
    if (!(frame % (fps / 4))) { city.eye = [-d, 0, 0]; city.lead = [-d + 6 * speed, 0]; }
    if (see(d)) return d;
  }
  return -Infinity;
}
const pool = () => ({ begin() { this.n = 0; }, put() { this.n++; return true; }, end() {} });
function garden(city) {
  const box = pool(), shrub = pool(), things = [{ x: 1, y: 0, z: 18, k: 0, s: 1, a: 0, c: .5 }];
  const tile = { x: -100, y: -100, S: 200, made: { things, lines: [{ x: 0, y: 0, z: 18, k: 7, l: 1, h: 1, a: 0, tone: [.1, .1, .1] }], poles: [] } };
  return Object.assign(Object.create(Gardens.prototype), { city, terrain, at: [1e9, 0], up: 0, d: {}, tiles: [tile], pools: { box, shrub }, leafFar: {}, strings() {} });
}
function seats(city, reach) {
  const bench = pool(), tile = { objs: [0, 0, 18, 0, 0], cars: [] };
  Object.assign(city, { tiles: new Map(), near: () => [tile], version: 1 });
  return Object.assign(Object.create(Scatter.prototype), { city, reach, terrain, at: [1e9, 0], pools: { bench }, cars: [], panes: pool(), contact: pool(), block: { near: {}, end: {} }, balconies: { update() {} } });
}
const lake = { lakes: [{ z: 18, p: [0, -60, 100, -60, 100, 60, 0, 60], bank: [2, 3, 4], edge: [[19, 0, -60, 100, -60]] }] };
for (const [level, q] of [['phone', .42], ['low', .53]]) for (const fps of [20, 60]) {
  const name = level + ' at ' + fps;
  test(name + ': all four courts, including nets and fences, before either end is close', t => {
    let clock = 0; t.mock.method(performance, 'now', () => clock += 4);
    const arrivals = [];
    for (const sign of [1, -1]) {
      const city = town(), parks = new Parks(scene, { city, terrain, low: true }).take({ fields: [row] }), a = row.c[0][3], dx = Math.cos(a) * sign, dy = Math.sin(a) * sign;
      const [x, y] = sign > 0 ? row.f.slice(2, 4) : row.f;
      const d = first(city, fps, s => {
        const u = x - s * dx, v = y - s * dy; city.eye = [u, v, 0]; city.lead = [u + dx * speed * 6, v + dy * speed * 6];
        parks.update(u, v, 46, q); const m = parks.list[0].made; return m?.flat.visible && m.kit?.visible;
      });
      arrivals.push(d);
      t.diagnostic('first and last edge ' + metres([d, d + length]));
    }
    assert.ok(arrivals.every(d => d >= 105), 'from either end ' + metres(arrivals));
  });
  test(name + ': bank and stone edge, including a straight descent', t => {
    const city = town(), ponds = new Ponds(scene, lake, { city, terrain }); let stone;
    const d = first(city, fps, s => { ponds.update(-s, 0, 38, q); if (ponds.list[0].meshes) stone ??= s; return ponds.banks.mesh; });
    t.diagnostic('stone and bank ' + metres([stone, d]));
    assert.ok(stone >= 150 && d >= 75, `stone ${stone}, bank ${d}`);
    ponds.update(0, 0, 800, q); assert.equal(ponds.banks.mesh, null); assert.equal(ponds.list[0].meshes, null);
    ponds.update(0, 0, 38, q); assert.ok(ponds.banks.mesh && ponds.list[0].meshes);
  });
  test(name + ': a visible bench, and no soil before its shrubs', t => {
    const city = town(), seats_ = seats(city, q), g = garden(city); let plants, soil, bench, bare = 0;
    const d = first(city, fps, s => {
      seats_.update(-s, 0, 60); g.update(-s, 0, 60, 165, q);
      if (g.pools.shrub.n) plants ??= s;
      if (seats_.pools.bench.n) bench ??= s;
      if (g.pools.box.n) { soil ??= s; if (!g.pools.shrub.n) bare++; }
      return seats_.pools.bench.n && soil != null && plants != null;
    }, 170);
    t.diagnostic('bench, shrubs and soil ' + metres([bench, plants, soil]) + ', bare frames ' + bare);
    assert.equal(bare, 0);
    assert.ok(d >= 60 && plants >= soil, `bench and bed ${d}, shrubs ${plants}, soil ${soil}`);
  });
}
test('a map jump cancels unfinished work and a closer park wins over file order', t => {
  let clock = 0; t.mock.method(performance, 'now', () => clock += 4);
  const play = x => ({ k: 'play', o: [x, 0, x + 12, 0, x + 12, 12, x, 12] });
  const parks = new Parks(scene, { city: town(), terrain }).take({ fields: [play(0), play(1120), play(1000)] });
  parks.update(0, 0, 20); assert.ok(parks.job);
  for (let i = 0; i < 150 && !parks.list.some(p => p.made); i++) parks.update(1000, 0, 20);
  assert.deepEqual(parks.list.map(p => !!p.made), [false, false, true]);
});
test('a drone never submits more tree models than its allowance, even on entry to dense woods', () => {
  let n = 0; const a = new Aloft({ near: [], plant() { n++; } }, 220); a.on('phone');
  const list = Array.from({ length: 800 }, (_, i) => [20 + i / 5, i]); a.plant(list, a.fit(list) + 5); assert.ok(n <= 40, `${n} models for an allowance of 40`);
});
test('soil needs a plant on that bed, even when the pool fills or another tile has the plant', () => {
  const g = garden(town()), tile = g.tiles[0], made = tile.made, things = made.things.splice(0);
  g.tiles.push({ ...tile, made: { things, lines: [], poles: [] } });
  const [plant] = things;
  g.update(0, 0, 20); assert.equal(g.pools.box.n, 1);
  plant.y = 1.4;
  g.update(6, 0, 20); assert.equal(g.pools.box.n, 0);
  plant.y = 0; plant.z += 10;
  g.update(12, 0, 20); assert.equal(g.pools.box.n, 0);
  plant.z -= 10; g.pools.shrub.put = () => false;
  g.update(18, 0, 20); assert.equal(g.pools.box.n, 0);
});

test('a fast ride keeps both parts of the park through a reversal, and releases them after a jump', () => {
  const city = town(), parks = new Parks(scene, { city, terrain }).take({ fields: [row] });
  const [x, y] = row.f; parks.rush = true;
  city.high = false;
  for (const s of [0, 60, 120, 143, 120, 60, 0]) {
    city.eye = [x + s, y]; city.lead = [x + s + (s === 143 ? -180 : 180), y];
    parks.update(x + s, y, 19.7, .42);
    const m = parks.list[0].made; assert.ok(m?.flat.visible && m.kit.visible, `incomplete park at ${s} m`);
  }
  parks.update(x + 2000, y, 19.7, .42); assert.equal(parks.list[0].made, null);
});

for (const [level, q] of [['phone', .42], ['low', .53]]) for (const fps of [20, 60]) test(level + ' tree range advances between lists at ' + fps + ' pictures a second', t => {
  const start = 62 * q, tree = new Float32Array([155, 0, 0, 0, 10, 0]);
  let first, prepared;
  const trees = Object.assign(Object.create(Trees.prototype), {
    near: VARIANTS.map(() => [pool(), { ...pool(), m: {} }]), city: { version: 1, near: () => [{ trees: tree }] }, first: {}, reachU: { value: start }, at: [0, 0],
    plant() { prepared = true; }, fall() {}, arrange() {}, nearest() {}, shade: { update() {}, look() {} },
  }), a = new Aloft(trees, start);
  let last = start, largest = 0;
  for (let f = 0; f < fps * 3; f++) {
    a.on(level, 1 / fps);
    trees.update(speed * f / fps, 0, 28);
    const d = Math.hypot(tree[0] - speed * f / fps, 28);
    if (d < trees.reachU.value) { assert.ok(prepared, 'a tree was due before its model was ready'); first ??= d; }
    largest = Math.max(largest, Math.abs(trees.reachU.value - last)); last = trees.reachU.value;
  }
  t.diagnostic('tree near range first reaches the tree at ' + metres([first]) + ', biggest step ' + largest + ' m');
  assert.ok(first > 75);
  assert.ok(last > 90 && largest <= 1.5, `largest step ${largest} m, reached ${last} m`);
});

test('keeping a court ready on a phone leaves its measurements intact and its meshes small', () => {
  const parks = new Parks(scene, { city: town(), terrain, low: true }).take({ fields: [row] });
  parks.rush = true; parks.update(row.f[0], row.f[1], 46, .42);
  const { flat, kit } = parks.list[0].made, { court, tone, position } = flat.geometry.attributes;
  let bytes = 0;
  for (const m of [flat, kit]) {
    for (const a of [...Object.values(m.geometry.attributes), m.geometry.index]) bytes += a.array.byteLength;
  }
  assert.ok(bytes < 150000, `${bytes} bytes`);
  const i = Array.from({ length: position.count }, (_, i) => i).find(i => tone.getW(i) === 1);
  assert.ok(i != null);
  assert.equal(court.getZ(i) / 200, row.c[0][4]); assert.equal(court.getW(i) / 200, row.c[0][5]);
  const [, x, y, a] = row.c[0], u = court.getX(i) / 200, v = court.getY(i) / 200;
  assert.ok(Math.abs(flat.position.x + position.getX(i) * flat.scale.x - (x + Math.cos(a) * u - Math.sin(a) * v)) < .005);
  assert.ok(Math.abs(-flat.position.z - position.getZ(i) * flat.scale.z - (y + Math.sin(a) * u + Math.cos(a) * v)) < .005);
});

test('the ground range still applies on a bridge, also just after taking off', () => {
  const city = town(), q = .42, bridge = { ground: () => 5.3, deck: () => 26.43 };
  const g = garden(city), b = seats(city, q); b.terrain = g.terrain = bridge;
  const parks = new Parks(scene, { city, terrain: bridge }).take({ fields: [row] }); parks.rush = true;
  for (const high of [false, true]) {
    city.high = high;
    g.update(-65, 0, 28.1, 165, q); b.update(-65, 0, 28.1);
    assert.equal(g.pools.shrub.n + b.pools.bench.n, 0);
    parks.update(row.f[2] - 112, row.f[3], 28.1, q);
    assert.equal(parks.list[0].made, null);
    g.update(-20, 0, 28.1, 165, q); b.update(-20, 0, 28.1);
    assert.equal(g.pools.shrub.n + b.pools.bench.n, 2);
  }
});

function bridgeGarden() {
  const g = garden(town()), made = g.tiles[0].made;
  g.terrain = { ground: () => 5, deck: x => Math.abs(x) <= 15 ? 26 : null };
  made.lines = []; made.things = [];
  for (let y = 1; y <= 105; y++) made.things.push({ x: 0, y, z: 5, k: 5, s: 1, a: 0, c: .5 });
  return (x, h) => { g.update(x, 0, 26 + h, 165, .42); return g.pools.shrub.n; };
}

test('crossing either edge of a bridge in flight keeps the shrubs below in view', () => {
  for (const h of [8, 10, 12]) {
    const count = bridgeGarden();
    let last = count(-35, h);
    for (let x = -34; x <= 35; x++) {
      const n = count(x, h);
      assert.ok(n >= 85 && Math.abs(n - last) <= 3, `at ${x}, ${h} m above the deck: ${last} to ${n}`);
      last = n;
    }
  }
});

test('shrubs come into range gradually on a bridge climb and return to street range on landing', () => {
  const count = bridgeGarden();
  const start = count(0, 1.7); let last = start;
  assert.ok(start > 45 && start < 51);
  for (let i = 1; i <= 20; i++) {
    U.uTime.value += .55;
    const n = count(0, 1.7 + 5 * Math.max(0, Math.min(i, 14 - i)));
    assert.ok(Math.abs(last - n) <= 15, `step ${i}: ${last} to ${n}`);
    if (i === 7) assert.ok(n >= 85);
    last = n;
  }
  assert.equal(last, start);
});

test('landing or hovering short of the next garden update settles at the new height', () => {
  // From 33 m the last full step ends at 6 m. The remaining 4.3 m cross the deck cutoff.
  for (const [from, stop] of [[33, 1.7], [38, 1.7], [33, 3], [38, 4], [32.2, 5], [38, 5.5], [15, 6]]) {
    const expected = bridgeGarden()(0, stop);
    for (const speed of [9, 18]) {
      const count = bridgeGarden();
      let last = count(0, from);
      for (let h = from - speed / 20; h > stop; h -= speed / 20) {
        U.uTime.value += .05;
        last = count(0, h);
      }
      for (let i = 0; i < 100; i++) {
        U.uTime.value += .05;
        const n = count(0, stop);
        assert.ok(Math.abs(n - last) <= 15, `stopped at ${stop} m: ${last} to ${n}`);
        last = n;
      }
      assert.equal(last, expected, `${from} to ${stop} m at ${speed} m/s`);
    }
  }
});

test('a slow level flight waits until it stops for one last garden scan', t => {
  const g = garden(town()), scans = t.mock.method(g.pools.shrub, 'begin').mock;
  const move = x => { U.uTime.value += .05; g.update(x, 0, 24, 165, .42); };
  move(0);
  for (let i = 1; i <= 90; i++) move(i / 20);
  assert.equal(scans.callCount(), 1);
  for (let i = 0; i < 15; i++) move(4.5);
  assert.equal(scans.callCount(), 2);
  for (let i = 0; i < 40; i++) move(4.5);
  assert.equal(scans.callCount(), 2);
});

test('a jump to a bridge starts at the new range, and a hovering camera finishes the change', () => {
  const count = bridgeGarden();
  assert.equal(count(-200, 1.7), 0);
  const start = count(0, 1.7);
  assert.ok(start > 45 && start < 51);
  let last = count(0, 8);
  assert.ok(last > start && last <= start + 15);
  for (let i = 0; i < 6; i++) {
    U.uTime.value += .55;
    const n = count(0, 8);
    assert.ok(n >= last && n <= last + 15); last = n;
  }
  assert.ok(last >= 90);
});

test('benches and both sizes of shore detail share the gradual change above a bridge', () => {
  const city = town(), props = seats(city, .42), bridge = { ground: () => 5, deck: x => Math.abs(x) <= 15 ? 26 : null };
  const kind = name => KINDS.findIndex(k => k[0] === name);
  const tile = { objs: [0, 70, 5, 0, kind('bench'), 0, 86, 5, 0, kind('rockSmall')], cars: [] };
  props.terrain = bridge; props.pools.rockSmall = pool();
  let search;
  city.near = (x, y, r) => { search = r; return [tile]; };
  city.man = { tile: 400, grid: [0, 0] }; city.shore = () => 5;
  const stones = new Rubble(scene, city, bridge);
  function sample(x, h) {
    props.update(x, 0, 26 + h); stones.update(x, 0, 26 + h, .42);
    return props.pools.bench.n + props.pools.rockSmall.n;
  }
  assert.equal(sample(0, 1), 0); const ground = search;
  assert.equal(sample(0, 8), 0);
  assert.ok(search > ground && search <= ground + 12 + 5);  // includes the margin around the boulder
  for (let i = 0; i < 4; i++) { U.uTime.value += .55; sample(0, 8); }
  assert.equal(sample(0, 8), 2);
  for (let x = -28; x <= 28; x += 7) {
    assert.equal(sample(x, 8), 2);
    assert.ok(search >= 2 * ground);
  }
});

test('a camera high above a bridge keeps the ground cutoff for preparing gardens', () => {
  const city = town(), g = garden(city);
  g.terrain = { ground: () => -21, deck: () => 53 };
  g.tiles[0].made = null;
  let made = 0;
  g.make = () => made++;
  for (const high of [false, true]) {
    city.high = high; made = 0;
    g.update(0, 0, 95, 165, .42);   // 42 m above the deck, 116 m above the seabed
    assert.equal(made, 0);
    g.update(0, 0, 89, 165, .42);
    assert.equal(made, 1);
  }
});

test('braking and drifting back at height keeps the full preparation margin', () => {
  const city = town(), parks = new Parks(scene, { city, terrain }).take({ fields: [row] }); parks.rush = true;
  for (const [d, v] of [[150, speed], [130, 0], [139, -1], [130, 0]]) {
    const x = row.f[4] - d, y = row.f[5];
    city.eye = [x, y]; city.lead = [x + 6 * v, y]; parks.update(x, y, 138, .42);
    const m = parks.list[0].made; assert.ok(m?.flat.visible && m.kit.visible, `drifted to ${d} m`);
  }
});

test('leaving a neighbourhood closes work that stopped at a yield', t => {
  let clock = 0, closed = false; t.mock.method(performance, 'now', () => clock += 4);
  const parks = new Parks(scene, { city: town(), terrain }).take({ fields: [row] });
  parks.make = function* () { try { yield; } finally { closed = true; } };
  parks.update(row.f[0], row.f[1], 46, .42); assert.ok(parks.job);
  parks.update(10000, 0, 46, .42); assert.ok(closed);
});

test('a planted strip stays whole where it was split to follow a slope', () => {
  const g = garden(town()), d = { lx: [0], ly: [0], lu: [5], lv: [0], lk: [7], lh: [68], tx: [1], ty: [0], tk: [5], ts: [35], ta: [0] };
  g.tiles = [{ x: 0, y: 0, S: 200, d, u: 1, l: [0, 1], t: [0, 1], p: [0, 0] }];
  g.update(0, 0, 20); assert.equal(g.pools.shrub.n, 1); assert.equal(g.pools.box.n, 4);
});

function wall(xs) {
  const pair = n => xs.flatMap(() => [n, n]);
  return new Seawall(scene, { n: xs.map(() => 2), at: xs.flatMap(x => [100 * x, 0]), d: [...pair(0), ...xs.flatMap(() => [0, 1000])],
    path: pair(300), foot: pair(0), cap: pair(300), ln: [], ld: [] }, { city: town(), terrain: { ground: () => 0, level: () => 0 } });
}

test('a straight descent brings the seawall in before the camera gets close', () => {
  const s = wall([140]);
  for (const z of [800, 250, 120, 20, 800]) {
    s.update(0, 5, z, .42);
    assert.equal(!!s.pieces[0].mesh, z <= 250, `wall from ${z} m`);
  }
});

test('after a jump, build the nearest seawall first and still make at most three pieces per picture', () => {
  const s = wall([210, 180, 150, 120, 90, 60, 30]);
  for (const n of [3, 6, 7]) {
    s.update(0, 5, 20, .42);
    assert.deepEqual(s.pieces.filter(p => p.mesh).map(p => p.x), [210, 180, 150, 120, 90, 60, 30].slice(-n));
  }
});

for (const [level, q] of [['phone', .42], ['low', .53]]) test(level + ': the small rocks on the shore are already there at 75 m', () => {
  const city = town(), scatter = seats(city, q);
  const rock = pool(); scatter.pools.rockSmall = rock;
  city.near = () => [{ objs: [0, 0, 18, 0, KINDS.findIndex(([name]) => name === 'rockSmall')], cars: [] }];
  for (const fps of [20, 60]) {
    const d = first(city, fps, s => { scatter.update(-s, 0, 38); return rock.n; }, 170);
    assert.ok(d >= 75, `first at ${d} m`);
  }
  // A rock at the waterline, seen from above a high bank just before the next 7 m refresh.
  scatter.terrain = { ground: () => 25.7 };
  scatter.update(-81, 0, 37.4); scatter.update(-74.5, 0, 37.4); assert.equal(rock.n, 1);
  city.high = false; scatter.terrain = terrain; scatter.update(-82, 0, 19.7); assert.equal(rock.n, 0);
});

test('on a phone the extra small rocks fit in two drawing calls at 20 m', () => {
  const city = town(), scatter = seats(city, .42), kind = KINDS.findIndex(([name]) => name === 'rockSmall');
  const rocks = Object.assign(Object.create(Levels.prototype), { levels: [[0], [24], [80]], pools: [pool(), pool(), pool()] });
  scatter.pools.rockSmall = rocks;
  city.near = () => [{ objs: [0, 35, 55, 90].flatMap(x => [x, 0, 18, 0, kind]), cars: [] }];
  scatter.update(0, 0, 38);
  assert.deepEqual(rocks.pools.map(p => p.n), [0, 2, 2]);
  city.high = false; scatter.update(0, 0, 19.7);
  assert.deepEqual(rocks.pools.map(p => p.n), [1, 2, 0]);
});

test('stones between the boulders arrive by size, without a whole group coming in fully grown', () => {
  const kind = KINDS.findIndex(([name]) => name === 'rockBig'), tile = { objs: [0, 0, 18, 0, kind] };
  const city = { ...town(), tiles: new Map(), man: { tile: 400, grid: [0, 0] }, near: () => [tile], shore: () => 18 };
  const stones = new Rubble(scene, city, terrain), seen = new Set();
  let first, largest = 0;
  for (const p of stones.pools) p.put = (x, y, z, a, width) => {
    if (!seen.has(x)) { seen.add(x); first ??= -stones.at[0]; largest = Math.max(largest, width / Math.hypot(x - stones.at[0], y, z - 38)); }
  };
  for (let x = -65; x <= 0; x += 5) stones.update(x, 0, 38, .42);
  assert.ok(first > 25 && largest < .02, `first at ${first} m, largest width / distance ${largest}`);
  assert.equal(seen.size, Rubble.around(0, 0, 1.4).length);
});

test('on a phone the stones come and go gradually on takeoff and landing', () => {
  const kind = KINDS.findIndex(([name]) => name === 'rockBig'), tile = { objs: [0, 0, 18, 0, kind] };
  let scans = 0;
  const city = { ...town(), tiles: new Map(), man: { tile: 400, grid: [0, 0] }, near() { scans++; return [tile]; }, shore: () => 18 };
  const stones = new Rubble(scene, city, terrain);
  let last = 0, peak = 0, added = 0, gone = 0;
  for (let i = 0; i <= 200; i++) {
    const h = 1.7 + Math.min(i, 200 - i) / 4;
    stones.update(-35, 0, 18 + h, .42);
    const n = stones.pools[0].n + stones.pools[1].n;
    peak = Math.max(peak, n); added = Math.max(added, n - last); gone = Math.max(gone, last - n); last = n;
  }
  assert.ok(peak >= 4 && added <= 2 && gone <= 2 && !last, `peak ${peak}, added ${added}, gone ${gone}`);
  // Keep the five-metre step in level flight, at altitude and on the ground.
  for (const [high, h, dx, dz] of [[true, 10, 4, 0], [true, 42, 0, 4], [false, 10, 0, 4]]) {
    city.high = high; city.floors++; scans = 0;
    stones.update(-35, 0, 18 + h, .42); stones.update(-35 + dx, 0, 18 + h + dz, .42);
    assert.equal(scans, 1);
  }
});
