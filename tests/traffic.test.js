// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Runs the traffic without a screen and checks that it flows and never drives through anything.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { parse } from '../src/city/format.js';
import { CYCLE, Network } from '../src/life/network.js';
import { Traffic } from '../src/life/traffic.js';
import { drivingShare } from '../src/life/day.js';

export const read = (name, city = 'vancouver') => { const b = gunzipSync(readFileSync(new URL(`../public/data/${city}/${name}.bin`, import.meta.url))); return parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); };
const flat = { ground: () => 0, surface: () => 0 };
const net = new Network(read('network'));
const overlap = (a, b) => { // two car outlines, shrunk by 15 cm
  for (const [p, q] of [[a, b], [b, a]]) for (const ang of [p.a, p.a + Math.PI / 2]) { const c = Math.cos(ang), s = Math.sin(ang), ext = (v) => Math.abs(Math.cos(v.a - ang)) * (v.l / 2 - .15) + Math.abs(Math.sin(v.a - ang)) * .8; if (Math.abs((p.x - q.x) * c + (p.y - q.y) * s) > ext(p) + ext(q)) return false; } return true;
};

export function run({ level = 'heavy', at = [330, 430], seconds = 240, me = null } = {}) {
  const t = new Traffic(net, flat); t.set(level); const player = { x: at[0], y: at[1], a: 0, v: 0, ...me }; const dt = 1 / 30, hits = new Map(); let sum = 0, n = 0, stuck = 0, red = 0, worst = 0, onMe = 0;
  for (let i = 0; i < seconds * 30; i++) {
    const before = t.cars.map((v) => [v, v.e, v.t ? 1 : v.s + v.nose - v.e.stop]); t.update(dt, player);
    for (const [v, e, d] of before) if (d < 0 && e.sig >= 0 && (v.t || v.e !== e || v.s + v.nose - e.stop >= 0) && v.nt.angle > -.6 && net.light(e.sig, e.phase, t.time - 1)[0] === 2 && net.light(e.sig, e.phase, t.time)[0] === 2) red++;
    if (i % 5) continue; const c = t.cars; for (let a = 0; a < c.length; a++) { sum += c[a].v; n++; worst = Math.max(worst, c[a].wait); if (c[a].wait > 90) stuck++; const d = Math.hypot(c[a].x - player.x, c[a].y - player.y); if (d < 1 && !me?.ghost) onMe++; for (let b = a + 1; b < c.length; b++) if (Math.abs(c[a].x - c[b].x) < 12 && Math.abs(c[a].y - c[b].y) < 12 && overlap(c[a], c[b])) { const k = c[a].id + ',' + c[b].id; hits.set(k, (hits.get(k) || 0) + 1); } }
  }
  return { cars: t.cars.length, mean: sum / n * 3.6, hits: hits.size, long: [...hits.values()].filter((v) => v > 6).length, stuck: stuck / n, worst, red, onMe, t };
}

