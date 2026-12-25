// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Has picnics on the real lawns: only on warm, sunny days, on level grass, more on weekends, and what happens when a gull takes something.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { around, man } from './world.js';
import { gunzipSync } from 'node:zlib';
import { parse } from '../src/city/format.js';
import { Network } from '../src/life/network.js';
import { People } from '../src/life/people.js';
import { Footwork } from '../src/life/footwork.js';
import { CLIPS } from '../src/life/gait.js';
import { dateOf } from '../src/life/calendar.js';
import { Lunch } from '../src/play/lunch.js';
import '../src/life/picnic.js';

const json = (p) => JSON.parse(readFileSync(new URL(`../${p}`, import.meta.url))), place = json('cities/vancouver/people.json'), foods = json('cities/vancouver/gull.json').foods, sites = place.scenes.filter((s) => s.what === 'picnic'), { hypot, max, min, abs, cos, sin, PI } = Math;
const net = new Network(parse(((b) => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength))(gunzipSync(readFileSync(new URL('../public/data/vancouver/network.bin', import.meta.url)))))), YEAR = new Date().getFullYear();
const day = (weekend) => { for (let d = 200; ; d++) if ([0, 6].includes(dateOf(YEAR, d).weekday) === weekend) return d; }, WEEK = day(false), SUNDAY = day(true), worlds = new Map(), world = async (s) => { if (!worlds.has(s)) worlds.set(s, await around({ x: s.at[0], y: s.at[1] }, [], 150)); return worlds.get(s); };
async function start(site, { d = SUNDAY, hour = 15, rain = 0, sky = 'clear', most = 160, seed = 5, from = 16 } = {}) {
  const { T, city, streets, sky: skyline } = await world(site); for (const w of net.walks) w.done = w.ok = false; const P = new People({ net, city, terrain: T, skyline, streets, place: { ...place, scenes: [site] }, man, seed }); P.feet = new Footwork(P); P.set('light'); P.max = most; P.sky = sky;
  const me = { x: site.at[0] + from, y: site.at[1], z: T.ground(site.at[0] + from, site.at[1]), a: 3, look: 3, v: 0, walk: true, high: 0 }, now = { hour, day: d, rain }; for (let i = 0; i < 90; i++) P.update(1 / 30, me, now); return { P, me, now, T, city, scene: P.scenes.on.find((s) => s.site.what === site.what) };
}
const step = (g, secs, each = () => {}) => { for (let i = 0; i < secs * 30; i++) { g.P.update(1 / 30, g.me, g.now); each(i / 30); } };

test('every picnic place has blankets on level grass, clear of trees and paths, and more of them on weekends', async () => {
  assert.ok(sites.length); for (const s of sites) {
    const few = await start(s, { d: WEEK }), many = await start(s); assert.ok(few.scene && many.scene, `${s.name}: no picnic`); const n = [few, many].map((g) => g.scene.parties.length); assert.ok(n[0] >= 1 && n[1] > n[0], `${s.name}: ${n} blankets on a weekday and on a Sunday`);
    for (const q of many.scene.parties) { const { T, city } = many; for (const f of [-1.3, -.7, 0, .7, 1.3]) for (const e of [-1.1, -.5, 0, .5, 1.1]) { const [x, y] = q.at(f, e), z = q.level(f, e) - T.surface(x, y, T.ground(x, y) + 1) - city.sward(x, y); assert.ok(city.lawn(x, y), `${s.name}: no grass at ${x.toFixed(1)}, ${y.toFixed(1)}`); assert.ok(z > -.002 && z < .07, `${s.name}: the blanket is ${(z * 100).toFixed(0)} cm above the grass`); } }
  }
});

test('nobody has a picnic in the rain, under clouds, in winter or at night', async () => {
  const s = sites[0]; for (const [why, o] of Object.entries({ rain: { rain: 1, sky: 'rain' }, clouds: { sky: 'cloudy' }, winter: { d: 20 }, night: { hour: 23 }, morning: { hour: 8 } })) assert.ok(!(await start(s, o)).scene, why);
});

test('they talk, laugh, eat and drink, and stay where they sit', async () => {
  const g = await start(sites[0]), seen = new Set(); let far = 0; step(g, 150, () => { for (const q of g.scene.parties) for (const p of q.folk) { seen.add(p.clip); assert.ok(CLIPS[p.clip], p.clip); far = max(far, hypot(p.x - p.home.x, p.y - p.home.y)); } }); for (const c of ['picnicTalk', 'picnicLaugh', 'picnicEat', 'picnicSip']) assert.ok(seen.has(c), `never ${c}`); assert.ok(far < .01, `${far} m from the seat`);
});

