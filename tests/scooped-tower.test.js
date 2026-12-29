// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The apartment tower with two scoops on Alberni Street: nobody sees into it through a joint, from a steep angle above the shops or from low down at the court.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib';
import { parse } from '../src/city/format.js'; import { landOf } from '../tools/rock.mjs'; import { Site } from '../src/world/site.js'; import { whole } from '../src/world/later.js'; import { frame } from '../src/world/front.js'; import { build } from '../cities/vancouver/models/scooped-tower.js';

const data = new URL('../public/data/vancouver/', import.meta.url), b = gunzipSync(readFileSync(new URL('terrain.bin', data))), site = new Site(landOf(parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)), JSON.parse(readFileSync(new URL('city.json', data))), data)); build(site); whole(site);
const faces = [site.kit, site.glass, site.thin].flatMap((k) => k.parts).flatMap((g) => { const p = g.attributes.position, x = g.index, out = []; for (let i = 0; i < x.count; i += 3) { const v = [0, 1, 2].map((j) => x.getX(i + j)); if (v.some((k) => p.getY(k) < 37)) out.push(v.map((k) => [p.getX(k), -p.getZ(k), p.getY(k)])); } return out; });      // only the foot of the tower
const minus = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
// how far along the way from a to b the first face stands: 1 is at b, Infinity means that nothing is in the way
function first(a, b, list = faces) {
  const d = minus(b, a); let best = Infinity;
  for (const [p, q, r] of list) { const e = minus(q, p), f = minus(r, p), n = cross(d, f), k = dot(e, n); if (Math.abs(k) < 1e-9) continue; const s = minus(a, p), u = dot(s, n) / k; if (u < -1e-6 || u > 1 + 1e-6) continue; const m = cross(s, e), v = dot(d, m) / k; if (v < -1e-6 || u + v > 1 + 1e-6) continue; const t = dot(f, m) / k; if (t > 0 && t < best) best = t; }
  return best;
}

test('a steep look down between the panels ends at the top of the shops', () => {
  const t = first([-745.52372, 601.79418, 35.5907], [-744.46096, 600.73562, 20.6127]); assert.ok(t < 1.02, `it goes on to ${t.toFixed(2)} times the way`);
  const H = 133.1 / 43, north = [-743.6, 601.6], west = [-769.5, 575.6], south = [-743.82, 550.23], east = [-717.92, 576.23], through = [];
  for (const [from, to, z, u0, u1] of [[north, west, 14.4 + 2 * H, .02, 36.68], [west, south, 14.4 + 2 * H, .02, 36.08], [east, north, 14.4 + H, 10.5, 36.08]]) {
    const f = frame(from, to), near = faces.map((g) => { const u = g.map((p) => ((p[0] - from[0]) * (to[0] - from[0]) + (p[1] - from[1]) * (to[1] - from[1])) / f.l); return [g, Math.min(...u), Math.max(...u)]; }).filter(([g]) => g.some((p) => p[2] > z - 1) && g.some((p) => p[2] < z + 16));
    for (let u = u0; u < u1; u += .02) { const list = near.filter(([, a, b]) => a < u + .01 && b > u - .01).map(([g]) => g); for (let d = .002; d < .03; d += .004) for (const out of [.4, 1.5]) if (first(f(u, z + 15, out), f(u, z - .15, -d), list) > 1.001) through.push(`${f(u, z, -d).map((v) => v.toFixed(2)).join(', ')}, ${u.toFixed(2)} m along, ${(d * 1000).toFixed(0)} mm deep, from ${out} m out`); }
  }
  assert.deepEqual(through.slice(0, 5), [], `${through.length} ways lead in`);
});
test('the storefront at the court stands on the ground, and the wall beside it is closed', () => {
  for (const [a, b] of [[[-717.863, 583.658, 15.842], [-724.171, 580.463, 13.17]], [[-717.1, 567, 16], [-722.1, 572, 15.6]]]) { const t = first(a, b); assert.ok(t < 1.05, `${b}: it goes on to ${t.toFixed(2)} times the way`); }
});
test('the slanted beams have no gap where they bend', () => {
  const G = 14.4, white = site.kit.parts.flatMap((g) => { const p = g.attributes.position, c = g.attributes.color, x = g.index, out = []; for (let i = 0; i < x.count; i += 3) { const v = [0, 1, 2].map((j) => x.getX(i + j)); if (v.every((k) => [.730, .716, .665].every((n, m) => Math.abs(c.array[k * 3 + m] - n) < .01))) out.push(v.map((k) => [p.getX(k), -p.getZ(k), p.getY(k)])); } return out; }).filter((t) => { const z = t.map((p) => p[2]); return Math.max(...z) - Math.min(...z) > .5; });
  const cut = (z) => white.filter((t) => t.some((p) => p[2] > z) && t.some((p) => p[2] < z)).length; for (let z = G - .5; z < G + 11.9; z += .05) assert.ok(cut(z) >= 14 * 8, `${cut(z)} faces at ${z.toFixed(2)}, and each of the 14 beams has four sides of two triangles`);
});
