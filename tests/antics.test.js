// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The gull has a mind of its own (antics/mind.js): it comes little by little, any wish of the player's ends it at once, it takes
// no points and leaves the same people alone as a player must. And everybody hears it (antics/voice.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { around } from './world.js';
import { Rider } from '../src/play/rider.js';
import { soar, perch, pose } from '../src/play/wings.js';
import { Lunch } from '../src/play/lunch.js';
import { asked, bearing, FREE, Mind, SOFT } from '../src/antics/mind.js';
import { Voice } from '../src/antics/voice.js';
import { Crow } from '../src/antics/crow.js';
import { Dance, pattering } from '../src/antics/dance.js';
import { age, Home, homing, kept, KEEPS } from '../src/antics/home.js';
import { Calls, LEVELS, take } from '../src/antics/calls.js';
import { Rides } from '../src/antics/rides.js';
import { hitch, hitches, where } from '../src/world/hitch.js';
import { Fame, sheetsFor } from '../src/antics/fame.js';

const root = new URL('../', import.meta.url), json = (f) => JSON.parse(readFileSync(new URL(f, root))), { hypot, abs, max } = Math, wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const place = json('cities/vancouver/gull.json'), folk = json('cities/vancouver/people.json'), AT = { x: -1606, y: 112 }, { T, city, sky } = await around(AT, [], 300); city.near = () => [...city.tiles.values()]; city.version = 1;
const NONE = { go: 0, turn: 0, hop: false, fast: false, glance: [0, 0] }, DT = 1 / 30;
// somebody who stands on the beach with a lunch, or without
const somebody = (x, y, more = {}) => ({ x, y, z: T.surface(x, y, T.ground(x, y) + 1.5), ox: 0, oy: 0, a: 1, d: 0, height: 1, role: 'visit', holds: '', still: 'stand', v: 0, grow: 1, look: 0, lookTo: 0, ...more });
function world(list = [], seed = 7) {
  const r = new Rider(city, T); r.sky = sky; r.spec = { bird: true }; perch(r, AT.x, AT.y, 3.1); r.kin = true; soar(r, DT, NONE); const people = { list, dogs: [], place: folk, scenes: { hand: (p) => [p.x + .3, p.y, p.z + 1.2] }, clipTo() {}, bare() {}, free: () => true, terrain: T };
  const lunch = new Lunch({ place, rider: r, people: () => people }); lunch.start(); lunch.fresh = false; for (const p of list) p.meal = p.snack ? { kind: p.snack, p, points: 5 } : null; r.fl.spots = (r) => lunch.perches(r); const mind = new Mind({ lunch, seed }), g = { size: 1, open: 0, legs: 1, tread: 1, power: 0, beat: 0, bank: 0, pitch: 0, stride: 0, neck: .5, head: 0, peck: 0 };
  const run = (s, inp = NONE, each) => { for (let i = 0; i < s / DT; i++) { for (const p of list) p.d = hypot(p.x - r.x, p.y - r.y); list.sort((a, b) => a.d - b.d); const o = mind.wish(r, DT, inp); lunch.alone = mind.alone; soar(r, DT, o); pose(r, g, DT); bearing(mind, g, DT, r.fl); lunch.update(DT, {}); if (each?.(o) === false) break; } }; return { r, f: r.fl, lunch, mind, g, run, people };
}

test('its own life comes little by little, and any wish ends it in the same frame', () => {
  const w = world(); w.run(1.6, { ...NONE, hop: true }); let first = 0, was = 0, jump = 0, turn = [0, 0, 0]; w.run(FREE, NONE, (o) => { const { t, will } = w.mind; if (t < SOFT) { assert.equal(o, NONE); assert.equal(will, 0); } jump = max(jump, will - was); was = will; if (!first && will) first = t; const k = t < SOFT + 8 ? 0 : t < 35 ? 1 : 2; turn[k] = max(turn[k], abs(o.turn)); if (will < .72) assert.ok(!o.fast && !o.go, 'nothing but a turn at first'); });
  assert.ok(first >= SOFT && first < 15, `begins after ${first.toFixed(0)} s`); assert.ok(jump < .01, 'without a step'); assert.ok(turn[0] < .12 && turn[1] < .4, `and faintly: ${turn.map((t) => t.toFixed(2))}`); assert.ok(w.mind.alone);
  const mine = { ...NONE, turn: 1 }; assert.equal(w.mind.wish(w.r, DT, mine), mine, 'the player\'s wish as it is'); assert.ok(!w.mind.alone && !w.mind.deed && !w.f.dive); assert.ok(!asked({ ...NONE, glance: [1, 0] }), 'looking to a side is no wish');
});

