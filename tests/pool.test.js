// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import test from 'node:test'; import assert from 'node:assert/strict'; import { around } from './world.js'; import { Site } from '../src/world/site.js'; import { outset, poolWater, season } from '../src/world/pool.js';
import { D, W, build, depth } from '../cities/vancouver/models/second-beach-pool.js';
const { T } = await around({ x: -2200, y: 1195 }, []), s = new Site(T); build(s); const water = s.extra.find((o) => o.userData.pool);
const area = (p, idx) => { let a = 0; for (let i = 0; i < idx.length; i += 3) { const [j, k, l] = [0, 1, 2].map((n) => idx[i + n] * 3); a += ((p[k] - p[j]) * (p[l + 2] - p[j + 2]) - (p[k + 2] - p[j + 2]) * (p[l] - p[j])) / -2; } return a; };
test('the pool at Second Beach is as large as the city says, and all of its water faces up', () => { const g = water.geometry, a = area(g.attributes.position.array, g.index.array); assert.ok(Math.abs(a - 3400) < 170, `${a.toFixed()} m2`); });
test('it gets deeper from the shallow end to the lanes, and the floor below the water is that deep', () => {
  let last = 0; for (let x = -2176; x > -2266; x -= 2) { const d = depth(x, 1190); assert.ok(d >= last && d >= .29 && d <= 1.51); last = d; } assert.ok(depth(-2176, 1188) < .4 && depth(-2262, 1190) > 1.4);
  for (const [x, y] of [[-2180, 1188], [-2205, 1190], [-2240, 1190], [-2262, 1190]]) { const z = s.land.at(x, y); assert.ok(z !== null && Math.abs(W - z - depth(x, y)) < .35, `${x}: floor ${z}`); }
});
test('the deck lies dry around the water, and one can walk in through the gate but not through the fence', () => {
  for (const [x, y] of [[-2275, 1190], [-2240, 1167], [-2205, 1163], [-2178, 1200], [-2190, 1220], [-2240, 1215.5]]) assert.ok(Math.abs(s.land.at(x, y) - D) < .01, `${x}, ${y}: ${s.land.at(x, y)}`);
  const cross = (a, b) => { let n = 0; for (let i = 0; i < s.walls.length; i += 5) { const [x0, y0, x1, y1] = s.walls.slice(i, i + 4), side = (p, q, r) => Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0])), c = [x0, y0], d = [x1, y1]; if (side(a, b, c) !== side(a, b, d) && side(c, d, a) !== side(c, d, b)) n++; } return n; };
  assert.equal(cross([-2166, 1213], [-2174, 1207]), 0, 'the gate'); for (const [a, b] of [[[-2240, 1158], [-2243, 1170]], [[-2290, 1200], [-2268, 1200]], [[-2215, 1230], [-2215, 1218]], [[-2150, 1184], [-2160, 1184]]]) assert.ok(cross(a, b) > 0, `${a}`);
});
test('ropes, chairs and parasols are there from May to September only', () => {
  const shown = (day) => { const q = new Site(T); let on, off; season(q, [5, 16], [9, 7], (d) => d.box(0, 0, 0, 1, 1, 1), (d) => d.box(0, 0, 0, 1, 1, 1)); [on, off] = q.extra; for (const f of q.moving) f(0, { day }); return [on.visible, off.visible]; };
  assert.deepEqual(shown(180), [true, false]); assert.deepEqual(shown(135), [false, true]); assert.deepEqual(shown(136), [true, false]); assert.deepEqual(shown(251), [false, true]); assert.deepEqual(shown(undefined), [true, false]);
});
test('an outline moved outwards keeps its distance, whichever way round it runs', () => { const sq = [[0, 0], [4, 0], [4, 4], [0, 4]]; for (const p of [sq, [...sq].reverse()]) for (const [x, y] of outset(p, 1)) assert.ok(Math.abs(Math.abs(x - 2) - 3) < 1e-9 && Math.abs(Math.abs(y - 2) - 3) < 1e-9); assert.ok(poolWater(sq, 0, () => 1).geometry.index.count >= 6); });
