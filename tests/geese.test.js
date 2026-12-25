// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Geese that stand on the path (life/geese.js), played without a screen on the real paths: they don't move for anybody, people and whole
// run clubs find their way past, a charge touches nobody, and you can neither ride through them nor hurt them.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { parse } from '../src/city/format.js';
import { around, man } from './world.js';
import { Network } from '../src/life/network.js';
import { People } from '../src/life/people.js';
import { Footwork } from '../src/life/footwork.js';
import { Around } from '../src/life/around.js';
import { Chatter, answers } from '../src/life/chatter.js';
import { Director } from '../src/life/director.js';
import { Events } from '../src/life/events.js';
import { SeaLife } from '../src/life/sealife.js';
import { settle } from '../src/world/swell.js';

const root = new URL('../', import.meta.url), json = (f) => JSON.parse(readFileSync(new URL(f, root))), read = (n) => { const b = gunzipSync(readFileSync(new URL(`public/data/vancouver/${n}.bin`, root))); return parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); };
const place = { ...json('cities/vancouver/people.json'), scenes: [] }, wild = json('cities/vancouver/wildlife.json'), LINES = json('cities/vancouver/lines.json'), EVENTS = json('cities/vancouver/events.json').events, net = new Network(read('network')), { hypot, min, max, abs, cos, sin } = Math, STEP = 1 / 30, now = { hour: 14, day: 200, rain: 0 }, when = { hour: 14, month: 7 };
const SPOTS = { 'Sunset Beach': [-1316, -539], 'David Lam Park': [74, -1306], 'Coal Harbour': [141, 583], 'English Bay': [-1650, 400] };
// a piece of the shore with people and geese in it, and you a few metres beside the first flock
const visit = async (at, { seed = 7, most = 90, hour = 14, encounters = [], lines = false, flock = true } = {}) => {
  const [x, y] = at, W = await around({ x, y }, [], 200); W.city.near = () => [...W.city.tiles.values()]; W.city.version = 1; settle(W.sky); for (const w of net.walks) w.done = w.ok = false;
  const P = new People({ net, city: W.city, terrain: W.T, skyline: W.sky, streets: W.streets, place, man, seed }), L = new SeaLife({ city: W.city, terrain: W.T, sky: W.sky }, wild), G = L.geese, me = { x, y, z: W.T.surface(x, y, W.T.ground(x, y) + 1), a: 0, look: 0, v: 0, walk: true, high: 0 }; P.feet = new Footwork(P); P.around = new Around(P); P.set('heavy'); P.max = most; P.month = 7; P.geese = G; G.w.seed = seed * 31; P.director = new Director({ encounters }, { rnd: P.rnd }); if (lines) P.chatter = new Chatter(P, LINES, { year: 2027 });
  const V = { ...W, P, L, G, me, step(n = 1, each) { for (let i = 0; i < n; i++) { me.push = null; P.update(STEP, me, { ...now, hour }); L.update(STEP, me, { ...when, hour }); if (each?.(i * STEP) === false) return; } } }; for (let i = 0; i < 3000 && flock && !G.flocks.length; i++) V.step(); return V;
};
// stands beside a flock on the side where the geese are, and looks at it
const beside = ({ me, T }, f, far = 8) => { const q = {}; f.w.line.at(f.s, 0, q); const a = q.a + (f.side > 0 ? 1 : -1) * Math.PI / 2; me.x = q.x + cos(a) * far; me.y = q.y + sin(a) * far; me.z = T.surface(me.x, me.y, f.z + 1); me.look = me.a = Math.atan2(q.y - me.y, q.x - me.x); };
const gap = (p, g) => hypot(p.x + (p.ox || 0) - g.x, p.y + (p.oy || 0) - g.y);

