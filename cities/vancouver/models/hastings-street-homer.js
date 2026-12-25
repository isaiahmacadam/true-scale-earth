// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// West Hastings from Seymour to Hamilton: old banks, telegraph offices, shops and the Standard Building of 1914.
// Outlines from OpenStreetMap, heights from the federal laser scan of 2016. Colours, windows and shops are guesses that fit age and written
// sources, named in the data. Shop names are invented. 3D made with: Claude Opus 5.6
import { rows } from '../../../src/world/oldfront.js';
import { signUpChurch } from './parts/sign-up-church.js';
import data from './hastings-street-homer.json' with { type: 'json' };

export const at = { x: 700, y: -108, radius: 155 };
export const build = (s) => { rows(s, data.buildings); signUpChurch(s, data.buildings.find((b) => b.i === '6e186e5a')); };
