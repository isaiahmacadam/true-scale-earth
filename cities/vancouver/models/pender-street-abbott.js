// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// West Pender from Beatty to Carrall, and Abbott Street up to Cordova.
// Outlines from OpenStreetMap, heights from the federal laser scan of 2016. Colours, windows and shops are guesses that fit age and written
// sources, named in the data. Shop names are invented. 3D made with: Claude Opus 5.6
import { rows } from '../../../src/world/oldfront.js';
import '../../../src/world/worn.js';
import data from './pender-street-abbott.json' with { type: 'json' };

export const at = { x: 1030, y: -306, radius: 132 };
export const build = (s) => rows(s, data.buildings);
