// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Single buildings between the hand-made streets of the old quarter: homes on East Pender, a shop, the later wing of the old library.
// Outlines from OpenStreetMap, heights from the federal laser scan of 2016. Looks follow photos and written sources where the data names them,
// the rest are guesses that fit age and use. Shop names are invented. 3D made with: Claude Opus 5.6
import { rows } from '../../../src/world/oldfront.js';
import '../../../src/world/market.js';
import '../../../src/world/worn.js';
import data from './old-quarter-gaps.json' with { type: 'json' };

export const at = { x: 1392, y: -230, radius: 270 };
export const build = (s) => rows(s, data.buildings);
