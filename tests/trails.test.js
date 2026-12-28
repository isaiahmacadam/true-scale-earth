// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Forest trails and named walks: true lengths, stops that lie on the way, words that come once, and things one can stand on.
import test from 'node:test'; import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs'; import { MeshBasicMaterial, Scene } from 'three'; import { gunzipSync } from 'node:zlib';
import { Terrain } from '../src/city/terrain.js'; import { Solid } from '../src/world/solid.js'; import { parse } from '../src/city/format.js'; import { whole } from '../src/core/bits.js'; import { Kit } from '../src/world/kit.js'; import { Trails, afloat, lakesOf, read } from '../src/world/trails.js'; import { Trailside, lay, stand } from '../src/world/trailside.js'; import { Rider } from '../src/play/rider.js'; import { Litter, WAYS } from '../src/world/litter.js'; import { km, label, Walks } from '../src/play/walks.js';

const base = new URL('../public/data/vancouver/', import.meta.url), there = existsSync(new URL('trails.bin', base)), skip = !there && 'the map has no trails yet', plan = JSON.parse(readFileSync(new URL('../cities/vancouver/walks.json', import.meta.url)));
const raw = (n) => { const b = gunzipSync(readFileSync(new URL(n, base))); return parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); };
const d = there && read(raw('trails.bin')), man = there && JSON.parse(readFileSync(new URL('city.json', base)));
const voice = () => { const out = []; return { out, hint: (t) => out.push(['hint', t]), note: (...t) => out.push(['note', ...t]), chime() {} }; };
// a square of 200 m round, with two stops, for the rules that hold in every city
const SQUARE = { id: 'q', name: 'Round', loop: true, metres: 800, minutes: 11, p: [[0, 0], [200, 0], [200, 200], [0, 200], [0, 0]], stops: [{ name: 'A', text: 'a', at: [100, 2] }, { name: 'B', text: 'b', at: [100, 198] }] };
const go = (w, from, to, step = 1.4) => { let r = null; for (let s = from; from < to ? s <= to : s >= to; s += from < to ? step : -step) r = w.update(...w.at(w.on.w, s), .25); return r; };

test('a walk all the way round tells every stop once and ends', () => {
  const v = voice(), w = new Walks([SQUARE], v); w.pick('q'); assert.deepEqual(go(w, 0, 400), ['Round', '0.4 of 0.8 km']); go(w, 400, 810); go(w, 0, 400);
  const notes = v.out.filter(([k]) => k === 'note').map(([, t]) => t); assert.deepEqual(notes, ['A', 'B', 'Round']); assert.ok(w.on.done);
});
test('the other way round counts just as well', () => { const v = voice(), w = new Walks([SQUARE], v); w.pick('q'); go(w, 800, -10); assert.ok(w.on.done); assert.equal(w.on.seen.size, 2); });
test('stepping to and fro is not a walk', () => { const w = new Walks([SQUARE], voice()); w.pick('q'); for (let i = 0; i < 12; i++) { go(w, 0, 90); go(w, 90, 0); } assert.ok(w.on.best < 100, w.on.best); assert.ok(!w.on.done); });
test('whoever strays hears where the walk goes on, and not all the time', () => {
  const v = voice(), w = new Walks([SQUARE], v); w.pick('q'); go(w, 0, 40); for (let i = 0; i < 40; i++) assert.equal(w.update(60, -50, .25), null); const h = v.out.filter(([k]) => k === 'hint'); assert.equal(h.length, 1); assert.match(h[0][1], /50 m north of you/);
});
test('the start of a walk is mentioned once to whoever passes it', () => { const v = voice(), w = new Walks([SQUARE], v); for (let i = 0; i < 5; i++) w.update(3, 3, .25); assert.equal(v.out.length, 1); assert.equal(label(SQUARE), 'Round, 0.8 km, 11 min'); });

