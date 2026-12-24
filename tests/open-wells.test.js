// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The library's outside once had a roof at the height of level 8, in one piece: it lay across the opening of the escalators like a dark slab, and the
// handrails ended in it. A floor's openings must be free of everything solid that the landmark brings, in every building you can walk through.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { around } from './world.js'; import { Site } from '../src/world/site.js';

const { buildings = [] } = JSON.parse(readFileSync(new URL('../cities/vancouver/rooms.json', import.meta.url))), inside = (P, x, y) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > y) !== (P[j][1] > y) && x < (P[j][0] - P[i][0]) * (y - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; };
for (const spec of buildings) test(`${spec.file}: nothing of the landmark lies across an opening in a floor`, async () => {
  const b = await (await import(`../cities/vancouver/rooms/${spec.file}.js`)).build(undefined, { bare: true }), [x, y] = spec.at, { T } = await around({ x, y }, [], 60), s = new Site(T); (await import(`../cities/vancouver/models/${spec.model || spec.file}.js`)).build(s);
  const spots = b.openings.flatMap(({ k, poly }) => { const l = [], X = poly.map((p) => p[0]), Y = poly.map((p) => p[1]), z = b.levels[k]; for (let u = Math.min(...X) + .4; u < Math.max(...X); u += .6) for (let v = Math.min(...Y) + .4; v < Math.max(...Y); v += .6) if (inside(poly, u, v)) l.push([u, v, z, k]); return l; }), bad = new Set();
  if (spec.file === 'central-library') assert.ok(spots.length > 500, `${spots.length} places in its openings`);
  for (const g of s.kit.parts) { g.computeBoundingBox(); const { min, max } = g.boundingBox, near = spots.filter(([x, y, z]) => x > min.x && x < max.x && -y > min.z && -y < max.z && z + .5 > min.y && z - .6 < max.y); if (!near.length) continue;
    const p = g.attributes.position, I = g.index; for (let i = 0; i < I.count; i += 3) { const t = [0, 1, 2].map((j) => { const n = I.getX(i + j); return [p.getX(n), -p.getZ(n), p.getY(n)]; }), low = Math.min(...t.map((q) => q[2])), high = Math.max(...t.map((q) => q[2])); if (high - low > .3) continue; for (const [x, y, z, k] of near) if (high > z - .6 && low < z + .5 && inside(t, x, y)) bad.add(`storey ${k}: something solid at height ${high.toFixed(2)} in the opening at ${b.own(x, y).map((v) => v.toFixed(0))}`); } }
  assert.deepEqual([...bad].slice(0, 6), [], `${bad.size} places`);
});
