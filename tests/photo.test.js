// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The camera of the photo mode, in a made-up city: it flies as far as the map goes, and nothing lets it through.
import { readFileSync } from 'node:fs'; import test from 'node:test'; import assert from 'node:assert/strict';
import { Float, SWIFT, MOST, lens, framing } from '../src/play/float.js'; import { seasonsOf } from '../src/play/seasons.js'; import { Shot } from '../src/intro/shots.js';

const NONE = { ahead: 0, side: 0, up: 0, turn: 0, tip: 0, zoom: 0, fast: 0, swift: 0 }, FLAT = { walls: () => [], roof: () => -Infinity, surface: () => 0, deck: () => null, water: () => null, extent: [-500, -500, 500, 500] };
const float = (space = {}, from = {}, home = [0, 0, 1.6], calm = false) => new Float({ x: 0, y: 0, z: 1.6, a: 0, tip: 0, fov: 60, ...from }, home, { ...FLAT, ...space }, calm), fly = (f, w, s = 30, each) => { for (let i = 0; i < s * 60; i++) { f.step(1 / 60, { ...NONE, ...w }); each?.(f); } return f; };
const wall = (ax, ay, bx, by, bot = 0, top = 9, kind = 0) => ({ ax, ay, bx, by, bot, top, kind });

