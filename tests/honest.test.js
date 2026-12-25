// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// What keeps a contributed place honest: certainty labels, normal sizes, exceptions, and taking a place back.
import test from 'node:test'; import assert from 'node:assert/strict';
import { areaAt, problems, status } from '../src/city/places.js'; import { CLASSES, checkModels, checkRideable, outside } from '../tools/check-sizes.mjs'; import { covers, incomplete } from '../tools/exceptions.mjs'; import { VEHICLES } from '../src/play/vehicles.js';

const by = [{ who: 'ana', what: 'streets', date: '2027-01-02' }], area = (o) => ({ name: 'Harbour', outline: 'all', label: 'mapped', source: 'Town map', date: '2026', by, confirmed: null, reports: [], ...o });
const place = (...areas) => ({ name: 'Tofino', show: 'latest', checked: null, areas }), look = (o, facts = { sources: ['Town map'] }) => problems('tofino', place(area(o)), facts);
const report = { what: 'wrong pier', link: 'https://example.org/1', date: '2027-01-03' }, seen = { who: 'ben', date: '2027-01-04', link: 'https://example.org/2' };

test('an honest place without a scan is welcome', () => assert.deepEqual(look({}), []));
test('measured needs a laser scan', () => { assert.equal(look({ label: 'measured' }).length, 1); assert.equal(look({ label: 'measured' }, { scan: true, sources: ['Town map'] }).length, 0); });
test('every area says who, from what source and when', () => { assert.ok(look({ by: [] }).length); assert.ok(look({ source: 'my memory' }).length); assert.ok(look({ label: 'estimated', source: '' }).length); });
test('nobody confirms their own work', () => { assert.equal(look({ confirmed: { ...seen, who: 'Ana' } }).length, 1); assert.equal(look({ confirmed: seen }).length, 0); });
test('a place is checked only after someone else confirmed it, and a report takes that away', () => { assert.equal(status(area()).checked, false); assert.equal(status(area({ confirmed: seen })).checked, true); assert.equal(status(area({ confirmed: seen, reports: [report] })).checked, false); });
test('a confirmed report lowers the label one step', () => { assert.equal(status(area({ label: 'measured', reports: [report] })).label, 'mapped'); assert.equal(status(area({ label: 'estimated', reports: [report] })).label, 'doubted'); });
test('the smaller area wins', () => { const p = place(area(), area({ name: 'Pier', outline: [[0, 0], [10, 0], [10, 10], [0, 10]] })); assert.equal(areaAt(p, 5, 5).name, 'Pier'); assert.equal(areaAt(p, 50, 5).name, 'Harbour'); });
test('show is latest, building, hidden or a full commit id', () => { for (const [show, n] of [['hidden', 0], ['building', 0], ['a'.repeat(40), 0], ['HEAD', 1], ['--force', 1]]) assert.equal(problems('x', { ...place(area()), show }, { sources: ['Town map'] }).length, n); });

test('a house the size of a car is stopped, and so is a car the size of a house', () => { assert.ok(outside(CLASSES.buildings.house, 'house', { height: 1.5, length: 4.6, area: 8 }).length === 3); assert.ok(outside(CLASSES.traffic.car, 'car', { length: 12, width: 9, height: 7 }).length === 3); });
test('an unknown class is stopped', () => assert.equal(outside(undefined, 'ufo', { height: 3 }).length, 1));
test('the shared models have normal sizes', () => assert.deepEqual(checkModels(), []));
test('only listed vehicles can be ridden', async () => { assert.deepEqual(await checkRideable(), []); VEHICLES.tank = VEHICLES.bike; assert.equal((await checkRideable())[0].what, 'tank'); delete VEHICLES.tank; });
test('an exception covers one object at one size, and needs a reason and a source', () => {
  const e = { rule: 'size', what: 'house', at: [10, 10], value: 2, why: 'A children\'s playhouse', source: 'https://example.org', date: '2027-01-01' };
  assert.ok(covers(e, 'size', 'house', [11, 10], 2)); assert.ok(!covers(e, 'size', 'house', [40, 10], 2)); assert.ok(!covers(e, 'size', 'house', [10, 10], 9)); assert.deepEqual(incomplete([e]), []); assert.equal(incomplete([{ ...e, why: '' }]).length, 1);
});
