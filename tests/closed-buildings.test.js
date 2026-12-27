// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import test from 'node:test';
import assert from 'node:assert/strict';
import { Shell, Survey, GLASS, ROOM, FRONT } from '../tools/building-rays.mjs';
import { probe } from '../tools/building-tiles.mjs';

const plan = { rings: [[[0, 0], [8, 0], [8, 6], [0, 6]]], z0: 0, top: 5 };
const door = { name: 'south', a: [2, 0, 0], b: [6, 0, 0], high: 3, why: 'Entrance on the street' };
function house({ roof = true, south = true, room = false, gap = false, kind, reversed = false } = {}) {
  const shell = new Shell();
  const quad = (a, b, c, d, role = kind) => { shell.add(a, b, c, role); shell.add(a, c, d, role); };
  const wall = (x, y, u, v, z = 0) => quad([x, y, z], [u, v, z], [u, v, 5], [x, y, 5]);
  wall(8, 0, 8, 6); wall(8, 6, 0, 6); wall(0, 6, 0, 0);
  if (south === true) wall(0, 0, 8, 0);
  if (south === 'door') { wall(0, 0, 2, 0); wall(6, 0, 8, 0); wall(2, 0, 6, 0, 3); }
  if (south === 'glass') quad([0, 0, 0], [8, 0, 0], [8, 0, 5], [0, 0, 5], GLASS);
  const lid = (x, y) => quad([x, 0, 5], [y, 0, 5], [y, 6, 5], [x, 6, 5]);
  if (roof) { if (gap) { lid(0, 3.5); lid(4.5, 8); } else if (reversed) lid(8, 0); else lid(0, 8); }
  if (room) quad([0, 0, 1], [8, 0, 1], [8, 6, 1], [0, 6, 1], ROOM);
  return shell;
}
function see(mesh) { const s = new Survey(() => 0); s.hand(mesh, 'house', 'near'); return [...s.spots.values()]; }

test('the room is visible through a gap between roofs but glass and a solid roof close it', () => {
  assert.equal(see(house({ room: true })).length, 0);
  assert.equal(see(house({ room: true, south: 'glass' })).length, 0);
  const gap = see(house({ room: true, gap: true })).find((s) => s.kind === 'room');
  assert.ok(gap && gap.area > 0 && gap.area < 25 && gap.views > 1);
});
test('a missing roof or back is visible even without rooms', () => {
  for (const cfg of [{ roof: false }, { south: false }]) assert.ok(see(house(cfg)).length);
});
test('a named opening only excuses rays through its measured rectangle', () => {
  const shell = house({ south: 'door', room: true }); assert.ok(see(shell).length);
  assert.throws(() => shell.opening({ ...door, why: '' }));
  shell.opening(door); assert.equal(see(shell).length, 0);
  const other = house({ south: 'door', gap: true, room: true }); other.opening(door); assert.ok(see(other).length);
});
test('map probes use the drawn mesh, including the side that is culled', () => {
  for (const change of [{}, { south: false }, { roof: false }, { reversed: true }]) {
    const survey = new Survey(() => 0), mesh = house({ kind: FRONT, ...change }).index();
    probe(survey, mesh, '0_0:0', plan, false);
    assert.equal(survey.spots.size > 0, !!Object.keys(change).length);
  }
});