test('a gull may take food off the blanket: somebody runs a few steps, nobody comes near it, and all sit down again', async () => {
  const g = await start(sites[0]), q = g.scene.parties[0], calm = g.scene.parties.find((o) => o.family); assert.ok(q.meals.length > 3 && q.meals.every((m) => foods[m.kind])); if (calm) assert.equal(calm.meals.length, 0, 'families are left alone'); let near = 9, far = 0, ran = 0; const n = q.meals.length, m = q.meals[0]; Object.assign(g.me, { ghost: true, loud: false, high: .4, x: m.x, y: m.y, a: q.a + 2.7 });
  g.P.update(1 / 30, g.me, g.now); assert.ok(q.taken(m, { x: m.x, y: m.y, a: g.me.a })); assert.ok(!q.taken(m, g.me), 'taken only once'); assert.equal(q.meals.length, n - 1); const seen = new Set();
  step(g, 26, (t) => { const d = min(60, t * 6); g.me.x = m.x + cos(g.me.a) * d; g.me.y = m.y + sin(g.me.a) * d; g.me.high = .4 + d * .3; const p = q.chase?.p; for (const o of q.folk) seen.add(o.clip); if (p) { ran++; far = max(far, hypot(p.x - p.home.x, p.y - p.home.y)); if (g.me.high < 2) near = min(near, hypot(p.x - g.me.x, p.y - g.me.y)); } });
  assert.ok(ran > 60 && far > 1.2 && far < 6, `ran ${far.toFixed(1)} m`); assert.ok(near > .5, `${near.toFixed(2)} m from the gull`); for (const c of ['picnicShoo', 'picnicLaugh', 'chase']) assert.ok(seen.has(c), `never ${c}`); assert.equal(q.chase, null); for (const p of q.folk) assert.ok(hypot(p.x - p.home.x, p.y - p.home.y) < .1 && abs(p.z - p.home.z) < .02);
  // a gull that sits on the grass right in the way is never run into
  Object.assign(g.me, { high: 0 }); q.taken(q.meals[0], { ...g.me, x: m.x, y: m.y }); near = 9; step(g, 20, () => { const p = q.chase?.p; if (p && q.chase.state === 'run') { g.me.x = q.chase.way[1][0]; g.me.y = q.chase.way[1][1]; near = min(near, hypot(p.x - g.me.x, p.y - g.me.y)); } }); assert.ok(near > .5, `${near.toFixed(2)} m from the gull on the grass`);
});

test('a phone has fewer blankets, and leaving takes everything away', async () => {
  const g = await start(sites[0], { most: 40 }), all = await start(sites[0]); assert.ok(g.scene.cast.length <= 14, `${g.scene.cast.length} people on a phone`); assert.ok(all.scene.cast.length > g.scene.cast.length); all.me.x += 900; step(all, 3); assert.equal(all.P.scenes.on.length, 0); assert.equal(all.scene.walls.length, 0);
});

test('playing as a gull: a low pass over the blanket gets food, and so does pecking at it on foot', async () => {
  const g = await start(sites[0]), q = g.scene.parties[0], m = q.meals[0], told = [], from = q.a + PI, r = { x: m.x - cos(from) * 9, y: m.y - sin(from) * 9, z: m.z + .25, a: from, v: 9, fl: { bird: true, up: true, since: 3, flee: 0 } }, L = new Lunch({ place: json('cities/vancouver/gull.json'), rider: r, people: () => g.P, tell: (...a) => told.push(a), seed: 5 }); L.start(); Object.assign(g.me, { ghost: true, loud: false, high: .5 });
  for (let i = 0; i < 90 && !L.carry; i++) { r.x += cos(r.a) * 9 / 30; r.y += sin(r.a) * 9 / 30; g.me.x = r.x; g.me.y = r.y; L.update(1 / 30, {}); g.P.update(1 / 30, g.me, g.now); }
  assert.ok(L.carry, 'took nothing'); assert.equal(q.meals.length, 4); assert.ok(q.guard > 20); assert.ok(told.some(([w]) => w === 'took')); assert.ok(q.chase, 'nobody minds');
  // on foot it pecks at what is left, once nobody minds any more
  L.carry = null; q.guard = 0; const n = q.meals[0]; Object.assign(r, { x: n.x - cos(from) * .3, y: n.y - sin(from) * .3, z: n.z, v: 0 }); r.fl.up = false; for (let i = 0; i < 30 && !L.carry; i++) L.update(1 / 30, {}); assert.ok(L.carry, 'pecked at nothing'); assert.equal(q.meals.length, 3);
});