test('every named walk is as long as it says, closes, and has its stops beside the way', { skip }, () => {
  const w = new Walks(d.walks, voice()); assert.deepEqual(w.list.map((q) => q.id), plan.walks.map((q) => q.id));
  for (const q of w.list) {
    assert.ok(Math.abs(q.L - q.metres) < 15, `${q.name}: ${q.L} m, said to be ${q.metres}`); assert.ok(Math.abs(q.minutes - q.metres / 1000 / plan.pace * 60) < 6, `${q.name}: ${q.minutes} min`); if (q.loop) assert.ok(Math.hypot(q.p[0][0] - q.p.at(-1)[0], q.p[0][1] - q.p.at(-1)[1]) < 1, q.name);
    for (const s of q.stops) assert.ok(w.near(q, ...s.at).d < 10, `${s.name} is ${w.near(q, ...s.at).d} m off the way`); for (let i = 1; i < q.p.length; i++) assert.ok(Math.hypot(q.p[i][0] - q.p[i - 1][0], q.p[i][1] - q.p[i - 1][1]) < 80, `${q.name} jumps at ${q.p[i]}`);
  }
  const lake = w.list[0]; assert.ok(+km(lake.L) === 1, 'Beaver Lake is one kilometre round');
});
test('trails are on land and named walks never cross a lake', { skip }, () => {
  const wet = afloat(lakesOf(man)); let n = 0, bad = []; for (const t of d.lines) for (const [x, y] of t.p) { n++; if (wet(x, y)) bad.push([x, y]); } assert.ok(d.lines.length > 100 && n > 1000); assert.ok(bad.length < n * .01, `${bad.length} of ${n} points in a lake: ${bad.slice(0, 5).join(' | ')}`);
  const w = new Walks(d.walks, voice()); for (const q of w.list) for (let s = 0; s < q.L; s += 5) { const [x, y] = w.at(q, s); assert.ok(!wet(x, y), `${q.name} runs into a lake at ${x.toFixed()}, ${y.toFixed()}`); }
});
test('a lookout has a floor to stand on, with rails, and the way on to it is open', { skip }, () => {
  const walls = [], T = { floors: [], ground: () => 9, deck: () => null, addFloor(f) { this.floors.push(f); } }, wet = afloat(lakesOf(man)), all = whole(lay(d, { terrain: T, water: wet })); stand(all, { terrain: T, city: { addWalls: (a) => { for (let i = 0; i < a.length; i += 6) walls.push([...a.subarray(i, i + 6)]); } } }); assert.ok(all.floors.length >= 2); assert.ok(walls.length > 8);
  const cross = (a, b, w) => { const s = (p, q, r) => Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0])), c = [w[0], w[1]], e = [w[2], w[3]]; return s(a, b, c) !== s(a, b, e) && s(c, e, a) !== s(c, e, b); }, W = new Walks(d.walks, voice()), way = W.list[0];
  for (const t of d.things.filter((q) => q.kind === 'deck')) { const n = W.near(way, ...t.at), from = W.at(way, n.s); assert.ok(n.d < 14, `${t.at} is ${n.d} m from the walk`); assert.ok(!walls.some((w) => cross(from, t.at, w)), `something bars the way on to the lookout at ${t.at}`); }
  for (const w of walls) assert.ok(w.every(Number.isFinite));
});
test('the ground knows a trail to within a hand', () => {
  const l = new Litter(); l.trace = () => l.way(80, -60, 140, -20, 1.5, 1); l.begin(100, -50); l.end(); const u = 60 / Math.hypot(60, 40), v = 40 / Math.hypot(60, 40);
  for (const off of [-2.5, -1.5, 0, 1.5, 2.5]) assert.ok(Math.abs(l.inside(110 - v * off, -40 + u * off) - (1.5 - Math.abs(off))) < .55, `${off} m from the middle: ${l.inside(110 - v * off, -40 + u * off)}`); assert.equal(l.inside(100, 20), -4);
});
test('a paved path stays paved where a gravel trail crosses it or runs beside it', () => {
  // a trail towards the north, a paved way of 3 m towards the east; what the map says at a point, read as the graphics card reads it
  const l = new Litter(); l.trace = () => { l.way(100, -90, 100, -10, 1.5, 0); l.keep(60, -50, 140, -50, 1.5); }; l.begin(100, -50); l.end();
  const at = (x, y, k) => { const u = (x - l.x + 192) / 1.5 - .5, v = (y - l.y + 192) / 1.5 - .5, i = Math.floor(u), j = Math.floor(v), d = l.map.image.data, c = (a, b) => d[((512 + b) * 256 + a) * 4 + k], f = u - i, g = v - j; return ((c(i, j) * (1 - f) + c(i + 1, j) * f) * (1 - g) + (c(i, j + 1) * (1 - f) + c(i + 1, j + 1) * f) * g) / 255; };
  for (let x = 90; x <= 110; x += .5) { for (const y of [-51, -50, -49]) assert.ok(at(x, y, 3) > .5, `the paving is gone at ${x}, ${y}`); for (const y of [-53, -47]) assert.ok(at(x, y, 3) < .5, `paving beside the way at ${x}, ${y}`); }
  assert.ok(at(100, -40, 0) > .5); const keeps = WAYS.indexOf('w_.a > .5'), gravel = WAYS.indexOf('m = 33'); assert.ok(keeps > 0 && keeps < gravel, 'the ground asks for paving before it lays gravel');
});
test('the map says where paved ways lie beside trails', { skip: skip || (!d.paved && 'this map was made before the paved ways were written down') }, () => {
  assert.ok(d.paved.length > 100); for (const { p, half } of d.paved) { assert.ok(half > .5 && half < 5, `${half} m`); assert.ok(p.length > 1 && p.every((q) => q.every(Number.isFinite))); }
});

