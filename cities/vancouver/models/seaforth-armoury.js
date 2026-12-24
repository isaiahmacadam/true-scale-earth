// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Seaforth Armoury, 1650 Burrard Street at the bridge: the drill hall of 1936 for the Seaforth Highlanders of Canada, in the manner of a Scottish castle, by McCarter and Nairne.
// Source: openly licensed photos of 2007 and 2012 and the laser scan of 2016, see docs/OLD-BUILDINGS.md and the head of each file in parts/.
// 3D made with: Claude Opus 5.6
import { later } from '../../../src/world/later.js';
import { shadowOnly } from '../../../src/world/small.js';
import * as gable from './parts/seaforth-gable.js';
import * as hall from './parts/seaforth-hall.js';
import * as north from './parts/seaforth-north.js';
import * as street from './parts/seaforth-street.js';
import * as towers from './parts/seaforth-towers.js';
export const at = { x: -1734, y: -1494, radius: 50 };
export function build(s) { for (const p of [hall, towers, street]) p.base(s);
  // a phone puts the details together from across the street, and gets the shadow from plain blocks
  later(s, [gable, north, towers, street, hall].flatMap((p) => p.parts), { size: 3, phones: .6 }); shadowOnly(s, hall.blocks);
}
