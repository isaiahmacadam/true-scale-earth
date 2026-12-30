// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Being a gull (play/wings.js, play/lunch.js, cities/<city>/gull.json) in the real English Bay: it flies and lands by itself, takes
// lunches but never touches anybody, leaves people around East Hastings Street, children and elders alone, and the camera stays calm.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { around, man } from './world.js';
import { parse } from '../src/city/format.js';
import { Network } from '../src/life/network.js';
import { People } from '../src/life/people.js';
import { Gulls } from '../src/life/gulls.js';
import { Rider } from '../src/play/rider.js';
import { soar, perch, pose, free } from '../src/play/wings.js';
import { GREETS, Hangout, PARTS } from '../src/play/hangout.js';
import { Lunch } from '../src/play/lunch.js';
import { KINDS } from '../src/world/lunch.js';
import * as THREE from 'three';
import { KINDS as THINGS, propModels } from '../src/world/props.js';
import { edgeModels } from '../src/world/edges.js';
import { logModels } from '../src/world/logs.js';
import { PERCH } from '../src/life/gulls.js';
import { LOW } from '../src/play/rider.js';

const root = new URL('../', import.meta.url), json = (f) => JSON.parse(readFileSync(new URL(f, root))), CITIES = readdirSync(new URL('cities/', root)).filter((c) => existsSync(new URL(`cities/${c}/gull.json`, root)));
const { hypot, abs } = Math, wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), place = json('cities/vancouver/gull.json'), folk = json('cities/vancouver/people.json'), AT = { x: -1606, y: 112 };
const { T, city, sky, streets } = await around(AT, [], 300); city.near = () => [...city.tiles.values()]; city.version = 1;
const gull = (x, y, a = 0) => { const r = new Rider(city, T); r.sky = sky; r.spec = { bird: true }; perch(r, x, y, a); r.kin = true; soar(r, 1 / 60, { glance: [0, 0] }); return r; }, shape = () => ({ size: 1, open: 0, legs: 1, tread: 1, power: 0, beat: 0, bank: 0, pitch: 0, stride: 0, neck: .5, head: 0, act() {} });
const fly = (r, s, inp, each) => { for (let i = 0; i < s * 60; i++) { soar(r, 1 / 60, { go: 0, turn: 0, glance: [0, 0], ...inp }); each?.(); } };

