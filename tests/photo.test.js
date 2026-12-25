// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The camera of the photo mode, in a made-up city: it stays near the player, and nothing lets it through.
import { readFileSync } from 'node:fs'; import test from 'node:test'; import assert from 'node:assert/strict';
import { Float, REACH, lens, framing } from '../src/play/float.js'; import { seasonsOf } from '../src/play/seasons.js'; import { Shot } from '../src/intro/shots.js';

const NONE = { ahead: 0, side: 0, up: 0, turn: 0, tip: 0, zoom: 0, fast: 0 }, FLAT = { walls: () => [], roof: () => -Infinity, surface: () => 0, deck: () => null, water: () => null, extent: [-500, -500, 500, 500] };
const float = (space = {}, from = {}, home = [0, 0, 1.6], calm = false) => new Float({ x: 0, y: 0, z: 1.6, a: 0, tip: 0, fov: 60, ...from }, home, { ...FLAT, ...space }, calm), fly = (f, w, s = 30, each) => { for (let i = 0; i < s * 60; i++) { f.step(1 / 60, { ...NONE, ...w }); each?.(f); } return f; };
const wall = (ax, ay, bx, by, bot = 0, top = 9, kind = 0) => ({ ax, ay, bx, by, bot, top, kind });

test('it goes no further than its reach, in any direction, and comes back from there', () => {
  for (const w of [{ ahead: 1 }, { side: -1 }, { up: 1 }, { ahead: 1, side: 1, up: 1 }]) { const f = fly(float(), { ...w, fast: 1 }, 40, (f) => assert.ok(f.far() <= REACH + .01, `${f.far()}`)); assert.ok(f.far() > REACH - 6, `only ${f.far()}`); }
  const f = fly(float(), { ahead: 1, fast: 1 }); fly(f, { ahead: -1 }, 3); assert.ok(f.far() < REACH - 5); fly(f, { side: 1 }, 60, (f) => assert.ok(f.far() <= REACH + .01));
});
test('it slows down before the end of its reach and never jerks', () => { const f = float(); let x = 0, v = 0; fly(f, { ahead: 1, fast: 1 }, 20, () => { const n = (f.x - x) * 60; assert.ok(Math.abs(n - v) < 1.2, `${n - v}`); v = n; x = f.x; }); });
test('it stays in the reach that it began with when the view of a plane is further out', () => { const f = fly(float({}, { x: -60, z: 80 }, [0, 0, 60]), { ahead: -1, fast: 1 }); assert.ok(f.far() > 60 && f.far() < 80); });
test('it goes through no wall, corner or closed yard, whatever the angle', () => {
  for (let a = -1.4; a <= 1.4; a += .2) { const f = float({ walls: () => [wall(6, -80, 6, 80)] }, { a }); fly(f, { ahead: 1, fast: 1 }, 20, (f) => assert.ok(f.x < 6 - .2, `${f.x}`)); }
  const yard = [wall(4, -3, 4, 3), wall(-4, 3, 4, 3), wall(-4, -3, -4, 3), wall(-4, -3, 4, -3)]; for (let a = 0; a < 6.3; a += .37) fly(float({ walls: () => yard }, { a }), { ahead: 1, side: .4, fast: 1 }, 10, (f) => assert.ok(Math.abs(f.x) < 4 && Math.abs(f.y) < 3));
});
test('it slides along a wall, flies over a low one and passes under a high one', () => {
  const f = fly(float({ walls: () => [wall(6, -80, 6, 80)] }, { a: .6 }), { ahead: 1 }, 10); assert.ok(f.y > 8, `${f.y}`);
  assert.ok(fly(float({ walls: () => [wall(6, -80, 6, 80, 0, 1)] }), { ahead: 1 }, 6).x > 10); assert.ok(fly(float({ walls: () => [wall(6, -80, 6, 80, 3, 9)] }), { ahead: 1 }, 6).x > 10);
});
test('it stays above the ground and the water, and follows a slope and stairs', () => {
  assert.ok(Math.abs(fly(float(), { up: -1, fast: 1 }, 6).z - .3) < .01); assert.ok(fly(float({ water: () => 1 }), { up: -1 }, 6).z > 1.29);
  const hill = (x) => Math.max(0, x * .3), f = float({ surface: hill }); fly(f, { ahead: 1 }, 12, (f) => assert.ok(f.z >= hill(f.x) + .29, `${f.z} at ${f.x}`)); assert.ok(f.x > 20);
  const steps = (x) => Math.max(0, Math.floor(x / .3)) * .17; assert.ok(fly(float({ surface: steps }), { ahead: 1 }, 6).z > 4);
});
test('it does not come up through a floor, a roof or a bridge, nor climb a cliff by itself', () => {
  const plate = (x, y, h) => h > 4 ? 4 : 0; assert.ok(fly(float({ surface: plate }), { up: 1, fast: 1 }, 8).z < 4); assert.ok(fly(float({ surface: plate }, { z: 6 }), { up: -1, fast: 1 }, 8).z > 4.2);
  assert.ok(fly(float({ deck: () => 7 }), { up: 1, fast: 1 }, 8).z < 7); assert.ok(fly(float({ roof: (x, y, z) => z >= 8 ? 8 : -Infinity }), { up: 1, fast: 1 }, 8).z < 8); assert.ok(fly(float({ roof: (x, y, z) => z >= 8 ? 8 : -Infinity }, { z: 12 }), { up: -1, fast: 1 }, 8).z > 8.2);
  const cliff = float({ surface: (x) => x > 5 ? 9 : 0 }); fly(cliff, { ahead: 1 }, 8); assert.ok(cliff.x <= 5 && cliff.z < 2); fly(cliff, { up: 1 }, 5); fly(cliff, { ahead: 1 }, 3); assert.ok(cliff.x > 5 && cliff.z > 9);
});
test('indoors it stays in the room', () => { const f = float({ indoors: true, ceiling: 2.6 }); fly(f, { ahead: 1, up: 1, fast: 1 }, 10, (f) => assert.ok(f.far() <= 3.01 && f.z <= 2.31)); });
test('the view turns level, less with a long lens, and never over the top', () => {
  const f = fly(float(), { tip: 1 }, 10); assert.ok(f.tip > 1.4 && f.tip < Math.PI / 2); const wide = float({}, { fov: 64 }), long = float({}, { fov: 16 }); wide.look(.4, 0); long.look(.4, 0); assert.ok(wide.a < 0 && Math.abs(wide.a / long.a - 4) < .01); const calm = fly(float({}, {}, [0, 0, 1.6], true), { turn: 1 }, 2); assert.ok(Math.abs(calm.a) < Math.abs(fly(float(), { turn: 1 }, 2).a));
});
test('the lens goes from wide to long and back, and stays as it was until somebody changes it', () => {
  for (const mm of [14, 24, 50, 135]) assert.ok(Math.abs(lens.mm(lens.at(lens.of(lens.fov(mm)))) - mm) < .01); const f = fly(float({}, { fov: 63.7 }), { ahead: 1 }, 2); assert.equal(f.fov, 63.7); assert.ok(lens.mm(fly(f, { zoom: 1 }, 6).fov) > 134); assert.ok(lens.mm(fly(f, { zoom: -1 }, 6).fov) < 14.1); f.zoomTo(30); fly(f, {}, 2); assert.ok(Math.abs(f.fov - 30) < .1);
});
test('a copied framing is a shot that the camera moves can read', () => {
  const f = float({}, { x: 100.123, y: -50, z: 7, a: Math.PI / 2, tip: .2, fov: 42.04 }), t = framing(f, { name: 'Main St, 17:20', day: 307, hour: 17.3333, weather: 'clear', wide: 1.6 }), s = JSON.parse(t); assert.ok(!t.includes('\n')); assert.deepEqual([s.name, s.day, s.hour, s.weather, s.wide], ['Main St, 17:20', 307, 17.33, 'clear', 1.6]);
  const [{ at, to, fov }] = s.path; assert.deepEqual(at, [100.12, -50, 7]); assert.equal(fov, 42); assert.ok(Math.abs(Math.hypot(...to.map((v, i) => v - at[i])) - 10) < .02 && to[1] > at[1] + 9 && to[2] > 8.9);
  const v = new Shot({ ...s, seconds: 5, path: [s.path[0], { ...s.path[0], at: [101, -50, 7] }] }).view(0); assert.ok(Math.abs(v.at[0] - 100.12) < 1e-6 && v.fov === 42);
});
test('gulls stand still in a photo and keep the feathers of the month', () => {
  const g = readFileSync(new URL('../src/world/gullview.js', import.meta.url), 'utf8'), p = readFileSync(new URL('../src/play/still.js', import.meta.url), 'utf8');
  assert.match(g, /if \(dt\) this\.flock\.update\(/, 'dt 0 must not move the gulls'); assert.match(p, /gulls\.update\(0, g\.rider, e, when\)/); assert.match(p, /when = \{ hour: s\.hour, month: /);
});
test('going through the seasons once comes back to the date where it began', () => {
  const named = { Blossom: 95, Summer: 196, Autumn: 299, Winter: 15 }, at = (d) => { const { all, now } = seasonsOf(named, d); return [all[now], all.length]; };
  assert.deepEqual(at(358), [['Winter', 358], 4]); assert.deepEqual(at(20), [['Winter', 20], 4]); assert.deepEqual(at(210), [['Summer', 210], 4]); assert.deepEqual(seasonsOf(named, 358).all.map((s) => s[0]), ['Winter', 'Blossom', 'Summer', 'Autumn']); assert.deepEqual(seasonsOf(undefined, 5), { all: [], now: 0 });
});
