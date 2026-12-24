// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// What the building permits say about one building: torn down, newer than the laser scan, or nothing to say.
import test from 'node:test'; import assert from 'node:assert/strict'; import { spawnSync } from 'node:child_process';

const run = (code) => { const r = spawnSync('python3', ['-c', `import sys, json, datetime as d; sys.path.insert(0, 'pipeline'); import permits as p\n${code}`], { encoding: 'utf8' }); assert.equal(r.status, 0, r.stderr); return JSON.parse(r.stdout); };
const python = spawnSync('python3', ['-c', 'import shapely, numpy']).status === 0;

test('storeys and small jobs are read from the words of a permit', { skip: !python }, () => {
  assert.deepEqual(run(`print(json.dumps([p.storeys(t) for t in ('To construct a 14-storey (13 floors) hotel', 'construct a new ten-storey (10) building', 'a 32-storey (34-storey Z&D) building', 'a two storey house', 'soil remediation')]))`), [14, 10, 32, 2, null]);
  assert.deepEqual(run(`print(json.dumps([bool(p.PART.search(t)) for t in ('to demolish the existing garage', 'partial demolition of the podium', 'to demolish this existing 15 storey office building to grade')]))`), [true, true, false]);
  assert.deepEqual(run(`print(json.dumps([bool(p.WHOLE.search(t)) for t in ('to demolish this existing 15 storey office building to grade. revision 1: to include the below grade demolition work', 'to demolish the existing accessory building to the rear of the existing house on this site', 'to demolish the below grade portion of this building')]))`), [true, false, false]);
  assert.deepEqual(run(`print(json.dumps([p.place('1166 W PENDER STREET, Vancouver, BC'), p.place('1166', 'W PENDER ST')]))`), [['1166', 'W PENDER'], ['1166', 'W PENDER']]);
});

test('a building goes only when its demolition is old enough and nobody has seen it since', { skip: !python }, () => {
  const say = (down, up, year, b) => run(`y = d.date.fromisoformat
lot = dict(down=[(y(a), n, len(burnt) > 0) for a, n, *burnt in ${down}], up=[(y(a), n, o) for a, n, o in ${up}]); b = dict(osm=True, seen=y('2021-01-01'), site=False, floors=0, top=9); b.update(${b})
print(json.dumps(p.judge(lot, ${year}, y('2026-12-23'), b)))`);
  assert.equal(say(`[('2022-06-22', 15)]`, `[('2023-03-13', 32, True)]`, 1974, `dict(osm=False, top=60)`), 'gone');      // torn down, the new one never built
  assert.equal(say(`[('2026-11-20', 2)]`, '[]', 1950, '{}'), null);                                                    // a permit of last month: it may still stand
  assert.equal(say(`[('2022-06-22', 1)]`, '[]', 1978, 'dict(top=83)'), null);                                          // the low building beside the tower
  assert.equal(say(`[('2022-06-22', None)]`, '[]', 1950, `dict(seen=y('2025-01-01'))`), null);                         // somebody has mapped it since
  assert.deepEqual(say(`[('2018-04-20', 2)]`, `[('2018-12-04', 14, False)]`, 2019, '{}'), [14, false]);                // finished, says the tax roll
  assert.equal(say(`[('2019-04-20', 2)]`, `[('2020-12-04', 2, False)]`, 2021, '{}'), null);                            // a new house in place of an old one
  assert.equal(say(`[('2023-12-11', 2, 'fire')]`, '[]', 1907, `dict(seen=y('2025-04-07'))`), 'gone');                 // burnt: a later change of the map says nothing
  assert.deepEqual(say(`[('2020-08-07', 2)]`, `[('2022-07-17', 10, False)]`, 1945, `dict(seen=y('2026-10-21'))`), [10, false]);   // the tax roll is years late, the map is not
  assert.equal(say(`[('2022-04-01', 1)]`, `[('2022-11-08', 42, False)]`, 1978, `dict(seen=y('2026-07-08'), top=83)`), null);      // a tower is planned beside the one that stands
  assert.equal(say(`[('2023-05-01', None)]`, '[]', 1922, `dict(seen=y('2025-08-29'), house=True)`), 2024);              // the next house
  assert.deepEqual(say(`[('2021-01-06', 3)]`, `[('2021-08-12', 6, False)]`, 0, '{}'), [6, false, true]);                 // six storeys take two years, not five
  assert.equal(say(`[('2024-10-06', 3)]`, `[('2025-08-12', 6, False)]`, 0, '{}'), 'gone');                               // these are being built
});
