// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Nobody sits on a road: pipeline/benches.py moves a bench that the map puts there to the nearest place beside it.
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { spawnSync } from 'node:child_process';
const run = (code) => { const r = spawnSync('python3', ['-c', `import sys, json; sys.path.insert(0, 'pipeline'); import benches, shapely; from shapely.geometry import Point, box\n${code}`], { encoding: 'utf8', cwd: new URL('..', import.meta.url).pathname }); assert.equal(r.status, 0, r.stderr); return r.stdout.trim().split('\n').map((l) => { try { return JSON.parse(l); } catch { return l; } }); };
const python = spawnSync('python3', ['-c', 'import shapely, numpy']).status === 0;

test('a bench on a road steps beside it, not into the house there, not onto the next bench, and one without a place is left out', { skip: !python && 'needs the pipeline packages' }, () => {
  const [, out] = run(`
road = shapely.union_all([box(0, 0, 100, 8), box(200, 0, 260, 40)]); house = box(0, -20, 100, -.2)
seats = [(20, 3, 0., None), (50, 6, 0., None), (50, 8.8, 0., None), (230, 20, 0., None), (150, 5, 1., None)]
got = benches.off_roads(seats, road, house); print(json.dumps([[*q[:3], q[3] is not None] for q in got]))`);
  assert.equal(out.length, 4); assert.deepEqual(out.at(-1), [150, 5, 1, false]);
  for (const [x, y] of out.slice(0, 3)) assert.ok(y > 8.35 && x < 100, `${x}, ${y}`);
  for (let i = 0; i < 3; i++) for (let j = 0; j < i; j++) assert.ok(Math.hypot(out[i][0] - out[j][0], out[i][1] - out[j][1]) > 2.25);
});
