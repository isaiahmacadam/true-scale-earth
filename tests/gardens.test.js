// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Front gardens and lanes: hedges, fences and walls stay out of streets, sidewalks and houses, and nobody's front walk is shut.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib';
import { Scene } from 'three'; import { Land } from '../src/city/land.js'; import { Crags } from '../src/city/profile.js'; import { gather } from '../src/city/blocks.js'; import { Gardens } from '../src/world/gardens.js'; import { soon } from '../src/core/bits.js'; import { parse } from '../src/city/format.js'; import { cover } from './cover.js';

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
