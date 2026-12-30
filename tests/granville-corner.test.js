// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { Site } from '../src/world/site.js'; import { whole } from '../src/world/later.js'; import { panes } from '../src/world/oldshops.js';
import { build } from '../cities/vancouver/models/granville-corner.js';
import { Mesh } from '../tools/check-openings.mjs';

const site = () => { const s = new Site({ level: () => 33, ground: () => 33 }); build(s); return s; };
const close = (a, b) => Math.abs(a - b) < .015;
// Project the drawn geometry back onto the survey axes. u runs down Granville, v towards Seymour.
const local = (x, y) => [-.70317422 * (x - 447.8) - .71101759 * (y - 7), .71101759 * (x - 447.8) - .70317422 * (y - 7)];

test('both parts of the tower share one model, with the step before 736', () => {
  const map = JSON.parse(readFileSync(new URL('../cities/vancouver/landmarks.json', import.meta.url)));
  assert.equal(map._models.files.filter((n) => n === 'granville-corner').length, 1);
  for (const id of ['06db0fcd-f18e-4d3c-a7d5-a16478b99bed', '00c91f95-9c4c-42f8-8eea-ff924495584e']) assert.equal(map[id].model, 'granville-corner');
  const s = site(), end = [];
  for (let i = 0; i < s.walls.length; i += 5) if (close(s.walls[i + 4], 38.34)) end.push(local(s.walls[i], s.walls[i + 1]));
  assert.ok(end.some(([u, v]) => close(u, 399.91) && close(v, 11.94)));
  assert.ok(end.every(([u, v]) => v > 54 || u < 399.93));
  assert.ok(panes(whole(s)).some((row) => row.every(([x, y]) => { const [u, v] = local(x, y); return close(u + v, 383.11); })), 'recessed corner doors');
});

test('the short tower face has thirty bands of ten lights above the two canopy levels', () => {
  const s = whole(site()), rows = new Map(), levels = new Set();
  for (const kit of [s.kit, s.thin]) for (const g of kit.parts) {
    const p = g.attributes.position;
    assert.ok(p.array.every(Number.isFinite));
    for (let i = 0; i < p.count; i++) {
      const [u, v] = local(p.getX(i), -p.getZ(i)), z = p.getY(i);
      if (kit === s.thin && v < 22) levels.add(+z.toFixed(2));
      if (u < 370 || u > 378.45 || !close(v, 48.29) || z < 51 || z > 158) continue;
      const k = Math.round((z - 51.8) / 3.58);
      if (!close(z, 51.8 + k * 3.58)) continue;
      if (!rows.has(k)) rows.set(k, new Set());
      rows.get(k).add(Math.round(u * 1000));
    }
  }
  assert.deepEqual([...levels].sort(), [37.55, 38.17]);
  assert.equal(rows.size, 30);
  for (const edge of rows.values()) assert.equal(edge.size, 11);
});

test('the corner steps back at the cap and parapet, the Georgia wall meets the tower flush', () => {
  const mesh = new Mesh();
  for (const g of whole(site()).kit.parts) {
    const p = g.attributes.position, ix = g.index.array;
    for (let i = 0; i < ix.length; i += 3) {
      if (p.getY(ix[i]) > 50) continue;
      mesh.add([0, 1, 2].flatMap((k) => {
        const j = ix[i + k];
        return [...local(p.getX(j), -p.getZ(j)), p.getY(j)];
      }));
    }
  }
  // Look squarely into the notch between the two projecting ends. Heights and distances in metres.
  const depth = (z) => mesh.ray([360, 20, z], [Math.SQRT1_2, Math.SQRT1_2, 0], 8);
  for (const [z, d] of [[42, 2.14], [44.5, 2.91], [46, 3.69], [47.5, 4.7]]) assert.ok(Math.abs(depth(z) - d) < .12, String(z));

  // A second face just 1 cm behind the first used to flicker above the Georgia entrance.
  for (const z of [43.25, 43.29, 43.48]) {
    const outside = mesh.ray([350, 68.7, z], [1, 0, 0], 4), inside = mesh.ray([354, 68.7, z], [-1, 0, 0], 4);
    assert.ok(Math.abs(outside + inside - 4) < .002, String(z));
  }
});

test('the high return projects over the pavement without blocking the way to the glass', () => {
  const { walls, rails } = site();
  const edges = (a, step) => Array.from({ length: a.length / step }, (_, i) => {
    const j = i * step;
    return [...local(a[j], a[j + 1]), ...local(a[j + 2], a[j + 3]), ...a.slice(j + 4, j + step)];
  });
  const spans = ([a, , b]) => a < 375 && b > 375;
  assert.ok(!edges(walls, 5).some((e) => spans(e) && e[1] < 11.88));
  assert.ok(edges(rails, 6).some((e) => spans(e) && close(e[1], 11.44) && e[5] >= 38.3));
});