for (const [name, at] of Object.entries(SPOTS)) test(`${name}: geese keep their place on the path, and everybody finds a way past them`, async () => {
  const V = await visit(at), { P, G, city, sky } = V; assert.ok(G.flocks.length, 'no geese'); const f = G.flocks[0]; beside(V, f); let closest = 9, past = 0, crowd = 0, drift = 0, fast = 0; const was = new Map(), side = new Map(), on = f.birds.filter((b) => { const q = {}; f.w.line.at(f.s, 0, q); return abs((b.x - q.x) * sin(q.a) - (b.y - q.y) * cos(q.a)) < 1.3; }).length; assert.ok(on >= 1, 'none of them stands on the path');
  // two and a half minutes, and on a quiet path as many more as it takes until enough people have come by. Nobody may be held up
  const least = f.w.place ? 4 : 1, held = new Map(); let long = 0, T = 0; V.step(30 * 600, (s) => {
    T = s; if (s > 150 && past >= least) return false;
    for (const g of G.list) { const w = was.get(g); if (w) fast = max(fast, hypot(g.x - w[0], g.y - w[1]) / STEP); was.set(g, [g.x, g.y]); assert.ok(city.step(g.x, g.y) !== 0 && sky.water(g.x, g.y) === null || g.z > sky.sea, 'a goose on the road or in the water'); assert.ok([g.x, g.y, g.z, g.a, g.neck].every(Number.isFinite)); if (g.f === f) drift = max(drift, hypot(g.x - f.x, g.y - f.y)); }
    const q = {}; f.w.line.at(f.s, 0, q); for (const p of P.list) { if (p.d > 50) continue; for (const g of G.list) { const d = gap(p, g); closest = min(closest, d); if (d < .55) crowd++; } if (p.w === f.w && !p.still && abs(p.s - f.s) < 5) { const n = (held.get(p) || 0) + STEP; held.set(p, n); long = max(long, n); } if (p.w === f.w && !p.still) { const s = Math.sign(p.s - f.s); if (side.has(p) && side.get(p) !== s) past++; side.set(p, s); } }
  }); assert.ok(closest > .4, `somebody is ${closest.toFixed(2)} m from the middle of a goose`); assert.ok(past >= least, `only ${past} got past in ${T.toFixed(0)} s`); assert.ok(long < 30, `somebody is held up for ${long.toFixed(0)} s`); assert.ok(fast < 1, `a goose hurries: ${fast.toFixed(1)} m/s`); assert.ok(drift < 9, `they wander off: ${drift.toFixed(1)} m`);
});

test('a whole run club goes past them in a file, and calls it down the line', async () => {
  const event = EVENTS.find((e) => e.what === 'run' && !e.town), spot = event.places.find((p) => p.name === 'Coal Harbour'), V = await visit(spot.at, { flock: false, lines: true, hour: 18 }), { P, G, me } = V; G.wait = 1e9; P.scenes.events = new Events(P.scenes, { events: [{ ...event, chance: 1, weekdays: undefined, places: [{ ...spot }] }] }, 2027); V.step(60); const s = P.scenes.events.on; assert.ok(s, 'no club');
  // on their way, far enough ahead of them
  const o = {}; let f = null; for (let r = 60; r < s.way.L - 30; r += 3) { s.way.at(r, 0, o); for (const w of P.near) { if (f || !G.good(w)) continue; for (let u = 4; u < w.line.L - 4; u += 2) { const q = {}; w.line.at(u, 0, q); if (hypot(q.x - o.x, q.y - o.y) < .8) { f = G.put(P, w, u, wild.birds.find((b) => b.where === 'path')); break; } } } } assert.ok(f, 'no place for geese on the way'); beside(V, f, 6); const cast = [...s.cast]; let closest = 9, tight = 0, n = 0, wide = 0; const said = [], through = new Set(); let was = null;
  V.step(30 * 100, () => { if (P.says && P.says !== was) said.push(P.says.text); was = P.says; for (const p of cast) { if (p.gone || p.grow < .9) continue; for (const g of f.birds) { const d = gap(p, g); closest = min(closest, d); if (d < 2.4) through.add(p); } if (hypot(p.x - f.x, p.y - f.y) < 8) for (const q of cast) if (q.n > p.n && !q.gone) { n++; if (hypot(q.x - p.x, q.y - p.y) < .3) tight++; } } });
  assert.ok(closest > .4, `${closest.toFixed(2)} m from a goose`); assert.ok(through.size >= cast.length - 2, `only ${through.size} of ${cast.length} came past`); assert.ok(tight < n * .02, `${tight} of ${n} run in each other`); assert.ok(said.some((t) => LINES.lines.some((l) => l.say === t && l.pass && l.near.includes('goose'))), `nobody warns the others: ${said.join(' / ')}`); assert.ok(G.flocks.includes(f), "the geese left");
});