test('left alone for long it does many things, all of them within reach, and no points for it', () => {
  const did = new Set(), poses = new Set(); let far = 0, quick = 0, inside = 0, took = 0, sat = 0, air = 0, rests = 0;
  for (let seed = 1; seed <= 8; seed++) {      // eight afternoons in a row, not picked ones: whether it rests depends on a lamp being near when it wants to
    const list = Array.from({ length: 9 }, (_, i) => somebody(AT.x + 12 + (i % 3) * 9, AT.y - 30 + i * 8, { snack: i % 2 ? 'donut' : 'fries' })), w = world(list, seed); w.run(1.4, { ...NONE, hop: true }); let last = null;
    w.run(420, NONE, () => { const { r, f, mind, g } = w; if (mind.deed) { did.add(mind.deed.kind); if (mind.deed !== last && mind.deed.kind === 'rest') rests++; } last = mind.deed; poses.add(mind.mood.act); if (mind.here) far = max(far, hypot(r.x - mind.here[0], r.y - mind.here[1])); quick = max(quick, abs(f.vz)); f.up ? air++ : sat++; if (sky.roofed(r.x, r.y) && sky.top(r.x, r.y) > r.z + 1) inside++; for (const p of list) assert.ok(hypot(p.x - r.x, p.y - r.y) > .45 || r.z > p.z + 1.7 * p.height, 'touches nobody'); for (const k of ['head', 'neck', 'peck', 'open', 'pitch']) assert.ok(Number.isFinite(g[k]), k); });
    took += list.filter((p) => !p.meal).length; assert.equal(w.lunch.score, 0, 'no points'); assert.equal(w.lunch.combo, 0);
  }
  for (const k of ['lunch', 'dine', 'rest', 'stroll', 'swim']) assert.ok(did.has(k), `${k} was not among ${[...did]}`); for (const k of ['preen', 'nap', 'look']) assert.ok(poses.has(k), k); assert.ok(rests > 1, `rested ${rests} times`); assert.ok(took > 7, `took ${took} lunches`); assert.ok(far < 260, `${far.toFixed(0)} m away`); assert.ok(quick < 9.5); assert.ok(inside < air * .012, `${inside} of ${air} moments lower than the roof or treetop beside it`); assert.ok(sat > air * .25 && air > sat * .2, `${(sat * DT).toFixed(0)} s down, ${(air * DT).toFixed(0)} s up`);
});

test('it leaves children, elders and quiet places alone when nobody steers it too', () => {
  const list = [somebody(AT.x + 20, AT.y, { snack: 'fries', child: true }), somebody(AT.x + 24, AT.y + 9, { snack: 'fries', elder: true })], w = world(list); w.run(1.4, { ...NONE, hop: true }); w.run(200); assert.ok(list.every((p) => p.meal), 'they keep their lunch');
});

test('a squawk: heads turn, dogs answer, pigeons leave, gulls agree, and not in quiet places', () => {
  const near = somebody(AT.x + 4, AT.y), hushed = Object.values(folk.streets).find((s) => s.quiet && s.box).box, there = somebody((hushed[0] + hushed[2]) / 2, (hushed[1] + hushed[3]) / 2), w = world([near, there]); there.d = 5; near.d = 4; w.people.dogs.push({ x: AT.x + 6, y: AT.y, size: 1 }); const left = [], flock = { kind: 'pigeon', x: AT.x + 5, y: AT.y + 5, scares: 0, birds: [{ z: w.r.z }] }, gull = { x: AT.x + 9, y: AT.y, a: 0, state: 'stand' }, said = [], heard = [];
  const v = new Voice({ lunch: w.lunch, people: () => w.people, flocks: () => ({ flocks: [flock], leave: (f) => { left.push(f); f.birds[0].path = {}; } }), gulls: () => [gull], play: (n) => heard.push(n), say: (k) => said.push(k), rnd: () => .3 });
  assert.ok(v.call(w.r)); assert.ok(!v.call(w.r), 'one at a time'); let gape = 0; for (let i = 0; i < 90; i++) { v.step(DT); gape = max(gape, gull.gape || 0); } assert.ok(near.heed > 0); assert.ok(!there.heed, 'people in quiet places are left alone'); assert.ok(w.people.dogs[0].heed > 0); assert.deepEqual(left, [flock]); assert.equal(flock.scares, 1); assert.ok(gape > .5 && !gull.gape); assert.ok(heard.includes('gull-call') && heard.includes('gull-answer'));
  for (let k = 0; k < 5; k++) { v.call(w.r); for (let i = 0; i < 36; i++) v.step(DT); } for (let i = 0; i < 60; i++) v.step(DT); assert.deepEqual(said, ['noise'], 'and somebody has had enough, once');
});

