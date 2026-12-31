// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Lets people walk around the real streets without a screen: they stay out of walls and off the road, wait at a red light, and make room for you.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { around, man } from './world.js';
import { gunzipSync } from 'node:zlib';
import { parse } from '../src/city/format.js';
import { Network } from '../src/life/network.js';
import { People } from '../src/life/people.js';
import { CLIPS, bones, table } from '../src/life/gait.js';
import { Footwork } from '../src/life/footwork.js';

const read = (name) => { const b = gunzipSync(readFileSync(new URL(`../public/data/vancouver/${name}.bin`, import.meta.url))); return parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); };
const place = JSON.parse(readFileSync(new URL('../cities/vancouver/people.json', import.meta.url))), net = new Network(read('network'));
const robson = [-60, 60], { T, city, streets } = await around({ x: robson[0], y: robson[1] }, [], 200);
const make = (seed = 7) => { for (const w of net.walks) w.done = w.ok = false; const P = new People({ net, city, terrain: T, streets, place, man, seed }); P.set('heavy'); P.feet = new Footwork(P); return P; };
const now = { hour: 13, day: 357, rain: 0 }, me = (o) => ({ x: robson[0], y: robson[1], z: T.ground(...robson), a: 0, look: 0, v: 0, walk: true, high: 0, ...o });
const spot = (p) => [p.x + p.ox, p.y + p.oy];

test('people fill a busy street and stay out of the walls and off the road', () => {
  const P = make(), you = me(); let walls = 0, road = 0, n = 0, far = 0; const start = new Map();
  for (let i = 0; i < 30 * 60; i++) { P.update(1 / 30, you, now); if (i === 60) for (const p of P.list) start.set(p, spot(p)); if (i % 10) continue; const across = new Set(P.crossing.map((c) => `${c.x},${c.y}`)); for (const p of P.list) { if (p.with || p.d > 120) continue; n++; const [x, y] = spot(p); assert.ok(Number.isFinite(x + y + p.z)); if (!P.free(x, y, p.z, .1)) walls++; if (city.step(x, y) === 0 && !across.has(`${p.x},${p.y}`) && !p.w.roads.some((r) => p.s > r[0] - 2 && p.s < r[1] + 2)) road++; } }
  for (const [p, a] of start) if (!p.gone && !p.still && Math.hypot(p.x - a[0], p.y - a[1]) > 25) far++;
  assert.ok(P.list.length > 60, `only ${P.list.length} people`); assert.ok(far > 25, `only ${far} got anywhere`); assert.ok(walls / n < .002, `in a wall ${walls} of ${n}`); assert.ok(road / n < .01, `on the road ${road} of ${n}`);
});

test('nobody starts across at a red light', () => {
  const P = make(), was = new Map(); let starts = 0, bad = 0;
  for (let i = 0; i < 30 * 240; i++) { P.update(1 / 30, me(), now); for (const p of P.list) { if (p.with) continue; const on = p.w.kind === 1 && p.w.ctrl >= 0 && p.ready ? p.w : null; if (on && was.get(p) !== on) { starts++; if (net.light(on.ctrl, on.phase, P.time)[0]) bad++; } was.set(p, on); } }
  assert.ok(starts > 5, `only ${starts} crossings`); assert.equal(bad, 0);
});

function pass(seed, kmh, walk, least) {
  const P = make(seed); let close = 9; const w = net.around(net.wgrid, ...robson, 80).filter((v) => v.kind !== 1 && v.line.L > 40); P.update(1 / 30, me(), now); const q = {};
  for (const line of w.filter((v) => v.ok).slice(0, 5)) for (let s = 0; s < line.line.L; s += kmh / 3.6 / 30) { line.line.at(s, 0, q); P.update(1 / 30, me({ x: q.x, y: q.y, z: T.ground(q.x, q.y), a: q.a, look: q.a, v: kmh / 3.6, walk }), now); for (const p of P.list) { if (Math.abs(p.z - T.ground(q.x, q.y)) > 2 || !P.feet.manners.spared(p)) continue; const [x, y] = spot(p); close = Math.min(close, Math.hypot(x - q.x, y - q.y)); } }
  assert.ok(close >= least, `${close.toFixed(2)} m at ${kmh} km/h`);
}

