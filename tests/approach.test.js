// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// A busy flight: only the first step of each job fits in a picture. Distances count from the first edge we fly over.
import test from 'node:test'; import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Parks } from '../src/world/parks.js';
import { Gardens } from '../src/world/gardens.js';
import { Ponds } from '../src/world/ponds.js';
import { Scatter } from '../src/world/scatter.js';
import { Trees, VARIANTS } from '../src/world/trees.js';
import { Aloft } from '../src/play/aloft.js';
import { U } from '../src/core/shared.js';

const scene = { add() {}, remove() {} }, terrain = { ground: () => 18 }, town = () => ({ mats: { ground: null }, floors: 1, addWalls: () => [], dropWalls() {} });
const row = JSON.parse(readFileSync(new URL('../public/data/vancouver/parks.json', import.meta.url))).fields.find(o => o.k === 'courts' && o.c.length === 4 && o.c[0][1] > -1400 && o.c[0][1] < -1200);
const speed = 92 / 3.6;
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
    for (const sign of [1, -1]) {
      const city = town(), parks = new Parks(scene, { city, terrain, low: true }).take({ fields: [row] }), a = row.c[0][3], dx = Math.cos(a) * sign, dy = Math.sin(a) * sign;
      const [x, y] = sign > 0 ? row.f.slice(2, 4) : row.f;
      const d = first(city, fps, s => {
        const u = x - s * dx, v = y - s * dy; city.eye = [u, v, 0]; city.lead = [u + dx * speed * 6, v + dy * speed * 6];
        parks.update(u, v, 46, q); const m = parks.list[0].made; return m?.flat.visible && m.kit?.visible;
      });
      assert.ok(d >= 105, `${d} m to the first edge, ${d + 131} m to the other`);
    }
  });
  test(name + ': bank and stone edge, including a straight descent', () => {
    const city = town(), ponds = new Ponds(scene, lake, { city, terrain }); let stone;
    const d = first(city, fps, s => { ponds.update(-s, 0, 38, q); if (ponds.list[0].meshes) stone ??= s; return ponds.banks.mesh; });
    assert.ok(stone >= 150 && d >= 75, `stone ${stone}, bank ${d}`);
    ponds.update(0, 0, 800, q); assert.equal(ponds.banks.mesh, null); assert.equal(ponds.list[0].meshes, null);
    ponds.update(0, 0, 38, q); assert.ok(ponds.banks.mesh && ponds.list[0].meshes);
  });
  test(name + ': a visible bench, and no soil before its shrubs', () => {
    const city = town(), seats_ = seats(city, q), g = garden(city); let plants, soil;
    const d = first(city, fps, s => {
      seats_.update(-s, 0, 60); g.update(-s, 0, 60, 165, q);
      if (g.pools.shrub.n) plants ??= s;
      if (g.pools.box.n) { soil ??= s; assert.ok(g.pools.shrub.n, 'bare soil'); }
      return seats_.pools.bench.n && soil != null;
    }, 170);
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
  const list = Array.from({ length: 800 }, (_, i) => [20 + i / 5, i]); a.plant(list, a.fit(list) + 5); assert.ok(n <= 40, n);
});
for (const fps of [20, 60]) test('tree range advances between lists at ' + fps + ' pictures a second', () => {
  const trees = Object.assign(Object.create(Trees.prototype), {
    near: VARIANTS.map(() => [pool(), { ...pool(), m: {} }]), city: { version: 1, near: () => [] }, first: {}, reachU: { value: 32 }, at: [0, 0],
    fall() {}, arrange() {}, nearest() {}, shade: { update() {}, look() {} },
  }), a = new Aloft(trees, 32);
  let last = 32, largest = 0;
  for (let f = 0; f < fps * 3; f++) {
    a.on('low', 1 / fps);
    trees.update(speed * f / fps, 0, 28);
    largest = Math.max(largest, Math.abs(trees.reachU.value - last)); last = trees.reachU.value;
  }
  assert.ok(last > 90 && largest <= 1.5, `largest step ${largest} m, reached ${last} m`);
});
