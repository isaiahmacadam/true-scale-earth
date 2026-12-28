// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The helicopter on whatever floats: it sets down on a deck that is large enough, sails along, turns with the boat, and cabins and masts stop it.
import test from 'node:test'; import assert from 'node:assert/strict';
import { VEHICLES } from '../src/play/vehicles.js'; import { climbOut, settle } from '../src/play/hover.js'; import { Garage } from '../src/play/garage.js'; import * as decks from '../src/world/decks.js';
import { carries, hulls, within } from '../src/play/aboard.js'; import { door, good } from '../src/play/way-out.js'; import { ashore } from '../src/play/flight.js'; import { Ships } from '../src/life/ships.js'; import { plane, terrain } from './bay.js'; import { boat as seabus } from '../cities/vancouver/models/seabus.js'; import { SHIPS, ship } from '../src/world/ships.js'; import { Kit } from '../src/world/kit.js';

const { cos, sin, hypot, abs, PI } = Math, SEA = 0, KEYS = { go: 0, turn: 0, sharp: 0, fast: false, pitch: 0, side: 0 };
let there = null; decks.float({ near: (x, y, reach, see) => { if (there && hypot(there.x - x, there.y - y) < there.shape.far + reach) see(there, there.shape, there); } });
const cut = (make, cell) => { const s = new decks.Shape(make, cell); s.work(); return s; }, BUS = cut(seabus, .3), barge = cut(() => { const k = new Kit(); k.box(24, 2, 12, { c: '#888888' }, 0, .3, 0); return k.build(); }, .3);
// a boat of the bay under way: v m/s, turning by w a second, on a swell
const fresh = () => { for (let i = 0; i < 21; i++) decks.tide(); }, lay = (shape, o = {}) => (there = { x: -900, y: 700, z: SEA, a: .6, p: 0, q: 0, shape, v: 0, w: 0, t: 0, ...o }, fresh()), sail = (dt) => { const b = there; if (!b) return; b.t += dt; b.a += b.w * dt; b.x += cos(b.a) * b.v * dt; b.y += sin(b.a) * b.v * dt; if (b.v) { b.z = SEA + .12 * sin(b.t * 1.1); b.p = .012 * sin(b.t * .9); b.q = .02 * sin(b.t * 1.3); } };
const at = (u, v) => [there.x + cos(there.a) * u + sin(there.a) * v, there.y + sin(there.a) * u - cos(there.a) * v], on = (r) => { const dx = r.x - there.x, dy = r.y - there.y, c = cos(there.a), s = sin(there.a); return [c * dx + s * dy, s * dx - c * dy]; };
const copter = (u, v, z, a = there.a) => { const r = plane(); r.city.decks = decks; r.spec = VEHICLES.helicopter; settle(r, ...at(u, v), a); Object.assign(r, { z, x: at(u, v)[0], y: at(u, v)[1] }); Object.assign(r.fl, { up: true, ground: false, gas: .5, power: 1, hold: z, vx: cos(there.a) * there.v, vy: sin(there.a) * there.v }); return r; };
const fly = (r, s, keys = {}, each) => { for (let t = 0; t < s; t += 1 / 60) { sail(1 / 60); r.update(1 / 60, { ...KEYS, ...keys }); if (each?.(t)) return t; } return s; };

