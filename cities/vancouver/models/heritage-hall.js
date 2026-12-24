// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Heritage Hall, 3102 Main Street, corner of East 15th Avenue: the post office of 1916 with its clock tower, a hall for everybody since 1983.
// Source: openly licensed photos of 2010 and 2026 and the laser scan of 2016, see docs/OLD-BUILDINGS.md and the head of each file in parts/.
// hall-walls.js has both storeys, hall-tower.js the tower from its arches up, hall-roof.js the slate roofs, hall-street.js the entrance and the beds.
// 3D made with: Claude Opus 5.6
import { later } from '../../../src/world/later.js';
import { shadowOnly } from '../../../src/world/small.js';
import * as roof from './parts/hall-roof.js';
import * as street from './parts/hall-street.js';
import * as tower from './parts/hall-tower.js';
import * as walls from './parts/hall-walls.js';
export const at = { x: 1465, y: -3038, radius: 24 };
export function build(s) { for (const p of [walls, tower, street]) p.base(s);
  // a phone puts the details together on the sidewalk in front, and gets the shadow from plain blocks
  later(s, [...walls.parts, ...tower.parts, ...roof.parts, ...street.parts], { size: 3, phones: .3 }); shadowOnly(s, walls.blocks);
}
