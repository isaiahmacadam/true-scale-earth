// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The ground along the water, on small made-up places: pipeline/paving.py and pipeline/spans.py.
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { spawnSync } from 'node:child_process';
const run = (code) => { const r = spawnSync('python3', ['-c', `import sys, json; sys.path.insert(0, 'pipeline'); sys.argv = ['x', 'vancouver']; import shapely; from shapely.geometry import LineString, box\n${code}`], { encoding: 'utf8', cwd: new URL('..', import.meta.url).pathname }); assert.equal(r.status, 0, r.stderr); return JSON.parse(r.stdout.trim().split('\n').pop()); };
const python = spawnSync('python3', ['-c', 'import shapely, numpy']).status === 0, needs = { skip: !python && 'needs the pipeline packages' };

test('a path crosses a brook on dry ground, but a bridge with a floor of its own keeps the water below it', needs, () => {
  const [parts, wet, bridged] = run(`
import spans
way = [dict(g=LineString([(-20, 50), (20, 50)]), w=1.5)]; brook = lambda: [dict(geometry=box(-3, 0, 3, 100))]
a, b = brook(), brook(); spans.fords(a, way, box(900, 900, 901, 901)); spans.fords(b, way, box(-6, 47, 6, 53))
print(json.dumps([len(shapely.get_parts(a[0]["geometry"])), a[0]["geometry"].intersection(way[0]["g"]).length, b[0]["geometry"].area]))`);
  assert.equal(parts, 2); assert.equal(wet, 0); assert.equal(bridged, 600);
});

test('a footpath in the middle of paving is paving, one with grass beside it stays a path, and so does one beside a lawn that a place lays down', needs, () => {
  const [square, lawn, laid] = run(`
import paving
path = LineString([(10, 50), (90, 50)]).buffer(1.2); rest = box(0, 0, 100, 100).difference(path); t = lambda **k: [dict(path=path, **k)]
half = dict(paved=box(0, 0, 100, 48), grass=box(0, 52, 100, 100))
print(json.dumps([paving.on_paving(t(paved=rest)).area / path.area, paving.on_paving(t(**half)).area, paving.on_paving(t(paved=rest), [("grass", box(0, 45, 100, 55).difference(path), ("paved",))]).area]))`);
  assert.ok(square > .97, `${square}`); assert.equal(lawn, 0); assert.equal(laid, 0);
});

test('the asphalt of a car park reaches as far as the rows of bays along its aisles', needs, () => {
  const [two, none] = run(`
import paving
a = [dict(g=LineString([(0, y), (60, y)]), sub="parking_aisle") for y in (0, 17)]; g = paving.car_parks(a); print(json.dumps([g.contains(box(0, -8, 60, 25)), paving.car_parks([dict(g=a[0]["g"], sub="alley")]).area]))`);
  assert.equal(two, true); assert.equal(none, 0);
});
