// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Front gardens and lanes: hedges, fences and walls stay out of streets, sidewalks and houses, and nobody's front walk is shut.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib';
import { Scene, ShaderLib } from 'three'; import { Land } from '../src/city/land.js'; import { gather } from '../src/city/blocks.js'; import { Gardens, TWIST } from '../src/world/gardens.js'; import { Solid } from '../src/world/solid.js'; import { Patches } from '../src/city/patches.js'; import { soon } from '../src/core/bits.js'; import { parse } from '../src/city/format.js'; import { Crags } from '../src/city/profile.js'; import { Terrain } from '../src/city/terrain.js'; import { cover } from './cover.js';

const base = new URL('../public/data/vancouver/', import.meta.url), raw = (n) => { const b = gunzipSync(readFileSync(new URL(n, base))); return parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); };
const text = (n) => readFileSync(new URL(n, import.meta.url), 'utf8'), code = text('../src/world/gardens.js'), step = text('../pipeline/16_gardens.py');
const man = JSON.parse(readFileSync(new URL('city.json', base))), d = raw('gardens.bin'), u = d.meta.unit, S = man.tile, tiles = []; { let l = 0, t = 0, p = 0; for (let q = 0; q < d.tiles.length; q += 5) { const [i, j, L, T, P] = d.tiles.subarray(q, q + 5); tiles.push({ i, j, l, L, t, T, p, P }); l = L; t = T; p = P; } }
const BARRIER = 6, WALK = 6, BIN = 4, line = (k) => [d.lx[k] * u, d.ly[k] * u, (d.lx[k] + d.lu[k]) * u, (d.ly[k] + d.lv[k]) * u];

