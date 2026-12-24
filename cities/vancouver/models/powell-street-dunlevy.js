// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Powell Street from Gore to Dunlevy: the open corner market, old rooming houses of brick, the yellow front, the hotel with the deep cornice.
// Outlines from OpenStreetMap, heights from the federal laser scan of 2016. Looks follow photos and written sources where the data names them,
// the rest are guesses that fit age and use. Shop names are invented. 3D made with: Claude Opus 5.6
import { rows } from '../../../src/world/oldfront.js';
import '../../../src/world/market.js';
import '../../../src/world/worn.js';
import data from './powell-street-dunlevy.json' with { type: 'json' };

export const at = { x: 1782, y: -170, radius: 130 };
export const build = (s) => rows(s, data.buildings);