test('a gravel greenway has its own mark, distinct from gravel under trees and bare earth', () => {
  const d = read({ meta: { unit: .1, names: [], walks: [] }, n: [2], pts: [0, 0, 200, 0], half: [120], kind: [3], name: [0], ends: [] });
  const l = new Litter(); l.begin(0, 0);
  for (const [earth, expected] of [[0, 0], [.62, 119], [1, 192], [d.lines[0].earth, 255]]) {
    l.trace = () => l.way(-20, 0, 20, 0, 1.2, earth); l.end();
    assert.equal(l.map.image.data[((512 + 128) * 256 + 128) * 4 + 1], expected);
  }
  assert.match(WAYS, /w_\.g > \.875[\s\S]*?m == 3 \|\| m == 6[\s\S]*?m = 33/);
});

test('a boardwalk junction leaves the branch open and keeps the opposite guard', () => {
  const walls = [], terrain = { deck: () => null, ground: () => 3 };
  stand(whole(lay({ walks: [], things: [{ kind: 'bridge', line: [[0, 0], [20, 0]], half: 1, gaps: [[1, 8, 12]] }] }, { terrain })),
    { terrain, city: { addWalls: (w) => walls.push(...w) } });
  const barred = (x, side) => walls.some((v, k) => k % 6 === 0 && walls[k + 1] * side > 0 && v <= x && x <= walls[k + 2]);
  assert.ok(barred(4, 1) && barred(16, 1) && barred(10, -1));
  assert.ok(!barred(10, 1));
});

const cross = (deck, decks, gaps = [], line = [[0, 0], [20, 0]]) => {
  const terrain = { ground: () => 3, deck, rideable: (x, y) => deck(x, y) !== null, step: () => .15, floors: [], built: [], addFloor: Terrain.prototype.addFloor, surface: Terrain.prototype.surface };
  const all = whole(lay({ walks: [], things: [{ kind: 'bridge', line, half: 1, gaps, decks }] }, { terrain }));
  stand(all, { terrain, city: { addWalls() {} } });
  const parts = [...all.squares.values()].flatMap((q) => q.things);
  const barred = (x, side) => all.walls.some((w) => w.some((v, k) => k % 6 === 0 && w[k + 1] * side > 0 && v <= x && x <= w[k + 2]));
  return { parts, barred, terrain, all };
};

test('only the uncovered boardwalk gets timbers, also on a map without deck intervals', () => {
  for (const exact of [true, false]) {
    assert.equal(cross(() => 10, exact ? [[0, 20]] : undefined).parts.length, 0);
    assert.deepEqual(cross(() => null, exact ? [] : undefined).parts.map((r) => r.line), [[[0, 0], [20, 0]]]);
    const { parts, barred } = cross((x) => x <= 6.37 ? 3.2 : null, exact ? [[0, 6.37]] : undefined, [[1, 2, 7], [-1, 10, 12]]);
    assert.equal(parts.length, 1);
    assert.ok(Math.abs(parts[0].line[0][0] - 6.37) < .001);
    assert.ok(!barred(4, -1) && !barred(6.8, 1) && barred(6.8, -1) && barred(11, 1) && !barred(11, -1));
  }
});

