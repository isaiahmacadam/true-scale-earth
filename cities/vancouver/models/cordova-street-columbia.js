// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// East Cordova from Columbia to Main and the 200 and 300 blocks of Main Street: rooming houses, a carters' building of 1901, shelters and newer housing.
// Outlines from OpenStreetMap, heights from the federal laser scan of 2016. Colours, windows and shops are guesses that fit age and written
// sources, named in the data. Shop names are invented. 3D made with: Claude Opus 5.6
import { rows } from '../../../src/world/oldfront.js';
import '../../../src/world/worn.js';
import data from './cordova-street-columbia.json' with { type: 'json' };

export const at = { x: 1458, y: -265, radius: 107 };
export const build = (s) => rows(s, data.buildings);