test('the step that writes the file and the game that draws it name the same kinds in the same order', () => {
  const js = (n) => code.match(new RegExp(`${n} = \\[([^\\]]*)\\]`))[1].match(/\w+/g), py = (n) => step.match(new RegExp(`^(${n}[A-Z, ]*) = range`, 'm'))[1].toLowerCase().split(', '); const same = { slab: 'walk', lows: 'flowers' };
  assert.deepEqual(py('HEDGE').map((n) => same[n] || n), js('KINDS')); assert.deepEqual(py('BUSH').map((n) => same[n] || n), js('THINGS'));
});
test('the gardens are fetched once the ride has begun, not before', () => {      // tools/check.mjs leaves them out of the first download because of this
  const main = text('../src/main.js'), late = main.match(/function grow\(\) \{.*?\bplants\(\); fields\(\);/)?.[0], calls = [...main.matchAll(/^.*(?<!function )\bgrow\(\);.*$/gm)].map((m) => m[0]); assert.ok(late && calls.length); for (const c of calls) assert.match(c, /arrived( = true|\) grow| && !grown)/); assert.equal(main.match(/[^.\w]plants\(\)/g).length, 1); assert.equal(main.match(/gardens\.\$\{EXT\}/g).length, 1);
});
test('every list belongs to a tile of the map and lies in it', () => {
  const known = new Set(man.tiles.map(([i, j]) => `${i}_${j}`)); assert.equal(tiles.at(-1).L, d.lx.length); assert.equal(tiles.at(-1).T, d.tx.length); assert.equal(tiles.at(-1).P, d.px.length);
  for (const t of tiles) { assert.ok(known.has(`${t.i}_${t.j}`), `${t.i}_${t.j}`); for (let k = t.t; k < t.T; k++) assert.ok(d.tx[k] >= 0 && d.tx[k] * u <= S && d.ty[k] >= 0 && d.ty[k] * u <= S); }
  assert.ok(d.lx.length > 30000 && d.tx.length > 100000 && d.px.length > 1500, 'the gardens are there');
});
test('no hedge, fence or wall stands in a street, on a sidewalk or in a house, and no shrub does', () => {
  let n = 0, all = 0, plants = 0, wrong = 0; const where = []; const full = tiles.filter((t) => t.L - t.l > 60).filter((_, k) => k % 6 === 0); assert.ok(full.length > 15);
  for (const t of full) { const at = cover(raw(`tiles/${t.i}_${t.j}.bin`), S);
    for (let k = t.l; k < t.L; k++) { if (d.lk[k] >= BARRIER) continue; const [ax, ay, bx, by] = line(k), L = Math.hypot(bx - ax, by - ay); for (let s = .5; s < L - .5; s += .5) { all++; if (at(ax + (bx - ax) * s / L, ay + (by - ay) * s / L)) { n++; if (where.length < 8) where.push(`${String.fromCharCode(at(ax + (bx - ax) * s / L, ay + (by - ay) * s / L))} ${(t.i * S + man.grid[0] + ax + (bx - ax) * s / L).toFixed(0)},${(t.j * S + man.grid[1] + ay + (by - ay) * s / L).toFixed(0)}`); } } }
    for (let k = t.t; k < t.T; k++) if (d.tk[k] !== BIN) { plants++; if (at(d.tx[k] * u, d.ty[k] * u)) wrong++; } }
  assert.ok(n / all < .004, `${n} of ${all} half metres: ${where.join('  ')}`); assert.ok(wrong / plants < .004, `${wrong} of ${plants} plants`);
});
test('no front walk is shut by a hedge, a fence or a wall', () => {
  let shut = 0, walks = 0; for (const t of tiles) { const B = [], W = []; for (let k = t.l; k < t.L; k++) (d.lk[k] < BARRIER ? B : d.lk[k] === WALK ? W : []).push(line(k)); walks += W.length;
    for (const [ax, ay, bx, by] of W) if (B.some(([cx, cy, ex, ey]) => { const o = (px, py, qx, qy, rx, ry) => (qx - px) * (ry - py) - (qy - py) * (rx - px); return o(ax, ay, bx, by, cx, cy) * o(ax, ay, bx, by, ex, ey) < 0 && o(cx, cy, ex, ey, ax, ay) * o(cx, cy, ex, ey, bx, by) < 0; })) shut++; }
  assert.ok(walks > 8000); assert.ok(shut <= walks * .002, `${shut} of ${walks} walks`);
});
test('the fences where somebody arrives are there in the first picture, and everything further off comes tile by tile', () => {
  const made = [], g = new Gardens(new Scene(), { city: { addWalls: (a, id) => { made.push(id); return [id]; }, dropWalls() {} }, terrain: { ground: () => 0, falls: () => false }, man, low: true }); for (const [n, name] of [['gardens.bin', 'g'], ['yards.bin', 'y']]) g.take(raw(n), name);
  const off = (t, x, y) => Math.hypot(Math.max(t.x - x, 0, x - t.x - t.S), Math.max(t.y - y, 0, y - t.y - t.S)), full = g.tiles.filter((t) => t.l[1] - t.l[0] > 60); let late = 0; soon.moved(0);
  for (const t of full.filter((_, k) => k % 9 === 0)) {
    const x = t.x + S / 2, y = t.y + S / 2; made.length = 0; for (const q of g.tiles) q.made = null; if (g.tiles.filter((q) => off(q, x, y) < 170).indexOf(t) > 0) late++;
    for (let i = 0; i < 4; i++) { const n = made.length; g.update(x, y, 2, 196, .42); if (!i) for (const q of g.tiles) if (off(q, x, y) < soon.m) assert.ok(q.made, `${q.id} is late`); const more = made.slice(n).filter((id) => off(g.tiles.find((q) => q.id === id), x, y) >= soon.m); assert.ok(more.length <= 1, `${more.length} tiles in one picture`); }
  }
  assert.ok(late > 5, 'some of them stand late in the list');
  let out = 0; for (const t of g.tiles) for (let i = t.l[0]; i < t.l[1]; i++) {      // a long fence ends outside its tile, and it is there as well
    const x = t.x + (t.d.lx[i] + t.d.lu[i]) * t.u, y = t.y + (t.d.ly[i] + t.d.lv[i]) * t.u; assert.ok(t.d.lx[i] * t.u <= S && t.d.ly[i] * t.u <= S, 'it begins in it'); if (t.d.lk[i] >= BARRIER || off(t, x, y) < 40) continue;
    out++; for (const q of g.tiles) q.made = null; g.at = [1e9, 1e9]; g.update(x, y, 2, 196, .42); assert.ok(t.made, `${t.id}, ${off(t, x, y).toFixed()} m outside`);
  }
  assert.ok(out > 5, `${out} fences`);
});
test('no shrub hangs in the air on a slope, and none grows out of bare rock', async () => {
  const { landOf } = await import('../tools/rock.mjs'), T = landOf(raw('terrain.bin'), man, base), g = new Gardens(new Scene(), { city: { addWalls: () => [], dropWalls() {} }, terrain: T, man, low: true }); g.take(raw('yards.bin'), 'y');
  // the cliffs beside the seawall in Stanley Park, where a row of shrubs once climbed through the air, up to 2.7 m above the rock
  const park = g.tiles.filter((t) => t.x > -2900 && t.x < 0 && t.y > 1200 && t.y < 3300), hangs = []; let n = 0, all = 0;
  for (const t of park) { all += t.t[1] - t.t[0]; g.make(t); for (const o of t.made.things) if (o.k > 5 && o.s) { n++;
    const r = o.s * .69, X = [T.level(o.x + r, o.y), T.level(o.x - r, o.y)], Y = [T.level(o.x, o.y + r), T.level(o.x, o.y - r)], gap = o.z - .15 - Math.min(...X, ...Y); if (gap > .5) hangs.push(`${o.x.toFixed()},${o.y.toFixed()} ${gap.toFixed(1)}`); assert.ok(Math.hypot(X[0] - X[1], Y[0] - Y[1]) / 2 / r < 1.21, `rock at ${o.x.toFixed()},${o.y.toFixed()}`); } }
  assert.ok(n > 5000 && n < all, `${n} of ${all}`); assert.ok(hangs.length < 5, `${hangs.length} hang: ${hangs.slice(0, 8).join('  ')}`);
  const flat = new Gardens(new Scene(), { city: {}, terrain: { ground: () => 3, falls: () => false }, man, low: true }); assert.equal(flat.stand(0, 0, 6, 2), 3.15);
  // the quick question before the four heights never says no where a shrub would sink
  for (const t of park) for (let i = t.t[0]; i < t.t[1]; i++) { const x = t.x + t.d.tx[i] * t.u, y = t.y + t.d.ty[i] * t.u, r = t.d.ts[i] / 100 * .69; if (r && !T.falls(x, y, r, .06)) assert.ok(T.level(x, y) - Math.min(T.level(x + r, y), T.level(x - r, y), T.level(x, y + r), T.level(x, y - r)) <= .0601, `falls at ${x.toFixed(1)},${y.toFixed(1)}`); }
});
test('plants that stood there before the rock of a tile came are placed again, up to the neighbouring tiles', async () => {
  const { landOf } = await import('../tools/rock.mjs'), T = landOf(raw('terrain.bin'), { ...man, rock: [] }, base), walls = new Set(), city = { addWalls: (a, id) => { const key = {}; walls.add(key); return [key]; }, dropWalls: (keys) => { for (const k of keys) assert.ok(walls.delete(k), 'dropped twice'); } };
  const garden = () => { const g = new Gardens(new Scene(), { city, terrain: T, man, low: true }); g.take(raw('gardens.bin')); g.take(raw('yards.bin'), 'y'); return g; }, g = garden(), stands = (g, t) => { const m = t.made; return JSON.stringify([m.things, m.lines, m.poles].map((l) => l.map((o) => [o.x, o.y, o.z]))); };
  const [x, y] = [-1531.25, 3231.5], heights = () => g.tiles.filter((t) => t.made).flatMap((t) => t.made.things).find((o) => Math.hypot(o.x - x, o.y - y) < .1)?.z; g.rush = true; g.update(x, y, 60); const was = heights(), made = g.tiles.filter((t) => t.made); assert.ok(made.length > 3);
  let last = was; for (const [i, j] of man.rock) { const d = raw(`tiles/${i}_${j}.bin`); if (Math.hypot(d.meta.x + S / 2 - x, d.meta.y + S / 2 - y) > 1000) continue; T.crags.add(d.meta.x, d.meta.y, d.crag); g.rush = false; let n = 0; do { g.update(x, y, 60); assert.ok(made.every((t) => t.made), 'nothing goes away while it waits'); } while (g.pending && n++ < 30); assert.ok(!g.pending); last = heights(); }
  assert.ok(last - was > 5, `${was} to ${last}`); const fresh = garden(); fresh.rush = true; fresh.update(x, y, 60);
  for (const t of g.tiles) if (t.made) assert.ok(stands(g, t) === stands(fresh, fresh.tiles.find((q) => q.id === t.id)), `${t.id} stands on the old ground`); assert.equal(walls.size, g.tiles.filter((t) => t.made).length + fresh.tiles.filter((t) => t.made).length);
});
test('when rock comes for many tiles at once, one of them is placed again in each picture, and none twice', () => {
  const crags = new Crags(), g = new Gardens(new Scene(), { city: { addWalls: () => [], dropWalls() {} }, terrain: { ground: () => 0, falls: () => false, crags }, man, low: true }), rock = Uint16Array.from({ length: 401 * 401 }, (_, k) => k % 401 ? 0 : 3000); g.take(raw('gardens.bin')); g.take(raw('yards.bin'), 'y'); soon.moved(0);
  const [x, y] = [-4200, -1700], make = g.make; let made = []; g.make = function (t) { made.push(t.id); make.call(this, t); }; g.rush = true; g.update(x, y, 2); g.rush = false; const there = new Set(made); assert.ok(there.size > 7, `${there.size} tiles`); made = [];
  const corner = (i, j) => [man.grid[0] + i * S, man.grid[1] + j * S], i = Math.floor((x - man.grid[0]) / S), j = Math.floor((y - man.grid[1]) / S); crags.add(...corner(i, j), rock); const all = [];
  for (let n = 0; n < 60; n++) { if (n === 1) crags.add(...corner(i - 1, j), rock); made = []; g.update(x, y, 2); assert.ok(made.length <= 1, `${made.length} tiles in one picture`); assert.ok(g.tiles.every((t) => t.made || !there.has(t.id)), 'what stood there stays'); all.push(...made); }
  assert.ok(!g.pending && !g.tiles.some((t) => t.stale && t.made)); assert.ok(all.length > 7, `${all.length} placed again`); assert.ok(all.length <= new Set(all).size + 1, 'only the one whose turn came between the two arrivals is made twice');      // the first picture has its turn before the second rock comes
});
test('the quick question sees a slope at the border of a tile and past the outermost heights', () => {
  const w = 300, h = 60, flat = new Uint16Array(w * h).fill(2500), land = (cm) => new Land({ meta: { w, h, cell: 4, dw: 8, dh: 8, dcell: 1, rcell: 1, rw: 8, rh: 8 }, cm, decks: gather(new Uint16Array(64), 8, 8), ride: gather(new Uint8Array(8), 1, 8) }, [0, 0, 1200, 240]);
  const T = land(flat); assert.ok(!T.falls(600, 100, 1, .06), 'level ground'); T.crags.add(0, 0, Uint16Array.from({ length: 401 * 401 }, (_, k) => k % 401 === 0 ? 2500 : k % 401 === 400 ? 65436 : 0));      // only the tile in the west has come, and its eastern rim lies a metre lower
  assert.ok(T.level(401, 8) - T.level(400, 8) > .9); assert.ok(T.falls(401, 8, 1, .06)); assert.ok(!T.falls(420, 100, 1, .06), 'level ground away from it');
  for (const cm of [Uint16Array.from(flat, (_, k) => 2500 + k % w * 40), Uint16Array.from(flat, (_, k) => 2500 + Math.floor(k / w) * 40)]) { const T = land(cm); for (const x of [-3, .5, 2, 600, 1192, 1196, 1203]) for (const y of [-3, .5, 2, 100, 232, 236, 243]) { const fall = T.level(x, y) - Math.min(T.level(x + 1, y), T.level(x - 1, y), T.level(x, y + 1), T.level(x, y - 1)); if (fall > .0601) assert.ok(T.falls(x, y, 1, .06), `${x},${y} falls ${fall}`); } }
});

