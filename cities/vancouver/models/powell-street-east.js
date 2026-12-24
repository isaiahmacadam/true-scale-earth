// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Powell Street from Columbia to Main: the oldest brick building of the city, a glass depot and a warehouse that are homes now, and newer housing.
// Outlines from OpenStreetMap, heights from the federal laser scan of 2016. Colours, windows and shops are guesses that fit age and written
// sources, named in the data. Shop names are invented. 3D made with: Claude Opus 5.6
import { rows } from '../../../src/world/oldfront.js';
import '../../../src/world/worn.js';
import data from './powell-street-east.json' with { type: 'json' };

export const at = { x: 1457, y: -155, radius: 104 };
export const build = (s) => rows(s, data.buildings);
