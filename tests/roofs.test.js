// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The check that finds roofs with a gap: tools/check-roofs.mjs
import test from 'node:test'; import assert from 'node:assert/strict';
import { fault, sorted } from '../tools/check-roofs.mjs';

const R = [[0, 0], [8, 0], [8, 6], [0, 6]];
// a box with a ridge along x: walls 3 m high, a roof that rises 2 m, lifted off the walls by gap
function house(gap, slopes = 2) {
  const pos = [], idx = [], quad = (...c) => { const k = pos.length / 3; for (const [x, y, z] of c) pos.push(x, z, -y); idx.push(k, k + 1, k + 2, k, k + 2, k + 3); }, g = 3 + gap;
  quad([0, 0, 0], [8, 0, 0], [8, 0, 3], [0, 0, 3]); quad([8, 6, 0], [0, 6, 0], [0, 6, 3], [8, 6, 3]);
  for (const x of [0, 8]) { quad([x, 0, 0], [x, 3, 0], [x, 3, 5], [x, 0, 3]); quad([x, 3, 0], [x, 6, 0], [x, 6, 3], [x, 3, 5]); }
  quad([0, 0, g], [8, 0, g], [8, 3, g + 2], [0, 3, g + 2]); if (slopes > 1) quad([0, 3, g + 2], [8, 3, g + 2], [8, 6, g], [0, 6, g]); if (slopes < 0) quad([0, 6, g], [8, 6, g], [8, 3, g + 2], [0, 3, g + 2]);
  return sorted({ pos, idx });
}

test('a roof that lies on its walls is fine, one 12 cm above them is not', () => { assert.equal(fault(house(0), R, 3, 2), null); assert.match(fault(house(.12), R, 3, 2).what, /gap/); });
test('a missing slope is a hole, one that faces down is seen only from below', () => { assert.match(fault(house(0, 1), R, 3, 2).what, /hole/); assert.match(fault(house(0, -1), R, 3, 2).what, /below/); });
