// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Main Street from Hastings to Keefer, the east side and the corners at Pender: a stone bank of about 1907, grocers and tea shops.
// Outlines from OpenStreetMap, heights from the federal laser scan of 2016. Colours, windows and shops are guesses that fit age and written
// sources, named in the data. Shop names are invented. 3D made with: Claude Opus 5.6
import { rows } from '../../../src/world/oldfront.js';
import '../../../src/world/worn.js';
import '../../../src/world/market.js';
import data from './main-street-pender.json' with { type: 'json' };

export const at = { x: 1552, y: -463, radius: 98 };
export const build = (s) => rows(s, data.buildings);