test('a charge scares somebody off and touches nobody, and the goose walks back', async () => {
  const seen = {}; for (const how of ['bluff', 'chase', 'pair', 'glare']) for (const seed of [7, 11]) {
    const V = await visit(SPOTS['David Lam Park'], { seed, lines: true, encounters: [{ name: how, what: 'goose', how }] }), { P, G } = V, f = G.flocks[0]; beside(V, f); let scene = null, closest = 9, wings = 0, ran = 0, fast = 0, said = false; P.director.wait = 0;
    V.step(30 * 100, () => { if (!P.director.on && !scene) return; if (!scene) { scene = P.director.on; scene.from = scene.geese.map((g) => [g.x, g.y]); } for (const g of scene.geese) { if (g.act?.part === 'warn' || g.act?.part === 'run') closest = min(closest, gap(scene.who, g));      // later it only stands there, and they may walk past
      for (const p of P.list) assert.ok(gap(p, g) > .45 || p.d > 60, `${how}: ${gap(p, g).toFixed(2)} m from a goose`); if (g.flap !== null) wings++; if (g.act) ran = max(ran, hypot(g.x - scene.from[0][0], g.y - scene.from[0][1])); } fast = max(fast, scene.who.v); if (P.says?.p === scene.who) said = true; if (scene.over && scene.geese.every((g) => !g.back)) return false; });
    if (!scene) continue; seen[how] = (seen[how] || 0) + 1; assert.ok(closest > .75, `${how}: ${closest.toFixed(2)} m from whoever it is after`); assert.ok(wings > 20, `${how}: closed wings`); assert.ok(scene.over, `${how}: it never ends`); assert.ok(how === 'glare' ? ran < .8 : (ran > .4 || how === 'bluff') && ran < 7.5, `${how}: ran ${ran.toFixed(1)} m`); if (how === 'chase') assert.ok(fast > 2.3, `${how}: nobody hurries, ${fast.toFixed(1)} m/s`); assert.ok(said, `${how}: not a word`); for (const g of scene.geese) assert.ok(g.flap === null && !g.act, `${how}: still at it`);
  } for (const how of ['bluff', 'chase', 'pair', 'glare']) assert.ok(seen[how], `never seen: ${how}`);
});

test('for you they don\'t move either: on foot you have to go round, one may come at you, and however fast you ride they stay', async () => {
  const V = await visit(SPOTS['Sunset Beach'], { most: 10, encounters: [{ name: 'you', what: 'goose', how: 'you' }] }), { P, G, me, L } = V, f = G.flocks[0], g = f.birds[0]; const yield_ = () => { if (me.push) { me.x += me.push.x; me.y += me.push.y; me.v *= me.push.keep; } };
  P.director.wait = 1e9; let least = 9; const from = [g.x - 3, g.y]; Object.assign(me, { x: from[0], y: from[1], z: g.z, a: 0, look: 0, v: 1.4 }); for (let i = 0; i < 90; i++) { me.x += 1.4 * STEP; V.step(); yield_(); if (i > 5) for (const b of f.birds) least = min(least, hypot(b.x - me.x, b.y - me.y)); } assert.ok(G.flocks.includes(f), 'they left because you walked up to them'); assert.ok(least > .4, `you walk through a goose: ${least.toFixed(2)} m`);
  me.v = 0; Object.assign(me, { x: g.x - 2.4, y: g.y }); P.director.wait = 0; let met = false; least = 9; for (let i = 0; i < 30 * 30; i++) { me.look = Math.atan2(g.y - me.y, g.x - me.x); V.step(); const s = P.director.on; if (s) { met = true; assert.equal(s.who, me); for (const b of s.geese) least = min(least, hypot(b.x - me.x, b.y - me.y)); } } assert.ok(met, 'none of them minds you'); assert.ok(least > .7, `it runs into you: ${least.toFixed(2)} m`);
  // However fast you come they stay where they are, your bike swings round them, and nobody is touched
  for (const v of [5, 8, 12.5, 17, 27]) for (const off of [0, .5, -.5]) {
    G.clear(); L.birds.flocks.length = 0; P.director.wait = 1e9; Object.assign(me, { x: -1316, y: -539, v: 0, walk: true }); for (let i = 0; i < 900 && !G.flocks.length; i++) V.step(); const k = G.flocks[0]; assert.ok(k); const q = {}; k.w.line.at(k.s, 0, q); Object.assign(me, { walk: false, a: q.a, look: q.a, v, x: q.x - cos(q.a) * v * 3 + sin(q.a) * off, y: q.y - sin(q.a) * v * 3 - cos(q.a) * off, z: k.z }); let close = 9, jump = 0, dared = 0; const all = [...k.birds], at = all.map((b) => [b.x, b.y]);
    for (let i = 0; i < 30 * 12 && (me.x - q.x) * cos(q.a) + (me.y - q.y) * sin(q.a) < 30; i++) { me.v = min(v, me.v + 4 * STEP); me.x += cos(me.a) * me.v * STEP; me.y += sin(me.a) * me.v * STEP; V.step(); if (me.push) jump = max(jump, hypot(me.push.x, me.push.y)); yield_(); for (const b of all) { const x = b.x - me.x, y = b.y - me.y, s = max(-.7, min(.85, x * cos(me.a) + y * sin(me.a))); close = min(close, hypot(x - cos(me.a) * s, y - sin(me.a) * s)); if (b.neck > .2 && b.neck < .5 && hypot(x, y) < 12) dared++; } }
    const name = `${v} m/s, ${off} m beside the middle`; assert.ok(G.flocks.includes(k) && all.every((b) => b.state !== 'fly' && b.on === 'land'), `${name}: they fly off because of you`); assert.ok(all.every((b, i) => hypot(b.x - at[i][0], b.y - at[i][1]) < 3.5), `${name}: they run away`); assert.ok(close > .42, `${name}: ${close.toFixed(2)} m from a goose`); assert.ok(jump < .4, `${name}: pushed ${jump.toFixed(2)} m at once`); assert.ok((me.x - q.x) * cos(q.a) + (me.y - q.y) * sin(q.a) > 4, `${name}: no way past them`); if (v > 7) assert.ok(dared, `${name}: none of them looks at you`);
  }
});

