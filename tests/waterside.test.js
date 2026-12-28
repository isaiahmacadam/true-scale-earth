// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The shore as a swimmer sees it: west of the convention centre the stone wall stopped for 32 m and one looked in below the city, because a
// model had laid rock into the water there, and the rock itself was 20 flat triangles a stone.
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { rimsOf } from '../tools/check-seams.mjs'; import { Site } from '../src/world/site.js';
import { checkOpenings } from '../tools/check-openings.mjs'; import { checkWaterside } from '../tools/check-waterside.mjs'; import { shoreRocks, shoreSlope } from '../src/world/shorerocks.js';

test('no look from the water goes in below the land beside the convention centre', async () => {
  const { metres, places } = await checkWaterside('vancouver', [130, 588, 45]); assert.ok(metres > 30, `only ${metres} m of shore were looked at`); assert.deepEqual(places, []);
});

test('rock at the foot of a quay is worn stone, and never counts as ground', () => {
  const out = [], far = [], s = { instances: (geo, list, how) => { out.push([geo, list, how]); return { simpler: (g) => far.push(g) }; } }; shoreRocks(s, Array.from({ length: 800 }, (_, i) => [i * .1, Math.sin(i) * 2, .3, .3 + (i * 37 % 100) / 100])); shoreSlope(s, (u, t) => [u * 80, t * 6, 1 - t * 2], 8, 3);
  assert.equal(out.length, 4); assert.equal(out.slice(0, 3).reduce((n, [, l]) => n + l.length, 0), 800); for (const [geo, list, how] of out) { assert.ok(how.stone); assert.ok(list.every((o) => Number.isFinite(o.z))); assert.ok([...geo.attributes.position.array].every(Number.isFinite)); }
  // the paper ones had 20 triangles. The large stones have a finer shape near by, the small ones may not all have it: 800 of those weigh as much as a landmark
  const cut = ([geo]) => (geo.index || geo.attributes.position).count / 3, [large, ...small] = out.slice(0, 3); assert.ok(cut(large) >= 150, `${cut(large)} triangles for a large stone`); for (const o of small) assert.ok(cut(o) >= 80, `${cut(o)} triangles for a small stone`);
  assert.equal(far.length, 1, 'the large stones have no simpler shape for further off'); const size = ([, l]) => l.map((o) => o.s[0]); assert.ok(Math.min(...size(large)) > .85 * 1.1, 'the finest are not the largest');
  const all = out.slice(0, 3).reduce((n, o) => n + cut(o) * o[1].length, 0); assert.ok(all < 100000, `${all} triangles for 800 stones`);
});

test('the models on the shore use the shared stones', () => {
  for (const name of ['convention-centre-shore', 'convention-centre-harbour', 'cambie-bridge', 'drake-landing']) { const t = readFileSync(new URL(`../cities/vancouver/models/${name}.js`, import.meta.url), 'utf8'); assert.match(t, /shoreRocks\(/, name); assert.doesNotMatch(t, /IcosahedronGeometry/, `${name} draws stones of its own`); }
});

test('the round walk at the foot of Drake Street and its two ramps end on the same line', async () => {
  // an open wedge lay between them at both ends, 60 cm wide at the railing, and the sea showed in the middle of the walk
  const s = new Site({ level: () => 3, ground: () => 3 }); (await import('../cities/vancouver/models/drake-landing.js')).build(s); const slits = []; let metres = 0;
  for (const { p, q } of rimsOf(s.tiles, 'drake-landing')) {
    const L = Math.hypot(q[0] - p[0], q[1] - p[1]), nx = (q[1] - p[1]) / L, ny = (p[0] - q[0]) / L; if (Math.min(p[2], q[2]) < 1.5 || L < .1) continue; metres += L;
    for (const t of [.2, .5, .8]) { const at = (r) => s.land.at(p[0] + (q[0] - p[0]) * t + nx * r, p[1] + (q[1] - p[1]) * t + ny * r, p[2] + (q[2] - p[2]) * t + .3), floor = (z) => z !== null && z > 1.5; if (!floor(at(.02)) && [.1, .2, .3, .45, .6].some((r) => floor(at(r)))) slits.push(p.map((v) => +v.toFixed(1)).join()); }
  }
  assert.ok(metres > 150, `only ${metres} m of edge were looked at`); assert.deepEqual([...new Set(slits)], []);
});

test('the strip of mapped quay that the landing at Drake Street takes away leaves no open side', async () => assert.deepEqual((await checkOpenings('vancouver', ['drake-landing'])).filter((o) => o.kind === 'side').map((o) => o.text), []));

test('the higher path beside the east ramp at Drake Street has a face down to the ramp, including both ends at the plaza', async () => {
  const s = new Site({ level: () => 3.35, ground: () => 3.35 }), { Mesh } = await import('../tools/check-openings.mjs'), mesh = new Mesh();
  const panel = s.panel.bind(s);
  s.panel = (a, b, c, d, ...rest) => { mesh.add([...a, ...b, ...c]); mesh.add([...a, ...c, ...d]); return panel(a, b, c, d, ...rest); };
  (await import('../cities/vancouver/models/drake-landing.js')).build(s);
  let checked = 0, open = 0;
  for (const { p, q } of rimsOf(s.tiles, 'drake-landing')) {
    if (Math.min(p[1], q[1]) < -1451.1 || Math.min(p[0], q[0]) < 69 || Math.min(p[2], q[2]) >= 3.45) continue;
    const L = Math.hypot(q[0] - p[0], q[1] - p[1]), nx = (q[1] - p[1]) / L, ny = (p[0] - q[0]) / L;
    if (ny < 0 && L > 1) continue;      // the inside of the ramp already has a low wall
    for (const t of [.1, .5, .9]) {
      const [x, y, z] = p.map((v, j) => v + (q[j] - v) * t);
      for (let h = z + .02; h < 3.49; h += .05) {
        checked++;
        if (mesh.ray([x - nx * .12, y - ny * .12, h], [nx, ny, 0], .3) === Infinity) open++;
      }
    }
  }
  assert.ok(checked > 100);
  assert.equal(open, 0);
});
