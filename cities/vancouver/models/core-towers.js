// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The newer towers of the old core: a hotel on West Hastings, housing on Abbott and Taylor Street, and two small buildings of the lanes.
// A tower is a building of its own that starts on the roof below it. Outlines, steps and heights from the federal laser scan of 2016.
// Colours, windows and shops are guesses. Shop names are invented. 3D made with: Claude Opus 5.6
import { rows } from '../../../src/world/oldfront.js';
import data from './core-towers.json' with { type: 'json' };

export const at = { x: 886, y: -301, radius: 390 };
export const build = (s) => rows(s, data.buildings);