test('it flies to every end of the map and not past it, and comes back from there', () => {
  const [a, b, c, d] = FLAT.extent; for (const [w, at] of [[{ ahead: 1 }, (f) => c - f.x], [{ ahead: -1 }, (f) => f.x - a], [{ side: -1 }, (f) => d - f.y], [{ side: 1 }, (f) => f.y - b]]) { const f = fly(float(), { ...w, swift: 1 }, 30, (f) => assert.ok(at(f) >= 0, `${at(f)}`)); assert.ok(at(f) < 3, `only ${at(f)}`); }
  const f = fly(float(), { ahead: 1, swift: 1 }, 30); fly(f, { ahead: -1, swift: 1 }, 5); assert.ok(f.x < 400); const up = fly(float({ top: 900 }), { up: 1, swift: 1 }, 40, (f) => assert.ok(f.z <= 900)); assert.ok(up.z > 890);
});
test('Shift goes with every direction, and looking, lens and stick go on beside it', () => {
  const far = (w, s = 4) => { const f = fly(float({ extent: [-5000, -5000, 5000, 5000] }, { z: 40 }), w, s); return f.far(0 + f.x, f.y, f.z - 40 + 1.6); };
  for (const w of [{ ahead: 1 }, { ahead: -1 }, { side: 1 }, { side: -1 }, { up: 1 }, { ahead: 1, side: 1 }, { ahead: -1, side: -1, up: 1 }, { ahead: 1, up: 1 }]) assert.ok(far({ ...w, swift: 1 }) > 6 * far(w), JSON.stringify(w)); assert.ok(fly(float({}, { z: 90 }), { up: -1, swift: 1 }, 3).z < 20);
  const f = fly(float({}, { z: 40 }), { ahead: 1, swift: 1, turn: 1, tip: -1, zoom: 1 }, 2); assert.ok(f.a < -.6 && f.tip < -.4 && f.fov < 60 && f.far() > 30);
  const swift = far({ ahead: 1, fast: 1 }); assert.ok(swift > 2 * far({ ahead: 1 }) && swift < far({ ahead: 1, swift: 1 }) / 2, 'a stick pushed all the way is quicker, but no flight over the map');
});
test('the higher, the faster, and never so fast that the cars below would vanish and come again', () => {
  const at = (z) => float({}, { z }).pace(); assert.equal(at(0), SWIFT); assert.ok(at(100) > at(20) && at(2000) === MOST); assert.ok(at(260) * .1 < 15, 'see `moved` in life/traffic.js');
  const calm = float({}, { z: 100 }, [0, 0, 1.6], true); assert.ok(calm.pace() < at(100) * .7);
});
test('it gathers speed and slows down smoothly', () => { for (const [w, most] of [[{ fast: 1 }, 1.2], [{ swift: 1 }, 2.2]]) { const f = float(); let x = 0, v = 0; const go = (w, s) => fly(f, w, s, () => { const n = (f.x - x) * 60; assert.ok(Math.abs(n - v) < most, `${n - v}`); v = n; x = f.x; }); go({ ahead: 1, ...w }, 20); go({}, 2); assert.ok(v < .1); } });
test('with Shift a wall in the way is climbed and flown over, without it the camera waits there', () => {
  const w = { walls: (x) => Math.abs(x - 200) < 32 ? [wall(200, -900, 200, 900, 0, 100)] : [] }; assert.ok(fly(float(w), { ahead: 1, swift: 1 }, 15).x > 300); const f = fly(float(w, { x: 190 }), { ahead: 1 }, 15); assert.ok(f.x < 200 && Math.abs(f.z - 1.6) < .01); assert.ok(fly(float({ ...w, deck: () => 20 }), { ahead: 1, swift: 1 }, 15, (f) => assert.ok(f.z < 20)).x < 200);
});
test('a part of the city that is still on its way is waited for', () => { let here = false; const f = float({ there: (x) => here || x < 50 }); fly(f, { ahead: 1, swift: 1 }, 5); assert.ok(f.x > 45 && f.x < 50); here = true; fly(f, { ahead: 1, swift: 1 }, 5); assert.ok(f.x > 100); });
test('fast as it is, it passes through no wall and no hill, also with few pictures a second', () => {
  for (const dt of [1 / 60, .1]) for (const z of [1.6, 40, 95]) for (let a = -.6; a <= .6; a += .3) { const f = float({ walls: (x) => Math.abs(x - 200) < 32 ? [wall(200, -900, 200, 900, 0, 100)] : [] }, { a, z }); for (let t = 0; t < 12; t += dt) { f.step(dt, { ...NONE, ahead: 1, swift: 1 }); assert.ok(f.x < 200 || f.z > 100, `${f.x} at ${f.z}`); } assert.ok(f.x > 190); }
  const hill = (x) => Math.max(0, (x - 100) * .4), f = float({ surface: hill }, { z: 30 }); fly(f, { ahead: 1, swift: 1 }, 10, (f) => assert.ok(f.z >= hill(f.x) + .29)); assert.ok(fly(float({ walls: (x) => Math.abs(x - 200) < 32 ? [wall(200, -900, 200, 900, 0, 100)] : [] }, { z: 120 }), { ahead: 1, swift: 1 }, 8).x > 400);
});
test('it goes through no wall, corner or closed yard, whatever the angle', () => {
  for (let a = -1.4; a <= 1.4; a += .2) { const f = float({ walls: () => [wall(6, -800, 6, 800)] }, { a }); fly(f, { ahead: 1, fast: 1 }, 20, (f) => assert.ok(f.x < 6 - .2, `${f.x}`)); }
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
test('indoors it stays in the room', () => { const f = float({ indoors: true, ceiling: 2.6 }); fly(f, { ahead: 1, up: 1, fast: 1, swift: 1 }, 10, (f) => assert.ok(f.far() <= 3.01 && f.z <= 2.31)); });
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
  assert.match(g, /if \(dt\) this\.flock\.update\(/, 'dt 0 must not move the gulls'); assert.match(p, /gulls\.update\(T, me, e, when\)/); assert.match(p, /T = go \? 1e-4 : 0/); assert.match(p, /go = away && /); assert.match(p, /when = \{ hour: s\.hour, month: /);
});
test('going through the seasons once comes back to the date where it began', () => {
  const named = { Blossom: 95, Summer: 196, Autumn: 299, Winter: 15 }, at = (d) => { const { all, now } = seasonsOf(named, d); return [all[now], all.length]; };
  assert.deepEqual(at(358), [['Winter', 358], 4]); assert.deepEqual(at(20), [['Winter', 20], 4]); assert.deepEqual(at(210), [['Summer', 210], 4]); assert.deepEqual(seasonsOf(named, 358).all.map((s) => s[0]), ['Winter', 'Blossom', 'Summer', 'Autumn']); assert.deepEqual(seasonsOf(undefined, 5), { all: [], now: 0 });
});