test('every city writes its gull file so that the game can use it', () => {
  assert.ok(CITIES.includes('vancouver'));
  for (const c of CITIES) {
    const p = json(`cities/${c}/gull.json`), kinds = Object.keys(p.foods), said = new Set(); assert.ok(p.spots.length && p.spots.every((s) => s.name && s.at.length === 3), `${c}: a spot has a name and x, y and direction`); assert.ok(p.share > 0 && p.share <= 1);
    for (const k of kinds) { assert.ok(KINDS.includes(k), `${c}: no shape for "${k}" in world/lunch.js`); assert.ok(p.foods[k].name && p.foods[k].points > 0, k); } assert.ok(kinds.includes('fry'), `${c}: a dropped fry is always there`);
    for (const b of p.busy) assert.ok(b.name && b.at.length === 2 && b.reach > 0 && b.share > 0 && b.share <= 1 && b.food.every((k) => kinds.includes(k)), `${c}: ${b.name}`);
    for (const l of [...p.lines, ...p.guard, ...p.head, ...Object.values(p.foods).flatMap((f) => f.lines || [])]) { assert.ok(l.say && l.say.length <= 70, `${c}: "${l.say}" is longer than 70 characters`); assert.ok(!said.has(l.say), `${c}: "${l.say}" is there twice`); said.add(l.say); assert.ok(!/https?:|www\.|@|#/.test(l.say), l.say); }
    assert.ok(p.lines.length >= 5 && p.guard.length >= 3 && p.head.length >= 3, `${c}: enough lines not to repeat itself`);
  }
});

test('it takes off, stays level, and lands when you ask it to', () => {
  const r = gull(AT.x, AT.y, 3.1), f = r.fl, z = r.z; assert.ok(!f.up && f.ground); fly(r, 1.5, { hop: true }); assert.ok(f.up && r.z > z + 2, 'Space takes off');
  fly(r, 3, { go: 1 }); const h = r.z; assert.ok(r.v > 11 && r.v < 14, 'W beats the wings'); fly(r, 2, { go: 1 }); assert.ok(abs(r.z - h) < 1, 'and stays level');
  let max = 0, t = 0; while (f.up && t++ < 60) fly(r, 1, { go: -1 }, () => { max = Math.max(max, -f.vz); }); assert.ok(!f.up, 'S comes down'); assert.ok(max < 3.4, 'gently'); fly(r, 1.5, {}); assert.ok(!f.up && r.v < .1, 'and it stops there');
  assert.ok(f.wet !== null || abs(r.z - f.under) < .1);
});

test('left to itself it glides on, beats its wings now and then, and never comes down or flies into anything', () => {
  for (const a of [.8, 1.6, 2.4, 3.1, 4.8]) {
    const r = gull(AT.x, AT.y, a), f = r.fl, rounds = []; fly(r, 1.2, { hop: true });
    // The glide takes half a second of upward speed with it. Three seconds later it may already be climbing over a roof.
    const from = r.z + Math.max(0, f.vz) * .5; let lowest = r.z;
    fly(r, 3, {}, () => { lowest = Math.min(lowest, r.z); }); assert.equal(f.hold, from);
    let low = 99, was = 0, begun = 0, quick = 0, inside = 0;
    for (let i = 0; i < 60 * 40 && hypot(r.x - AT.x, r.y - AT.y) < 260; i++) { fly(r, 1 / 60, {}); lowest = Math.min(lowest, r.z); low = Math.min(low, r.z - f.under); quick = Math.max(quick, abs(f.vz)); if (sky.roofed(r.x, r.y) && sky.top(r.x, r.y) > r.z + 1) inside++; if (f.flap > 0 && !was) { rounds.push(f.t - begun); begun = f.t; } was = f.flap > 0; }
    assert.ok(f.up, 'it stays in the air'); assert.ok(low > 1.2, `${low.toFixed(1)} m above something, direction ${a}`); assert.ok(quick < 4.2, `up or down at ${quick.toFixed(1)} m/s`); assert.equal(inside, 0, 'through no building'); assert.ok(lowest > from - 4, 'and keeps its height'); assert.ok(new Set(rounds.slice(1).map((t) => t.toFixed(1))).size >= Math.min(2, rounds.length - 1), 'not in a fixed beat');
  }
  const r = gull(AT.x, AT.y, 3.1), f = r.fl; fly(r, 1.2, { hop: true }); let n = 0; while (r.z - f.under > .5 && n++ < 900) fly(r, 1 / 60, { go: -1 }); fly(r, 2, {}); assert.ok(!f.up, 'let go just above the ground, it still lands');
});

test('left to itself it clears the ridge of a pitched roof, which stands higher than the map of roofs says', () => {
  const roofs = new Set([...city.roofs.values()].flat().filter((f) => f.tri)); let n = 0;
  for (const f of roofs) {
    let x = 0, y = 0, top = -1e9; for (let i = 0; i < f.tri.length; i += 3) if (f.tri[i + 2] > top) [x, y, top] = f.tri.slice(i, i + 3); if (top < sky.top(x, y) + 1.5) continue;
    for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4, X = x - Math.cos(a) * 40, Y = y - Math.sin(a) * 40; if (sky.top(X, Y) > top - 3) continue; const r = gull(X, Y, a); Object.assign(r, { z: top + .5, v: 8.6 }); Object.assign(r.fl, { up: true, since: 5, wet: null }); let low = 99; for (let i = 0; i < 60 * 9; i++) { fly(r, 1 / 60, {}); const h = city.roof(r.x, r.y, 1e3); if (h > -1e9 && i > 150) low = Math.min(low, r.z - h); }      // it was put down beside other houses, the first metres don't count
      n++; assert.ok(low > 1.2, `${low.toFixed(1)} m above a roof, from direction ${k}`); }
  }
  assert.ok(n > 3, `${n} flights`);
});

test('it is slow enough to land on a lamp, and turns back at the edge of the map', () => {
  const r = gull(AT.x, AT.y, 3.1); fly(r, 1.2, { hop: true, go: 1 }); const lamp = { x: r.x + Math.cos(r.a) * 8, y: r.y + Math.sin(r.a) * 8, z: r.z - 1, lamp: true }; r.fl.spots = () => [lamp]; fly(r, 5, { go: -1 }); assert.equal(r.fl.perch, lamp); assert.ok(hypot(r.x - lamp.x, r.y - lamp.y) < .1 && abs(r.z - lamp.z) < .1);
  fly(r, .5, { go: 1 }); assert.ok(r.fl.up, 'W leaves it again'); r.fl.spots = null; const e = sky.e; r.x = e[0] + 90; r.a = Math.PI; r.z = 60; fly(r, 12, { go: 1 }); assert.ok(r.x > e[0] + 16 && abs(r.a) < 2, 'turned back'); r.x = NaN; free(r); assert.ok(Number.isFinite(r.x + r.y), 'and is never lost');
});

test('a lunch eaten on a street lamp counts twice', () => {
  const o = city.near().flatMap((t) => { const l = []; for (let i = 0; i < t.objs.length; i += 5) if (t.objs[i + 4] === 8) l.push([t.objs[i], t.objs[i + 1], t.objs[i + 2]]); return l; }).sort((a, b) => hypot(a[0] - AT.x, a[1] - AT.y) - hypot(b[0] - AT.x, b[1] - AT.y)); assert.ok(o.length, 'there are street lamps');
  const r = gull(AT.x, AT.y), calm = new Lunch({ place, rider: r, people: () => null }), at = calm.perches(Object.assign(r, { x: o[0][0], y: o[0][1] })).find((p) => p.lamp && p.z > o[0][2] + 8), a = Math.atan2(at.y - o[0][1], at.x - o[0][0]); Object.assign(r, { x: at.x + Math.cos(a) * 7, y: at.y + Math.sin(a) * 7, z: at.z + 1, a: wrap(a + Math.PI), v: 6 }); Object.assign(r.fl, { up: true, since: 2, spots: (r) => calm.perches(r) }); fly(r, 6, { go: -1 }); assert.ok(r.fl.perch?.lamp, 'S comes down on it'); assert.ok(abs(r.z - at.z) < .05);
  const got = []; for (const lamp of [true, false]) { const L = new Lunch({ place, rider: r, people: () => ({ place: folk, list: [], scenes: {} }), seed: 5 }); r.fl.perch = { ...r.fl.perch, lamp }; L.start(); L.carry = { kind: 'donut', points: 5 }; for (let i = 0; i < 180; i++) { soar(r, 1 / 60, { glance: [0, 0] }); L.update(1 / 60, {}); } got.push(L.score); } assert.deepEqual(got, [10, 5]);
});

// two minutes of somebody who goes for whatever is nearest, flies off with it and eats it
const net = new Network((() => { const b = gunzipSync(readFileSync(new URL('public/data/vancouver/network.bin', root))); return parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); })());
function lunch(seed, secs) {
  const P = new People({ net, city, terrain: T, skyline: sky, streets, place: folk, man, seed }); P.set('light'); P.max = 90; const F = new Gulls({ city, terrain: T, sky }), r = gull(AT.x, AT.y), g = shape(), log = [], L = new Lunch({ place, rider: r, people: () => P, flock: () => F, tell: (w, ...a) => log.push([w, ...a]), seed }); F.list.push(g);
  const me = { a: 0, look: 0, v: 0, walk: false, ghost: true }, dt = 1 / 30, out = { L, P, r, log, nearest: 9, wary: 0, served: new Set() }; let last = false;
  const step = (i) => { soar(r, dt, { go: 0, turn: 0, glance: [0, 0], ...i }); pose(r, g, dt); F.update(dt, r, { hour: 14 }); Object.assign(me, { x: r.x, y: r.y, z: r.z, a: r.a, v: r.v, look: r.a, high: r.z - T.ground(r.x, r.y) }); P.update(dt, me, { hour: 14, day: 200, rain: 0 }); L.update(dt, { month: 7, rain: 0 }); };
  for (let i = 0; i < 60; i++) step(); L.start(); step();
  for (let n = 0; n < secs * 30; n++) {
    const f = r.fl, i = {}, h = r.z - f.under, goal = P.list.filter((p) => p.meal).sort((a, b) => a.d * (a.guard > 0 ? 3 : 1) - b.d * (b.guard > 0 ? 3 : 1))[0];
    if (L.carry) { if (f.up) { i.go = L.took < 3 ? 1 : -1; i.hop = h < 5 && L.took < 3; } } else if (!f.up || f.tap) i.hop = !!f.tap || f.t % .4 < .2; else { i.go = 1; if (goal) i.turn = Math.max(-1, Math.min(1, wrap(Math.atan2(goal.y - r.y, goal.x - r.x) - r.a) * -2)); if (h < 4) i.glance = [0, 1]; last = i.fast = !!L.target && !f.dive && !last; }
    step(i); out.wary = Math.max(out.wary, L.wary); for (const p of P.list) { if (p.meal) out.served.add(p); if (f.up && p.d < 3 && r.z < p.z + 1.72 * p.height + .3 && r.z > p.z - .2) out.nearest = Math.min(out.nearest, hypot(p.x + p.ox - r.x, p.y + p.oy - r.y)); }
  }
  return out;
}

