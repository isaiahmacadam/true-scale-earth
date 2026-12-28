// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The seaplanes at the docks: each can be boarded from the planks beside it, gets out to open water, and goes back to its place.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Garage, grounded } from '../src/play/garage.js'; import { Planes } from '../src/play/planes.js'; import { Rider } from '../src/play/rider.js'; import { VEHICLES } from '../src/play/vehicles.js'; import { board, docked, float } from '../src/play/flight.js'; import { around } from './world.js'; import { KEYS } from './bay.js';

const W = await around({ x: 270, y: 670 }, ['convention-centre-grounds', 'harbour-flight-centre', 'convention-centre-west']), { T, city, sky, berth, planes, spare } = W;
const rides = () => Object.fromEntries(Object.keys(VEHICLES).map((k) => [k, { g: {}, pose() {}, ...(VEHICLES[k].leave ? { stays: true, tone: 'own', paint(c) { this.coat = c; }, moor(b) { this.at = b; } } : {}) }]));
// where one can stand beside this plane: on the dock, within reach
const beside = (p) => { for (let d = 1.5; d < 9; d += .5) for (let k = 0; k < 24; k++) { const x = p.x + Math.cos(k * .2618) * d, y = p.y + Math.sin(k * .2618) * d; if (sky.dock(x, y) && Math.abs(T.surface(x, y, 2) - .97) < .2) return [x, y]; } };
let last;                                              // each visit starts with a harbour that only holds its own planes
function visit() { if (last) for (const p of [...last.list, last.spare]) last.show(p, false); const r = new Rider(city, T); r.sky = sky; r.berth = berth; r.walk = true; const g = new Garage(rides(), r, 'bike'), all = new Planes(r, g.rides.seaplane); last = all; all.add(planes.map((p) => ({ ...p, show(on) { this.seen = on; } })), { ...spare, show(on) { this.seen = on; } }); g.use('walk'); return { r, g, all }; }
const stand = (r, [x, y]) => { r.walk = true; r.place(x, y, null, 1); };

