// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Built-up steel beams, and Burrard Bridge, which is made of them.
import { test } from 'node:test'; import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { axes, domes, heads, Steelwork } from '../src/world/lattice.js';
import { Front } from '../src/world/front.js';
import { Site } from '../src/world/site.js';
import { whole } from '../src/world/later.js';
import { build } from '../cities/vancouver/models/burrard-bridge.js';

const terrain = { deck: () => 32, ground: () => -3, level: () => -3 };
const corners = (s) => s.kit.parts.flatMap((p) => { const a = p.attributes.position.array, o = []; for (let i = 0; i < a.length; i += 3) o.push([a[i], -a[i + 2], a[i + 1]]); return o; });
const triangles = (s) => s.kit.parts.reduce((n, p) => n + p.index.count / 3, 0);
const beam = (how, lace) => { const s = new Site(terrain), F = new Front(s), rivets = how === 'fine' ? heads() : null, B = new Steelwork(F, { far: how === 'far', rivets }); B.beam([0, 0, 0], [0, 0, 10], [1, 0, 0], .6, .4, { c: '#777' }, lace); F.done(); return { s, rivets }; };

test('the directions of a beam stand square on each other', () => {
  const { e, s, u, l } = axes([1, 2, 3], [4, 6, 3], [0, 0, 1]), dot = (a, b) => a.reduce((n, v, i) => n + v * b[i], 0);
  assert.equal(l, 5); for (const [a, b] of [[e, s], [s, u], [e, u]]) assert.ok(Math.abs(dot(a, b)) < 1e-9);
});

test('from afar a beam is a closed box, close up it is laced and just as large', () => {
  const far = beam('far').s, near = beam('near').s; assert.equal(triangles(far), 8); assert.ok(triangles(near) > 60);
  for (const [k, half] of [[0, .3], [1, .2]]) for (const s of [far, near]) { const m = Math.max(...corners(s).map((p) => Math.abs(p[k]))); assert.ok(m >= half - .001 && m < half + .06, `${m} for ${half}`); }
});

test('one looks through the crossed bars, but not through a plate', () => {
  const area = (s) => { let a = 0; for (const p of s.kit.parts) { const v = p.attributes.position.array, i = p.index.array, n = p.attributes.normal.array; for (let t = 0; t < i.length; t += 3) { if (-n[i[t] * 3 + 2] < .9) continue; const [q, r, w] = [0, 1, 2].map((k) => [v[i[t + k] * 3], v[i[t + k] * 3 + 1]]); a += Math.abs((r[0] - q[0]) * (w[1] - q[1]) - (w[0] - q[0]) * (r[1] - q[1])) / 2; } } return a; };
  assert.ok(area(beam('near', { lace: ['x', 'x'] }).s) < area(beam('near', { lace: ['plate', 'plate'] }).s) * .8);
});

test('rivets sit where bars cross, and look outwards', () => {
  const { rivets } = beam('fine'), g = domes(rivets), p = g.attributes.position.array, n = g.attributes.normal.array; assert.ok(g.index.count > 0);
  for (let i = 0; i < p.length; i += 15) assert.ok(-p[i + 2] * -n[i + 2] > 0, 'the head of a rivet looks away from the beam');
});

test('Burrard Bridge keeps its parts: steel above and below the road, closed from afar, railings and lamps on both edges', () => {
  const s = new Site(terrain); build(s); assert.ok(s.lamps.length > 20); assert.ok(s.lace.parts.length); assert.ok(s.rails.length); whole(s);
  const all = corners(s); assert.ok(all.every((p) => p.every(Number.isFinite))); assert.ok(all.every((p) => p[2] < 50)); assert.ok(triangles(s) < 160000);
  const across = ([x, y]) => (x + 1098.864) * .44116 - (y + 981.424) * .89743, below = all.filter((p) => p[2] > 17 && p[2] < 20).map(across); assert.ok(Math.min(...below) < -7 && Math.max(...below) > 7, 'a truss below the road on either side');
});

test('the map leaves the edges of the bridge to the model', () => {
  const m = JSON.parse(readFileSync(new URL('../cities/vancouver/landmarks.json', import.meta.url)))._models, [q] = m.own_edges, inside = ([x, y]) => q.every((a, i) => { const b = q[(i + 1) % 4]; return (b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]) < 0; }) || q.every((a, i) => { const b = q[(i + 1) % 4]; return (b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]) > 0; });
  assert.ok(inside([-1149.8, -1007]) && inside([-1040, -952]) && !inside([-900, -870])); assert.match(readFileSync(new URL('../pipeline/09_pack.py', import.meta.url), 'utf8'), /own_edges/);
});

test('Granville Bridge: seven spans of steel that add up to 538 m, an arch over the water, and the name of the island over the street', async () => {
  const { SPANS, PLANE, lower, place } = await import('../cities/vancouver/models/parts/granville-steel.js'), G = await import('../cities/vancouver/models/granville-bridge.js'), long = SPANS.map((q) => Math.abs(q.b - q.a)); assert.equal(SPANS.length, 7); assert.ok(Math.abs(long.reduce((a, b) => a + b) - 538) < 1.5); const D = () => 38;
  for (const q of SPANS) { const z = Array.from({ length: q.n + 1 }, (_, i) => lower(q, i, D)); assert.ok(Math.abs(place(q, q.n) - q.b) < .01); if (q.wide) { assert.ok(z[0] === z[14] && z[7] - z[0] > 13, 'the lower beam rises from the piers to the middle'); assert.ok(z.every((v, i) => Math.abs(v - z[14 - i]) < 1e-9)); } }
  const s = new Site(terrain); G.build(s); assert.ok(s.lamps.length >= 38); assert.ok(s.rails.length > 100); whole(s); const all = corners(s); assert.ok(all.every((p) => p.every(Number.isFinite))); assert.ok(triangles(s) < 160000);
  const across = ([x, y]) => (x + 728.081) * .71012 - (y + 1177.93) * .70408, along = ([x, y]) => -(x + 728.081) * .70408 - (y + 1177.93) * .71012, mid = all.filter((p) => along(p) > 200 && along(p) < 230 && p[2] < 34).map(across); assert.ok(Math.min(...mid) < -PLANE && Math.max(...mid) > PLANE, 'a truss on either side');
});

test('no post, barrel or bench of the lanes stands inside a column of Granville Bridge', async () => {
  const L = JSON.parse(readFileSync(new URL('../cities/vancouver/models/granville-island-lanes.json', import.meta.url))), s = new Site(terrain), G = await import('../cities/vancouver/models/granville-bridge.js'); G.build(s);
  const inside = ([x, y]) => { let n = 0; for (let i = 0; i < s.walls.length; i += 5) { const [a, b, c, d] = s.walls.slice(i, i + 4); if (b > y !== d > y && x < a + (y - b) / (d - b) * (c - a)) n++; } return n % 2 === 1; }; assert.ok(inside([-728.081 - .70408 * 154.5, -1177.93 - .71012 * 154.5]), 'the great pier is solid');
  const spots = [...L.rows.flatMap(([x, y, a, n]) => Array.from({ length: n }, (_, i) => [x + Math.cos(a) * 3.6 * i, y + Math.sin(a) * 3.6 * i])), ...L.barrels, ...L.bollards, ...L.tables, ...L.benches, ...L.racks]; assert.deepEqual(spots.filter(inside), []);
});
