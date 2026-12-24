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
import { Lunch } from '../src/play/lunch.js';
import { KINDS } from '../src/world/lunch.js';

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
    const r = gull(AT.x, AT.y, a), f = r.fl, rounds = []; fly(r, 1.2, { hop: true }); fly(r, 3, {}); let low = 99, was = 0, begun = 0, quick = 0, inside = 0; const from = r.z;
    for (let i = 0; i < 60 * 40 && hypot(r.x - AT.x, r.y - AT.y) < 260; i++) { fly(r, 1 / 60, {}); low = Math.min(low, r.z - f.under); quick = Math.max(quick, abs(f.vz)); if (sky.roofed(r.x, r.y) && sky.top(r.x, r.y) > r.z + 1) inside++; if (f.flap > 0 && !was) { rounds.push(f.t - begun); begun = f.t; } was = f.flap > 0; }
    assert.ok(f.up, 'it stays in the air'); assert.ok(low > 1.2, `${low.toFixed(1)} m above something, direction ${a}`); assert.ok(quick < 4.2, `up or down at ${quick.toFixed(1)} m/s`); assert.equal(inside, 0, 'through no building'); assert.ok(r.z > from - 4, 'and keeps its height'); assert.ok(new Set(rounds.slice(1).map((t) => t.toFixed(1))).size >= Math.min(2, rounds.length - 1), 'not in a fixed beat');
  }
  const r = gull(AT.x, AT.y, 3.1), f = r.fl; fly(r, 1.2, { hop: true }); let n = 0; while (r.z - f.under > .5 && n++ < 900) fly(r, 1 / 60, { go: -1 }); fly(r, 2, {}); assert.ok(!f.up, 'let go just above the ground, it still lands');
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
  const me = { a: 0, look: 0, v: 0, walk: false, ghost: true }, dt = 1 / 30, out = { L, P, r, log, nearest: 9, served: new Set() }; let last = false;
  const step = (i) => { soar(r, dt, { go: 0, turn: 0, glance: [0, 0], ...i }); pose(r, g, dt); F.update(dt, r, { hour: 14 }); Object.assign(me, { x: r.x, y: r.y, z: r.z, a: r.a, v: r.v, look: r.a, high: r.z - T.ground(r.x, r.y) }); P.update(dt, me, { hour: 14, day: 200, rain: 0 }); L.update(dt, { month: 7, rain: 0 }); };
  for (let i = 0; i < 60; i++) step(); L.start(); step();
  for (let n = 0; n < secs * 30; n++) {
    const f = r.fl, i = {}, h = r.z - f.under, goal = P.list.filter((p) => p.meal).sort((a, b) => a.d * (a.guard > 0 ? 3 : 1) - b.d * (b.guard > 0 ? 3 : 1))[0];
    if (L.carry) { if (f.up) { i.go = L.took < 3 ? 1 : -1; i.hop = h < 5 && L.took < 3; } } else if (!f.up) i.hop = f.t % .4 < .2; else { i.go = 1; if (goal) i.turn = Math.max(-1, Math.min(1, wrap(Math.atan2(goal.y - r.y, goal.x - r.x) - r.a) * -2)); if (h < 4) i.glance = [0, 1]; last = i.fast = !!L.target && !f.dive && !last; }
    step(i); for (const p of P.list) { if (p.meal) out.served.add(p); if (f.up && p.d < 3 && r.z < p.z + 1.72 * p.height + .3 && r.z > p.z - .2) out.nearest = Math.min(out.nearest, hypot(p.x + p.ox - r.x, p.y + p.oy - r.y)); }
  }
  return out;
}

test('lunches can be taken, eaten and counted, and nobody is ever touched', () => {
  const { L, P, r, log, nearest, served } = lunch(7, 150), n = (w) => log.filter((l) => l[0] === w).length; assert.ok(n('took') >= 3, `took ${n('took')}`); assert.ok(n('points') >= 2 && L.score > 0, 'eating gives the points'); assert.ok(L.wary > 0, 'people get to know you');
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
