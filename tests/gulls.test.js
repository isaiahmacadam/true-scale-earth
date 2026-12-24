// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Gulls over the real shore: they fly clear of the buildings, come down on something, and leave when you come close.
import test from 'node:test';
import assert from 'node:assert/strict';
import { around } from './world.js';
import { Gulls } from '../src/life/gulls.js';

const at = { x: 111, y: 581 }, { T, city, sky } = await around(at, [], 250); city.near = () => [...city.tiles.values()]; city.version = 1;
const you = { ...at, z: T.ground(at.x, at.y), v: 0 }, make = (o) => new Gulls({ city, terrain: T, sky, ...o });

test('gulls glide, land and take off again without touching a building', () => {
  const G = make(), seen = new Set(), was = new Map(); let low = 0, n = 0, jump = 0; for (let i = 0; i < 60 * 240; i++) { G.update(1 / 60, you, { hour: 13 }); for (const g of G.list) { seen.add(g.state); const w = was.get(g); if (w) jump = Math.max(jump, Math.hypot(g.x - w[0], g.y - w[1], g.z - w[2])); was.set(g, [g.x, g.y, g.z]); assert.ok(Number.isFinite(g.x + g.y + g.z + g.bank)); if (g.state === 'glide') { n++; if (g.z < sky.top(g.x, g.y) + .5) low++; } } }
  assert.ok(G.list.length >= 5, `${G.list.length} gulls`); for (const s of ['glide', 'land', 'stand', 'swim']) assert.ok(seen.has(s), `none ever: ${s}`); assert.ok(low / n < .01, `too low ${low} of ${n}`); assert.ok(jump < .7, `a jump of ${jump}`);
});
test('a gull flies off when you come close, and there are none away from the water', () => {
  const G = make(); for (let i = 0; i < 60; i++) G.update(1 / 60, you, { hour: 13 }); const g = G.list.find((g) => g.state === 'stand'); assert.ok(g); for (let i = 0; i < 30; i++) G.update(1 / 60, { x: g.x + 2, y: g.y, z: g.z, v: 1 }, { hour: 13 }); assert.ok(!['stand', 'swim'].includes(g.state));
  const D = make(); for (let i = 0; i < 300; i++) D.update(1 / 60, { x: -60, y: 60, z: 30, v: 0 }, { hour: 13 }); assert.equal(D.list.length, 0);
});
test('gulls that are still in the air when you go inland look for no place to land, and leave', () => {
  for (let seed = 0; seed < 6; seed++) {
    const g = make({ seed }), me = { ...you }; for (let i = 0; i < 300; i++) g.update(1 / 30, me, { hour: 14 }); assert.ok(g.list.length, 'gulls at the shore');
    g.shore = []; g.lands = []; g.perches = []; g.at = [me.x, me.y]; assert.equal(g.place(me), null); for (let i = 0; i < 1800; i++) g.update(1 / 30, me, { hour: 23, rain: 1 });
    assert.ok(g.list.every((q) => Number.isFinite(q.x + q.y + q.z)));
  }
});
