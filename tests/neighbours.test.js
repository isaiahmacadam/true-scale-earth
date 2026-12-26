// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The people who spend their day beside their things on East Hastings: they sit and stand next to what lies there and never in it, leave
// room on the sidewalk, are left alone, and only live where the city keeps quiet.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { around, man } from './world.js';
import { gunzipSync } from 'node:zlib';
import { parse } from '../src/city/format.js';
import { Network } from '../src/life/network.js';
import { People } from '../src/life/people.js';
import { Neighbours } from '../src/life/neighbours.js';
import { Footwork } from '../src/life/footwork.js';
import { BONES, CLIPS, bones } from '../src/life/gait.js';
import { seated } from '../src/life/manners.js';
import { belongings } from '../src/world/worn.js';
import { LEFT } from '../src/world/left.js';

const json = (p) => JSON.parse(readFileSync(new URL(`../${p}`, import.meta.url))), read = (name) => { const b = gunzipSync(readFileSync(new URL(`../public/data/vancouver/${name}.bin`, import.meta.url))); return parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); };
const place = json('cities/vancouver/people.json'), net = new Network(read('network')), at = [1330, -355], { T, city, streets } = await around({ x: at[0], y: at[1] }, [], 220), { hypot, cos, sin, min, abs } = Math;
for (const part of ['abbott', 'columbia', 'main']) json(`cities/vancouver/models/hastings-street-${part}.json`).buildings.forEach((b, i) => { if (b.walk) LEFT.set(`${i} ${b.o[0]}`, belongings(b, i)); });
const things = [...LEFT.values()].flat(), now = { hour: 14, day: 290, rain: 0 }, you = (o) => ({ x: at[0], y: at[1], z: T.ground(...at), a: 0, look: 0, v: 0, walk: true, high: 0, ...o });
// The city is shared. Remove the previous crowd's seat walls before surveying it again.
let previous;
const make = (max = 120, o = now, seed = 7, secs = 12) => {
  previous?.clear();
  for (const w of net.walks) w.done = w.ok = false;
  const P = previous = new People({ net, city, terrain: T, streets, place, man, seed }); P.max = max; P.set('heavy'); P.feet = new Footwork(P); P.scenes.neighbours = new Neighbours(P);
  for (let i = 0; i < secs * 30; i++) P.update(1 / 30, you(), o);
  return P;
};
const cast = (P) => P.scenes.neighbours.groups.flatMap((g) => g.cast.map((p) => [p, g]));

test('a gathering leaves room for crates on the adjoining wall', () => {
  const P = make(120, now, 7, 1), N = P.scenes.neighbours;
  const bags = { x: 0, y: 0, a: 0, d: .62, walk: 3.8, half: .6, what: 'bags' };
  const crates = { x: .74, y: .4, a: Math.PI / 2, half: .6, what: 'crates' };
  P.free = () => true;
  // The narrow sidewalk allows a single person sorting the bags.
  const gather = () => N.gather(bags, [bags], { w: P.near.find(w => w.ok), s: 0 });
  assert.ok(gather());
  P.list.pop();
  LEFT.set('corner', [crates]);
  try { assert.ok(!gather()); } finally { LEFT.delete('corner'); }
});

test('people are beside the things along the walls, not in them, and leave 1.8 m of sidewalk free', () => {
  let n = 0; const kinds = new Set(); for (const seed of [7, 21, 99]) {
    const P = make(120, now, seed); n += cast(P).length; for (const [p, g] of cast(P)) {
      kinds.add(g.kind); const o = things.reduce((m, q) => hypot(q.x - p.x, q.y - p.y) < hypot(m.x - p.x, m.y - p.y) ? q : m); assert.ok(hypot(o.x - p.x, o.y - p.y) < 2.6, 'far from any belongings'); assert.ok(p.w.area.quiet && p.spared); assert.ok(P.free(p.x, p.y, p.z, .15), 'in a wall'); assert.ok(abs(p.z - T.surface(p.x, p.y, p.z + 1)) < .1, 'not on the ground');
      for (const q of things) { if (q.what === 'seat') continue; const x = p.x - q.x, y = p.y - q.y, u = abs(y * cos(q.a) - x * sin(q.a)), d = abs(x * cos(q.a) + y * sin(q.a)); assert.ok(u > min(q.half, 1.05) - .02 || d > .42, `${p.still} in ${q.what}: ${u.toFixed(2)} along, ${d.toFixed(2)} away`); }
      const out = (p.x - o.x) * cos(o.a) + (p.y - o.y) * sin(o.a) + o.d; assert.ok(o.walk - out - .25 > 1.79, `${(o.walk - out - .25).toFixed(2)} m free`);
    }
    assert.ok(P.scenes.neighbours.groups.filter((g) => g.dog).length < 2);
  }
  assert.ok(n / 3 > 14, `only ${n / 3} people`); assert.ok(kinds.size > 3, [...kinds].join());
});