test('geese on lawns and on the water stay for everybody too, a boat is let through, and a flock flies when it feels like it and you are far away', async () => {
  const V = await visit(SPOTS['Sunset Beach'], { most: 0 }), { P, G, me, L } = V, B = L.birds, flocks = (on) => B.flocks.filter((f) => f.kind === 'goose' && f.on === on), there = { x: me.x, y: me.y }; B.places = B.places.filter((p) => p.kind === 'goose').map((p) => ({ ...p, months: Array(12).fill(1) })); B.flocks.length = 0; let seen = 0;
  for (const on of ['land', 'water']) {
    Object.assign(me, there, { v: 0, walk: true }); for (let i = 0; i < 30 * 90 && !flocks(on).length; i++) V.step(); const f = flocks(on)[0]; assert.ok(f, `no geese: ${on}`); const g = f.birds[0]; f.stay = 1e9; for (const [v, walk] of [[1.4, true], [5, true], [8, false], [27, false]]) { const a = Math.atan2(g.y - there.y, g.x - there.x); Object.assign(me, { x: g.x - cos(a) * v * 2, y: g.y - sin(a) * v * 2, z: g.z, a, look: a, v, walk }); for (let i = 0; i < 30 * 4; i++) { me.x += cos(a) * v * STEP; me.y += sin(a) * v * STEP; V.step(); assert.ok(f.birds.every((b) => b.state !== 'fly') && !f.hurry, `${on}, ${v} m/s: they go because of you`); } seen++; }
  } assert.equal(seen, 8);
  const f = flocks('water')[0], g = f.birds[0]; Object.assign(me, { x: g.x - 60, y: g.y, v: 0, walk: true }); f.stay = 1e9; const at = [g.x, g.y], boat = (v) => { for (let i = 0; i < 30 * 40 / v; i++) { const t = L.waters.threats, x = at[0] - 30 + v * i * STEP; me.push = null; P.update(STEP, me, { ...now, hour: 14 }); L.update(STEP, me, { ...when, hour: 14 }, [[x, at[1], g.z, v]]); if (f.birds.some((b) => b.state === 'fly')) return 'fly'; } return 'stay'; }; assert.equal(boat(2.5), 'stay'); assert.equal(boat(11), 'fly', 'a fast boat runs into them');
  // because they feel like it: not with you beside them, but once you are away
  for (const [list, fowl] of [[() => G.flocks[0], 'path'], [() => flocks('land')[0], 'lawn']]) { Object.assign(me, there, { v: 0, walk: true }); let k = null; for (let i = 0; i < 30 * 120 && !(k = list()); i++) V.step(); assert.ok(k, fowl); const birds = [...k.birds]; k.stay = 0; Object.assign(me, { x: k.x + 6, y: k.y, v: 0 }); V.step(30 * 5); assert.ok(birds.every((b) => b.state !== 'fly'), `${fowl}: they fly while you stand beside them`); k.stay = 0; Object.assign(me, { x: k.x + 40, y: k.y }); let up = 0; for (let i = 0; i < 30 * 12; i++) { V.step(); up = max(up, birds.filter((b) => b.state === 'fly').length); } assert.ok(up === birds.length, `${fowl}: ${up} of ${birds.length} fly`); }
});
