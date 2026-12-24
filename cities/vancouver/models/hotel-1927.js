// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The hotel of 1927 at 801 West Georgia Street, corner of Howe Street: twelve storeys of brown brick and pale stone, with its tall upright sign.
// Source: openly licensed photos of 2011 to 2020 and the laser scan of 2016, see docs/OLD-BUILDINGS.md and the head of each file in parts/.
// georgia-walls.js has the storeys, georgia-roof.js the balustrade and the roofs, georgia-street.js the street level, the sign and the light.
// 3D made with: Claude Opus 5.6
import { later } from '../../../src/world/later.js';
import { shadowOnly } from '../../../src/world/small.js';
import * as roof from './parts/georgia-roof.js';
import * as street from './parts/georgia-street.js';
import * as walls from './parts/georgia-walls.js';
export const at = { x: 143.5, y: -116.6, radius: 42 };
export function build(s) { const all = [walls, roof, street]; for (const p of all) p.base(s); 
  // a phone keeps the simple shape of the storeys, and gets the street level in detail right in front of it
  later(s, [...walls.parts, ...roof.parts, ...street.above], { size: 2, phones: 0, alone: true }); later(s, street.parts, { size: 1, phones: .1, alone: true }); shadowOnly(s, walls.blocks);
}