test('they stay where they sit, nobody touches them, and they go on talking', () => {
  const P = make(), sits = cast(P).filter(([p]) => p.sits).map(([p]) => [p, p.x, p.y]), heard = new Set(); assert.ok(sits.length > 4); const line = P.near.filter((w) => w.ok && w.area.quiet && w.kind !== 1 && w.line.L > 40), q = {};
  for (const w of line.slice(0, 3)) for (let s = 0; s < w.line.L; s += 7 / 30) { w.line.at(s, 0, q); P.update(1 / 30, you({ x: q.x, y: q.y, z: T.ground(q.x, q.y), a: q.a, look: q.a, v: 7, walk: false }), now); for (const [p, x, y] of sits) if (!p.gone) { assert.ok(p.x === x && p.y === y && !p.ox && !p.oy); assert.ok(seated(p)); } for (const [p] of cast(P)) { heard.add(p.clip); assert.ok(!p.jolt, 'bumped'); } }
  for (const c of ['floorTalk', 'talk', 'listen']) assert.ok(heard.has(c), `nobody did ${c}`);
});

test('fewer at night, in the rain and on a phone, nobody without belongings nearby, and gone when you are', () => {
  const mean = (...a) => [3, 14, 40].reduce((s, seed) => s + cast(make(a[0], a[1], seed, 5)).length, 0) / 3, day = mean(120, now); assert.ok(mean(120, { ...now, hour: 2 }) < day * .75); assert.ok(mean(120, { ...now, rain: 1 }) < day * .85); assert.ok(mean(30, now) <= 30 * .45 + 4);
  const P = make(), all = cast(P).map(([p]) => p); for (let i = 0; i < 60; i++) P.update(1 / 30, you({ x: at[0] - 170 }), now); for (const p of all) if (hypot(p.x - at[0] + 170, p.y - at[1]) > 165) assert.ok(!P.list.includes(p));
  for (const g of P.scenes.neighbours.groups) assert.ok(g.x > 1150, 'outside the quiet street');
});

test('the cart rolls ahead of the hands, on the ground', () => {
  const P = make(120, now, 7, 40), N = P.scenes.neighbours; for (let i = 0; i < 30 * 200 && !N.cart; i++) P.update(1 / 30, you(), now); assert.ok(N.cart, 'nobody with a cart');
  for (let i = 0; i < 30 * 20 && N.cart && !N.cart.with.gone; i++) { P.update(1 / 30, you(), now); const c = N.cart; if (!c) break; const p = c.with; assert.ok(/Push/.test(p.clip), p.clip); if (i < 5) continue; const d = hypot(c.x - p.x - p.ox, c.y - p.y - p.oy); assert.ok(d > .7 && d < 1.1, `${d.toFixed(2)} m ahead`); assert.ok(abs(c.z - T.surface(c.x, c.y, c.z + .5)) < .16, `${(c.z - T.surface(c.x, c.y, c.z + .5)).toFixed(2)} m above the ground`); }
});

test('whoever sits by a wall has both feet on the ground', () => {
  for (const c of ['floor', 'floorTalk']) for (let t = 0; t < 1; t += .1) { const b = bones(CLIPS[c].pose(t)); for (const f of ['footR', 'footL']) assert.ok(abs(b[BONES.indexOf(f)].p[1] - .085) < .02, `${c} ${f} ${b[BONES.indexOf(f)].p[1].toFixed(3)}`); }
});
