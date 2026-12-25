// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The drone, in a made-up city: calm, level, and nothing lets it through.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { Quad, CEILING, ROOM } from '../src/play/quad.js';

const NONE = { ahead: 0, side: 0, up: 0, turn: 0, tip: 0, zoom: 0, fast: 0, swift: 0 }, FLAT = { walls: () => [], roof: () => -Infinity, surface: () => 0, deck: () => null, water: () => null, extent: [-9000, -9000, 9000, 9000] };
const quad = (space = {}, from = {}, calm = false) => new Quad({ x: 0, y: 0, z: 24, a: 0, tip: -.2, fov: 60, ...from }, [0, 0, 1.6], { ...FLAT, ...space }, calm), fly = (q, w, s, each, dt = 1 / 60) => { for (let t = 0; t < s; t += dt) { q.step(dt, { ...NONE, ...w }); each?.(q); } return q; }, pace = (q) => Math.hypot(...q.v);
const tower = (top) => ({ walls: (x) => Math.abs(x - 200) < 32 ? [{ ax: 200, ay: -900, bx: 200, by: 900, bot: 0, top, kind: 0 }] : [] });

test('with Shift about 90 km/h climbing, 100 level and 115 descending, all along the way it goes, high and low', () => {
  const at = (w, z = 100, calm) => pace(fly(quad({}, { z }, calm), { ahead: 1, ...w }, 3)) * 3.6, near = (a, b) => assert.ok(Math.abs(a - b) < 1.5, `${a}, not ${b}`), fast = { swift: 1 };
  for (const z of [100, 160]) { near(at(fast, z), 100); near(at({ ...fast, up: 1 }, z), 90); near(at({ ...fast, up: -1 }, z), 115); near(at({}, z), 45); near(at({ up: 1 }, z), 40.5); near(at({ up: -1 }, z), 51.75); }
  near(at(fast, 2), 100); let was = 1e9; for (let up = -1; up <= 1; up += .25) { const v = quad().speed({ ...NONE, ahead: 1, up, swift: 1 }); assert.ok(v <= was && was - v < 2.6 || was === 1e9, 'little by little'); was = v; }
  near(at({ ...fast, ahead: 0, up: -1 }), 100); assert.ok(at({}, 100, true) < at({}) * .7, 'the steady camera is slower');
});
test('the wind carries it along high up and on windy days, and it holds its place while it hovers', async () => {
  const { Wind } = await import('../src/world/wind.js'), blowing = (mean) => { const w = new Wind(); w.mean = mean; return w; }, go = (mean, z, w, s = 60, calm) => { const wind = blowing(mean), q = quad({ wind }, { z }, calm), x = [q.x, q.y, q.z]; let most = 0, fast = 0, turn = 0; fly(q, w, s, () => { wind.t += 1 / 60; most = Math.max(most, Math.hypot(q.x - x[0], q.y - x[1], q.z - x[2])); fast = Math.max(fast, pace(q)); turn = Math.max(turn, Math.abs(q.a)); }); return { q, most, fast, turn }; };
  const still = (mean, z) => go(mean, z, {}, 180); assert.equal(still(12, 10).most, 0, 'none of it between the houses'); assert.ok(still(3.5, 200).most < 1.2 && still(3.5, 200).most > .1); const gale = still(12, 200); assert.ok(gale.most < 5 && gale.most > .6, `${gale.most} m`); assert.ok(gale.fast < 2.2 && gale.turn < .012, `${gale.fast} m/s, ${gale.turn}`);
  const way = (mean) => { const w = blowing(mean), a = w.toward, one = (a) => pace(go(mean, 200, { ahead: 1 }, 10).q) && Math.hypot(...((q) => [q.x, q.y])(fly(quad({ wind: blowing(mean) }, { z: 200, a }), { ahead: 1 }, 10))); return one(a) - one(a + Math.PI); }; assert.ok(way(12) > 30 && way(12) < 80, `${way(12)}`); assert.ok(way(3.5) < 25 && way(.8) < 6);
  assert.equal(go(12, 200, {}, 60, true).most, 0, 'none with the steady camera');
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
