// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// West Cordova from Cambie to Carrall, and Abbott Street beside it: hotels of the 1890s to 1910s, newer housing and the parking garage.
// Outlines from OpenStreetMap, heights from the federal laser scan of 2016. Colours, windows and shops are guesses that fit age and written
// sources, named in the data. Shop names are invented. 3D made with: Claude Opus 5.6
import { rows } from '../../../src/world/oldfront.js';
import '../../../src/world/worn.js';
import data from './cordova-street-abbott.json' with { type: 'json' };

export const at = { x: 1049, y: -190, radius: 157 };
export const build = (s) => rows(s, data.buildings);