if (process.env.LOOK) for (const at of [[330, 430], [-700, 300], [900, -200], [-300, -900], [0, 0]]) { const t0 = performance.now(), r = run({ at }); delete r.t; console.log(at, r, Math.round(performance.now() - t0), 'ms'); }
else {
  test('heavy traffic keeps moving and does not overlap', () => { const r = run({ seconds: 120 }); assert.ok(r.cars > 40, `cars ${r.cars}`); assert.ok(r.mean > 8, `mean ${r.mean}`); assert.ok(r.long <= 2, `overlaps ${r.long}`); assert.equal(r.red, 0); });
  // Lights on their own, short streets between two lights, wide junctions and bridge ramps, all over the city. ALL=1 looks every 460 m.
  const some = [[-1380, -1900], [-1380, 600], [-920, -900], [-920, 100], [-460, -1400], [-460, -900], [-460, 100], [0, -400], [460, -1900], [460, -400], [1380, -900], [1840, 100]], all = []; for (let x = -2300; x <= 2300; x += 460) for (let y = -1900; y <= 2100; y += 500) all.push([x, y]);
  for (const at of process.env.ALL ? all : some) test(`nobody drives through a red light near ${at}`, () => { assert.equal(run({ at, seconds: 90 }).red, 0); });
  test('no car drives to where a road ends, and one that is there stands still', () => {
    for (const e of net.edges) if (!e.inner && !e.dead) assert.ok(e.on.length && e.on.every((t) => !t.e.dead), `street ${e.id}`); const dead = net.edges.filter((e) => e.dead); assert.ok(dead.length > 100, `${dead.length}`);
    const t = new Traffic(net, flat); t.set('heavy'); const me = { x: -1226, y: 1040, a: 0, v: 0 }; for (let i = 0; i < 60 * 30; i++) { t.update(1 / 30, me); for (const v of t.cars) assert.ok(!v.e.dead && !v.lost, `a car on street ${v.e.id}, which leads nowhere`); }
    const v = t.cars.find((v) => !v.t && v.e.L > 60), e = dead.find((e) => e.L > 60); t.cars = [v]; Object.assign(v, { e, lane: 0, lat: net.lane(e, 0), s: 20, v: 8, last: null, from: null, was: undefined }); t.choose(v); t.populate = () => {}; e.line.at(20, v.lat, me); t.was = [me.x, me.y]; me.ghost = true; let was = v.s; for (let i = 0; i < 40 * 30; i++) { t.update(1 / 30, me); assert.ok(v.s >= was, 'it rolls back'); was = v.s; } assert.ok(v.v < .01 && v.s > e.L - 9 && v.s <= e.L - 3, `${v.s} of ${e.L}, ${v.v} m/s`);
  });
  test('a road that is cut in two on the map goes on', () => { const P = {}, ends = net.edges.filter((e) => !e.inner && !e.next.length).map((e) => { e.line.at(e.L, 0, P); return [P.x, P.y, e]; }); for (const [x, y, e] of ends) for (const f of net.edges) if (f.a !== e.b && !f.inner) { f.line.at(0, 0, P); assert.ok(Math.hypot(P.x - x, P.y - y) > .5, `street ${e.id} ends where ${f.id} begins, at ${x.toFixed(0)}, ${y.toFixed(0)}`); } });
  // Long queues for ever, before: two cars that each waited for the other, a side street that nobody let in, a car that could not leave a junction again.
  for (const at of [[-2060, 920], [-940, 1560], [-380, 3720], [-940, 4280]]) test(`nobody waits for ever near ${at}, and no car hops`, () => {
    const t = new Traffic(net, flat), me = { x: at[0], y: at[1], a: 0, v: 0, ghost: true }, was = new Map(); t.set('heavy'); let most = 0, hop = 0; for (let i = 0; i < 180 * 30; i++) { t.update(1 / 30, me); for (const v of t.cars) { const p = was.get(v.id); if (p) { hop = Math.max(hop, Math.hypot(v.fx - p[0], v.fy - p[1]) - v.v / 30); p[2] = v.v < .05 ? p[2] + 1 / 30 : 0; p[0] = v.fx; p[1] = v.fy; most = Math.max(most, p[2]); } else was.set(v.id, [v.fx, v.fy, 0]); } }
    assert.ok(most < 90, `${most.toFixed(0)} s`); assert.ok(hop < .4, `${hop.toFixed(2)} m`);
  });
  test('nobody is ever touched, standing in a lane or riding along', () => { for (const me of [{}, { v: 7, a: 2.4 }]) { const r = run({ at: [330, 430], seconds: 60, me }); assert.equal(r.onMe, 0); } const e = net.edges.find((e) => e.lanes > 1 && e.L > 150 && e.kmh === 50), A = {}; e.line.at(80, net.lane(e, 0), A); assert.equal(run({ at: [A.x, A.y], seconds: 90 }).onMe, 0); });
  test('no car appears next to you, also after a jump on the map', () => { const t = new Traffic(net, flat), me = { x: 330, y: 430, a: 0, v: 0 }; t.set('heavy'); for (let i = 0; i < 600; i++) { if (i === 300) me.x += 120; const old = new Set(t.cars.map((v) => v.id)); t.update(1 / 30, me); for (const v of t.cars) if (!old.has(v.id)) assert.ok(Math.hypot(v.x - me.x, v.y - me.y) > 35); } });
  test('the setting and the hour decide how many cars drive', () => { const n = (level, share) => { const t = new Traffic(net, flat); t.set(level); t.share = share; t.update(1 / 30, { x: 330, y: 430, a: 0, v: 0 }); return t.cars.length; }; assert.equal(n('none', 0), 0); assert.ok(n('light', drivingShare('light', 17)) < .6 * n('heavy', drivingShare('heavy', 17))); assert.ok(n('heavy', drivingShare('heavy', 3)) < .2 * n('heavy', drivingShare('heavy', 17))); });
  test('people get a walk light only while the cars they cross have red, with time to reach the other side', () => {
    let n = 0; for (const w of net.walks) { if (w.kind !== 1 || w.ctrl < 0) continue; let go = 0; for (let t = 0; t < CYCLE; t += .5) if (net.mayWalk(w, t)) { go++; for (let u = 0; u < Math.min(w.line.L / 1.2, 20); u += .5) assert.equal(net.light(w.ctrl, 1 - w.phase, t + u)[0], 2); } if (go) n++; } assert.ok(n > 300, `${n}`);
  });
  test('after a race cars come from where you do not see them', () => {
    for (const [x, y] of [[330, 430], [-700, 300]]) {
      const t = new Traffic(net, flat), me = { x, y, a: 0, v: 0 }; t.share = drivingShare('heavy', 17); t.set('none'); t.update(1 / 30, me); t.back('heavy', me); const known = new Set();
      for (let i = 0; i < 30 * 30; i++) { t.update(1 / 30, me); for (const v of t.cars) { if (known.has(v)) continue; known.add(v); const d = Math.hypot(v.x - x, v.y - y); assert.ok(d > 80, `a car appears at ${d.toFixed(1)} m`); } }
      assert.ok(known.size > 10, `only ${known.size} came`);
    }
  });
}
