// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Mats and blankets lie on the grass as it is drawn. Its triangles cut corners and stand up to 6 cm above the height that people walk on,
// so something as thin as a mat vanished in the lawn. Checked against those triangles at every place for yoga and for picnics. And no
// such place is in a building.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { around } from './world.js';
import { bed } from '../src/life/scenes.js';
import { Party } from '../src/life/picnic.js';

const json = (p) => JSON.parse(readFileSync(new URL(`../${p}`, import.meta.url))), { min, max, abs, floor } = Math;
const sites = [...json('cities/vancouver/events.json').events.filter((e) => e.what === 'yoga').flatMap((e) => e.places), ...json('cities/vancouver/people.json').scenes.filter((s) => s.what === 'picnic')];
// the height of the drawn grass at a point, from its triangles, or null
function drawn(city, [x, y], reach) {
  const cells = new Map(); for (const t of city.tiles.values()) { const { pos, mat, idx } = t.ground; for (let q = 0; q < idx.length; q += 3) {
    const [a, b, c] = [idx[q], idx[q + 1], idx[q + 2]]; if (mat[a * 4] !== 2) continue; const v = [a, b, c].map((i) => [pos[i * 3] + t.x, t.y - pos[i * 3 + 2], pos[i * 3 + 1]]), X = v.map((p) => p[0]), Y = v.map((p) => p[1]); if (max(...X) < x - reach || min(...X) > x + reach || max(...Y) < y - reach || min(...Y) > y + reach) continue;
    for (let i = floor(min(...X)); i <= floor(max(...X)); i++) for (let j = floor(min(...Y)); j <= floor(max(...Y)); j++) { const k = `${i},${j}`; if (!cells.has(k)) cells.set(k, []); cells.get(k).push(v); } } }
  return (px, py) => { let top = null; for (const [a, b, c] of cells.get(`${floor(px)},${floor(py)}`) || []) { const w = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]); if (abs(w) < 1e-9) continue; const u = ((b[0] - px) * (c[1] - py) - (c[0] - px) * (b[1] - py)) / w, v = ((c[0] - px) * (a[1] - py) - (a[0] - px) * (c[1] - py)) / w; if (u >= -1e-6 && v >= -1e-6 && u + v <= 1 + 1e-6) top = max(top ?? -1e9, u * a[2] + v * b[2] + (1 - u - v) * c[2]); } return top; };
}
// how much of a cloth is below the drawn grass, and how far it floats above it at most
function lies(at, top, F, E, grass) { let n = 0, under = 0, gap = 0; for (let f = -F; f <= F; f += .1) for (let e = -E; e <= E; e += .1) { const q = at(f, e), g = grass(q.x, q.y); if (g === null) continue; n++; const over = q.z + top - g; if (over < 0) under++; gap = max(gap, over); } return n ? { under: under / n, gap } : null; }

test('mats and blankets lie on the drawn grass, neither in it nor above it', async () => {
  let mats = 0, blankets = 0; for (const s of sites) {
    const { T, city } = await around({ x: s.at[0], y: s.at[1] }, [], 20), grass = drawn(city, s.at, 14), all = { people: { terrain: T, city, rnd: () => .5 } };
    for (let i = -10; i <= 10; i += 2.5) for (let j = -10; j <= 10; j += 2.5) {
      const x = s.at[0] + i, y = s.at[1] + j, a = i * 1.3 + j; if ([-1.4, 0, 1.4].some((f) => [-1.4, 0, 1.4].some((e) => !city.lawn(x + f, y + e)))) continue;
      const mat = bed(T, x, y, a, city), m = lies(mat.at, .009, .95, .46, grass); mats++; assert.ok(m && m.under < .02 && m.gap < .10, `${s.name}, mat at ${x}, ${y}: ${(100 * m?.under).toFixed(0)} % in the grass, ${(100 * m?.gap).toFixed(1)} cm above it`);
      if ([-1.5, 0, 1.5].some((f) => [-1.4, 0, 1.4].some((e) => !city.lawn(x + f, y + e)))) continue; const q = new Party({ all, things: [], fence() {} }, x, y, a, { n: 0 }), b = lies((f, e) => { const [X, Y] = q.at(f, e); return { x: X, y: Y, z: q.level(f, e) }; }, .012, 1.3, 1.15, grass); blankets++; assert.ok(b.under < .02 && b.gap < .14, `${s.name}, blanket at ${x}, ${y}: ${(100 * b.under).toFixed(0)} % in the grass, ${(100 * b.gap).toFixed(1)} cm above it`);
    }
  }
  assert.ok(mats > 100 && blankets > 80, `${mats} mats, ${blankets} blankets`);
});

test('no class, picnic, game or music is inside a building', async () => {
  const { sky } = await around(() => false, []), outside = [...json('cities/vancouver/events.json').events.filter((e) => e.what !== 'run').flatMap((e) => e.places), ...json('cities/vancouver/people.json').scenes.filter((s) => !s.indoors)];          // a run club is on its way from there at once
  for (const s of outside) for (const [a, b] of [[0, 0], [6, 0], [-6, 0], [0, 6], [0, -6]]) assert.ok(!sky.roofed(s.at[0] + a, s.at[1] + b), `${s.name}: a roof above ${s.at[0] + a}, ${s.at[1] + b}`);
});
