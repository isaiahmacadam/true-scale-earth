// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The Odd Fellows Hall at 505 Hamilton Street, corner of West Pender Street: built in 1906, architects Hooper & Watkins, Romanesque in rough sandstone.
// Source: openly licensed photos of 2020 and the laser scan of 2016, see docs/OLD-BUILDINGS.md and the head of each file in parts/.
// oddfellows-walls.js has the stone walls, parapet and roof, oddfellows-street.js the shop, the doors and the balcony.
// 3D made with: Claude Opus 5.6
import { later } from '../../../src/world/later.js';
import * as street from './parts/oddfellows-street.js';
import * as walls from './parts/oddfellows-walls.js';
export const at = { x: 698.6, y: -281.8, radius: 32 };
export function build(s) { for (const p of [walls, street]) p.base(s); later(s, [walls, street].flatMap((p) => p.parts), { size: 2 }); }