test('its voice: real takes, all at one level, never the same twice in a row, silent where the sound is off', async () => {
  const kept = new Map(), played = [], rms = (d) => Math.sqrt(d.reduce((a, v) => a + v * v, 0) / d.length), sound = { c: {}, buffers: kept, asked: new Set(), keep(k, d) { if (this.asked.has(k)) kept.set(k, d); }, learn(n, r) { (this.own ||= {})[n] = r; }, play: (n) => played.push(n) }, c = new Calls(sound, async (n) => Float32Array.from({ length: 24000 * 8 }, (_, i) => Math.sin(i * .4) * (.1 + i / 4e5))); c.play('gull-call', AT); assert.equal(played.length, 0, 'nothing before it is there');
  await c.fetch(); c.play('gull-call', AT); assert.deepEqual(played, ['gull-call']); assert.equal(kept.size, 4); for (const [name, r] of Object.entries(LEVELS)) { assert.ok(r.takes.length >= 2); c.serve(name); for (let i = 0; i < 4; i++) { const v = 20 * Math.log10(rms(kept.get(`${name}/${i}`))); assert.ok(abs(v - r.level) < .5, `${name} ${v}`); } }
});

test('no call starts abruptly, whatever the recording does', () => {
  const R = 32000, d = new Float32Array(R * 2).map((_, i) => i < R * .2 ? 0 : Math.sin(i * .3) * .5), o = take(d, [.2, 1], -29, R), on = o.findIndex((v) => abs(v) > 1e-5), top = (a, b) => o.slice(on + a * R, on + b * R).reduce((m, v) => max(m, abs(v)), 0), full = top(.2, .5);
  assert.ok(top(0, .01) < full * .4 && top(.015, .025) < full * .75 && top(.045, .06) > full * .9); assert.equal(o[0], 0); assert.ok(abs(o.at(-1)) < 1e-6);
});

test('the city remembers: sheets on lamp posts, more with every lunch, never before anybody\'s eyes', () => {
  const kept = {}, store = { get: (k, v) => kept[k] ?? v, set: (k, v) => { kept[k] = v; } }, life = json('cities/vancouver/gull-life.json'), make = () => new Fame({ busy: place.busy, texts: life.sheets, boards: life.boards, store, city, ground: () => 5 }), F = make(), b = place.busy[0], far = [b.at[0] + 330, b.at[1]];
  assert.equal(F.wanted(...b.at).length, 0); F.step(2, ...b.at); for (let i = 0; i < 3; i++) F.add(...b.at); F.add(1e6, 0); assert.equal(F.total, 3); F.t = 0; F.step(2, b.at[0] + 1, b.at[1]); assert.ok(F.shown.every((p) => hypot(p.x - b.at[0] - 1, p.y - b.at[1]) > 65), 'none appears close by');
  for (let i = 0; i < 30; i++) F.add(...b.at); const G = make(); assert.equal(G.total, 33, 'kept until the next day'); G.step(2, ...far); const n = G.shown.length; assert.ok(n >= 5 && n <= 15, `${n} sheets`); for (const p of G.shown) for (const q of G.shown) assert.ok(p === q || p.r === 0 || q.r === 0 || hypot(p.x - q.x, p.y - q.y) > 16); assert.ok(G.shown.some((p) => p.id.startsWith('board'))); assert.ok(G.wary > 0 && G.wary <= .35); let was = 0; for (let i = 0; i < 40; i++) { assert.ok(sheetsFor(i) >= was); was = sheetsFor(i); }
  const H = new Fame({ busy: place.busy, texts: life.sheets, store, city, quiet: () => true }); assert.equal(H.wanted(...b.at).length, 0, 'none in quiet places');
});

