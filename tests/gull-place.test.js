// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The gull of English Bay lives on the grass right beside the path, between it and the logs, near (-1606, 112). It stays there, and picnics
// and flocks of birds leave its place free. Whoever moves it, or puts something there, hears about it here.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib';
import { around, man } from './world.js'; import { parse } from '../src/city/format.js'; import { Network } from '../src/life/network.js'; import { Gulls } from '../src/life/gulls.js'; import { People } from '../src/life/people.js'; import { Footwork } from '../src/life/footwork.js'; import { SeaLife } from '../src/life/sealife.js'; import { LandBirds } from '../src/life/landbirds.js'; import { Hangout } from '../src/play/hangout.js'; import { Homeward } from '../src/play/homeward.js'; import '../src/life/picnic.js';

const json = (n) => JSON.parse(readFileSync(new URL(`../cities/vancouver/${n}.json`, import.meta.url))), { hypot, max, min } = Math, place = json('gull'), people = json('people'), wild = json('wildlife'), [X, Y] = place.spots[0].at;
const net = new Network(parse(((b) => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength))(gunzipSync(readFileSync(new URL('../public/data/vancouver/network.bin', import.meta.url)))))), { T, city, sky, streets } = await around({ x: X, y: Y }, [], 160); city.near = () => [...city.tiles.values()]; city.version = 1;
const flock = new Gulls({ terrain: T, city, sky, seed: 3 }), floor = (x, y) => { const z = flock.floor(x, y); return z !== null && city.wallsNear(x, y).some((s) => { const u = s.bx - s.ax, v = s.by - s.ay, t = min(1, max(0, ((x - s.ax) * u + (y - s.ay) * v) / (u * u + v * v || 1))); return s.top > z + .1 && s.bot < z + .6 && hypot(x - s.ax - u * t, y - s.ay - v * t) < .62; }) ? null : z; };
// metres to the middle of the path along the beach
const lines = net.walks.filter((w) => w.kind !== 1).map((w) => Array.from({ length: w.line.n }, (_, i) => [w.line.all[(w.line.o + i) * 2], w.line.all[(w.line.o + i) * 2 + 1]])).filter((l) => l.some(([x, y]) => hypot(x - X, y - Y) < 60)), path = (x, y) => min(...lines.flatMap((l) => l.slice(1).map(([bx, by], i) => { const [ax, ay] = l[i], u = bx - ax, v = by - ay, t = min(1, max(0, ((x - ax) * u + (y - ay) * v) / (u * u + v * v || 1))); return hypot(x - ax - u * t, y - ay - v * t); })));

test('its place is on the grass right beside the path, near its first one, and out of people\'s way', () => {
  assert.equal(place.spots.length, 1, 'one place, always the same'); assert.ok(hypot(X + 1606, Y - 112) < 6, `${hypot(X + 1606, Y - 112).toFixed(0)} m from its first place`); const d = path(X, Y); assert.ok(d > 2.5 && d < 5, `${d.toFixed(1)} m from the middle of the path`); assert.ok(floor(X, Y) !== null && city.lawn(X, Y), 'no grass'); assert.ok(place.reach <= 4, `it strolls ${place.reach} m`);
});
test('it never walks further than its reach from its place, and it walks home from wherever it comes down', () => {
  const home = { x: X, y: Y }, way = new Homeward({ g: { x: X + 5, y: Y + 60 }, flock: () => flock, me: { x: 0, y: 0 }, home: () => home, floor }), from = way.spots().filter((p) => way.walks(...p)); assert.ok(from.length > 8, `${from.length} spots`);
  for (let seed = 1; seed <= 12; seed++) {
    const [x, y] = from[seed % 2 ? 0 : (seed * 7) % from.length], g = { x, y, z: T.surface(x, y, 9), a: seed, v: 0, size: 1.06, peck: 0, open: 0, stride: 0, pitch: 0, head: 0 }, h = new Hangout({ floor, tip: () => ({ x: g.x, y: g.y, z: g.z + .3 }), seed }); let far = 0, back = 0;
    for (let i = 0; i < 15 * 900; i++) { h.step(g, 1 / 15, { x: X + 40, y: Y }, home, place.reach, false); const d = hypot(g.x - X, g.y - Y); if (!back && d < place.reach) back = i / 15 + .01; if (back) far = max(far, d); }
    assert.ok(back && back < 120, `from ${hypot(x - X, y - Y).toFixed(0)} m away it is back after ${back.toFixed(0)} s`); assert.ok(far < place.reach + .3, `${far.toFixed(1)} m from its place`);
  }
});
test('no picnic and no flock takes its place', () => {
  for (const [file, d] of [['people.json', people], ['wildlife.json', wild]]) assert.ok(d.keep?.some(([x, y, r]) => hypot(x - X, y - Y) < .5 && r >= 12), `${file}: its place is not kept free`);
  const site = people.scenes.find((s) => s.what === 'picnic' && s.name === 'English Bay'); let laid = 0; for (let seed = 1; seed <= 25; seed++) {
    for (const w of net.walks) w.done = w.ok = false; const P = new People({ net, city, terrain: T, skyline: sky, streets, place: { ...people, scenes: [site] }, man, seed: seed * 13 }); P.feet = new Footwork(P); P.set('light'); P.max = 160; P.sky = 'clear'; const me = { x: X + 24, y: Y, z: T.ground(X + 24, Y), a: 3, look: 3, v: 0, walk: true, high: 0 }; for (let i = 0; i < 60; i++) P.update(1 / 30, me, { hour: 15, day: 200, rain: 0 });
    for (const s of P.scenes.on) { for (const q of s.parties || []) { laid++; for (const p of q.folk) assert.ok(hypot(p.x - X, p.y - Y) > 11, `somebody sits ${hypot(p.x - X, p.y - Y).toFixed(1)} m from it`); } } P.scenes.clear();
  } assert.ok(laid > 25, `only ${laid} blankets`);
  const L = new SeaLife({ city, terrain: T, sky }, wild), B = L.birds, C = new LandBirds(L.waters, wild.land, man); for (const [who, b] of [['geese', B], ['crows', C]]) { for (const r of [0, .7, 3, 6, 9, 11.5]) for (let k = 0; k < 16; k++) assert.ok(!b.lawn(X + Math.cos(k * Math.PI / 8) * r, Y + Math.sin(k * Math.PI / 8) * r), `${who} ${r} m from it`); assert.ok(b.lawn(X + 8, Y - 30), `elsewhere on the grass ${who} may`); } assert.ok(L.waters.kept(X + 4, Y, 2) && !L.waters.kept(X, Y - 30, 2));
});