test('a deck between vertices cuts both guards and keeps the fork at its original distance', () => {
  for (const exact of [true, false]) {
    const { parts, barred } = cross((x) => x >= 7 && x <= 12 ? 3.2 : null, exact ? [[7, 12]] : undefined, [[1, 5, 8], [1, 9, 11], [-1, 10, 14]], [[0, 0], [0, 0], [5, 0], [18, 0], [20, 0]]);
    assert.equal(parts.length, 2);
    assert.deepEqual(parts.map((p) => p.line.map(([x]) => Math.round(x))), [[0, 5, 7], [12, 18, 20]]);
    assert.ok(barred(6, -1) && !barred(6, 1) && !barred(9, 1) && !barred(9, -1) && !barred(13, -1) && barred(13, 1));
    assert.ok(barred(15, -1) && barred(15, 1));
  }
});

test('the deck height extends past the drawn edge. Boards and their floor meet it from both sides', () => {
  const { parts, terrain, all } = cross((x) => x >= 5 && x <= 15 ? 4 : null, [[7, 13]]);
  assert.deepEqual(parts.map((r) => r.line), [[[0, 0], [7, 0]], [[13, 0], [20, 0]]]);
  terrain.rideable = (x) => x >= 6.5 && x <= 13.5;
  for (const sign of [1, -1]) {
    let z = 3.15;
    for (let i = 0; i <= 400; i++) {
      const x = sign > 0 ? i / 20 : 20 - i / 20, h = terrain.surface(x, 0, z + .6);
      assert.ok(Math.abs(z - h) <= .06, `step at ${x}: ${z} to ${h}`);
      if (x >= 7 && x <= 13) assert.ok(Math.abs(h - 4) <= .06);
      z = h;
    }
  }
  for (const w of all.walls) for (let i = 0; i < w.length; i += 6) assert.ok(w[i + 1] * w[i + 3] > 0);
});

test('an older map keeps a newly exposed paved fork open on its own side', () => {
  const terrain = { deck: (x) => x < 3 ? 3.15 : null, ground: () => 3 };
  const things = [{ kind: 'bridge', line: [[0, 0], [7, 0], [20, 0]], half: 1 }];
  const paved = [{ p: [[7, 0], [17, 4]], half: 1 }];
  const all = whole(lay({ things, paved, walks: [] }, { terrain }));
  const [side, a, b] = [...all.squares.values()][0].things[0].gaps[0];
  assert.equal(side, 1);
  assert.ok(a < 6.8 && b > 6.8, 'the shallow branch crosses the guard 2.8 m beyond the fork');
});

test('a short link between two decks stays up over the bank', () => {
  const { terrain } = cross((x) => x <= 8 || x >= 12 ? 4 : null, [[0, 8], [12, 20]]);
  for (let x = 8; x <= 12; x += .125) assert.ok(Math.abs(terrain.surface(x, 0, 4.6) - 4) <= .06);
});

test('a boardwalk measured before the tile arrives stands on the same bank as its boards', () => {
  let ready = false;
  const terrain = { ground: () => ready ? 3 : 3.6, deck: (x) => x >= 5 ? 3.2 : null, step: () => .15, rideable: (x) => x >= 5, floors: [], built: [], addFloor: Terrain.prototype.addFloor, surface: Terrain.prototype.surface };
  const city = { get came() { return Number(ready); }, there: () => ready, addWalls: () => [], dropWalls() {} }, scene = new Scene();
  const all = whole(lay({ walks: [], things: [{ kind: 'bridge', line: [[0, 0], [10, 0]], half: 1, decks: [[5, 10]] }] }, { terrain }));
  const side = Object.assign(new Trailside(), { squares: all.squares, scene, own: { terrain, city }, at: [1e9, 1e9] });
  side.update(5, 0);
  assert.equal(terrain.floors.length, 0, 'wait for the bank before installing the floor');
  ready = true;
  side.update(5, 0);
  assert.ok(terrain.floors.length && scene.children.length);
  assert.ok(Math.abs(terrain.surface(4.99, 0, 4) - 3.2) <= .02);
  side.update(900, 0);
  assert.equal(terrain.floors.length, 0);
  side.update(5, 0);
  assert.ok(Math.abs(terrain.surface(4.99, 0, 4) - 3.2) <= .02);
  side.update(900, 0);
});

