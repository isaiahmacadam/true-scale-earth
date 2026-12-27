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
test('one that is left at another shore is still there, and taking a different one sends it home', () => {
  const { r, g, all } = visit(), [p, q] = [all.list[0], all.list.at(-1)]; stand(r, beside(p)); g.next(); all.sync(); const first = r.tail; r.moored = { x: -300, y: 1000, a: 0 }; g.last = g.land; r.spec = VEHICLES.bike; r.walk = true; all.sync(); assert.equal(first.on, false); stand(r, beside(q)); g.next(); all.sync(); assert.ok(first.on && r.tail !== first && !r.tail.on);
});
const reaches = (r, g, all) => { g.flies = () => !grounded({ rider: r, garage: g }); const seen = []; for (let i = 0; i < 8 && (all.sync(), g.coming()) !== 'drone'; i++) { all.sync(); g.offer(); seen.push(g.next()); all.sync(); } assert.equal(g.coming(), 'drone', seen.join(', ')); return seen; };
test('beside every plane one button pressed again and again boards it once and comes to the drone', () => { for (const [i, p] of planes.entries()) { const { r, g, all } = visit(); stand(r, beside(p)); all.sync(); const seen = reaches(r, g, all); assert.equal(seen.filter((k) => k === 'seaplane').length, 1, `plane ${i + 1}: ${seen.join(', ')}`); } });
