// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Forest trails and named walks: true lengths, stops that lie on the way, words that come once, and things one can stand on.
import test from 'node:test'; import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib';
import { parse } from '../src/city/format.js'; import { afloat, lakesOf, read } from '../src/world/trails.js'; import { lay } from '../src/world/trailside.js'; import { Litter, WAYS } from '../src/world/litter.js'; import { km, label, Walks } from '../src/play/walks.js';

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
  const walls = [], T = { floors: [], ground: () => 9, deck: () => null, addFloor(f) { this.floors.push(f); } }, wet = afloat(lakesOf(man)), all = lay(d, { terrain: T, city: { addWalls: (a) => { for (let i = 0; i < a.length; i += 6) walls.push([...a.subarray(i, i + 6)]); } }, water: wet }); assert.ok(all.floors.length >= 2); assert.ok(walls.length > 8);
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