test('lunches can be taken, eaten and counted, and nobody is ever touched', () => {
  const { L, P, r, log, nearest, served, wary } = lunch(7, 150), n = (w) => log.filter((l) => l[0] === w).length; assert.ok(n('took') >= 3, `took ${n('took')}`); assert.ok(n('points') >= 2 && L.score > 0, 'eating gives the points'); assert.ok(wary > 0, 'people get to know you');
  assert.ok(nearest > .4, `${nearest.toFixed(2)} m from somebody's middle`); assert.ok(log.filter((l) => l[0] === 'took').every((l) => typeof l[2] === 'string' && l[2].length <= 70), 'and somebody has something to say'); for (const p of served) assert.ok(!p.child && !p.elder, 'children and elders keep their lunch');
  L.stop(); assert.ok(P.list.every((p) => !p.meal) && P.feast === 1 && !L.fuss.length, 'afterwards everything is as it was');
});

test('around East Hastings Street, and among people who live outside, a gull takes nothing', () => {
  const r = gull(AT.x, AT.y), L = new Lunch({ place, rider: r, people: () => ({ place: folk, list: [] }), seed: 5 }), who = (x, y, o = {}) => ({ role: 'walk', x, y, ...o }), b = folk.streets['East Hastings Street'].box;
  assert.ok(folk.streets['East Hastings Street'].quiet); for (let i = 0; i <= 10; i++) for (let j = 0; j <= 10; j++) assert.ok(!L.grown(who(b[0] + .5 + (b[2] - b[0] - 1) * i / 10, b[1] + .5 + (b[3] - b[1] - 1) * j / 10)));
  assert.ok(L.grown(who(AT.x, AT.y))); for (const o of [{ child: true }, { elder: true }, { role: 'rest' }, { role: 'outreach' }]) assert.ok(!L.grown(who(AT.x, AT.y, o)), JSON.stringify(o)); for (const s of place.busy) assert.ok(s.at[0] + s.reach < b[0] || s.at[0] - s.reach > b[2] || s.at[1] - s.reach > b[3] || s.at[1] + s.reach < b[1], s.name);
});

