// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Killarney Manor, 2890 Point Grey Road at the corner of Bayswater Street: white apartments of 1956 in the shape of an X, with a court in front in which
// four tall columns carry a round canopy over the door and its stair window.
// Source: the laser scan of 2016, the City's lots and tax records, and photos that were only looked at, see docs/OLD-BUILDINGS.md and the head of each file in parts/.
// killarney-walls.js has the walls, balconies and roofs, killarney-entrance.js what stands under the canopy, killarney-garden.js the path, the street wall and the plants.
// 3D made with: Claude Opus 5.6
import { later } from '../../../src/world/later.js';
import { shadowOnly } from '../../../src/world/small.js';
import * as entrance from './parts/killarney-entrance.js';
import * as garden from './parts/killarney-garden.js';
import * as walls from './parts/killarney-walls.js';
export const at = { x: -3598.3, y: -1553.5, radius: 52 };
export function build(s) { for (const p of [walls, entrance, garden]) p.base(s);
  // a phone puts the details of the entrance together in the court alone, and gets the shadow from plain blocks
  later(s, [...walls.parts, ...garden.parts], { size: 1, phones: 0, alone: true }); later(s, entrance.parts, { phones: .3, alone: true }); shadowOnly(s, walls.blocks);
}
