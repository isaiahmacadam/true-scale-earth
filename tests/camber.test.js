// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Paths on a hillside are level from side to side (pipeline/camber.py, src/city/profile.js), and the check finds what is open, stands in a wall or leans.
import test from 'node:test'; import assert from 'node:assert/strict';
import { HALF, Profile, SOFT, find, table } from '../src/city/profile.js'; import { Land } from '../src/city/land.js'; import '../src/city/terrain.js'; import { shoreOf, surfaces } from '../tools/check-shore.mjs';

// a hillside that rises by 3 in 10 to the east, and lines of paths on it: [kind, half width, points]
const hill = (x) => 5 + x * .3;
function profile(rows) {
  const n = rows.reduce((a, r) => a + r[2].length, 0), d = { wayn: [], wayk: [], way0: [], wayd: new Int16Array(n * 2), wayz: [], wayf: [] }; let o = 0;
  for (const [kind, half, p] of rows) { d.wayn.push(p.length); d.wayk.push(kind); d.way0.push(p[0][0] * 20, p[0][1] * 20); p.forEach(([x, y, z, f = 63], k) => { if (k) { d.wayd[o] = (x - p[k - 1][0]) * 20; d.wayd[n + o] = (y - p[k - 1][1]) * 20; } d.wayz.push(Math.round((z + 20) * 100)); d.wayf.push(f + 64 * half); o++; }); }
  const w = 4, h = 4, land = Land.unpack({ meta: { w, h, dw: 1, dh: 1, rw: 8, rh: 1 }, ground: new Uint8Array(w * h * 2), deck: new Uint16Array(1), rideable: new Uint8Array(1), ...d, wayf: Uint8Array.from(d.wayf), wayz: Uint16Array.from(d.wayz) }, [0, 0, 200, 200]); return new Profile(land.path);
}
const line = (from, to, n, z) => Array.from({ length: n + 1 }, (_, i) => { const x = from[0] + (to[0] - from[0]) * i / n, y = from[1] + (to[1] - from[1]) * i / n; return [x, y, z ?? hill(x)]; });

test('a path along a hillside is level across, and the slope begins beside it', () => {
  const P = profile([[2, 1, line([50, 20], [50, 100], 20)]]), at = (x, y = 60) => P.at(x, y, hill(x));
  for (let o = -HALF[1]; o <= HALF[1]; o += .2) assert.ok(Math.abs(at(50 + o) - 20) < .02, `${o} m from the middle: ${at(50 + o)}`);
  for (const o of [-1, 1]) assert.ok(Math.abs(at(50 + o * (HALF[1] + SOFT + .1)) - hill(50 + o * (HALF[1] + SOFT + .1))) < 1e-6, 'further off the hill is as it was');
  for (let x = 42, z = at(42); x < 58; x += .1) { const q = at(x); assert.ok(Math.abs(q - z) < .09, `no step at ${x}: ${q - z}`); z = q; }
});
test('the bank beside a path counts as dug, and the hill further off does not', () => {
  const P = profile([[2, 1, line([50, 20], [50, 100], 20)]]), S = profile([[1, 0, line([50, 20], [50, 100], 20, 12)]]), dug = (Q, x) => Q.dug(x, 60, hill(x));
  for (const o of [-3, -1, 1, 3]) assert.equal(dug(P, 50 + o), true, `${o} m from the middle`); for (const o of [-6, 6, 80]) assert.equal(dug(P, 50 + o), false, `${o} m from the middle`);
  assert.equal(dug(S, 51), false, 'rock beside a seawall stays rock');
});
test('where two paths meet nothing breaks off, and a seawall path keeps the last word', () => {
  const P = profile([[2, 1, line([20, 60], [50, 60], 8)], [2, 1, line([50, 20], [50, 100], 20)]]), at = (x, y) => P.at(x, y, hill(x));
  for (let a = 0; a < 6.28; a += .1) for (let r = .2, z = at(50, 60); r < 9; r += .1) { const q = at(50 + Math.cos(a) * r, 60 + Math.sin(a) * r); assert.ok(Math.abs(q - z) < .16, `no step ${r.toFixed(1)} m off: ${(q - z).toFixed(2)}`); z = q; }
  const S = profile([[1, 0, line([50, 20], [50, 100], 20, 12)], [2, 1, line([50, 20], [50, 100], 20)]]); assert.ok(Math.abs(S.at(50, 60, 20) - 12) < .02);
});
test('every square finds its list again', () => {
  const S = new Map(); for (let i = -40; i < 40; i++) for (let j = 0; j < 30; j++) S.set(i * 65536 + j, [i + 40, j]); const t = table(S);
  for (const [k, l] of S) { const v = find(t.keys, k); assert.deepEqual([...t.list.subarray(t.from[v - 1], t.from[v])], l); } assert.equal(find(t.keys, 99 * 65536), 0);
});

// a tile with land in its western half, a path on it, a shore below and maybe a wall
function tile({ low, wall = [], rock = null }) {
  const S = 401, h = (i) => (i < 196 ? 0 : Math.round(((i < 200 ? low : Math.max(-.5, low - (i - 200) * .2)) + 1) * 100) | 1024), fore = new Int32Array(S * S); for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) fore[j * S + i] = h(i) - (i ? h(i - 1) : 0);
  return { meta: { x: 0, y: 0 }, cells: Uint8Array.from({ length: 2500 }, (_, k) => (k % 50 < 25 ? 2 : 255)), gmat: [3], gnv: [4], gni: [6], gv: [80, 0, 83, 0, 83, 400, 80, 400].map((v) => v * 100), gi: [0, 1, 2, 0, 2, 3], fore, shore: wall.flatMap(([x, y]) => [x * 50, y * 50]), shoren: wall.length ? [wall.length] : [], dedge: [], dedgen: [], ok: rock ? [37] : [], oxy: rock ? [rock[0] * 50, rock[1] * 50] : [] };
}
test('the check sees a trench beside the land, a boulder in a wall and a leaning path', () => {
  const flat = () => 1.5, count = (o, f = flat) => { const r = shoreOf(tile(o), f); return [r.open.length > 700, r.stones.length, r.lean.length > r.paths * .9]; };
  assert.equal(surfaces(tile({ low: 1 }))[800 * 10 + 399], 2); assert.equal(surfaces(tile({ low: 1 }))[800 * 10 + 400], 255);
  assert.deepEqual(count({ low: 1.55 }), [false, 0, false], 'sand up to the edge'); assert.deepEqual(count({ low: .6 }), [true, 0, false], 'a trench'); assert.deepEqual(count({ low: .6, wall: [[200, 0], [200, 400]] }), [false, 0, false], 'a wall closes it');
  assert.equal(count({ low: .6, wall: [[200, 0], [200, 400]], rock: [200.3, 50] })[1], 1); assert.equal(count({ low: .6, wall: [[200, 0], [200, 400]], rock: [202, 50] })[1], 0); assert.equal(count({ low: 1.55 }, (x) => 1.5 + x * .15)[2], true);
});
