// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import test from 'node:test';
import assert from 'node:assert/strict';
import { flight } from '../cities/vancouver/models/convention-centre-finishes.js';

test('the small lights of a flight sit on its risers, whichever end of it is named first', () => {
  const lights = (...ends) => { const at = [], s = { steps() { return s; }, box(x, y, z) { at.push([x, y, z].map((v) => v.toFixed(3)).join()); return s; } }; flight(s, ...ends, { rise: .16 }); return at.length; };
  // a flight on sloping ground: 0.95 m high at one end, 1.12 m at the other
  const low = [0, 0, 0], low2 = [12, 0, .17], high = [0, 3, 1.12], high2 = [12, 3, 1.12], heights = (...ends) => { const z = new Set(), s = { steps(a0, a1, b0) { s.n = Math.max(1, Math.round((b0[2] - a0[2]) / .16)); s.first = a0; return s; }, box(x, y) { z.add(Math.round(y / 3 * 1000)); return s; } }; flight(s, ...ends, { rise: .16 }); return [s, z]; };
  assert.ok(lights(low, low2, high, high2) > 0); assert.equal(lights(low, low2, high, high2), lights(low2, low, high2, high));
  for (const ends of [[low, low2, high, high2], [low2, low, high2, high]]) { const [s, z] = heights(...ends); for (const y of z) assert.ok(Math.abs(y / 1000 * s.n - Math.round(y / 1000 * s.n)) < .02, `a light ${y / 1000} of the way up, between two of ${s.n} risers`); assert.equal(s.first, low2); }
});