test('the lines about it fit on the screen and are there once', () => {
  for (const c of readdirSync(new URL('cities/', root)).filter((c) => existsSync(new URL(`cities/${c}/gull-life.json`, root)))) { const said = new Set(); for (const [k, l] of Object.entries(json(`cities/${c}/gull-life.json`))) { if (k === '_help' || !l[0]?.say) continue; for (const q of l) { assert.ok(q.say && q.say.length <= 70, `${c}: "${q.say}" is longer than 70 characters`); assert.ok(!said.has(q.say), q.say); said.add(q.say); assert.ok(!/https?:|www\.|@|#/.test(q.say)); } } }
});

test('a ride: it comes down on what goes by, is carried and turned along, and keeps the speed when it leaves', () => {
  const w = world(), { r, f } = w, sea = { x: r.x + 3, y: r.y, z: r.z + 1, a: 0, v: 7, up: 0, bank: 0 }; hitches.length = 0; hitch([sea], [[0, 0, 2]], 'ferry'); const rides = new Rides(), drive = (s, inp) => { for (let i = 0; i < s / DT; i++) { sea.a += .15 * DT; sea.x += Math.cos(sea.a) * sea.v * DT; sea.y += Math.sin(sea.a) * sea.v * DT; rides.step(DT, r); soar(r, DT, inp); } };
  f.spots = (r) => rides.spots(r); perch(r, sea.x - 6, sea.y, 0, sea.z + 4); r.fl.spots = f.spots; r.v = 8; const F = r.fl; for (let k = 0; k < 40 && !F.perch; k++) drive(.1, { ...NONE, go: -1 }); assert.ok(F.perch?.ride, 'it sits on it'); const at = [r.x, r.y], a = wrap(r.a - sea.a);
  drive(8, NONE); assert.ok(hypot(r.x - at[0], r.y - at[1]) > 40, 'and goes along'); const p = where(hitches[0], 0); assert.ok(hypot(r.x - p.x, r.y - p.y) < .5 && abs(r.z - p.z) < .1); assert.ok(abs(wrap(r.a - sea.a - a)) < .05, 'turned with it'); assert.ok(sea.guest);
  drive(.2, { ...NONE, hop: true }); assert.ok(F.up && r.v > 6, `off at ${r.v.toFixed(1)} m/s`); drive(.1, NONE); assert.ok(!sea.guest); sea.gone = true; assert.equal(where(hitches[0], 0), null); hitches.length = 0;
});

const crowd_ = (w) => { const birds = { sky: [] }, log = [], crow = new Crow({ lunch: w.lunch, birds: () => birds, on: (what) => log.push(what), rnd: () => .3 }), now = { hour: 13, sun: { rise: 6, set: 20 } }; crow.pause = 0; const run = (s, inp = NONE, each) => { for (let i = 0; i < s / DT; i++) { soar(w.r, DT, typeof inp === 'function' ? inp() : inp); w.lunch.update(DT, {}); crow.step(DT, w.r, now); if (each?.() === false) return; } }; return { birds, log, crow, now, run }; };
test('the crow: only for the big ones and by day, takes it from a gull that dawdles, gives it back to one that follows, and minds being shouted at', () => {
  const big = (p) => ({ kind: 'pizza', points: 20, t: 0, from: p }), w = world(), c = crowd_(w); w.lunch.rival = null; w.lunch.carry = { kind: 'donut', points: 5, t: 0 }; c.run(8); assert.ok(!c.crow.b, 'not for a donut'); w.lunch.carry = big(); w.lunch.rival = null; c.now.hour = 21; c.run(8, { ...NONE, go: -.01 }); assert.ok(!c.crow.b, 'nor in the evening');
  c.now.hour = 13; c.run(1.5, { ...NONE, hop: true }); w.lunch.chase = () => {}; w.lunch.carry = big(); w.lunch.eating = -99; c.run(24, { ...NONE, turn: .4 }, () => !c.log.includes('stolen')); assert.deepEqual(c.log, ['stolen']); assert.equal(w.lunch.carry, null); assert.ok(c.crow.tip());
  if (c.crow.perch) { c.run(12, NONE, () => c.crow.state !== 'eat'); assert.equal(c.crow.state, 'eat'); const b = c.crow.b; w.r.x = b.x + 1; w.r.y = b.y; w.r.z = b.z + .3; c.run(.2, { ...NONE, hop: true }); assert.ok(w.lunch.carry?.points > 20 && c.log.at(-1) === 'back', 'and back'); }
  c.crow.gone(); c.crow.pause = 0; c.crow.of = null; w.lunch.carry = big(); w.lunch.rival = null; c.run(12, { ...NONE, go: 1, turn: .5 }, () => !c.crow.b || hypot(c.crow.b.x - w.r.x, c.crow.b.y - w.r.y) > 15); const b = c.crow.b; assert.ok(b, 'comes again'); c.crow.heard(w.r); c.run(.5); c.crow.heard(w.r); assert.equal(c.log.at(-1), 'beaten'); c.run(60, { ...NONE, turn: .3 }); assert.ok(!c.crow.b && !c.birds.sky.length, 'gone home');
});

test('rain on the grass: it patters by itself, worms come up, and never more than a few in one place', () => {
  const w = world(); w.run(.1); let got = 0; const d = new Dance({ soft: () => true, got: () => got++, rnd: () => .5 }), run = (s, wet, inp = NONE) => { for (let i = 0; i < s / DT; i++) { soar(w.r, DT, inp); d.step(DT, w.r, wet, false); } }; run(20, 0); assert.ok(!d.on, 'not when it is dry'); run(120, 1); assert.ok(d.on); assert.equal(got, 6); run(.5, 1, { ...NONE, go: 1 }); assert.ok(!d.on && !d.worm);
});

test('a roof of its own: what lies there comes from what has happened, a chick in summer, a hungry young one until spring', () => {
  const { home } = json('cities/vancouver/gull-life.json'); assert.deepEqual(kept({}), []); assert.deepEqual(kept({ took: 9, bus: 1 }), ['foil', 'cork', 'coin']); assert.ok(Object.keys(KEEPS).length >= 10); assert.deepEqual([2, 4, 7, 10].map(age), ['young', null, 'chick', 'young']);
  const w = world(), list = [], fed = [], store = { get: (k, v) => v, set() {} }, H = new Home({ at: home, store, flock: () => ({ list }), lunch: w.lunch, top: () => 20, on: (...a) => fed.push(a) }); H.wait = 0; w.run(.5); w.lunch.carry = { kind: 'pizza', points: 20, t: 0 }; w.lunch.eating = -99; w.lunch.rival = null; w.lunch.chase = () => {};
  const g = () => H.kid; for (let i = 0; i < 30 / DT && !fed.length; i++) { soar(w.r, DT, NONE); w.lunch.eating = -99; H.step(DT, w.r, { month: 10 }); } assert.deepEqual(fed, [['fed', 20]]); assert.equal(w.lunch.carry, null); assert.ok(hypot(g().x - w.r.x, g().y - w.r.y) > .6, 'at a polite distance'); for (let i = 0; i < 60 / DT && g(); i++) { soar(w.r, DT, NONE); H.step(DT, w.r, { month: 10 }); } assert.ok(!g() && !list.length, 'and off again');
});
test('its roof is flat, high enough, and there is room for a landing', async () => {
  const { home } = json('cities/vancouver/gull-life.json'), { city, T } = await around({ x: home[0], y: home[1] }, [], 90), top = (x, y) => city.roof(x, y, 1e9), z = top(...home); assert.ok(z - T.ground(...home) > 9); for (let a = 0; a < 6.3; a += .4) for (const d of [1, 2, 3]) assert.ok(abs(top(home[0] + Math.cos(a) * d, home[1] + Math.sin(a) * d) - z) < .2);
});

test('nobody steers it: it looks in at home, and on a wet lawn it comes down and stands still long enough to patter', () => {
  const nest = [AT.x + 40, AT.y + 30], H = { at: nest, top: (x, y) => T.ground(x, y), near: (x, y, d) => hypot(x - nest[0], y - nest[1]) < d }; let wet = 0;
  for (const [name, deed] of [['home', homing(() => H)], ['dance', pattering(() => true, () => wet)]]) {
    const w = world(); wet = 0; if (name === 'dance') { w.mind.here = [AT.x, AT.y]; assert.equal(deed.when(w.mind, w.r), null, 'dry grass is dull'); } wet = .9; w.mind.deeds = { [name]: deed }; w.run(1.4, { ...NONE, hop: true }); let still = 0, near = 99, left = false;
    w.run(170, NONE, () => { const d = w.mind.deed; if (!d) return; if (!w.f.up) { still = max(still, w.f.still); if (d.sat > 1) near = Math.min(near, hypot(w.r.x - d.p.x, w.r.y - d.p.y)); } else if (d.sat) left = true; }); assert.ok(near < 8, `${name}: ${near.toFixed(1)} m from where it wanted to be`); assert.ok(left, `${name}: goes on afterwards`); if (name === 'dance') assert.ok(still > 5, `stands still for ${still.toFixed(1)} s`);
  }
});
