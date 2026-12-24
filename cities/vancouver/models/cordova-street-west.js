// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// West Cordova between Seymour and Homer, the south side: the back of the old department store that is a university campus today, the
// glass link beside it and the parking garage with its open decks. Outlines from OpenStreetMap, heights from the federal laser scan of 2016.
// Colours, windows and shops are guesses that fit age and written sources. Shop names are invented. 3D made with: Claude Opus 5.6
import { rows } from '../../../src/world/oldfront.js';
import data from './cordova-street-west.json' with { type: 'json' };

export const at = { x: 715, y: -20, radius: 75 };
export const build = (s) => rows(s, data.buildings);
