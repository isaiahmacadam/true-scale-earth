// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Cambie Street at West Cordova: the burgundy corner building, the pale green one across from it and their neighbours. Outlines from OpenStreetMap, heights from the federal laser scan of 2016.
// Colours, windows and ground floors: photos from Wikimedia Commons where an entry says `seen`, otherwise a guess.
// Shop names are invented. The descriptions are in the .json beside this file. 3D made with: Claude Opus 5.6
import { rows } from '../../../src/world/oldfront.js';
import data from './cambie-and-cordova.json' with { type: 'json' };

export const at = { x: 850, y: -115, radius: 85 };
export const build = (s) => rows(s, data.buildings);
