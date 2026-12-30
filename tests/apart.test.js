// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { around, man } from './world.js';
import { gunzipSync } from 'node:zlib';
import { parse } from '../src/city/format.js';
import { Network } from '../src/life/network.js';
import { People } from '../src/life/people.js';
import { Footwork } from '../src/life/footwork.js';
import { Around } from '../src/life/around.js';

const read = (name) => { const b = gunzipSync(readFileSync(new URL(`../public/data/vancouver/${name}.bin`, import.meta.url))); return parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); };
const place = JSON.parse(readFileSync(new URL('../cities/vancouver/people.json', import.meta.url))), net = new Network(read('network'));

const routes = [['seawall', -309, 644], ['Robson Street', -212, -76]];
const { T, city, streets } = await around((x, y, s) => routes.some(([, a, b]) =>
  a >= x - 200 && a <= x + s + 200 && b >= y - 200 && b <= y + s + 200), []);
city.near = () => city.tiles.values();
// Count each unordered pair once on entry and time it until they separate.
// 44 cm is the game's on-foot contact distance (Manners). Count walking parties,
// including a wait at the lights. Use the positions actually sent for drawing.
function measure(P, dt, totals) {
  const near = P.list.filter(p => !p.still && !p.moves && p.d < 45);
  totals.hours += near.length * dt / 3600;
  for (let i = 0; i < near.length; i++) {
    const p = near[i], [x, z, y] = p.draw[0];
    const last = totals.last.get(p), now = { x, y, frame: P.frame };
    if (last?.frame === P.frame - 1) {
      const vx = (x - last.x) / dt, vy = (last.y - y) / dt, a = p.draw[0][3];
      const side = Math.abs(vx * Math.sin(a) - vy * Math.cos(a));
      now.speed = Math.hypot(vx, vy);
      totals.side.push(side);
      if (last.speed !== undefined) totals.change.push(Math.abs(now.speed - last.speed));
      // A player can bump somebody or make them hop. An ordinary pass should never need that.
      if (!p.mind?.act && !p.leap && !p.jolt && Math.hypot(p.ox, p.oy) <= .015)
        totals.walk = Math.max(totals.walk, side);
    }
    totals.last.set(p, now);
    for (let j = 0; j < i; j++) {
      const q = near[j], [u, h, v] = q.draw[0];
      if (Math.abs(x - u) >= .44 || Math.abs(z - h) > .8 || Math.hypot(x - u, y - v) >= .44) continue;
      const key = Math.min(p.n, q.n) + ',' + Math.max(p.n, q.n);
      let hit = totals.hits.get(key);
      if (!hit || hit.frame !== P.frame - 1) {
        const same = p.with === q || q.with === p, dot = Math.cos(p.a - q.a);
        const ahead = (u - x) * Math.cos(p.a) - (v - y) * Math.sin(p.a);
        const catching = (p.v - q.v) * ahead > 0;
        const kind = same ? 'same' : dot < -.5 ? 'oncoming' : dot <= .5 ? 'across' : catching ? 'passing' : 'alongside';
        hit = { kind, aside: false, time: 0 };
        totals.hits.set(key, hit); totals.all.push(hit);
      }
      hit.frame = P.frame; hit.time += dt; hit.aside ||= !!(p.mind?.act || q.mind?.act);
    }
  }
}

for (const seed of [7, 3, 5, 21, 42, 99, 777, 1234, 2024]) test(`walking parties keep apart on the Coal Harbour seawall and Robson Street (seed ${seed})`, () => {
  const totals = { hours: 0, all: [], hits: new Map(), last: new Map(), side: [], change: [], walk: 0 };
  for (const [name, x, y] of routes) {
    for (const w of net.walks) w.done = w.ok = false;
    const P = new People({ net, city, terrain: T, streets, place, man, seed });
    P.set('heavy'); P.feet = new Footwork(P); P.around = new Around(P);
    P.hour = 13; P.gather({ x, y });
    const line = P.walks.find(w => {
      const q = w.line.at(w.line.L / 2, 0, {});
      return w.place === name && Math.hypot(q.x - x, q.y - y) < 2 && w.line.L > 90;
    }).line;
    totals.hits.clear();
    const dt = 1 / 20;
    for (let i = 0; i < 1800; i++) {
      const s = i * dt * 5 / 3, me = line.at(Math.abs(s - 75) + 5, 0, {});
      if (s < 75) me.a += Math.PI;
      const z = T.surface(me.x, me.y, T.ground(me.x, me.y) + 1);
      P.update(dt, { ...me, z, look: me.a, walk: true, v: 5 / 3, high: 0 }, { hour: 13, day: 357, rain: 0 });
      measure(P, dt, totals);
    }
    P.clear();
  }
  const { hours, all } = totals;
  assert.ok(hours > .25, `only ${hours} pedestrian-hours`);
  const stats = hits => ({
    perHour: hits.length / hours, secondsPerHour: hits.reduce((t, o) => t + o.time, 0) / hours,
    longest: Math.max(0, ...hits.map(o => o.time)), count: hits.length
  });
  const detail = {};
  for (const kind of ['same', 'passing', 'alongside', 'oncoming', 'across']) detail[kind] = stats(all.filter(h => h.kind === kind));
  detail.between = stats(all.filter(h => h.kind !== 'same'));
  detail.aside = stats(all.filter(h => h.aside));      // can occur within either party
  if (process.env.SHOW) {
    const speeds = a => { a.sort((x, y) => x - y); return { p99: a[Math.ceil(.99 * a.length) - 1], max: a.at(-1) }; };
    console.log({ hours, detail, sideways: speeds(totals.side), change: speeds(totals.change), above: totals.side.filter(v => v > .6).length });
  }
  assert.ok(totals.walk <= .6, `ordinary side step at ${totals.walk} m/s`);
  assert.equal(all.length, 0, JSON.stringify({ hours, detail, total: stats(all) }));
});

test('at a wall, water or the kerb only the walker with room gives way', () => {
  const me = { ghost: true };
  for (const edge of ['wall', 'water', 'kerb']) {
    const P = new People({ net, city: { step: (x, y) => edge === 'kerb' && y < 0 ? 0 : .15 },
      terrain: { surface: (x, y) => edge === 'water' && y < 0 ? 0 : .3 }, place, man: { seaLevel: 0 } });
    P.free = (x, y) => edge !== 'wall' || y >= 0;
    const p = { x: 0, y: 0, px: 0, py: 0, z: .3, ox: 0, oy: 0, a: 0, d: 1 }, q = { ...p, y: .38, py: .38 };
    P.list = [p, q];
    P.giveWay(me, .125);
    assert.ok(q.y - .38 <= .6 * .125, edge);
    assert.equal(p.y, 0, edge);
    assert.ok(q.y >= .44, edge);
  }
});

test('even walkers on exactly opposite headings pass and continue', () => {
  const P = new People({ net, city: { step: () => .15, wallsNear: () => [] },
    terrain: { surface: () => 2 }, place, man: { seaLevel: 0 } });
  const p = { x: -2, y: 0, z: 2, ox: 0, oy: 0, a: 0 }, q = { ...p, x: 2, a: Math.PI };
  P.list = [p, q];
  for (let i = 0; i < 100; i++) {
    for (const o of P.list) { o.px = o.x; o.py = o.y; }
    p.x += .05; q.x -= .05;
    P.giveWay({ ghost: true }, .05);
    for (const o of P.list) assert.ok(Math.abs(o.y - o.py) <= .6 * .05);
    assert.ok(Math.hypot(p.x - q.x, p.y - q.y) >= .44);
  }
  assert.ok(p.x > 2 && q.x < -2);
});