for (const [name, shape, u, v, h] of [['the SeaBus', BUS, 8.6, 2.85, 4.5], ['a barge that nobody has built yet', barge, 6, 0, 1.3]]) test(`${name}: it comes down on the deck under way, stays on it through a turn, and takes off again`, () => {
  lay(shape, { v: 5.9, w: .05 }); const r = copter(u, v, h + 9, there.a + Math.PI), down = fly(r, 25, { go: -1 }, () => !r.fl.up); assert.ok(!r.fl.up && down < 12, `up after ${down} s at ${r.z}`); assert.ok(r.fl.wet === null); const from = on(r), a = r.a - there.a; let slid = 0, sunk = 0, turned = 0;
  fly(r, 40, {}, () => { const p = on(r), deck = decks.deck(r.x, r.y, r.z + .5); slid = Math.max(slid, hypot(p[0] - from[0], p[1] - from[1])); sunk = Math.max(sunk, abs(r.z - deck)); turned = Math.max(turned, abs(Math.sin(r.a - there.a - a))); });
  assert.ok(!r.fl.up && slid < .1 && sunk < .08 && turned < .01, `slides ${slid} m, ${sunk} m off the deck, turns ${turned}`); assert.ok(abs(r.v) < .05, `${r.v}`);
  fly(r, 6, { go: 1 }); assert.ok(r.fl.up && r.z > h + 8 && !r.lost, `${r.z}`);
});
test('it is left on a boat under way: you step out onto the deck, it sails along, and you get in again', () => {
  lay(BUS, { v: 5.9, w: .04 }); const r = copter(8.6, 2.85, 12, there.a + Math.PI); fly(r, 25, { go: -1 }, () => !r.fl.up); r.stall('helicopter').home = { x: 0, y: -900, a: 0, z: 155 }; const model = () => ({ g: {}, pose() {}, moor(p) { this.at = p; } }), copy = { ...model(), stays: true }, g = new Garage({ bike: model(), helicopter: copy }, r, 'bike'); g.last = 'helicopter'; r.spec = VEHICLES.helicopter; r.walk = false;
  assert.equal(g.use('walk'), 'walk'); assert.ok(r.z > 4 && hypot(...on(r)) < 17, `${r.z}`); const left = r.stall('helicopter').left, p = on(left); fly(r, 20, {}, () => { left.carry(); }); const q = on(left); assert.ok(hypot(p[0] - q[0], p[1] - q[1]) < .02 && abs(left.z - 4.5) < .7, `${p} and ${q}, ${left.z}`);
  assert.ok(r.z > 4 && hypot(r.x - left.x, r.y - left.y) < 7.5, 'and you stand beside it'); assert.equal(g.offer(), 'helicopter'); assert.equal(g.use('helicopter'), 'helicopter'); fly(r, 3); assert.ok(!r.fl.up && hypot(r.x - left.x, r.y - left.y) < 25 && r.z > 4, `${r.z}`); fly(r, 6, { go: 1 }); assert.ok(r.fl.up && r.z > 10);
});
test('a boat that passes below a bridge pulls nothing off it, and nobody down onto it', () => {
  const over = (x) => abs(x + 900) < 10, high = (r) => { r.t = r.sky.t = { ...terrain, deck: (x, y) => (over(x) ? 10 : terrain.deck(x, y)), surface: (x, y, z) => (over(x) && z > 9 ? 10 : terrain.surface(x, y, z)) }; return r; };
  for (const [name, shape] of [['a barge', barge], ['the SeaBus', BUS]]) {
    lay(shape, { x: -916, a: 0, v: 3 }); let r = high(copter(16, 0, 10)); settle(r, -900, 700, 0, 10); assert.ok(!r.fl.up && abs(r.z - 10) < .1, `${name}: it stands on the bridge, ${r.z}`);
    let most = 0; fly(r, 12, {}, () => { most = Math.max(most, hypot(r.x + 900, r.y - 700, r.z - 10)); }); assert.ok(most < .05 && !r.fl.up && !r.raft && !r.fl.boat, `${name}: pulled ${most} m`);
    lay(shape, { x: -906, a: 0, v: 3 }); fly(r, 1); r.stall('helicopter').home = { x: 0, y: -900, a: 0, z: 155 }; assert.ok(climbOut(r) && abs(r.z - 10) < .3, `${name}: out at ${r.z}`); assert.ok(r.stall('helicopter').left && !r.stall('helicopter').left.carry, `${name}: it waits on the bridge, not on the boat`);
    lay(shape, { x: -916, a: 0, v: 3 }); r = high(copter(16, 0, 17)); r.fl.vx = r.fl.vy = 0; let off = 0; fly(r, 12, { go: -1 }, () => { off = Math.max(off, hypot(r.x + 900, r.y - 700)); }); assert.ok(!r.fl.up && abs(r.z - 10) < .1 && off < .1, `${name}: comes down onto the bridge, ${off} m aside, at ${r.z}`);
  }
});
test('it stands on the deck that carries it, also with its middle over the edge, and nowhere else', () => {
  lay(barge); for (const [u, v, z, ok] of [[0, 0, 1.3, true], [13, 0, 1.3, true], [0, 0, 3, false], [0, 0, 10, false], [30, 0, 1.3, false]]) { const r = copter(u, v, z); r.fl.wet = null; assert.equal(carries(r)?.b === there, ok, `${[u, v, z]}`); }
});
test('a mast counts wherever it stands in the ring of the rotor, also between the points that touch', () => {
  lay(BUS); for (let k = 0; k < 24; k++) { const w = k * Math.PI / 12, u = 3.4 * cos(w), v = 3.4 * sin(w), r = copter(u, v, 4.4, k), l = hulls(r, [], { r: 5.2, up: 3.3 }); const hit = l.find((q) => q[3])?.[4]; assert.ok(hit && hit.deep > 1 && hit.n[0] * (r.x - there.x) + hit.n[1] * (r.y - there.y) > 3, `${k}`); }
});
test('the wheelhouse and the mast stop it, on a boat that lies still and on one that sails', () => {
  for (const v of [0, 5.9]) for (const [z, what] of [[4.7, 'the wheelhouse'], [4.4, 'the mast in the rotor'], [1, 'the hull']]) for (const [u, side, a] of [[26, 0, Math.PI], [0, 24, Math.PI / 2], [0, -24, -Math.PI / 2]]) {
    lay(BUS, { v }); const r = copter(u, side, z, there.a + a); let deep = 0, mast = 1e9; fly(r, 9, { pitch: 1 }, () => { const q = within(r, r.x, r.y, r.z + 1.5); deep = q ? deep + 1 : 0; if (r.z + 3.3 < 8.5 && r.z + 3.3 > 6.8) mast = Math.min(mast, hypot(r.x - there.x, r.y - there.y)); assert.ok(deep < 30, `${what} at ${v} m/s, from ${u}, ${side}: inside of it`); assert.ok([r.x, r.y, r.z].every(Number.isFinite)); }); assert.ok(mast > 3.6, `${what} at ${v} m/s, from ${u}, ${side}: the mast ${mast} m from the hub`);
  }
});
test('it stands on the hatches of a freighter at anchor, and on no boat that is too small', () => {
  const kind = Object.keys(SHIPS)[0], shape = cut(() => ship(kind, 'solid'), 1); let ok = 0, n = 0; for (let u = -shape.far * .6; u < shape.far * .6; u += 12) { lay(shape, { z: SEA }); const top = decks.deck(...at(u, 0), 99); if (!(top > 1)) continue; n++; const r = copter(u, 0, top + 8); fly(r, 20, { go: -1 }, () => !r.fl.up); if (!r.fl.up && r.z > 1) { ok++; fly(r, 2); assert.ok(climbOut(r), `no way out at ${u}`); } } assert.ok(ok > 1, `${ok} of ${n}`);
  const small = cut(() => { const k = new Kit(); k.box(6, 1.6, 1.8, { c: '#888888' }, 0, .3, 0); return k.build(); }, .2); lay(small); const r = copter(0, 0, 9); fly(r, 20, { go: -1 }, () => !r.fl.up && r.fl.wet === null); assert.ok(r.fl.up || r.fl.wet !== null, `it stands on it at ${r.z}`);
});
// what the city does: the walls of boats are walls like all others
const solid = (r) => { r.city.wallsNear = (x, y) => [...decks.walls(x, y)]; return r; };
test('you get in again on a ferry under way, touch nothing, and stay on it', () => {
  lay(BUS, { v: 5.9 }); const r = copter(-12, 2.85, 6, there.a); fly(r, 12, { go: -1 }, () => !r.fl.up); fly(r, 1); assert.ok(!r.fl.up && climbOut(r)); r.walk = true; fly(r, 1.5); VEHICLES.helicopter.board(r); const from = on(r); fly(r, 3); const to = on(r);
  assert.ok(!r.fl.up && r.fl.wet === null && r.z > 4, `${r.z}, afloat: ${r.fl.wet}`); assert.ok(hypot(to[0] - from[0], to[1] - from[1]) < .3 && abs(from[0] + 12) < 1, `${from} and ${to}`);
});
test('whoever steps out on a boat stands clear of its cabins', () => {
  let n = 0; for (let k = 0; k < 16; k += 2) for (const u of [-9.6, -8.6, 8.6, 9.6]) for (const v of [2.85, -2.85, 2]) { lay(BUS); const r = solid(copter(u, v, 4.55, k * PI / 8)); Object.assign(r.fl, { up: false, ground: true, wet: null, vx: 0, vy: 0 }); r.v = 0; if (!climbOut(r)) continue; n++; const push = hypot(...r.collide(r.x, r.y, .33)); assert.ok(push < .06, `from ${u}, ${v}, turned ${k}: ${push} m into a wall at ${on(r)}`); } assert.ok(n > 75, `${n}`);
});
test('nobody is put into a cabin: over the head of whoever steps out on a boat is the sky', () => {
  lay(BUS); const r = solid(copter(8.6, 2.85, 4.55, 0)); let n = 0; const bad = []; for (let u = -14; u <= 14; u += 1.4) for (const v of [-4, -2, 0, 2, 4]) for (const z of [1.8, 4.5, 5.2, 6.5]) for (const leaves of [false, true]) { const [x, y] = at(u, v), to = door(r, x, y, z, { leaves }); if (!to) continue; n++; const top = decks.deck(to[0], to[1], 99); if (top > to[2] + .6) bad.push(`${on({ x: to[0], y: to[1] }).map((q) => q.toFixed(1))} at ${to[2].toFixed(2)}, under ${top.toFixed(2)}`); }
  assert.ok(n > 200, `${n}`); assert.deepEqual([...new Set(bad)], []);
});
test('at its berth nobody steps out of the seaplane into a wall across the spot', () => {
  there = null; for (const wall of [false, true]) { const r = plane(22, -580, PI / 2), [x, y] = r.berth.gate; r.city.wallsNear = () => (wall ? [{ ax: x, ay: y - 3, bx: x, by: y + 3, top: 4, bot: 0, kind: 0 }] : []); r.v = 0; assert.ok(ashore(r)); if (!wall) assert.deepEqual([r.x, r.y], [x, y]); assert.ok(r.walk && abs(r.x - x) >= (wall ? .33 : 0) && hypot(r.x - x, r.y - y) < 3 && abs(r.z - 1.2) < .1, `${r.x}, ${r.y}, ${r.z}`); }
});
test('a floor whose height is not known is no way out', () => {
  there = null; const r = plane(300, -800); for (const [z, ok] of [[5, true], [NaN, false], [undefined, false], [-Infinity, false], [Infinity, false], [-10, false]]) assert.equal(good(r, 300, -800, z, () => true), ok, `${z}`);
});
test('up on a building only its topmost roof is a way out, on the ground a roof overhead is no hindrance', () => {
  there = null; const r = plane(300, -800); for (const [z, roofs, ok] of [[20, [20], true], [20, [20, 20.9], true], [20, [20, 23.4], false], [5, [23.4], true]]) { r.city.roof = (x, y, up) => Math.max(-1e9, ...roofs.filter((h) => h <= up)); assert.equal(good(r, 300, -800, z, () => true), ok, `${z} below ${roofs}`); }
});
test('where the boat has gone, or lies somewhere else at once, a helicopter left on it goes back to its own place', () => {
  for (const what of ['gone', 'elsewhere']) {
    lay(BUS); const r = copter(8.6, 2.85, 6, there.a + PI), home = { x: 0, y: -900, a: 0, z: 155 }; fly(r, 12, { go: -1 }, () => !r.fl.up); r.stall('helicopter').home = home; assert.ok(climbOut(r)); r.walk = true;
    const model = { moor(at) { this.at = at; }, rest(dt) { this.at?.carry?.(dt); } }, g = new Garage({ bike: { g: {}, pose() {} }, helicopter: Object.assign(model, { g: {}, pose() {} }) }, r, 'bike'); g.settle('helicopter'); const step = (n) => { for (let i = 0; i < n; i++) { sail(1 / 60); decks.tide(); model.rest(1 / 60); g.tidy(1 / 60); } };
    if (there) step(60); assert.ok(r.stall('helicopter').left, 'it stays as long as the boat is there'); const x = r.stall('helicopter').left.x; if (what === 'gone') there = null; else there.x += 500; g.offer(); step(60); assert.equal(r.stall('helicopter').left, null, what); assert.equal(model.at, home); assert.ok(abs(x) > 1);
  }
});
test('a freighter at anchor is as high as it is drawn: it comes down on every hatch, not on a coarse map of it', () => {
  there = null; const s = new Ships([{ at: [-700, 900], kind: 'handy', up: 0, tone: '#883322' }], { west: .4 }, SEA), r = plane(), sky = r.sky; s.update(1, { sky, x: 0, y: 0, wind: 'west' }); const b = s.ships[0], place = (u, v) => [b.x + b.c * u + b.s * v, b.y + b.s * u - b.c * v];
  s.near(b.x, b.y, 1, (_, shape) => shape.work()); decks.tide(); r.city.decks = decks; r.spec = VEHICLES.helicopter; const [x, y] = place(-45.45, 0), deck = decks.deck(x, y, 15); assert.ok(deck > 6 && deck < 9 && s.over(x, y) > 18, `${deck}, ${s.over(x, y)}`);
  settle(r, x, y, b.a); Object.assign(r, { x, y, z: 30 }); Object.assign(r.fl, { up: true, ground: false, gas: .5, power: 1, hold: 30, vx: 0, vy: 0 }); for (let t = 0; t < 25 && r.fl.up; t += 1 / 60) { s.update(1 / 60, { sky }); r.update(1 / 60, { ...KEYS, go: -1 }); } const [u, v] = place(-45.45, 0); assert.ok(!r.fl.up && abs(r.z - deck) < .5 && hypot(r.x - u, r.y - v) < 5, `${r.z} and not ${deck}, ${hypot(r.x - u, r.y - v)} m away`); assert.ok(climbOut(r) && abs(r.z - deck) < 1.5, `out at ${r.z}`); s.ships.length = 0;
});
test('after a reload it stands only where there is a way out', () => {
  there = null; for (const [size, says] of [[2.35, 'moved'], [30, 'same']]) { const r = plane(), t = { ...terrain, ground: (x, y) => (hypot(x + 900, y - 700) < size ? 2 : terrain.ground(x, y)), surface: (x, y, z) => (hypot(x + 900, y - 700) < size ? 2 : terrain.surface(x, y, z)) }; r.t = r.sky.t = t; r.spec = VEHICLES.helicopter; assert.equal(VEHICLES.helicopter.again(r, { x: -900, y: 700, a: 0, z: 2, v: 0, up: false }), says, `${size} m`); assert.equal(r.fl.up, says === 'moved'); if (!r.fl.up) assert.ok(climbOut(r)); }
});
test('looking for a way out changes nothing, also when it fails half way', () => {
  there = null; const r = plane(); r.spec = VEHICLES.helicopter; r.city.atWall = () => { throw new Error('no walls yet'); }; Object.assign(r, { x: 300, y: -800, z: 77, floor: 3, on: false }); const boxes = r.boxes; assert.throws(() => door(r, 300, -800, 5), /no walls/); assert.deepEqual([r.z, r.floor, r.on, r.boxes], [77, 3, false, boxes]);
});
test('boats are looked for only where one can be within reach', () => {
  const count = (x, y, z, boat) => { lay(BUS); if (!boat) there.x = 5000; let n = 0; const r = plane(); r.city.decks = { ...decks, deck: (...a) => { n++; return decks.deck(...a); } }; r.spec = VEHICLES.helicopter; settle(r, x, y, 0); Object.assign(r, { x, y, z }); Object.assign(r.fl, { up: true, ground: false, gas: .5, power: 1, hold: z, vx: 0, vy: 0 }); fly(r, .5); n = 0; fly(r, 1); return n; };
  const n = [count(-900, 700, 500, true), count(-900, 700, 30, false), count(-900, -800, 20, false), count(-900, 700, 20, true)]; assert.ok(n[0] < 100 && n[1] < 100 && n[2] === 0 && n[3] > 500, `${n}`);
});
test('far from any boat nothing of this is asked for', () => { there = null; const r = plane(); r.city.decks = { ...decks, walls() { assert.fail('walls'); } }; r.spec = VEHICLES.helicopter; settle(r, -900, -800, 0); for (let t = 0; t < 5; t += 1 / 60) r.update(1 / 60, { ...KEYS, go: 1, pitch: 1 }); assert.ok(r.fl.up); });
