// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Hulls, cabins and roofs of everything that floats are closed.
import test from 'node:test'; import assert from 'node:assert/strict';
import { holes } from '../tools/holes.mjs'; import { BOATS } from '../src/world/boats.js'; import { KINDS, littleFerry } from '../src/world/little-ferries.js';

test('no boat has a hole: from no side does anyone look into it or through it', () => { for (const [make] of [...BOATS, ...Object.keys(KINDS).map((k) => [(low) => littleFerry(k, low)])]) for (const low of [false, true]) assert.deepEqual(holes(make(low)), [], `${make.name || 'little ferry'}, ${low ? 'from afar' : 'near'}`); });
