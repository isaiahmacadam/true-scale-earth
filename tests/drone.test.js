// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The drone, in a made-up city: calm, level, and nothing lets it through.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { Quad, BOOST, CEILING, MOST, ROOM, SPEED } from '../src/play/quad.js';

const NONE = { ahead: 0, side: 0, up: 0, turn: 0, tip: 0, zoom: 0, fast: 0, swift: 0 }, FLAT = { walls: () => [], roof: () => -Infinity, surface: () => 0, deck: () => null, water: () => null, extent: [-9000, -9000, 9000, 9000] };
const quad = (space = {}, from = {}, calm = false) => new Quad({ x: 0, y: 0, z: 24, a: 0, tip: -.2, fov: 60, ...from }, [0, 0, 1.6], { ...FLAT, ...space }, calm), fly = (q, w, s, each, dt = 1 / 60) => { for (let t = 0; t < s; t += dt) { q.step(dt, { ...NONE, ...w }); each?.(q); } return q; }, pace = (q) => Math.hypot(...q.v);
const tower = (top) => ({ walls: (x) => Math.abs(x - 200) < 32 ? [{ ax: 200, ay: -900, bx: 200, by: 900, bot: 0, top, kind: 0 }] : [] });

test('it is calm between the houses, quicker high up, and Shift is no rocket', () => {
  const at = (z, w = {}) => pace(fly(quad({}, { z }), { ahead: 1, ...w }, 6)); assert.ok(Math.abs(at(2) - SPEED) < .4); assert.ok(Math.abs(at(200) - MOST) < .1); assert.ok(Math.abs(at(200, { swift: 1 }) - MOST * BOOST) < .3);
  assert.ok(MOST * BOOST * 3.6 <= 200, 'at most 200 km/h'); assert.ok(pace(fly(quad({}, { z: 100 }, true), { ahead: 1 }, 6)) < at(100) * .7, 'the steady camera is slower');
});
test('it flies level, also while the camera looks down or up', () => { for (const tip of [-1.3, .8]) { const q = fly(quad({}, { tip }), { ahead: 1 }, 6, (q) => assert.ok(Math.abs(q.z - 24) < 1e-6)); assert.ok(q.x > 40); } });
test('it gathers speed and glides to a stop, without a jerk', () => {
  let v = 0; const smooth = (q) => { const n = pace(q); assert.ok(Math.abs(n - v) < 2, `${n - v}`); v = n; }, q = fly(quad({}, { z: 60 }), { ahead: 1, swift: 1 }, 5, smooth), x = q.x; fly(q, {}, 4, smooth); assert.ok(pace(q) < .05); assert.ok(q.x - x > 5 && q.x - x < 30, `${q.x - x}`);
});
test('it goes no higher than cars can still be seen from, over a hill too, and not out of the map', () => {
  const hill = (x) => Math.max(0, x * .2); for (const surface of [() => 0, hill]) { const q = fly(quad({ surface }), { up: 1, ahead: .3 }, 60, (q) => assert.ok(q.high() <= CEILING + 1)); assert.ok(q.high() > CEILING - 12); } assert.ok(fly(quad({ extent: [-500, -500, 500, 500] }), { ahead: 1, swift: 1 }, 60).x <= 500);
});
test('it stops short of a wall and rises along it, over the roof, and never through it, also with few pictures a second', () => {
  for (const dt of [1 / 60, .1]) for (const swift of [0, 1]) for (const a of [-.2, 0, .2]) { const q = fly(quad(tower(60), { a }), { ahead: 1, swift }, 40, (q) => assert.ok(q.x <= 200 - ROOM + .01 || q.z > 60, `${q.x} at ${q.z}`), dt); assert.ok(q.x > 230, `${q.x} at ${q.z}`); }
  const along = fly(quad(tower(60), { a: .6 }), { ahead: 1 }, 40); assert.ok(along.x < 200 && along.y > 80, 'at an angle it slides along the wall');
  const q = fly(quad({ ...tower(60), deck: () => 30 }), { ahead: 1 }, 40); assert.ok(q.x < 200 && q.z < 30, 'under a bridge it stays below');
});
test('it costs nothing until it flies: the program at the start only knows its button', () => { const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8'); assert.doesNotMatch(main, /from '\.\/(play\/(drone|quad|aloft)|sound\/rotors)\.js'/); assert.match(main, /import\('\.\/play\/drone\.js'\)/); assert.doesNotMatch(main, /setTimeout\(launch, [0-9]{4}/); });
test('trees under the drone are models far out, no more of them than allowed, and all goes back when it lands', async () => {
  const { Aloft } = await import('../src/play/aloft.js'), pool = { cap: 260 }, put = [], trees = { near: [[pool]], full: null, version: 1, plant: (t, turn, close) => put.push([t, close]) }, a = new Aloft(trees, 33), wood = (gap) => Array.from({ length: 5000 }, (_, i) => [i * gap, i]);
  a.on('low'); a.on('low'); assert.equal(trees.full, a); assert.equal(pool.cap, 1040); let R = 33; const go = (gap, n = 40) => { for (let i = 0; i < n; i++) { const r = a.fit(wood(gap).filter(([d]) => d < a.far + 5)); assert.ok(Math.abs(r - R) <= 10.001, 'little by little'); R = r; } };
  go(1); assert.equal(R, 280); go(.1); assert.ok(R < 70 && R > 55, `${R}`); a.plant(wood(.1), R + 5); assert.ok(put.length <= 701 && put.length > 600); assert.ok(put.every(([i, close]) => close === (i * .1 < 48)));
  a.on('phone'); for (let i = 0; i < 8; i++) { trees.version = 1; a.on('phone', .2); assert.equal(trees.version, a.R === a.want ? 1 : -1, 'a list of its own until it is as near as it should be'); go(.1, 1); } put.length = 0; a.plant(wood(.1), a.R); assert.ok(put.length <= 41, `${put.length} on a phone`);
  a.off(); a.off(); assert.equal(trees.full, null); assert.equal(pool.cap, 260); const ultra = {}; trees.full = ultra; new Aloft(trees, 33).on('ultra'); assert.equal(trees.full, ultra);
});
test('its motors: soft loops that close, higher and louder the harder they work, quiet when it lands', async () => {
  const { Rotors, SOUNDS, effort } = await import('../src/sound/rotors.js'), { RATE, cook, rms } = await import('../src/sound/kitchen.js'), own = {}, beds = new Map(), s = { beds, learn: (n, r) => { own[n] = r; }, asleep: () => false, bed(n, gain, o) { if (gain < .004) beds.delete(n); else beds.set(n, { gain, ...o }); } }, r = new Rotors(s);
  for (const n of SOUNDS) { const d = cook(n, own[n]); let step = 0; for (let i = 1; i < d.length; i++) step = Math.max(step, Math.abs(d[i] - d[i - 1])); assert.ok(Math.abs(d[0] - d.at(-1)) <= step, n); assert.ok(d.length >= 3 * RATE - 1 && 20 * Math.log10(rms(d)) < -30, n); }
  const hear = (v) => { for (let t = 0; t < 3; t += 1 / 60) r.update(1 / 60, v); return beds.get('rotor-1'); }, still = hear([0, 0, 0]), up = hear([0, 0, 8]), fast = hear([0, 50, 0]); assert.ok(up.gain > still.gain && up.rate > still.rate * 1.1); assert.ok(fast.gain > still.gain * 1.4 && fast.gain < still.gain * 2.6 && fast.cut > still.cut && fast.rate > still.rate * 1.1); assert.ok(beds.has('rotor-wind'));
  assert.equal(new Set(SOUNDS.slice(0, 4).map((n) => beds.get(n).rate)).size, 4, 'no two alike'); assert.ok(effort(0, 0, 0) === 1 && effort(14, 60, 14) <= 1.62); r.end(); clearTimeout(r.last); assert.equal(beds.size, 0);
});
test('two pairs of keys: E or Space up, Q or C down', () => { const code = readFileSync(new URL('../src/play/drone.js', import.meta.url), 'utf8'); assert.match(code, /held\('Space'\) - this\.held\('KeyC'\)/); });
