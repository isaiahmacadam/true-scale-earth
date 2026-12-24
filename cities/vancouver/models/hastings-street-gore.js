// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// East Hastings from Main to Gore: a hotel of eight storeys on a very narrow lot, the Orange Hall of 1907, a white brick block of 1910, a theatre.
// Outlines from OpenStreetMap, heights from the federal laser scan of 2016. Colours, windows and shops are guesses that fit age and written
// sources, named in the data. Shop names are invented. 3D made with: Claude Opus 5.6
import { rows } from '../../../src/world/oldfront.js';
import '../../../src/world/worn.js';
import '../../../src/world/market.js';
import data from './hastings-street-gore.json' with { type: 'json' };

export const at = { x: 1637, y: -366, radius: 89 };
export const build = (s) => rows(s, data.buildings);
