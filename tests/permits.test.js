// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// What the building permits say about one building: torn down, newer than the laser scan, or nothing to say.
import test from 'node:test'; import assert from 'node:assert/strict'; import { spawnSync } from 'node:child_process';

const run = (code) => { const r = spawnSync('python3', ['-c', `import sys, json, datetime as d; sys.path.insert(0, 'pipeline'); import permits as p\n${code}`], { encoding: 'utf8' }); assert.equal(r.status, 0, r.stderr); return JSON.parse(r.stdout); };
const python = spawnSync('python3', ['-c', 'import shapely, numpy']).status === 0;

test('storeys and small jobs are read from the words of a permit', { skip: !python }, () => {
  assert.deepEqual(run(`print(json.dumps([p.storeys(t) for t in ('To construct a 14-storey (13 floors) hotel', 'construct a new ten-storey (10) building', 'a 32-storey (34-storey Z&D) building', 'a two storey house', 'soil remediation')]))`), [14, 10, 32, 2, null]);
  assert.deepEqual(run(`print(json.dumps([bool(p.PART.search(t)) for t in ('to demolish the existing garage', 'partial demolition of the podium', 'to demolish this existing 15 storey office building to grade')]))`), [true, true, false]);
  assert.deepEqual(run(`print(json.dumps([p.place('1166 W PENDER STREET, Vancouver, BC'), p.place('1166', 'W PENDER ST')]))`), [['1166', 'W PENDER'], ['1166', 'W PENDER']]);
});

test('a building goes only when its demolition is old enough and nobody has seen it since', { skip: !python }, () => {
  const say = (down, up, year, b) => run(`y = d.date.fromisoformat
lot = dict(down=[(y(a), n) for a, n in ${down}], up=[(y(a), n, o) for a, n, o in ${up}]); b = dict(osm=True, seen=y('2021-01-01'), site=False, floors=0, top=9); b.update(${b})
print(json.dumps(p.judge(lot, ${year}, y('2026-12-23'), b)))`);
  assert.equal(say(`[('2022-06-22', 15)]`, `[('2023-03-13', 32, True)]`, 1974, `dict(osm=False, top=60)`), 'gone');      // torn down, the new one never built
  assert.equal(say(`[('2026-11-20', 2)]`, '[]', 1950, '{}'), null);                                                    // a permit of last month: it may still stand
  assert.equal(say(`[('2022-06-22', 1)]`, '[]', 1978, 'dict(top=83)'), null);                                          // the low building beside the tower
  assert.equal(say(`[('2022-06-22', None)]`, '[]', 1950, `dict(seen=y('2025-01-01'))`), null);                         // somebody has mapped it since
  assert.deepEqual(say(`[('2018-04-20', 2)]`, `[('2018-12-04', 14, False)]`, 2019, '{}'), [14, false]);                // finished, says the tax roll
  assert.equal(say(`[('2019-04-20', 2)]`, `[('2020-12-04', 2, False)]`, 2021, '{}'), null);                            // a new house in place of an old one
});