test('people make room, on foot and at full speed, and children and elders always do', () => {
  for (const [kmh, walk, least] of [[6, true, .55], [40, true, .55], [60, false, .8]]) pass(7, kmh, walk, least);
});

test('after a race people walk in from afar, and nobody appears beside you', () => {
  for (const seed of [7, 11, 23]) {
    const P = make(seed), you = me({ walk: false }); P.set('none'); P.update(1 / 30, you, now); P.back('heavy', you); const known = new Set();
    for (let i = 0; i < 30 * 20; i++) {
      P.update(1 / 30, you, now);
      for (const p of P.list) { if (known.has(p)) continue; known.add(p); const [x, y] = spot(p), d = Math.hypot(x - you.x, y - you.y); assert.ok(d > 35, `somebody appears at ${d.toFixed(1)} m`); }
    }
    assert.ok(known.size > 20, `only ${known.size} came`);
  }
});

test('an elder has room when a rider arrives at 60 km/h (seed 211)', () => pass(211, 60, false, .8));

test('people follow the setting, the hour and the rain', () => {
  const count = (level, o) => { const P = make(); P.max = 900; P.set(level); P.update(1 / 30, me(), { ...now, ...o }); return P.want ?? 0; };
  const busy = count('heavy'); assert.equal(count('none'), 0); assert.ok(count('light') < busy); assert.ok(count('heavy', { hour: 4 }) < busy / 3); assert.ok(count('heavy', { rain: 1 }) <= busy);
  const P = make(); P.update(1 / 30, me(), { ...now, rain: 1 }); assert.ok(P.list.filter((p) => p.holds === 'umbrella').length > P.list.length * .2);
});

test('every movement is whole', () => {
  const t = table(); assert.equal(t.d.length, t.w * t.h * 4); for (const [name, c] of Object.entries(CLIPS)) for (let i = 0; i < 8; i++) { const m = bones(c.pose(i / 8)); for (const b of m) for (const v of [b.r, b.p].flat(3)) assert.ok(Number.isFinite(v), name); }
});

test('nobody hangs in the air or sinks into the ground, on a slow device either', () => {
  for (const fps of [10, 30]) {
    const P = make(), dt = 1 / fps; let n = 0, off = 0, worst = 0; for (let i = 0; i < fps * 40; i++) { P.update(dt, me(), now); if (i > fps) for (const p of P.list) if (p.d < 45 && !p.moves) { const gap = Math.abs(p.z - T.surface(p.x + p.ox, p.y + p.oy, p.z + .7)); n++; worst = Math.max(worst, gap); if (gap > .05) off++; } }
    assert.ok(n > 1000, `${n} looks`); assert.ok(off / n < .006, `${(off / n * 100).toFixed(1)}% of the time off the ground at ${fps} pictures a second`); assert.ok(worst < .2, `${worst.toFixed(2)} m off the ground at ${fps} pictures a second`);
  }
});

test('ordinary walking parties arrive alone, as two adults or with a child', () => {
  const P = make(), you = me({ ghost: true });
  P.update(1 / 30, you, now);
  P.seats = [];
  const w = { ...P.walks.find(v => v.kind !== 1 && v.line.L > 40), area: { who: { visit: 1 } } };
  const n = 10000, counts = [0, 0, 0];
  for (let i = 0; i < n; i++) {
    P.list.length = 0;
    P.arrive(w, w.line.L / 2, you);
    const [p, q] = P.list;
    assert.ok(p && !p.still && P.list.length <= 2);
    if (q) assert.equal(q.with, p);
    counts[q ? q.child ? 2 : 1 : 0]++;
  }
  for (const [i, share] of [.80, .17, .03].entries()) assert.ok(Math.abs(counts[i] / n - share) < .015, counts.join(', '));
});