test('there are planes, and somebody can stand beside every one', () => { assert.ok(planes.length >= 15 && spare); for (const p of planes) assert.ok(beside(p), `nowhere to stand beside ${p.x}, ${p.y}`); });
for (const [i, p0] of planes.entries()) test(`plane ${i + 1} at ${p0.x}, ${p0.y} is boarded, leaves for open water and comes back`, () => {
  const { r, g, all } = visit(), p = all.list[i], at = beside(p); stand(r, at); assert.equal(g.offer(), 'seaplane'); assert.equal(g.next(), 'seaplane'); all.sync(); const mine = r.tail; assert.ok(mine && Math.hypot(mine.x - r.x, mine.y - r.y) < 30, 'it is one of those beside you');
  assert.equal(mine.on, false); assert.equal(all.spare.on, true); assert.equal(g.rides.seaplane.coat, mine.tone); assert.equal(all.list.filter((q) => !q.on).length, 1);
  assert.ok(g.use('walk') === 'walk' && Math.hypot(r.x - at[0], r.y - at[1]) < .1 && r.z > .8, `out again beside it: ${r.x}, ${r.y}, ${r.z}`); all.sync(); assert.ok(mine.on && !r.tail && !all.spare.on); assert.equal(g.offer(), 'seaplane');
  g.next(); all.sync(); const from = [r.x, r.y]; if (process.env.TABLE) console.log(i + 1, 'pushed off', Math.hypot(r.x - mine.x, r.y - mine.y).toFixed(0), 'm, facing', Math.round(r.a * 57.3)); let hit = 0; for (let t = 0; t < 40 && Math.hypot(r.x - from[0], r.y - from[1]) < 150; t += 1 / 60) { r.update(1 / 60, { ...KEYS, go: 1 }); hit = Math.max(hit, r.fl.body ? 1 : 0, r.bump || 0); } assert.ok(!hit && !r.lost, `straight ahead it hits something at ${r.x.toFixed(0)}, ${r.y.toFixed(0)}`); assert.ok(Math.hypot(r.x - from[0], r.y - from[1]) > 149, `went ${Math.hypot(r.x - from[0], r.y - from[1])} m`);
});
test('the berth is never empty for long, and the planes are solid', () => {
  const { r, g, all } = visit(), b = r.berth; stand(r, b.gate); assert.equal(g.next(), 'seaplane'); all.sync(); assert.ok(!r.tail && !all.spare.on); r.x = b.x; r.y = b.y + 400; all.sync(); assert.ok(all.spare.on); for (const p of all.list) assert.ok(sky.top(p.x, p.y) > r.sky.sea + 3); r.x = b.x; r.y = b.y + 20; g.use('walk'); all.sync(); assert.ok(g.now === 'walk' && !all.spare.on);
});
// every dock, from every place where one can get in: standing on the planks, in a jump beside them, and with something in the way
const back = (r, g, all, what, bad) => { const say = (why) => bad.push(`${what}: ${why}, at ${r.x.toFixed(1)}, ${r.y.toFixed(1)}, ${r.z.toFixed(2)}`), look = () => (!r.walk ? 'still in it' : r.z < r.sky.sea + .3 ? 'in the water' : r.lost ? 'lost' : g.offer() !== 'seaplane' ? 'nobody gets in again' : Math.hypot(...r.collide(r.x, r.y, .33)) > .06 ? 'against something' : ''); g.use('walk'); all.sync(); let why = look(); if (!why) { for (let k = 0; k < 30; k++) r.update(1 / 30, { ...KEYS, go: 0 }); why = look(); } if (why) say(why); };
test('whoever gets in at a dock, also in a jump over the water, gets out onto something dry and can get in again', (t) => {
  const bad = [], n = [0, 0], spots = [[202.95, 742.5, 0], [201.5, 742.5, 0]]; for (const p of [...planes, berth]) for (let d = 1; d < 9.5; d += 1.7) for (let k = 0; k < 12; k++) spots.push([p.x + Math.cos(k * .5236) * d, p.y + Math.sin(k * .5236) * d, 1]);
  for (const [x, y] of spots) { const { r, g, all } = visit(), wet = !sky.dock(x, y); if (Math.hypot(...((r.z = r.floor = 1.8), r.collide(x, y, .34))) > .05) continue; r.place(x, y, null, 1); if (wet) Object.assign(r, { z: sky.sea + 1.9, air: true, vz: 1 }); if (g.offer() !== 'seaplane') continue; g.use('seaplane'); all.sync(); n[+wet]++; back(r, g, all, `in at ${x.toFixed(1)}, ${y.toFixed(1)}${wet ? ' in a jump' : ''}`, bad); }
  t.diagnostic(`${n[0]} on the planks, ${n[1]} in a jump`); assert.ok(n[0] > 100 && n[1] > 100); assert.deepEqual(bad, []);
});
test('with a rail across the spot at any dock, also one on lower planks, one gets out beside it', () => {
  const bad = [], id = 'in the way', { surface } = T; try { for (const [i, p] of planes.entries()) for (const low of [0, .3]) { const { r, g, all } = visit(), at = beside(p); stand(r, at); g.use('seaplane'); all.sync(); const [x, y] = at; T.surface = (u, v, z) => { const h = surface.call(T, u, v, z); return Math.hypot(u - x, v - y) > .3 && Math.abs(h - .97) < .2 ? h - low : h; };
    const z = surface.call(T, x, y, 2), rail = []; for (const h of [0, .7]) for (const s of [-1, 1]) rail.push(x - 2, y + s * h, x + 2, y + s * h, z + (h ? .58 - low : .9), z - low); const keys = city.addWalls(new Float32Array(rail), id, 2); back(r, g, all, `plane ${i + 1}, ${low} m lower`, bad); city.dropWalls(keys, id); T.surface = surface; } } finally { T.surface = surface; } assert.deepEqual(bad, []);
});
test('one that is left at another shore is still there, and taking a different one sends it home', () => {
  const { r, g, all } = visit(), [p, q] = [all.list[0], all.list.at(-1)]; stand(r, beside(p)); g.next(); all.sync(); const first = r.tail; r.moored = { x: -300, y: 1000, a: 0 }; g.last = g.land; r.spec = VEHICLES.bike; r.walk = true; all.sync(); assert.equal(first.on, false); stand(r, beside(q)); g.next(); all.sync(); assert.ok(first.on && r.tail !== first && !r.tail.on);
});
const reaches = (r, g, all) => { g.flies = () => !grounded({ rider: r, garage: g }); const seen = []; for (let i = 0; i < 8 && (all.sync(), g.coming()) !== 'drone'; i++) { all.sync(); g.offer(); seen.push(g.next()); all.sync(); } assert.equal(g.coming(), 'drone', seen.join(', ')); return seen; };
test('beside every plane one button pressed again and again boards it once and comes to the drone', () => { for (const [i, p] of planes.entries()) { const { r, g, all } = visit(); stand(r, beside(p)); all.sync(); const seen = reaches(r, g, all); assert.equal(seen.filter((k) => k === 'seaplane').length, 1, `plane ${i + 1}: ${seen.join(', ')}`); } });