test('a hollow between samples of the bank leaves no step under the first or last board', () => {
  const deck = (x, y) => x >= 7 && x <= 13 ? 3.6 - .14 * Math.exp(-(((y - .77) / .13) ** 2)) : null;
  const { all, terrain } = cross(deck, [[7, 13]]);
  for (const joint of all.joints) {
    const dir = joint.x === 7 ? -1 : 1;
    for (let j = 60; j <= 95; j++) {
      const y = j / 100, h = terrain.surface(joint.x + dir * .01, y, 4);
      assert.ok(Math.abs(h - deck(joint.x, y)) <= .02, `step at ${joint.x}, ${y}`);
      assert.ok(Math.abs(joint.height(y * dir) - h) <= .01, `board at ${joint.x}, ${y}`);
    }
  }
});

test('a walker already on a landing rises to the boards at their own offset', () => {
  const { terrain } = cross((x, y) => x >= 7 ? 3.6 + .2 * y : null, [[7, 20]]);
  const r = new Rider({}, terrain);
  r.walk = true; r.x = 6.5; r.y = .8; r.base = r.z = r.own = r.floor = 3.15;
  r.lifted(terrain.floors);
  assert.ok(r.z > 3.7);
  assert.equal(r.z, terrain.surface(r.x, r.y, 4));
});

test('a bridge overhead cannot draw the boards up to its railing', () => {
  const { all } = cross((x) => x >= 7 && x <= 13 ? 12 : null, [[7, 13]]);
  assert.deepEqual(all.joints, []);
  assert.deepEqual(all.floors, []);
  assert.equal(cross(() => 12, [[0, 0]]).all.joints.length, 0);
});

test('at either end a sloping deck carries the boards and wheels at both sides of the walk', () => {
  const { all, terrain } = cross((x, y) => x >= 7 && x <= 13 ? 3.9 + .24 * y : null, [[7, 13]]);
  assert.equal(all.joints.length, 2);
  for (const joint of all.joints) {
    const dir = joint.x === 7 ? -1 : 1;
    for (const y of [-1, -.5, 0, .5, 1]) {
      const deck = 3.9 + .24 * y;
      for (const s of [.01, .25, .72, 1]) assert.ok(Math.abs(terrain.surface(joint.x + s * dir, y, 5) - deck) <= .06, `floor at ${joint.x}, ${y}`);
      assert.ok(Math.abs(joint.height(y * dir) - deck) <= .06);
    }
  }
});

test('where the deck touches the end over a hollow, both the first board and the floor reach its height', () => {
  const { all, terrain } = cross((x) => x <= .4 ? 4.7 : null, [[0, 0]]);
  assert.equal(all.joints.length, 1);
  assert.ok(Math.abs(all.joints[0].z - 4.72) <= .06);
  assert.ok(Math.abs(terrain.surface(.5, 0, 4.7) - 4.72) <= .06);
});

