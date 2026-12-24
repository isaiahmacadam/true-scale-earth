// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The four old buildings of Sinclair Centre: light enough for a phone, every corner a real place, and the clocks on the tower go with the time of the game.
import test from 'node:test'; import assert from 'node:assert/strict';
import { Site } from '../src/world/site.js'; import { whole } from '../src/world/later.js'; import * as centre from '../cities/vancouver/models/sinclair-centre.js'; import * as cordova from '../cities/vancouver/models/sinclair-cordova.js';
const made = (m, all) => { const s = new Site({ height: () => 17, level: () => 17, ground: () => 17 }); m.build(s); if (all) whole(s); return s; }, count = (s) => s.kit.parts.reduce((n, g) => n + (g.index ? g.index.count : g.attributes.position.count) / 3, 0);

test('both halves keep to the limit of a landmark in full detail and have no broken corner', () => {
  for (const m of [centre, cordova]) { const s = made(m, true); assert.ok(count(s) > 30000 && count(s) < 160000, String(count(s))); for (const g of s.kit.parts) assert.ok(g.attributes.position.array.every(Number.isFinite)); }
});
test('the hands on the clock tower move with the hour', () => {
  const s = made(centre, false), all = s.extra.find((o) => o.children.length === 8), hands = all.children.map((g) => g.children[0]), at = (hour) => { for (const f of s.moving) f(.016, { x: 480, y: 110, z: 20, hour }); return hands.map((h) => -h.rotation.z / Math.PI / 2); };      // two hands on each of four dials, as parts of a full turn
  assert.deepEqual(at(3).map((v) => +v.toFixed(3)), [.25, 0, .25, 0, .25, 0, .25, 0]); assert.deepEqual(at(18.5).map((v) => +v.toFixed(3)).slice(0, 2), [.542, .5]);
});