test('two people who stand close together are flown over, never between', () => {
  for (const [gap, height, z] of [[.5, 1, 1.2], [.7, 1, 1.5], [.6, .65, 1.1], [.9, .8, .9]]) {
    const r = gull(AT.x, AT.y, 3.1); fly(r, 1.5, { hop: true }); const c = Math.cos(r.a), s = Math.sin(r.a), P = [-1, 1].map((k) => ({ x: r.x + c * 9 - s * k * gap / 2, y: r.y + s * 9 + c * k * gap / 2, z: r.z - z, ox: 0, oy: 0, height })); r.fl.bodies = P; r.fl.vz = 0; let near = 9, far = 0;
    fly(r, 2, { go: 1 }, () => { for (const p of P) { if (r.z < p.z + 1.72 * height + .3) near = Math.min(near, hypot(r.x - p.x, r.y - p.y)); far = Math.max(far, (r.x - P[0].x) * c + (r.y - P[0].y) * s); } }); assert.ok(near > .45, `${near.toFixed(2)} m`); assert.ok(far > 3, 'and it gets past them');
  }
});

test('a gull stops at what one sees of a building, all the way up, and may stand on top of it', () => {
  // the towers above a base are walls too: until December 2026 only the base was
  let flights = 0, inside = 0, tops = 0, down = 0, off = 0;
  for (let i = 0; i < 520; i++) {
    const a = i * 2.39996, q = 250 * Math.sqrt(i / 520), x = AT.x + 230 + Math.cos(a) * q, y = AT.y + Math.sin(a) * q, h = city.roof(x, y, 1e4), g = T.ground(x, y); if (!(h > g + 5)) continue; const r = gull(x - Math.cos(a) * 45, y - Math.sin(a) * 45, a);
    if (city.roof(r.x, r.y, 1e4) > T.ground(r.x, r.y) + 2) continue; flights++; r.z = Math.max(r.z + 2, g + (h - g) * (.35 + .5 * ((i * .618) % 1))); Object.assign(r.fl, { up: true, since: 2, wet: null }); r.v = 11; fly(r, 6, { go: 1 }); if (city.roof(r.x, r.y, 1e4) > r.z + 1.2 && sky.roofed(r.x, r.y) && city.roof(r.x, r.y, r.z) < T.ground(r.x, r.y) + 1) inside++;
    const s = gull(x, y, a); s.z = h + 4; Object.assign(s.fl, { up: true, since: 2, wet: null }); s.v = 5; for (let k = 0; k < 600 && s.fl.up; k++) fly(s, 1 / 60, { go: -1 }); tops++; if (!s.fl.up) down++; const z = s.z; fly(s, .8, { hop: true }); if (s.fl.up && s.z > z) off++;
  }
  assert.ok(flights > 50 && tops > 50, `${flights} flights, ${tops} roofs`); assert.ok(inside <= flights * .03, `${inside} of ${flights} flights ended in a building`); assert.ok(down >= tops * .95, `S comes down on ${down} of ${tops} roofs`); assert.equal(off, tops, 'and Space leaves it again');
});

