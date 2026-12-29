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
import { Traffic } from '../src/life/traffic.js';

const read = (name) => { const b = gunzipSync(readFileSync(new URL(`../public/data/vancouver/${name}.bin`, import.meta.url))); return parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); };
const place = JSON.parse(readFileSync(new URL('../cities/vancouver/people.json', import.meta.url))), net = new Network(read('network'));

// Retrace each walk at riding speed or pass unseen. Include the two junctions
// where a pair and a group talking across a path used to hold up everyone else.
const trips = [
  ['seawall', -309, 644, 201],
  ['seawall', -309, 644, 206],
  ['Robson Street', -212, -76, 201],
  ['Robson Street', -212, -76, 203],
  ['Robson Street', -212, -76, 211],
  ['West Georgia Street', 60, -60, 202],
  ['West Georgia Street', 60, -60, 203],
  ['West Georgia Street', 60, -60, 205],
  ['West Georgia Street', 60, -60, 206],
  ['West Georgia Street', 60, -60, 206, 'traffic'],
  ['Haro Street', -700, 250, 205, 'ghost'],
  // The pair caught behind the bench was 68 metres away.
  ['Haro Street', -700, 250, 201, 'ghostTraffic']
];
const { T, city, streets } = await around((x, y, s) => trips.some(([, a, b]) =>
  a >= x - 200 && a <= x + s + 200 && b >= y - 200 && b <= y + s + 200), []);
city.near = () => city.tiles.values();

for (const [name, x, y, seed, mode] of trips) test(`walkers keep moving and companions stay together on ${name} (seed ${seed}${mode === 'traffic' ? ', heavy traffic' : ''})`, () => {
  for (const w of net.walks) w.done = w.ok = false;
  const P = new People({ net, city, terrain: T, streets, place, man, seed });
  P.set('heavy'); P.feet = new Footwork(P); P.around = new Around(P);
  P.hour = 13; P.gather({ x, y });
  const ghost = mode === 'ghost' || mode === 'ghostTraffic', cars = mode === 'traffic' || mode === 'ghostTraffic' ? new Traffic(net, T) : null;
  if (cars) { cars.set('heavy'); cars.seed = seed; cars.people = P.crossing; }
  const distance = w => {
    const q = w.line.at(w.line.L / 2, 0, {});
    return Math.hypot(q.x - x, q.y - y);
  };
  const route = P.walks.filter(w => w.line.L > 50).sort((a, b) => distance(a) - distance(b))[0];
  assert.equal(route.place, name);
  const last = new Map(), near = [], dt = .05, speed = (ghost ? 6 : 25) / 3.6;
  let s = 5, dir = 1, longest = 0, gap = 0, pairs = 0;
  for (let i = 0; i < 1500; i++) {
    s += speed * dir * dt;
    if (s > route.line.L - 5) { s = route.line.L - 5; dir = -1; }
    if (s < 5) { s = 5; dir = 1; }
    const me = route.line.at(s, 0, {});
    if (dir < 0) me.a += Math.PI;
    const z = T.surface(me.x, me.y, T.ground(me.x, me.y) + 1);
    const player = { ...me, z, look: me.a, v: speed, high: 0, walk: ghost, ghost };
    cars?.update(dt, player);
    P.update(dt, player, { hour: 13, day: 357, rain: 0, cars: cars?.cars });
    near.length = 0;
    for (const p of P.list) {
      if (p.still || p.moves) continue;
      const [u, , v] = p.draw[0], lead = p.with || p, was = last.get(p);
      // Track the whole walk. Somebody leaving view and walking back to
      // the same spot a minute later has not spent that minute standing.
      if (!was || lead.wait > 0 || lead.hold > 0 || lead.halt || Math.hypot(u - was.u, v - was.v) > .3)
        last.set(p, { u, v, i });
      else if (p.d < (mode === 'ghostTraffic' ? 70 : 45)) longest = Math.max(longest, (i - was.i) * dt);
      if (p.d >= 45) continue;
      // Stopping a collision must still allow the pair to pass, even
      // while one of them is standing to the side after dodging the rider.
      for (const q of near) {
        const [a, h, b] = q.draw[0];
        if (Math.abs(u - a) < .44 && Math.abs(p.draw[0][1] - h) < .8 && Math.hypot(u - a, v - b) < .44)
          assert.fail(`walkers ${p.n} and ${q.n} overlap at ${i * dt} seconds`);
      }
      near.push(p);
      if (p.with) {
        pairs++;
        gap = Math.max(gap, Math.hypot(u - lead.draw[0][0], v - lead.draw[0][2]));
      }
    }
  }
  if (cars) assert.ok(cars.cars.length > 0);
  P.clear();
  assert.ok(pairs > 0);
  if (process.env.SHOW) console.log({ name, seed, longest, gap });
  assert.ok(longest <= 5, `less than 30 cm in ${longest} seconds`);
  assert.ok(gap < 3, `companions ${gap} m apart`);
});