// The slabs of front walks and paved yards, as they are drawn: from the lists for the graphics card, not from the numbers they were made with.
// The yard by the marina at Coal Harbour is 3 m wide, lies on a slope and crosses from one tile into the next
const YARD = [-201, 692], NEAR = ['5_6', '6_6', '5_7', '6_7'], land = new Terrain(raw('terrain.bin'), man.extent), rock = Object.fromEntries([...NEAR, '12_16', '-3_-2'].map((id) => [id, raw(`tiles/${id}.bin`)]));
const send = globalThis.postMessage; globalThis.postMessage = () => {}; const { lay } = await import('../src/city/tile.worker.js'); await globalThis.onmessage({ data: { init: { terrain: land.parts(), extent: man.extent, sea: man.seaLevel, own: man.ownDecks } } }); globalThis.postMessage = send;
const exact = Object.fromEntries(['5_6', '6_6'].map((id) => [id, lay(rock[id], true)]));
function place() {
  const terrain = new Terrain(raw('terrain.bin'), man.extent), city = Object.assign(Object.create(Solid.prototype), { man, terrain, tiles: new Map(), floors: 0, addWalls: (w, id) => [id], dropWalls() {} }); terrain.crags = new Crags(); const g = new Gardens(new Scene(), { city, terrain, man, low: true }); g.take(d);
  return { g, city, terrain, rock: (id) => terrain.crags.add(rock[id].meta.x, rock[id].meta.y, rock[id].crag), exact: (id) => { city.tiles.set(id, { foot: exact[id].foot, rise: exact[id].rise }); city.floors++; }, look: ([x, y] = YARD) => { for (let i = 0; i < 40; i++) g.update(x, y, land.ground(x, y) + 2, 196, 1); } };
}
// four corners of the top of every slab in the pool, [start left, start right, end left, end right], where the shader puts them
function tops({ pools: { box: { m, tone, n } } }) {
  const e = m.instanceMatrix.array, out = []; for (let k = 0; k < n; k++) { const o = k * 16, a = tone.array[k * 4 + 3]; if (Math.floor(a + .5) !== 3) continue; out.push([[-.5, -.5], [-.5, .5], [.5, -.5], [.5, .5]].map(([x, z]) => { const t = (a - 3) * TWIST * x * z, own = (k) => e[o + k + 1] / (e[o + k] ** 2 + e[o + k + 1] ** 2 + e[o + k + 2] ** 2), y = 1 + t * own(4), at = (q) => e[o + q] * (x + t * own(0)) + e[o + 4 + q] * y + e[o + 8 + q] * z + e[o + 12 + q]; return [at(0), -at(2), at(1)]; })); }
  return out;
}
const flat = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]), blend = ([A, B, C, D], e, r) => [0, 1, 2].map((k) => e + r <= 1 ? A[k] + (B[k] - A[k]) * r + (C[k] - A[k]) * e : D[k] + (C[k] - D[k]) * (1 - r) + (B[k] - D[k]) * (1 - e)), wide = ([A, B]) => flat(A, B) > 2;
const whole = place(); for (const id in rock) whole.rock(id); for (const id in exact) whole.exact(id); whole.look();

