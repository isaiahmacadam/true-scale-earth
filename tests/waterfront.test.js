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

test('a row of trees on a wide quay stays on it, while a lamp there and a tree in the way of walkers move to the inland edge', needs, () => {
  const [row, close, lamp, lane, beside] = run(`
import paving
P = paving.Paving.__new__(paving.Paving); P.dry = box(0, 0, 100, 60); P.b = P.road = P.riding = box(0, 20, 100, 25); shore = LineString([(0, -9), (0, 0), (100, 0)]); none = shapely.Polygon()
at = lambda y, bike=none, **k: (setattr(P, "quays", [(shore, 7, 1, bike, "x")]), P.aside(50, y, .5, **k)[1])[1]
print(json.dumps([at(4.8, tree=True), at(2, tree=True), at(4.8), at(4.8, box(0, 2, 100, 6.8), tree=True), at(4.8, box(0, 5, 100, 6), tree=True)]))`);
  assert.equal(row, 4.8); assert.ok(beside > 3.7 && beside < 4.3, `${beside}`); for (const y of [close, lamp, lane]) assert.ok(Math.abs(y - 7.7) < .01, `${y}`);
});

test('a shore without a wall is gravel instead of beach sand, with stones on it, and its path stays free', needs, () => {
  const [left, gravel, stones, close] = run(`
import paving
P = paving.Paving.__new__(paving.Paving); free = shapely.union_all([box(0, 0, 40, 30), box(60, 0, 90, 30)]); P.dry = box(0, 2, 100, 30); P.sea = box(0, -20, 100, 2); P.path = box(0, 14, 40, 16); P.road = P.b = P.hole = shapely.Polygon(); P.props = []; P.lay = []
sand = box(0, 2, 100, 20); P.natural(free, sand); g = shapely.union_all([a for k, a, *_ in P.lay if k == "gravel"])
print(json.dumps([sand.difference(g).area, g.area, len(P.props), min(P.path.distance(shapely.Point(p[1], p[2])) for p in P.props)]))`);
  assert.equal(gravel, 70 * 18); assert.equal(left, 30 * 18); assert.ok(stones > 40, `${stones}`); assert.ok(close > .85, `${close}`);
});

test('rock at the foot of a quay wall is shore, single stones and a model\'s own ground are not, and without a wall the land falls to it evenly', needs, () => {
  const [strip, stone, model, top, foot, steepest] = run(`
import shore, numpy as np
land = np.zeros((60, 60), bool); land[:, :20] = True; have = np.zeros_like(land); have[5:50, 20:24] = True; have[55:57, 20:22] = True; z = np.full(land.shape, .9, np.float32); own = np.zeros_like(land); own[30:, :] = True
on = shore.slopes(have, z, land, own)
fill, new = shore.bank(on, np.where(on, z, -9).astype(np.float32), land, np.ones_like(land), np.full(land.shape, 3.)); row = new[15, 20:27]
print(json.dumps([int(on[:30].sum()), int(shore.slopes(have, z, land, np.zeros_like(land))[54:].sum()), int(on[30:].sum()), float(row[0]), float(row[4]), float(np.abs(np.diff(row)).max())]))`);
  assert.equal(strip, 100); assert.equal(stone, 0); assert.equal(model, 0); assert.ok(top > 2.9, `${top}`); assert.ok(foot < 1, `${foot}`); assert.ok(steepest < .6, `${steepest}`);
});
