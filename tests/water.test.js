// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The waves that move things are the waves that are drawn, and water that is stirred behaves: it spreads, fades and rests.
import test from 'node:test'; import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs'; import { COUNT, WAKES, exposed, phases, sea, settle, swell } from '../src/world/swell.js'; import { lay, trail } from '../src/world/wakes.js'; import { CELL, N, Ripples, SIZE } from '../src/world/ripples.js'; import { VEHICLES } from '../src/play/vehicles.js'; import { Rider } from '../src/play/rider.js'; import { float } from '../src/play/flight.js';

const lake = { water: () => 0 }, half = { water: (x) => (x < 0 ? null : 0) }, still = () => { Object.assign(sea, { t: 0, size: 1, toward: .1, shelter: null }); };
// the sum the shader does, from the four numbers of each wave
const drawn = (x, y) => { const out = Array.from({ length: COUNT }, () => ({ set(...v) { this.v = v; } })); phases(out); return out.reduce((h, { v: [kx, kz, at, high] }) => h + high * Math.sin(x * kx - y * kz + at), 0) * exposed(x, y); };

test('the shader and the game see the same wave, at any time and with any setting', () => { for (const t of [0, 3.7, 4000, 90000]) for (const size of [1, 2.5]) { Object.assign(sea, { t, size, toward: 1.1, shelter: null }); for (const [x, y] of [[0, 0], [812, -433], [-2300, 1900]]) assert.ok(Math.abs(swell(x, y) - drawn(x, y)) < 1e-6 * size + 1e-7, `${swell(x, y)} and ${drawn(x, y)}`); } still(); });
test('harbour waves: a few hands high, moving, and calmer near land', () => {
  let high = 0; for (let i = 0; i < 4000; i++) high = Math.max(high, Math.abs(swell(i * 7.3, i * 3.1, i * .7))); assert.ok(high > .12 && high < .3, `${high} m`); assert.ok(Math.abs(swell(10, 10, 0) - swell(10, 10, 1.5)) > .003);
  settle({ e: [-2000, -2000, 2000, 2000], water: half.water }); assert.ok(exposed(30, 0) < .3 && exposed(1500, 0) > .95 && exposed(300, 0) > exposed(100, 0), `${exposed(30, 0)} ${exposed(1500, 0)}`); still();
});
test('a small basin and a marina are calm, a wide bay is not, up to its shore', () => {
  // land with a harbour 1.2 km wide in the west, a basin 60 m wide that opens to it, and a marina in the south of the harbour; four boats at anchor in the middle
  const water = (x, y) => (x < 0 || (x < 180 && Math.abs(y) < 30) ? 0 : null), boats = []; for (let x = -400; x < -100; x += 9) for (let y = -900; y < -700; y += 14) boats.push(x, y, 0, 8, 3, 0); for (let i = 0; i < 4; i++) boats.push(-600 + i * 45, 300, 0, 12, 4, 0);
  const s = settle({ e: [-1200, -1200, 1200, 1200], water, man: { boats } }), room = (x, y) => s.room[Math.floor((y - s.y) / s.cell) * s.w + Math.floor((x - s.x) / s.cell)] / 255; still();
  assert.ok(room(140, 0) < .2, `basin ${room(140, 0)}`); assert.ok(room(-250, -800) < .2, `marina ${room(-250, -800)}`); assert.equal(room(-550, 300), 1, 'boats at anchor'); assert.ok(room(-20, 600) > .8, `straight shore ${room(-20, 600)}`); assert.equal(room(-3000, 0), 1, 'outside of the city');
});
test('whatever draws ripples knows how wide the water is', () => {
  const dir = new URL('../src/world/', import.meta.url); for (const f of readdirSync(dir)) for (const [, args] of readFileSync(new URL(f, dir), 'utf8').matchAll(/= ruffle\(((?:[^()]|\([^()]*\))*)\)/g)) assert.equal(args.replace(/\([^()]*\)/g, '').split(',').length, 4, `${f}: ${args}`);
});
test('a knock sends out a ring that spreads, fades and comes to rest', () => {
  const r = new Ripples(lake); r.follow(0, 0); r.knock(0, 0, 1, -4); let far = 0, high = 0; for (let t = 0; t < 4; t += 1 / 60) { r.update(1 / 60); far = Math.max(far, Math.abs(r.height(10, 0))); high = Math.max(high, Math.abs(r.height(0, 0))); } assert.ok(high > .1 && high < 2, `${high} m`); assert.ok(far > .005 && far < high, `${far} m`);
  const a = r.height(8, 0), b = r.height(0, 8); assert.ok(Math.abs(a - b) < .02, 'as round as it can be'); for (let t = 0; t < 12; t += 1 / 60) r.update(1 / 60); assert.ok(r.awake < 0 && r.data.every((v) => v === 0), 'at rest');
});
test('it stays calm and finite whatever is thrown at it, at 20 or 144 pictures a second', () => { for (const dt of [1 / 20, 1 / 60, 1 / 144]) { const r = new Ripples(lake); for (let t = 0, x = 0; t < 6; t += dt) { x += 60 * dt; r.follow(x, x * .3); for (let k = 0; k < 4; k++) { r.press(x - k, x * .3, .75, .4, dt); r.knock(x - k, x * .3 + 1, .7, k % 2 ? 3 : -3); r.churn(x, x * .3, 1, 1); } r.update(dt); } let most = 0; for (const h of r.h) most = Math.max(most, Math.abs(h)); assert.ok(most < 6, `${most} m`); assert.ok(r.foam.every((f) => f >= 0 && f <= 1)); } });
test('the square of water moves along without moving the waves in it', () => { for (const [dx, dy] of [[12, 0], [-12, 0], [0, 12], [0, -12], [9, -17], [-14, 11]]) { const r = new Ripples(lake); r.follow(0, 0); r.each(3, -2, 1.5, (i, w) => { r.h[i] = w; r.foam[i] = w; }); const was = [[3, -2], [4, -2], [3, -3.2]].map(([x, y]) => r.height(x, y)); r.follow(dx, dy); [[3, -2], [4, -2], [3, -3.2]].forEach(([x, y], i) => assert.ok(Math.abs(r.height(x, y) - was[i]) < 1e-6, `${dx} ${dy}: ${r.height(x, y)} instead of ${was[i]}`)); assert.ok(Math.abs(r.x + SIZE / 2 - dx) <= CELL * 4 + .01); assert.equal(r.h.length, N * N); } });
test('land stays dry', () => { const r = new Ripples(half); r.follow(0, 0); r.knock(2, 0, 1, -5); for (let t = 0; t < 2; t += 1 / 60) r.update(1 / 60); for (let x = -20; x < -1; x++) assert.equal(r.height(x, 0), 0); assert.ok(Math.abs(r.height(4, 0)) > 0); });
test('a plane at rest goes up and down with the waves under it and leans with them', () => {
  const r = new Rider({ man: { seaLevel: 0, extent: [-2000, -2000, 2000, 2000] }, wallsNear: () => [], near: () => [] }, { ground: () => -9, deck: () => null, surface: () => -9 }); r.spec = VEHICLES.seaplane; let t = 0; r.sky = { sea: 0, e: [-2000, -2000, 2000, 2000], water: () => 0, top: () => 0, deck: () => null, run: () => 700, dock: () => false, inCity: () => true, wave: (x, y) => .3 * Math.sin(x * .2 + y * .1 - t * 1.4) }; float(r, 0, 0, 0);
  let low = 9, high = -9, off = 0, lean = 0; for (; t < 30; t += 1 / 60) { r.update(1 / 60, { go: 0, turn: 0, sharp: 0, fast: false, pitch: 0 }); if (t > 5) { low = Math.min(low, r.z); high = Math.max(high, r.z); off = Math.max(off, Math.abs(r.z - r.sky.wave(r.x, r.y))); lean = Math.max(lean, Math.abs(r.lean)); } } assert.ok(high - low > .35, `${high - low} m`); assert.ok(off < .16, `${off} m away from the surface`); assert.ok(lean > .008 && lean < .1, `${lean}`);
});
test('all lakes of a map are one order, each at its own height and facing up', async () => {
  const { waterMeshes } = await import('../src/world/water.js'), man = { extent: [0, 0, 400, 400], seaLevel: 0, lakes: [] }, none = waterMeshes(man).length, l = waterMeshes({ ...man, lakes: [{ z: 3, p: [0, 0, 10, 0, 10, 10, 0, 10] }, { z: 7, p: [50, 50, 50, 60, 60, 60, 60, 50] }] }); assert.equal(l.length, none + 1);
  const g = l.find((m) => m.geometry.index?.count === 12 && m.geometry.attributes.position.count === 8).geometry, P = g.attributes.position, I = g.index; assert.deepEqual([P.getY(0), P.getY(4)].map((y) => +y.toFixed(2)), [3.22, 7.22]);
  for (let i = 0; i < 12; i += 3) { const [a, b, c] = [0, 1, 2].map((k) => [P.getX(I.getX(i + k)), -P.getZ(I.getX(i + k))]); assert.ok((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) > 0); }
});
test('boats under way leave a wake that points where they go, and the nearest ones are drawn', () => {
  const out = Array.from({ length: WAKES * 2 }, () => ({ set(...v) { [this.x, this.y, this.z, this.w] = v; } })), fleet = Array.from({ length: 7 }, (_, i) => ({ x: i * 100, y: 0, a: Math.PI / 2, v: i === 2 ? 0 : 3 })); trail(fleet, 3, 2.9); const go = (s, dt = .05) => { for (let t = 0; t < s; t += dt) { for (const b of fleet) b.y += b.v * dt; lay(out, 0, fleet[0].y, dt); } };
  lay(out, 0, 0, 0); assert.ok(out.every((o, i) => i % 2 === 0 || o.w === 0), 'none at once'); go(20);
  assert.deepEqual([0, 2, 4].map((i) => Math.round(out[i].x)), [0, 100, 300]); assert.ok(out[1].w > .99 && Math.abs(out[0].z) < 1e-6 && Math.abs(out[0].w + 1) < 1e-6 && Math.abs(out[0].y + fleet[0].y) < 1e-6); assert.ok(out[7].w < out[5].w, 'the last one is about to go');
  fleet[0].v = -3; go(20); assert.ok(out[0].w > .99, 'backwards'); fleet[0].v = 3; go(20); for (let i = 0; i < 100; i++) { fleet[0].a += .003; lay(out, 0, fleet[0].y, .05); } assert.ok(out[1].z > .005 && out[1].z <= .03, `${out[1].z}`);
  for (const b of fleet) b.v = 0; go(20); assert.ok(out.every((o, i) => i % 2 === 0 || o.w === 0), 'gone when they lie still');
});
test('the sea of the city and the open sea around it are one drawing order, without a hole and without lying twice anywhere', async () => {
  const { waterMeshes } = await import('../src/world/water.js'), l = waterMeshes({ extent: [-4600, -3300, 2600, 5100], seaLevel: 1.5, lakes: [] }); assert.equal(l.length, 2); assert.equal(l[1], l.fine);
  const { position: p } = l[0].geometry.attributes, i = l[0].geometry.index; let area = 0; for (let t = 0; t < i.count; t += 3) { const [a, b, c] = [0, 1, 2].map((e) => [p.getX(i.getX(t + e)), -p.getZ(i.getX(t + e))]), s = ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) / 2; assert.ok(s > 0); area += s; }
  assert.ok(Math.abs(area / 120000 ** 2 - 1) < 1e-6); assert.equal(l[0].position.y, 1.5);
});
