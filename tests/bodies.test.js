// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The shapes of people: one body in three versions, made after the start from world/form.js.
import test from 'node:test'; import assert from 'node:assert/strict';
import { body, unpack } from '../src/world/bodies.js'; import { WEAR } from '../src/world/figures.js';

const form = await unpack(), shapes = [0, 1, 2].map(body);
const own = (g, slot) => { const P = g.attributes.position, out = []; for (let i = 0; i < P.count; i++) if (!g.attributes.aPart.getX(i) && g.attributes.aBone.getW(i) === slot) out.push([P.getX(i), P.getY(i), P.getZ(i)]); return out; };

test('the body has the size of a person, stands on the ground and is the same on both sides', () => {
  for (const g of shapes) { const P = g.attributes.position, all = [0, 9, 2, 3, 4].flatMap((s) => own(g, s)), y = all.map((p) => p[1]), z = all.map((p) => p[2]);
    assert.ok(Math.max(...y) > 1.68 && Math.max(...y) < 1.76, `height ${Math.max(...y)}`); assert.ok(Math.abs(Math.min(...y)) < .02, `feet at ${Math.min(...y)}`); assert.ok(Math.abs(Math.max(...z) + Math.min(...z)) < .02); assert.ok(Math.max(...z) < .36);
    for (let i = 0; i < P.count * 3; i++) assert.ok(Number.isFinite(P.array[i]) && Number.isFinite(g.attributes.normal.array[i])); }
});

test('faces look outwards: the skin of the head points away from its middle', () => {
  const g = shapes[0], P = g.attributes.position, I = g.index.array, B = g.attributes.aBone; let out = 0, all = 0;
  for (let i = 0; i < I.length; i += 3) { const [a, b, c] = [0, 1, 2].map((k) => [P.getX(I[i + k]), P.getY(I[i + k]), P.getZ(I[i + k])]); if (g.attributes.aPart.getX(I[i]) || B.getW(I[i]) !== 0 || Math.min(a[1], b[1], c[1]) < 1.62) continue; const u = b.map((v, e) => v - a[e]), w = c.map((v, e) => v - a[e]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; all++; if (n[0] * (a[0] - .02) + n[1] * (a[1] - 1.61) + n[2] * a[2] > 0) out++; }
  assert.ok(all > 100 && out / all > .95, `${out} of ${all}`);
});

test('few triangles, and fewer the farther away', () => {
  const n = shapes.map((g) => g.index.count / 3); assert.ok(n[0] <= 8000 && n[1] <= 1600 && n[2] <= 330, n.join(' ')); assert.equal(form.lods.length, 3);
});

test('everything that can be worn or held has a shape up close', () => {
  const have = new Set(); const part = shapes[0].attributes.aPart; for (let i = 0; i < part.count; i++) have.add(part.getX(i));
  for (const [name, bit] of Object.entries(WEAR)) if (name !== 'vest') assert.ok([...have].some((p) => p & bit), name);
});
