// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// East Cordova from Main to Gore: the first fire hall, the coroner's court, the old police headquarters and the criminal court.
// Outlines from OpenStreetMap, heights from the federal laser scan of 2016. Colours, windows and shops are guesses that fit age and written
// sources, named in the data. Shop names are invented. 3D made with: Claude Opus 5.6
import { rows } from '../../../src/world/oldfront.js';
import '../../../src/world/worn.js';
import '../../../src/world/market.js';
import data from './cordova-street-gore.json' with { type: 'json' };

export const at = { x: 1631, y: -243, radius: 97 };
export const build = (s) => rows(s, data.buildings);
