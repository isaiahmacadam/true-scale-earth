// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The rooms you can walk into, in the real city: each one fits its building, lets a walker in and out through its door, keeps a bike
// outside, has seats that work, and leaves nothing behind when it closes.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib';
import { parse } from '../src/city/format.js'; import { around, man } from './world.js';
import { Rider } from '../src/play/rider.js'; import { Seats } from '../src/play/seats.js'; import { Room, open } from '../src/world/rooms.js'; import { CLIPS } from '../src/life/gait.js'; import { cook, rms } from '../src/sound/kitchen.js';

const read = (n) => { const b = gunzipSync(readFileSync(new URL(`../public/data/vancouver/${n}`, import.meta.url))); return parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); };
const { rooms } = JSON.parse(readFileSync(new URL('../cities/vancouver/rooms.json', import.meta.url))), idle = { go: 0, turn: 0 };

for (const spec of rooms) {
  const [x, y] = spec.at, { T, city } = await around({ x, y }, [], 60), id = `${Math.floor((x - man.grid[0]) / man.tile)}_${Math.floor((y - man.grid[1]) / man.tile)}`; city.near = () => [...city.tiles.values()];
  // the same tile once more with its shops, for the front
  let got; const send = globalThis.postMessage, get = globalThis.fetch; globalThis.postMessage = (o) => { got = o; }; globalThis.fetch = async (u) => new Response(readFileSync(new URL(u))); await globalThis.onmessage({ data: { init: { terrain: read('terrain.bin'), extent: man.extent, sea: man.seaLevel, shops: read('shops.bin'), rooms } } }); await globalThis.onmessage({ data: { id, near: true, body: true, url: new URL(`../public/data/vancouver/tiles/${id}.bin`, import.meta.url).href } }); globalThis.postMessage = send; globalThis.fetch = get;
  const s = got.shops.find((o) => Math.hypot(o.x - x, o.y - y) < 1), make = async () => { const r = new Room({ x: s.x - s.t[0] * s.W / 2, y: s.y - s.t[1] * s.W / 2, t: s.t, o: s.o, W: s.W, z: s.z, top: s.z + 3.5 }, spec); (await import(`../cities/vancouver/rooms/${spec.file}.js`)).build(r); return r; }, room = await make(), { door: d } = room, mid = (d.u0 + d.u1) / 2;
  const enter = () => { const shut = open(city, room, 'room'); T.addFloor({ poly: [[0, 0], [room.W, 0], [room.W, room.D], [0, room.D]].map((p) => room.map(...p)), z: s.z }); return () => { shut(); T.floors.pop(); }; };
  const at = (u, q, way) => { const r = new Rider(city, T); r.walk = true; r.place(...room.map(u, q), null, q > 0 ? s.z + .1 : undefined); r.a = room.heading(way); return r; }, go = (r, n = 240) => { let most = 0; for (let i = 0; i < n; i++) { const z = r.z; r.update(1 / 60, { go: 1, turn: 0 }); most = Math.max(most, Math.abs(r.z - z)); } return most; }, IN = -Math.PI / 2, OUT = Math.PI / 2;

  test(`${spec.file}: the front is where the list says, and the room fits inside the building`, () => {
    assert.ok(s, 'no shop front there'); const roof = [...city.roofs.values()].flat(), inside = (px, py) => roof.some((f) => { let c = false; for (const p of f.rings) for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if ((p[i + 1] > py) !== (p[j + 1] > py) && px < (p[j] - p[i]) * (py - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) c = !c; return c && f.top > s.z + room.H; });
    for (let u = .2; u < room.W; u += .8) for (let q = .3; q <= room.D; q += .8) assert.ok(inside(...room.map(u, q)), `${u.toFixed(1)}, ${q.toFixed(1)} is outside`);
  });
  test(`${spec.file}: no wall of the building stands in it, the plain one that is seen from afar neither`, () => {
    const { pos: p, idx: I } = got.build; for (let i = 0; i < I.length; i += 3) { const c = [0, 1, 2].map((k) => room.own(p[I[i + k] * 3] + got.x, got.y - p[I[i + k] * 3 + 2])), h = Math.min(...[0, 1, 2].map((k) => p[I[i + k] * 3 + 1])); if (h > s.z + room.H || Math.max(...[0, 1, 2].map((k) => p[I[i + k] * 3 + 1])) < s.z + .1) continue; const u = c.map((v) => v[0]), q = c.map((v) => v[1]); assert.ok(Math.max(...u) < .3 || Math.min(...u) > room.W - .3 || Math.max(...q) < .3 || Math.min(...q) > room.D, `a wall from ${c[0].map((v) => v.toFixed(1))} to ${c[1].map((v) => v.toFixed(1))}`); }
  });
  test(`${spec.file}: closed it is a wall, open you walk in and out again, and a bike stays on the street`, () => {
    const before = at(mid, -2, IN); go(before); assert.ok(room.own(before.x, before.y)[1] < 0, 'through a closed front');
    const shut = enter(), r = at(mid, -2, IN), step = go(r, 150); let [, q] = room.own(r.x, r.y); assert.ok(q > d.q + .6, `came as far as ${q.toFixed(2)}`); assert.ok(Math.abs(r.z - s.z) < .03, 'not on the floor'); assert.ok(step < .12, `a jolt of ${step.toFixed(2)} m`); r.a = room.heading(OUT); go(r, 200); [, q] = room.own(r.x, r.y); assert.ok(q < -.5, 'no way out');
    const bike = at(mid, -4, IN); bike.walk = false; go(bike, 200); assert.ok(room.own(bike.x, bike.y)[1] < 0, 'rode in'); shut(); const after = at(mid, -2, IN); go(after); assert.ok(room.own(after.x, after.y)[1] < 0, 'still open after it closed'); assert.equal(T.floors.length, 0);
  });
  test(`${spec.file}: nobody walks through its walls or gets stuck in it`, () => {
    const shut = enter(); for (let k = 0; k < 24; k++) { const r = at(mid, d.q + 1.6, 0); r.a = k / 24 * Math.PI * 2; for (let i = 0; i < 900; i++) { r.update(1 / 60, { go: 1, turn: 0 }); if (i % 90 === 0) r.a += 1.1 + k; const [u, q] = room.own(r.x, r.y); assert.ok(q < 0 || (u > .2 && u < room.W - .2 && q < room.D - .2), `at ${u.toFixed(1)}, ${q.toFixed(1)}`); } } shut();
  });
  test(`${spec.file}: every seat can be taken, faces something, and lets you up again`, () => {
    const shut = enter(); for (const t of room.seats) { const r = at(0, 1, 0); r.place(...t.up, null, s.z + .1); for (let i = 0; i < 20; i++) r.update(1 / 60, idle); assert.ok(Math.hypot(r.x - t.up[0], r.y - t.up[1]) < .12, `no room to stand beside the seat at ${room.own(t.x, t.y).map((v) => v.toFixed(2))}`); const S = new Seats(r, city, T); S.extra = [t]; const f = S.find(); assert.ok(f, `seat at ${room.own(t.x, t.y).map((v) => v.toFixed(2))} is never offered`); S.sit(f, true); S.step(.1); S.rise(); S.step(.1); assert.ok(!S.on); for (let i = 0; i < 20; i++) r.update(1 / 60, idle); assert.ok(Math.hypot(r.x - t.up[0], r.y - t.up[1]) < .12, 'pushed away after standing up'); } shut();
  });
  test(`${spec.file}: who is in it has a movement that exists and a place of their own`, () => { room.people.forEach((p, i) => { assert.ok(CLIPS[p.clip], p.clip); assert.ok(p.u > 0 && p.u < room.W && p.q > 0 && p.q < room.D); room.people.forEach((o, j) => assert.ok(j <= i || Math.hypot(o.u - p.u, o.q - p.q) > .5)); }); });
  test(`${spec.file}: it is light enough for a phone, and its shadows are worked out`, () => { for (const _ of room.shades()); assert.ok(room.floor.data.every(Number.isFinite)); const g = room.kit.build(); assert.ok(g.index.count / 3 < 60000, `${g.index.count / 3} triangles`); assert.ok(g.attributes.position.array.every(Number.isFinite)); });
  if (room.tick) test(`${spec.file}: its sounds have their level and no click`, () => {
    const own = {}; room.tick({ room, at: () => ({ x: 0, y: 0, z: 0 }), sound: { learn: (n, r) => { own[n] = r; }, play() {}, voice: () => ({ stop() {} }) } })(null);
    for (const [n, r] of Object.entries(own)) { const d = cook(n, r); let peak = 0, step = 0; d.forEach((v, i) => { peak = Math.max(peak, Math.abs(v)); if (i) step = Math.max(step, Math.abs(v - d[i - 1])); }); assert.ok(d.every(Number.isFinite), n); assert.ok(Math.abs(20 * Math.log10(rms(d)) - r.level) < 2.5, `${n}: level ${20 * Math.log10(rms(d))}`); assert.ok(peak < .9, `${n}: peak ${peak}`); assert.ok(r.loop ? Math.abs(d[0] - d.at(-1)) <= step : Math.abs(d[0]) < .002 && Math.abs(d.at(-1)) < .002, `${n}: a click`); }
  });
}
