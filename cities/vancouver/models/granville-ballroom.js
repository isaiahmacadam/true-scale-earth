// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The ballroom at 868 Granville Street, opened in December 1930, by the architect H. H. Gillingham: shops along the sidewalk, the dance floor upstairs.
// A long front of bricks in many colours with white terracotta trim, a curved canopy at each end, and the neon sign over the doors at the right. Its name here is our own.
// ballroom-front.js has the upper front, ballroom-street.js the street level, ballroom-roof.js what lies behind, ballroom-parts.js what they share.
// Where the measurements come from and what is estimated stands in each of these files and in docs/OLD-BUILDINGS.md.
// Source: openly licensed photos of 2006 to 2016 and the laser scan of 2016, see docs/OLD-BUILDINGS.md.
// 3D made with: Claude Opus 5.6
import { later } from '../../../src/world/later.js';
import * as front from './parts/ballroom-front.js';
import * as roof from './parts/ballroom-roof.js';
import * as street from './parts/ballroom-street.js';
export const at = { x: 40.1, y: -446.3, radius: 40 };
export function build(s) { street.base(s); roof.base(s); later(s, [front, street, roof].flatMap((c) => c.parts), { size: 3 }); }