test('the robot of the checks walks on the same slabs as a player, whenever the tiles come', async () => {
  const { walks } = await import('../tools/check-roam.mjs'), { g, city, terrain, rock: come, exact: ground } = place(); for (const id in rock) come(id); terrain.paving = null; const near = g.tiles = g.tiles.filter((t) => Math.hypot(t.x + t.S / 2 - YARD[0], t.y + t.S / 2 - YARD[1]) < 700); for (const t of near) g.make(t);
  const laid = walks(g, terrain, city, man), high = (T) => { const out = []; for (const t of whole.g.laid) for (const o of t.made.lines) if (o.k === 6 && Math.hypot(o.x - YARD[0], o.y - YARD[1]) < 80) out.push(T.surface(o.x, o.y, o.z + .1)); return out; }, want = high(whole.terrain), early = high(terrain);
  assert.ok(want.length > 12); assert.ok(early.some((z, i) => Math.abs(z - want[i]) > .01), 'the lawn of its tile matters'); for (const id in exact) { ground(id); laid(); } assert.deepEqual(high(terrain), want);
  terrain.paving = null; assert.ok(high(terrain).some((z, i) => want[i] - z > .1), 'without them feet are too low');
});

// the shader as the graphics card gets it, with its numbers filled in
function assembled({ pools: { box: { m } } }) { const { vertexShader, fragmentShader } = ShaderLib.standard, s = { vertexShader, fragmentShader, uniforms: {} }; m.material.onBeforeCompile(s); return s.vertexShader; }
test('the shader twists a slab as the test of its corners does', () => {
  const s = assembled(whole.g), by = s.match(/if \(tone\.a > 2\.5 && tone\.a < 3\.5\) transformed \+= \(tone\.a - 3\.\) \* (\d+\.\d+) \* position\.x \* position\.z \* vec3\(instanceMatrix\[0\]\.y \/ dot\(instanceMatrix\[0\], instanceMatrix\[0\]\), instanceMatrix\[1\]\.y \/ dot\(instanceMatrix\[1\], instanceMatrix\[1\]\), 0\.\);/);
  assert.ok(by, 'the formula is in the finished shader'); assert.equal(Number(by[1]), TWIST); const at = by.index, start = s.search(/#include <begin_vertex>|vec3 transformed = /); assert.ok(start >= 0 && start < at && at < s.search(/#include <project_vertex>/), 'after the corner is read, before it is placed'); assert.equal(s.slice(at + by[0].length).match(/\btransformed(\.\w+)? *[-+*/]?= /), null, 'nothing moves it afterwards');
});
test('no lawn stands through a wide walk or a paved yard, and none hangs in the air', () => {
  const grass = new Patches(); for (const id in exact) { const { pos, nor, mat, idx } = exact[id].ground, { x, y } = rock[id].meta; for (let k = 0; k < idx.length; k += 3) { const t = [idx[k], idx[k + 1], idx[k + 2]]; if (nor[t[0] * 4 + 1] > 0 && [2, 9].includes(mat[t[0] * 4])) grass.add(...t.map((v) => [x + pos[v * 3], y - pos[v * 3 + 2], pos[v * 3 + 1]])); } }
  let n = 0, over = -1, high = 0, where; for (const t of tops(whole.g).filter(wide)) for (let e = .05; e < 1; e += .15) for (let r = .03; r < 1; r += .094) { const [x, y, z] = blend(t, e, r), h = grass.at(x, y); if (h === null) continue; n++; if (h - z > over) { over = h - z; where = [x, y]; } high = Math.max(high, z - h); }
  assert.ok(n > 1000, `only ${n} places`); assert.ok(over < 0, `grass stands ${over} m out of a slab at ${where}`); assert.ok(high < .2, `a slab lies ${high} m above the lawn`);
});
test('the slabs of a walk meet without a lip', () => {
  for (const at of [YARD, ...['g12_16', 'g-3_-2'].map((id) => { const t = whole.g.tiles.find((q) => q.id === id), i = t.l[0] + d.lk.subarray(...t.l).findIndex((k, j) => k === WALK && d.lh[t.l[0] + j] > 100); return [t.x + d.lx[i] * u, t.y + d.ly[i] * u]; })]) {
    whole.look(at); const all = tops(whole.g); let joins = 0, worst = 0, where;
    for (const [, , C, D] of all) for (const [A, B] of all) if (flat(A, C) < .02 && flat(B, D) < .02) { joins++; const lip = Math.max(Math.abs(A[2] - C[2]), Math.abs(B[2] - D[2])); if (lip > worst) { worst = lip; where = A; } }
    assert.ok(joins > 10, `only ${joins} joins at ${at}`); assert.ok(worst < .002, `a lip of ${worst} m at ${where}`);
  }
  whole.look();
});
test('a twisted slab on a slope keeps its corners where the next one begins, and where feet find them: near the marina at Coal Harbour they were 18 cm apart', () => {
  const at = [-330.2, 632.94]; whole.look(at); const all = tops(whole.g), lines = whole.g.tiles.flatMap((t) => t.made?.lines.filter((o) => o.k === WALK) || []); let n = 0, joins = 0;
  const corners = (o) => [[-1, -1], [-1, 1], [1, -1], [1, 1]].map(([e, r]) => [o.x + Math.cos(o.a) * o.l / 2 * e + Math.sin(o.a) * o.h / 2 * r, o.y + Math.sin(o.a) * o.l / 2 * e - Math.cos(o.a) * o.h / 2 * r, o.z + Math.tan(o.tilt) * o.l / 2 * e + o.rise * r / 2 + o.twist * e * r / 4]);
  for (const [i, o] of lines.entries()) {
    if (flat([o.x, o.y], at) > 25) continue; const own = corners(o), next = lines[i + 1], far = (t) => Math.max(...t.map((p, k) => Math.hypot(...p.map((v, q) => v - own[k][q])))), d = Math.min(...all.map(far)); n++; assert.ok(d < .003, `drawn ${d.toFixed(3)} m beside its place at ${own[0]}`);
    if (next && next.a === o.a && Math.abs(flat([o.x, o.y], [next.x, next.y]) - o.l) < 1e-6) { const [A, B] = corners(next); joins++; for (const [p, q] of [[A, own[2]], [B, own[3]]]) assert.ok(Math.hypot(...p.map((v, k) => v - q[k])) < .002, `${p} and ${q}`); }
  }
  assert.ok(n > 5 && joins > 3, `${n} slabs, ${joins} joins`); whole.look();
});
test('exact ground that comes after shrubs planted by hand lifts them too, on Granville Island', () => {
  const p = place(), at = [-1188.68, -1628.93]; p.g.own([{ x: at[0], y: at[1], h: 1, w: 1, k: 0 }]); p.look(at); const own = p.g.tiles.at(-1); assert.ok(own.made); const id = p.g.known.call({ man, terrain: p.terrain, city: { tiles: { get: () => ({ rise: 1 }) } } }, own)[0].slice(0, -1);
  p.city.tiles.set(id, { foot: null, rise: new Uint8Array(S * S) }); p.city.floors++; const was = own.made; p.look(at); assert.ok(own.made !== was && !own.stale, 'it is not fitted again');
});
test('feet stand on the slab that is drawn', () => {
  const all = tops(whole.g).filter((t) => flat(t[0], YARD) < 12); assert.ok(all.length > 3); for (const t of all) for (const e of [.1, .5, .9]) for (const r of [.1, .5, .9]) { const [x, y, z] = blend(t, e, r), h = whole.terrain.surface(x, y, z); assert.ok(h > z - .002, `feet sink ${z - h} m into the slab at ${x}, ${y}`); assert.ok(h < z + .002 || all.some((q) => q !== t && inside(q, x, y)), `feet float ${h - z} m above the slab at ${x}, ${y}`); }
  const [x, y, z] = blend(all[0], .5, .5); assert.ok(whole.terrain.surface(x, y, z - 3) < z - .001, 'somebody far below a slab is not lifted onto it');
});
const inside = ([A, B, C], x, y) => { const e = [C[0] - A[0], C[1] - A[1]], r = [B[0] - A[0], B[1] - A[1]], p = [x - A[0], y - A[1]], part = (q) => (p[0] * q[0] + p[1] * q[1]) / (q[0] ** 2 + q[1] ** 2); return part(e) > -.01 && part(e) < 1.01 && part(r) > -.01 && part(r) < 1.01; };
test('it makes no difference in which order the tiles around a yard arrive, also when nobody moves', () => {
  const want = tops(whole.g).filter((t) => flat(t[0], YARD) < 40).map(String).sort(); assert.ok(want.length > 10);
  for (const first of [[], ['6_6'], ['5_6']]) {
    const p = place(); for (const id of first) p.rock(id); p.look(); const early = tops(p.g).filter((t) => flat(t[0], YARD) < 40).map(String).sort(); assert.equal(early.length, want.length); assert.notDeepEqual(early, want, 'the rock that is still missing matters here');
    for (const id in rock) p.rock(id); p.look(); for (const id in exact) p.exact(id); p.look(); assert.deepEqual(tops(p.g).filter((t) => flat(t[0], YARD) < 40).map(String).sort(), want, `with ${first} first`);
    const kept = p.g.tiles.map((t) => t.made); p.look(); p.city.tiles.clear(); p.city.floors++; p.look(); assert.ok(p.g.tiles.every((t, i) => t.made === kept[i]), 'nothing is made again without news, nor when ground goes');
  }
});