test('it swims: it floats, its feet go round below the water, and it takes off from there', () => {
  const r = gull(AT.x - 120, AT.y, 3.1), g = shape(); assert.ok(r.fl.wet !== null, 'on the water'); const from = r.x; fly(r, 4, { go: 1 }, () => pose(r, g, 1 / 60)); assert.ok(r.fl.wet !== null && !r.fl.up, 'it stays there'); assert.ok(from - r.x > .8, 'W swims'); assert.equal(g.state, 'swim');
  const a = g.stride; fly(r, .4, { go: 1 }, () => pose(r, g, 1 / 60)); assert.notEqual(g.stride, a, 'its feet paddle'); fly(r, 1.2, { hop: true }); assert.ok(r.fl.up, 'Space takes off');
});

test('the gull that waits stays on its stretch of sand, never slides, and is easy to catch', () => {
  const [hx, hy, a] = place.spots[0].at, flock = new Gulls({ terrain: T, city, sky, seed: 3 }), floor = (x, y) => flock.floor(x, y), z = floor(hx, hy); assert.ok(z !== null && z > sky.sea + .4, 'its home is dry'); for (const w of city.wallsNear(hx, hy)) assert.ok(w.kind !== 2 || w.top < z + .1 || hypot((w.ax + w.bx) / 2 - hx, (w.ay + w.by) / 2 - hy) > 7, `no log near its home: ${[w.ax, w.ay, w.bx, w.by, w.top, w.kind]}`); assert.equal(place.spots.length, 1, 'there is one of him');
  const make = () => { const g = { ...shape(), x: hx, y: hy, z, a, v: 0, vz: 0, state: 'stand' }; return [g, new Hangout({ floor, tip: (g) => ({ x: g.x + Math.cos(g.a) * .3, y: g.y + Math.sin(g.a) * .3 }) })]; }, home = { x: hx, y: hy };
  { const [g, h] = make(), me = { x: hx + 40, y: hy }, acts = new Set(); let far = 0, way = 0; for (let i = 0; i < 60 * 300; i++) { const { x, y } = g; h.step(g, 1 / 60, me, home, place.reach, false); const d = hypot(g.x - x, g.y - y); way += d; assert.ok(d < 2.8 / 60, 'no jumps'); far = Math.max(far, hypot(g.x - hx, g.y - hy)); acts.add(h.act); } assert.ok(far < place.reach + 5, `${far.toFixed(1)} m from home`); assert.ok(way > 15, 'it moves about'); assert.ok(['stroll', 'dash', 'play', 'look'].every((k) => acts.has(k)), [...acts].join()); }
  for (const v of [1.4, 4]) { const [g, h] = make(), me = { x: hx + 12, y: hy + 3 }; let t = 0; for (; t < 40; t += 1 / 60) { const dx = g.x - me.x, dy = g.y - me.y, d = hypot(dx, dy); if (d < 1.2) break; me.x += dx / d * v / 60; me.y += dy / d * v / 60; h.step(g, 1 / 60, me, home, place.reach, false); } assert.ok(t < 20, `caught after ${t.toFixed(0)} s at ${v} m/s`); }
});

