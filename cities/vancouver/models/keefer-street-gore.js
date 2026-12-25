// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Keefer Street from Main to Gore: rooming houses and a hotel of 1912, food shops, and newer housing.
// Outlines from OpenStreetMap, heights from the federal laser scan of 2016. Colours, windows and shops are guesses that fit age and written
// sources, named in the data. Shop names are invented. 3D made with: Claude Opus 5.6
import { rows } from '../../../src/world/oldfront.js';
import '../../../src/world/worn.js';
import '../../../src/world/market.js';
import data from './keefer-street-gore.json' with { type: 'json' };

export const at = { x: 1663, y: -574, radius: 78 };
export const build = (s) => rows(s, data.buildings);
