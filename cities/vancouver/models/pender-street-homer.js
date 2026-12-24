// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// West Pender from Richards to Beatty: hotels, a newspaper building and offices of the 1900s and 1910s.
// Outlines from OpenStreetMap, heights from the federal laser scan of 2016. Colours, windows and shops are guesses that fit age and written
// sources, named in the data. Shop names are invented. 3D made with: Claude Opus 5.6
import { rows } from '../../../src/world/oldfront.js';
import data from './pender-street-homer.json' with { type: 'json' };

export const at = { x: 754, y: -221, radius: 224 };
export const build = (s) => rows(s, data.buildings);
