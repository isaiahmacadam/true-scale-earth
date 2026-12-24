// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Main Street around Keefer and Keefer Street west of it: a gas company warehouse of 1910, shops, and newer housing.
// Outlines from OpenStreetMap, heights from the federal laser scan of 2016. Colours, windows and shops are guesses that fit age and written
// sources, named in the data. Shop names are invented. 3D made with: Claude Opus 5.6
import { rows } from '../../../src/world/oldfront.js';
import '../../../src/world/worn.js';
import '../../../src/world/market.js';
import data from './main-street-keefer.json' with { type: 'json' };

export const at = { x: 1506, y: -559, radius: 112 };
export const build = (s) => rows(s, data.buildings);
