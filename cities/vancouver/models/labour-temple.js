// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The Labour Temple at 411 Dunsmuir Street, corner of Homer Street: built in 1911 and 1912 by the city's unions, architect Thomas Hooper, tan brick over grey marble.
// Source: openly licensed photos of 2020 and the laser scan of 2016, see docs/OLD-BUILDINGS.md and the head of each file in parts/.
// labour-walls.js has the brick storeys, the newer glass part and the roofs, labour-street.js the street level.
// 3D made with: Claude Opus 5.6
import { later } from '../../../src/world/later.js';
import * as street from './parts/labour-street.js';
import * as walls from './parts/labour-walls.js';
export const at = { x: 544, y: -281, radius: 36 };
export function build(s) { for (const p of [walls, street]) p.base(s); later(s, [walls, street].flatMap((p) => p.parts), { size: 2 }); }
