// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The east side of the 1000 block of Granville Street, from Nelson Street southwards: four hotels of 1910 to 1912 by the architects Parr & Fee and what stands between them.
// Source: openly licensed photos of 2010, looks at photos up to 2026 and the laser scan of 2016, see docs/OLD-BUILDINGS.md and the head of each file in parts/.
// hotels-row.js has the three hotels with cornices, hotels-corner.js the one at Nelson Street, hotels-street.js the street level, hotels-shops.js the two newer shops and the empty lot.
// The names on the signs are our own.
// 3D made with: Claude Opus 5.6
import { later } from '../../../src/world/later.js';
import * as corner from './parts/hotels-corner.js';
import * as row from './parts/hotels-row.js';
import * as shops from './parts/hotels-shops.js';
import * as street from './parts/hotels-street.js';
export const at = { x: -180.7, y: -643, radius: 75 };
export function build(s) { const all = [corner, row, shops, street]; for (const p of all) p.base(s); later(s, all.flatMap((p) => p.parts), { size: 2 }); }