test('where rails and floors are is known without building a single board', { skip }, () => {
  const own = Kit.prototype.take, T = { ground: () => 9, deck: () => null, floors: [], addFloor(f) { this.floors.push(f); } }; let made = 0, walls = 0; Kit.prototype.take = function (...a) { made++; return own.apply(this, a); };
  try { stand(whole(lay(d, { terrain: T, water: afloat(lakesOf(man)) })), { terrain: T, city: { addWalls: (a) => { walls += a.length; } } }); } finally { Kit.prototype.take = own; } assert.ok(walls > 100 && T.floors.length > 1); assert.equal(made, 0);
});
// Trails in a scene that keeps the order in which things come: for the tests below
const ink = new Proxy({}, { get: (o, k) => o[k] ?? (() => ink), set: (o, k, v) => { o[k] = v; return true; } }), canvas = () => { const page = globalThis.document; globalThis.document = { createElement: () => ({ getContext: () => ink }) }; return () => { globalThis.document = page; }; };
function stage(here) {
  const T = { ground: () => 9, deck: () => null, floors: [], addFloor: Terrain.prototype.addFloor, surface: Terrain.prototype.surface, rideable: () => false, built: [] }, W = Object.assign(Object.create(Solid.prototype), { walls: new Map(), built: [] }), scene = new Scene(), trees = { litter: new Litter() }, at = { shrubs: 0 }, undergrowth = { wood: new MeshBasicMaterial(), add: (l) => { at.shrubs += l.length; } };
  const t = new Trails(), work = t.growing(scene, raw('trails.bin'), { trees, terrain: T, man, city: W, undergrowth, here: () => here, lifted: (floors) => at.rider?.lifted(floors) }), squares = () => [...t.side.squares.values()];
  // what one bumps into or stands on belongs to a square that is drawn, and a square that is drawn has all of it
  const honest = (when) => { const ids = new Map(); for (const l of W.walls.values()) for (const w of l) { if (!ids.has(w.id)) ids.set(w.id, new Set()); ids.get(w.id).add(w); } let floors = 0; for (const q of squares()) { const seen = scene.children.includes(q.mesh); assert.equal(ids.get(q.id)?.size ?? 0, seen ? q.walls.length / 6 : 0, `${when}: walls of ${q.id}`); assert.equal(T.floors.filter((f) => q.floors.some(({ poly }) => poly === f.poly)).length, seen ? q.floors.length : 0, `${when}: floors of ${q.id}`); if (seen) floors += q.floors.length; } assert.equal(T.floors.length, floors, when); };
  return { t, T, W, scene, trees, undergrowth, at, work, squares, honest, near: (x, y) => squares().filter((q) => t.side.away(q, x, y) < 230) };
}
const first = (kind) => d.things.find((q) => q.kind === kind).at;
test('while the trails are put together nothing of them is there, and then rails and floors only with their boards', { skip }, () => {
  const back = canvas(); try {
    const [x, y] = first('deck'), s = stage([x, y]), was = s.trees.litter.trace; let steps = 0;
    for (;;) { const { done } = s.work.next(); steps++; assert.deepEqual([s.W.walls.size, s.at.shrubs, s.T.floors.length, s.scene.children.length, s.trees.litter.trace === was, s.undergrowth.beside], [0, 0, 0, 0, true, undefined], `after step ${steps}`); if (done) break; }
    assert.ok(steps > 20, `${steps} steps`); s.t.stand(x, y); assert.ok(s.W.walls.size && s.T.floors.length && s.trees.litter.trace !== was && s.undergrowth.beside); s.honest('at the start');
    for (const q of s.squares()) assert.equal(s.scene.children.includes(q.mesh), s.t.side.away(q, x, y) < 230, `the things around ${q.x}, ${q.y}`); for (const { at } of d.things.filter((q) => q.kind === 'deck')) assert.equal(s.undergrowth.beside(...at), 1, 'nothing grows through a lookout, also one far away');
  } finally { back(); }
});
test('a jump, while the trails are put together or later, builds one square at a time, the nearest first, and none stops anybody before it is drawn', { skip }, () => {
  const back = canvas(), { make } = Trailside.prototype; let made = 0; Trailside.prototype.make = function (q) { made++; return make.call(this, q); }; try {
    const [x, y] = first('deck'), [u, v] = first('panel'), here = d.things.filter((q) => q.kind === 'sign').map((q) => [...q.at]).find((q) => Math.hypot(q[0] - x, q[1] - y) > 900), s = stage(here); for (;;) { const before = made, { done } = s.work.next(); assert.ok(made - before <= 1); if (made === 1) here.splice(0, 2, x, y); if (done) break; }
    assert.ok(made > 2); assert.ok(s.near(x, y).length > 1 && s.near(x, y).every((q) => q.mesh), 'whoever jumped meanwhile finds everything there'); s.t.stand(x, y); s.honest('at the start');
    for (const [a, b] of [[9e3, 9e3], [u, v], [x, y], [9e3, 9e3], [x, y]]) {
      const all = s.near(a, b), missing = all.filter((q) => !q.mesh).length; for (let n = 0; n <= missing; n++) { const had = s.squares().filter((q) => q.mesh); s.t.update(a, b); s.honest(`${n + 1} pictures after a jump to ${a}, ${b}`); const came = s.squares().filter((q) => q.mesh && !had.includes(q)); assert.ok(came.length <= 1); if (n === 0 && all.some((q) => s.t.side.away(q, a, b) === 0)) assert.ok(all.some((q) => q.mesh && s.t.side.away(q, a, b) === 0), 'the nearest first'); }
      assert.ok(all.every((q) => q.mesh)); if (a === 9e3) assert.deepEqual([s.W.walls.size, s.T.floors.length], [0, 0]);
    }
  } finally { Trailside.prototype.make = make; back(); }
});
test('whoever already stands at a lookout when it comes is on its boards at once', { skip }, () => {
  const back = canvas(); try {
    const [x, y] = first('deck'), s = stage([x, y]); whole(s.work); for (const walk of [true, false]) { const r = s.at.rider = new Rider(s.W, s.T); r.walk = walk; r.place(x, y); if (walk) { assert.equal(r.z, 9); s.t.stand(x, y); } else { s.t.update(9e3, 9e3); r.place(x, y); assert.equal(r.z, 9); while (!s.T.floors.length) s.t.update(x, y); } const { z } = s.T.floors.find((f) => x > f.x0 && x < f.x1 && y > f.y0 && y < f.y1); assert.ok(z > 9.1); assert.deepEqual([r.z, r.base, r.floor], [z, z, z]); }
  } finally { back(); }
});
test('a lookout that comes leaves everybody alone who stands somewhere else, also in the middle of a step up', { skip }, () => {
  const back = canvas(); try {
    const [x, y] = first('deck'), s = stage([x, y]); s.T.floors.push({ poly: [[x + 30, y - 9], [x + 60, y - 9], [x + 60, y + 9], [x + 30, y + 9]], z: 9.12, slope: null, holes: null, up: 1.6, x0: x + 30, x1: x + 60, y0: y - 9, y1: y + 9 }); whole(s.work);
    const r = s.at.rider = new Rider(s.W, s.T); r.walk = true; r.place(x + 40, y); r.z = 9.03; r.base = r.floor = 9; s.t.stand(x, y); assert.ok(s.T.floors.length > 1); assert.deepEqual([r.z, r.base, r.floor], [9.03, 9, 9]);
  } finally { back(); }
});
test('the marsh enters with its flowers and in the colours of the day', { skip }, () => {
  const back = canvas(); try {
    const lake = lakesOf(man).find((l) => d.marsh.some((m) => m.lilies && Math.abs(Math.min(...m.p.filter((_, i) => !(i % 2))) - l.b[0]) < 40)), at = [(lake.b[0] + lake.b[2]) / 2, (lake.b[1] + lake.b[3]) / 2, 9, 1, 200], s = stage(at), { add } = s.scene; whole(s.work); let crowds = 0, flowers = 0;
    s.scene.add = function (...all) { for (const o of all) o.traverse((m) => { if (s.t.marsh.lakes.some((l) => l.crowds.includes(m)) && m.count) { crowds++; const t = m.geometry.attributes.tone; for (let i = 0; i < m.count; i++) assert.ok(t.getX(i) < .5 && t.getY(i) < .5, 'a white plant'); } if (m === s.t.marsh.bloom.m) flowers = m.count; }); return add.apply(this, all); };
    s.t.stand(...at); assert.ok(crowds >= 3, `${crowds} kinds of plants`); assert.ok(flowers > 50, `${flowers} flowers`); const { array } = s.t.marsh.lakes[0].crowds[0].geometry.attributes.tone, was = [...array]; s.t.update(...at); assert.equal(s.t.marsh.bloom.m.count, flowers); assert.deepEqual([...array], was, 'the first update changes nothing');
  } finally { back(); }
});
