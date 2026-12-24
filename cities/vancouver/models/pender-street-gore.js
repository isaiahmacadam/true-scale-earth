// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// East Pender from Main to Gore: society halls, a hotel of 1913, the League building of 1920, grocers under awnings.
// Outlines from OpenStreetMap, heights from the federal laser scan of 2016. Colours, windows and shops are guesses that fit age and written
// sources, named in the data. Shop names are invented. 3D made with: Claude Opus 5.6
import { rows } from '../../../src/world/oldfront.js';
import '../../../src/world/worn.js';
import '../../../src/world/market.js';
import data from './pender-street-gore.json' with { type: 'json' };

export const at = { x: 1660, y: -473, radius: 73 };
export const build = (s) => rows(s, data.buildings);