// A player saw it hover beside a roof: the outer wall of a house goes on above the roof as a sheet that is only seen from outside
test('at the edge of a roof its feet are on the roof, never on the bare top of the wall', () => {
  const walls = new Set([...city.walls.values()].flat()), high = [...walls].filter((s) => (s.kind === 0 || s.kind === 4) && s.top > T.ground(s.ax, s.ay) + 5 && hypot(s.bx - s.ax, s.by - s.ay) > 2 && hypot(s.ax - AT.x, s.ay - AT.y) < 420); let sat = 0;
  for (let i = 0; i < 240; i++) {
    const s = high[Math.floor(i * .618034 % 1 * high.length)], x = (s.ax + s.bx) / 2, y = (s.ay + s.by) / 2, a = Math.atan2(s.by - s.ay, s.bx - s.ax) + (i % 2 ? 1 : -1) * Math.PI / 2, r = gull(AT.x, AT.y); Object.assign(r, { x: x - Math.cos(a) * 3.5, y: y - Math.sin(a) * 3.5, z: s.top + 1.2, a, v: 4 }); Object.assign(r.fl, { up: true, since: 2, vz: 0, ground: false }); if (city.roof(r.x, r.y, 1e4) > r.z) continue;
    for (let k = 0; k < 60 * 4 && r.fl.up; k++) fly(r, 1 / 60, { go: -1 }); fly(r, .5, {}); if (!r.fl.perch) continue; sat++; for (const e of [-.04, .04]) { const X = r.x - Math.sin(r.a) * e, Y = r.y + Math.cos(r.a) * e, on = Math.max(city.roof(X, Y, r.z + .1), T.surface(X, Y, r.z + .1)); assert.ok(abs(r.z - on) < .03 || [...walls].some((w) => w.kind === 2 && abs(w.top - r.z) < .02), `${(r.z - on).toFixed(2)} m of air below a foot at ${X.toFixed(1)}, ${Y.toFixed(1)}`); }
  }
  assert.ok(sat > 40, `it sat down on an edge only ${sat} times`);
});

test('it sits on top of the logs on the beach, not in them', () => {
  const logs = []; for (const t of city.tiles.values()) for (let i = 0, o = t.objs; i < o.length; i += 5) if (THINGS[o[i + 4]][0].startsWith('log') && hypot(o[i] - AT.x, o[i + 1] - AT.y) < 260) logs.push([...o.slice(i, i + 5)]); let sat = 0;
  for (const [x, y, z, a, k] of logs.slice(0, 40)) { const r = gull(AT.x, AT.y); Object.assign(r, { x: x - Math.cos(a) * 3, y: y - Math.sin(a) * 3, z: z + 1.8, a, v: 4 }); Object.assign(r.fl, { up: true, since: 2, vz: 0, ground: false }); for (let i = 0; i < 60 * 4 && r.fl.up; i++) fly(r, 1 / 60, { go: -1 }); fly(r, .5, {}); if (hypot(r.x - x, r.y - y) > 1) continue; sat++; assert.ok(abs(r.z - z - PERCH[k]) < .01, `${THINGS[k][0]}: ${(r.z - z).toFixed(2)} m up`); }
  assert.ok(logs.length > 20 && sat > 20, `on ${sat} of ${logs.length} logs`);
});

