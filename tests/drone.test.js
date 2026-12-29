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
  const still = (mean, z) => go(mean, z, {}, 180); assert.equal(still(12, 10).most, 0, 'none of it between the houses'); assert.ok(still(3.5, 200).most < 1.2 && still(3.5, 200).most > .1); const gale = still(12, 200); assert.ok(gale.most < 8 && gale.most > 3, `gusts push it off its place for a moment: ${gale.most} m`); assert.ok(pace(go(3.5, 200, {}, 180).q) < 1 && gale.fast < 7 && gale.fast > 3 && gale.turn < .012, `${gale.fast} m/s, ${gale.turn}`);
  const way = (mean) => { const w = blowing(mean), a = w.toward, one = (a) => pace(go(mean, 200, { ahead: 1 }, 10).q) && Math.hypot(...((q) => [q.x, q.y])(fly(quad({ wind: blowing(mean) }, { z: 200, a }), { ahead: 1 }, 10))); return one(a) - one(a + Math.PI); }; assert.ok(way(12) > 30 && way(12) < 80, `${way(12)}`); assert.ok(way(3.5) < 25 && way(.8) < 6);
  assert.equal(go(12, 200, {}, 60, true).most, 0, 'none with the steady camera');
});
test('after a gust it comes back to where it was, and only the wind never lifts it along a wall', async () => {
  const { Wind } = await import('../src/world/wind.js'), wind = new Wind(); wind.mean = 12; const q = quad({ wind }, { z: 200 }), calm = quad({ wind }, { z: 200 }), far = []; calm.gust = () => 0; for (let i = 0; i < 18000; i++) { wind.t += 1 / 60; for (const d of [q, calm]) d.step(1 / 60, NONE); far.push([q.shove, Math.hypot(q.x - calm.x, q.y - calm.y)]); }
  const gusts = []; let from = 0; far.forEach(([g, d], i) => { if (g && !far[i - 1]?.[0]) { from = far[i - 1]?.[1] || 0; gusts.push([0, 0]); } if (!gusts.length) return; const l = gusts.at(-1); l[0] = Math.max(l[0], Math.abs(d - from)); l[1] = Math.abs(d - from); });
  assert.ok(gusts.length > 20 && Math.max(...gusts.map(([m]) => m)) > 2.5); for (const [m, left] of gusts) assert.ok(left < .4 && left < m * .4, `pushed ${m} m, ${left} m of it left`);
  const side = [Math.cos(wind.toward), Math.sin(wind.toward)], w = { ax: side[0] * 3 - side[1] * 900, ay: side[1] * 3 + side[0] * 900, bx: side[0] * 3 + side[1] * 900, by: side[1] * 3 - side[0] * 900, bot: 0, top: 900, kind: 0 }, by = fly(quad({ wind, walls: () => [w] }, { z: 200 }), {}, 120); assert.ok(Math.abs(by.z - 200) < 4, `${by.z}`); assert.ok(by.x * side[0] + by.y * side[1] < 3 - ROOM + .01);
});
test('the view leans with it: down as it sets off, up as it brakes, the other way round backwards, to the side as well, and softly', async () => {
  const deg = 180 / Math.PI, most = (q, w, s, k) => { let m = 0; fly(q, w, s, (q) => { if (Math.abs(q[k]) > Math.abs(m)) m = q[k]; }); return m * deg; }, top = (swift) => ['lean', 'bank'].map((k) => [1, -1].map((d) => { const q = quad(), w = k === 'lean' ? { ahead: d, swift } : { side: d, swift }, go = most(q, w, 6, k), even = q[k] * deg, stop = most(q, {}, 2.5, k); fly(q, {}, 8); assert.ok(Math.abs(q[k]) * deg < .02, 'level again'); return { go, even, stop }; }));
  for (const swift of [0, 1]) { const [[on, back], [right, left]] = top(swift); assert.ok(on.go < -2 && on.go > -5 && on.stop > 1 && on.stop < 4, JSON.stringify(on)); assert.ok(on.even < 0 && on.even > on.go * .75, 'less at an even speed'); assert.ok(Math.abs(back.go + on.go) < .01 && Math.abs(back.stop + on.stop) < .01); assert.ok(right.go > 1.5 && right.go < 4.2 && right.stop < -.8, JSON.stringify(right)); assert.ok(Math.abs(left.go + right.go) < .01); }
  assert.ok(top(1)[0][0].go < top(0)[0][0].go * 1.4, 'more with Shift'); const q = fly(quad(), { ahead: 1 }, 5); assert.ok(most(q, { ahead: 1, turn: 1 }, 3, 'bank') > 1, 'into a turn'); assert.ok(Math.abs(most(quad({}, { tip: -1.48 }), { ahead: 1, swift: 1 }, 3, 'lean')) < .6, 'nearly none straight down');
  const c = quad({}, {}, true); assert.ok(!most(c, { ahead: 1, swift: 1 }, 5, 'lean') && !most(c, { side: 1 }, 5, 'bank'), 'none with the steady camera');
  // no faster than a slow turn of the head, no jerks, whatever is pressed, in a gale, with few pictures a second too
  const { Wind } = await import('../src/world/wind.js'); for (const dt of [1 / 60, 1 / 15]) { const wind = new Wind(); wind.mean = 12; const q = quad({ wind }, { z: 200 }), l = []; for (let t = 0; t < 120; t += dt) { wind.t += dt; const n = Math.floor(t / 1.7), k = (m) => [0, 1, -1][Math.floor(n * m * 7.3) % 3]; q.step(dt, { ...NONE, ahead: k(1.1), side: k(1.7), turn: k(2.3), swift: n % 2 }); l.push([q.lean * deg, q.bank * deg]); }
    for (const k of [0, 1]) { const rate = l.slice(1).map((v, i) => (v[k] - l[i][k]) / dt), jerk = rate.slice(1).map((v, i) => (v - rate[i]) / dt); assert.ok(Math.max(...l.map((v) => Math.abs(v[k]))) < 5.2 && Math.max(...rate.map(Math.abs)) < 12 && Math.max(...jerk.map(Math.abs)) < 60, [Math.max(...l.map((v) => Math.abs(v[k]))), Math.max(...rate.map(Math.abs)), Math.max(...jerk.map(Math.abs))].join(' ')); } }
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
test('it costs nothing until it flies: the program at the start only knows how to fetch it', () => { const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8'); assert.doesNotMatch(main, /from '\.\/(play\/(drone|quad|aloft)|sound\/rotors)\.js'/); assert.match(main, /import\('\.\/play\/drone\.js'\)/); assert.doesNotMatch(main, /setTimeout\(launch, [0-9]{4}/); });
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
test('its motors work harder against the wind and in a gust, pull harder as it brakes, and ease off for a moment once it stands level', async () => {
  const { Rotors } = await import('../src/sound/rotors.js'), beds = new Map(), r = new Rotors({ beds, learn() {}, asleep: () => false, bed(n, gain, o) { beds.set(n, { gain, ...o }); } }), run = (v, s, air, gust) => { const l = []; for (let t = 0; t < s; t += 1 / 60) { r.update(1 / 60, v(t), 0, air, gust); l.push([r.n, beds.get('rotor-1').rate / beds.get('rotor-3').rate]); } return l; }, still = run(() => [0, 0, 0], 5).at(-1);
  const windy = run(() => [0, 0, 0], 5, [17, 0]).at(-1); assert.ok(windy[0] > still[0] + .08 && run(() => [0, 0, 0], 1.3, [17, 0], 4).at(-1)[0] > windy[0] + .05); run(() => [27, 0, 0], 5); const even = r.n, stop = run((t) => [27 * Math.exp(-t / .42), 0, 0], 7), n = stop.map(([n]) => n);
  assert.ok(Math.max(...n) > even + .03, 'harder as it brakes'); assert.ok(Math.max(...stop.map(([, k]) => k)) > still[1] * 1.03, 'the front ones most'); assert.ok(Math.min(...n) < still[0] - .02 && Math.min(...n) > .85, `${Math.min(...n)}`); assert.ok(Math.abs(n.at(-1) - still[0]) < .01, 'and hovers as before');
});
test('its keys stay on screen: E and Space, Q and C, Shift', () => { const code = (f) => readFileSync(new URL(`../src/play/${f}`, import.meta.url), 'utf8'); assert.match(code('drone.js'), /riser\(\['Space', 'C'\]\)/); assert.match(code('drone.css'), /\.drone ~ \.rise \{ opacity: 1;/); });
test('two pairs of keys: E or Space up, Q or C down', () => { const code = readFileSync(new URL('../src/play/drone.js', import.meta.url), 'utf8'); assert.match(code, /held\('Space'\) - this\.held\('KeyC'\)/); });
test('the frame rate counter stays on the picture while it flies, for whoever has it on', () => {
  const css = readFileSync(new URL('../src/play/drone.css', import.meta.url), 'utf8'), counter = readFileSync(new URL('../src/ui/counter.js', import.meta.url), 'utf8'), name = counter.match(/className: '(\w+)'/)[1];
  assert.match(css, new RegExp(`:has\\(\\.drone\\) > :is\\([^)]*\\.${name}\\b[^)]*\\):not\\(\\.off\\) \\{ opacity: 1 !important`));
});
// what stands and drives in the city, see meets.js. still: what stands there, moving: what drives
const { Meets, box, post, vehicle } = await import('../src/play/meets.js');
const among = (still, cars = [], space = {}, from = {}, game = {}) => { const m = new Meets({ city: { near: () => [] }, drive: { t: { cars } }, ...game }); m.stand = () => { m.still = still; }; return quad({ ...space, meets: m }, { z: 1.3, tip: 0, ...from }); }, inside = (b, q, top = b.z + b.h) => { const x = q.x - b.x, y = q.y - b.y; return Math.abs(b.c * x + b.s * y) < b.l && Math.abs(b.c * y - b.s * x) < b.w && q.z < top; };
const parked = (x, y, a = 0) => vehicle(0, x, y, 0, a);
test('a parked car, a trunk or a lamp stops it, it slides along or gets over them, with few pictures a second too', () => {
  for (const dt of [1 / 60, 1 / 10]) for (const swift of [0, 1]) for (const a of [0, .4, 1.57]) { const b = parked(20, 0, a), q = fly(among([b]), { ahead: 1, swift }, 8, (q) => assert.ok(!inside(b, q, .8), `${q.x}, ${q.y}, ${q.z}`), dt); assert.ok(q.x > 35 && q.z < 9, `over it: ${q.x}, ${q.z}`); }
  for (const r of [.1, .4]) for (const y of [0, .2]) { const q = fly(among([post(15, y, 0, r, 8)], [], {}, { z: 2 }), { ahead: 1 }, 6, (q) => assert.ok(Math.hypot(q.x - 15, q.y - y) > r + .2 || q.z > 8)); assert.ok(q.x > 30 && Math.abs(q.y) < 3 && q.z < 2.5, `round it: ${q.x}, ${q.y}, ${q.z}`); }
});
test('between parked cars it takes off without a jump, and comes down on a roof, not into it', () => {
  const l = [parked(0, 1.5), parked(0, -1.5), parked(5, 1.5)]; let was = null; fly(among(l), { up: 1 }, 3, (q) => { if (was) assert.ok(Math.hypot(q.x - was[0], q.y - was[1]) < 1e-6 && q.z - was[2] < .4); was = [q.x, q.y, q.z]; });
  const q = fly(among([box(0, 0, 0, 0, 6, 1.25, 3.1)], [], {}, { z: 9 }), { up: -1 }, 5); assert.ok(q.z > 3.3 && q.z < 3.5, `${q.z}`); fly(q, { ahead: 1 }, 3); assert.ok(q.x > 12, 'and off again');
});
test('what drives towards it makes it rise in time, softly, also with the steady camera, and it stays where it is', () => {
  for (const calm of [false, true]) for (const [kind, top] of [[0, 1.5], [4, 3.1]]) for (const v of [3, 8, 14, -14]) for (const dt of [1 / 60, 1 / 12]) {
    const c = { x: v > 0 ? -60 : 60, y: .3, z: 0, a: v > 0 ? 0 : Math.PI, l: kind ? 12.2 : 4.6, kind, v: Math.abs(v) }, q = among([], [c]); q.calm = calm; let z = q.z, fast = 0; fly(q, { up: -1 * (kind && v === 8) }, 120 / Math.abs(v), (q) => { c.x += v * dt; fast = Math.max(fast, (q.z - z) / dt); z = q.z; assert.ok(Math.abs(c.x - q.x) > c.l / 2 || q.z > top - (kind ? 0 : .5), `${kind}, ${v}: at ${q.z}`); }, dt); assert.ok(fast < 8 && Math.hypot(q.x, q.y) < 1, `${fast} m/s, ${q.x}, ${q.y}`);
  }
});
test('nothing that drives pushes it through a wall or takes it along, also where there is no room above', () => {
  const walls = [2.2, -2.2].map((y) => ({ ax: -90, ay: y, bx: 90, by: y, bot: 0, top: 9, kind: 0 })), c = { x: -60, y: .3, z: 0, a: 0, l: 12.2, kind: 4, v: 12 }, q = fly(among([], [c], { deck: () => 2.6, walls: () => walls }), {}, 9, (q) => { c.x += .2; assert.ok(Math.abs(q.y) < 2.2 && q.z < 2.6); }); assert.ok(Math.abs(q.x) < 1); fly(q, { ahead: 1 }, 3); assert.ok(q.x > 15, 'not stuck');
});
test('it gets out of whatever it is in, never further in, and leaves only slow it down', () => {
  const b = box(0, 0, 0, 0, 3, 1.2, 3), q = among([b], [], {}, { y: .4, z: 1.5 }); let was = 9; fly(q, { side: -1 }, 4, (q) => { const d = 1.2 - Math.abs(q.y); assert.ok(d < was + 1e-3); was = d; }); assert.ok(q.y > 2, `${q.y}`);
  const far = (leaf) => { const q = among([], [], {}, { z: 8 }); q.space.meets.leaf = () => leaf; return fly(q, { ahead: 1 }, 5).x; }; assert.ok(far(1) < far(0) * .6 && far(1) > far(0) * .3);
});
test('a boat holds it, and boats move on while it flies', () => { let n = 0; const city = { near: () => [], decks: { tide: () => n++, deck: (x, y, z) => z > 2 ? 2 : -Infinity } }, q = fly(among([], [], {}, { z: 8 }, { city }), { up: -1 }, 4); assert.ok(q.z > 2.2 && q.z < 2.4 && n > 200); });
test('beside an upper floor that sticks out it moves aside softly', () => { const w = { ax: -50, ay: .2, bx: 50, by: .2, bot: 6, top: 30, kind: 0 }, q = quad({ walls: () => [w] }, { z: 2, y: 0 }); let was = 0; fly(q, { up: 1 }, 4, (q) => { assert.ok(Math.abs(q.y - was) < .5, `${q.y - was}`); was = q.y; }); assert.ok(q.z > 20 && q.y < -.9, `${q.y}, ${q.z}`); });
test('it stays above every car as it is drawn, at its rear and its front too', async () => {
  const { carModels, CAR_KINDS } = await import('../src/world/cars.js'); carModels().forEach(([g], k) => {
    const p = g.attributes.position, ix = g.index?.array, b = vehicle(k, 0, 0, 0, 0), m = new Meets({ city: { near: () => [] } }), at = (i) => { const j = ix ? ix[i] : i; return [p.getX(j), p.getY(j), p.getZ(j)]; }; m.still = [b]; g.computeBoundingBox(); const up = Math.abs(g.boundingBox.max.z - b.h) < Math.abs(g.boundingBox.max.y - b.h) ? 2 : 1; let worst = 0;
    for (let i = 0, n = ix ? ix.length : p.count; i < n; i += 3) { const t = [at(i), at(i + 1), at(i + 2)]; for (let q = 0; q <= 6; q++) for (let r = 0; r <= 6 - q; r++) { const w = [q / 6, r / 6, 1 - (q + r) / 6], on = (e) => w[0] * t[0][e] + w[1] * t[1][e] + w[2] * t[2][e], x = on(0); if (Math.abs(x) < b.l) worst = Math.max(worst, on(up) - m.floor(x, 0, 9)); } }
    assert.ok(worst < .2, `${CAR_KINDS[k]}: drawn ${worst.toFixed(2)} m higher than the drone thinks`); });
});
test('on a steep street a car leans, and so does what the drone meets', () => { const m = new Meets({ city: { near: () => [] } }), b = vehicle(3, 0, 0, 10, 0, .15), flat = vehicle(3, 0, 0, 10, 0); m.still = [b]; const high = m.floor(-2.3, 0, 99), low = m.floor(2.3, 0, 99); m.still = [flat]; assert.ok(high < m.floor(-2.3, 0, 99) - .3 && low > m.floor(2.3, 0, 99) + .3); });
