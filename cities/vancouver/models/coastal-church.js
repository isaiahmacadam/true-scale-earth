// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Coastal Church, 1160 West Georgia Street: built in 1918 and 1919 as the First Church of Christ, Scientist, by the architects Matheson and De Guerre.
// Dark brown brick and pale stone, with one front to Georgia Street and one, a floor higher, to Alberni Street.
// coastal-fronts.js has both street fronts, coastal-body.js the sides, the roof and the walls and steps on Georgia Street, coastal-parts.js what they share.
// Where the measurements come from and what is estimated stands in each of these files and in docs/CHURCHES.md.
// Source: openly licensed photos and the laser scan of 2016, see docs/CHURCHES.md.
// 3D made with: Claude Opus 5.6
import { later } from '../../../src/world/later.js';
import * as body from './parts/coastal-body.js';
import * as fronts from './parts/coastal-fronts.js';
export const at = { x: -279.5, y: 199.9, radius: 32 };
export function build(s) { const list = [fronts, body]; for (const c of list) c.base(s); s.hem(); later(s, list.flatMap((c) => c.parts), { size: 1 }); }