test('what it stands on along the streets and on the sand is as high as it is drawn', () => {
  const shape = { ...propModels(), ...edgeModels(), ...logModels() }, ray = new THREE.Raycaster(), down = new THREE.Vector3(0, -1, 0), from = new THREE.Vector3();
  for (const k of new Set([...Object.keys(PERCH), 0, 2, 6, 28, 29])) {
    const name = THINGS[k][0], m = new THREE.Mesh(shape[name], new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })), l = Math.max(0, (LOW[k]?.[1] || 0) - .15), tops = [];
    for (let i = -4; i <= 4; i++) { let top = -1; for (const x of [-.06, 0, .06]) { ray.set(from.set(x, 9, i / 4 * l), down); top = Math.max(top, ray.intersectObject(m)[0]?.point.y ?? -1); } if (top > 0) tops.push(top); }
    tops.sort((a, b) => a - b); const drawn = tops[tops.length >> 1]; for (const h of [PERCH[k], LOW[k]?.[2]]) if (h) assert.ok(abs(h - drawn) < .03, `${name}: it stands at ${h} m, the top is drawn at ${drawn.toFixed(2)} m`);
  }
});

test('whoever walks up to it is greeted: it stays there, turns round with steps, patters with the fry in its bill, settles, and is never the same twice', () => {
  const [hx, hy, a] = place.spots[0].at, home = { x: hx, y: hy }, rounds = [];
  for (const seed of [5, 77, 901]) for (const [from, v] of [[a + Math.PI, 1.4], [a + 1.5, 4], [a, 3]]) {
    const g = { ...shape(), x: hx, y: hy, z: 3, a, v: 0, vz: 0, peck: 0, state: 'stand' }, h = new Hangout({ floor: () => 3, seed, tip: (g) => ({ x: g.x + Math.cos(g.a) * .3, y: g.y + Math.sin(g.a) * .3 }) }), wrap = (b) => Math.atan2(Math.sin(b), Math.cos(b)), me = { x: hx + Math.cos(from) * 14, y: hy + Math.sin(from) * 14 }; h.fry = { x: hx, y: hy, z: 3 };
    let at = null, moved = 0, turned = 0, idle = 0, spells = [], left = 0, late = 0, faced = 0; for (let i = 0; i < 60 * 60; i++) {
      const dx = g.x - me.x, dy = g.y - me.y, d = hypot(dx, dy); if (d > 2) { me.x += dx / d * v / 60; me.y += dy / d * v / 60; } const was = { ...g }; h.step(g, 1 / 60, me, home, place.reach, d < 2.5); const w = abs(wrap(g.a - was.a)); assert.ok(w < 2 / 60 + 1e-9 || g.v > .02, 'no sudden turn');
      if (h.act !== 'greet' || g.v > .02) continue; at ??= { x: g.x, y: g.y, i }; moved = Math.max(moved, hypot(g.x - at.x, g.y - at.y)); turned += w; if (w > .004 && g.patter < .1) idle++; if (g.patter > .02) assert.notEqual(g.stride, undefined); if (g.patter > .9) left++; else if (left && g.patter < .1) { spells.push(left / 60); left = 0; } if (i > at.i + 60 * 30 && g.patter > .5) late++; if (i > at.i + 60 * 4) faced = Math.max(faced, abs(wrap(Math.atan2(me.y - g.y, me.x - g.x) - g.a)));
    }
    assert.ok(at && moved < .15, `stays where it is: ${moved.toFixed(2)} m`); assert.equal(idle, 0, 'turns only while its feet move'); assert.ok(faced < .6, `looks at you: ${faced.toFixed(2)}`); assert.equal(h.act === 'play' || !h.fry, true, 'the fry is back in its bill'); assert.ok(spells.length >= 2, `${spells.length} rounds`); assert.ok(late < 60 * 9, `settles: ${(late / 60).toFixed(0)} s of the last half minute`); rounds.push(spells.map((s) => s.toFixed(2)).join());
    me.x = g.x + PARTS + 9; me.y = g.y; for (let i = 0; i < 60; i++) h.step(g, 1 / 60, me, home, place.reach, false); assert.equal(h.hello, null, 'the next visit is a new one'); assert.ok(g.patter < .01); assert.ok(GREETS < PARTS);
  }
  assert.equal(new Set(rounds).size, rounds.length, 'no two alike');
});

test('whoever loses a croissant says what it cost, the first time', () => {
  for (const seed of [1, 2, 3, 44, 555]) { const l = new Lunch({ place, rider: gull(AT.x, AT.y), people: () => null, seed }), { lines } = place.foods.croissant; assert.equal(l.line(lines), 'I paid $9 for that croissant.'); const next = new Set(Array.from({ length: 4 }, () => l.line(lines))); assert.equal(next.size, 4, 'then the others'); assert.ok(!next.has('I paid $9 for that croissant.')); }
});
