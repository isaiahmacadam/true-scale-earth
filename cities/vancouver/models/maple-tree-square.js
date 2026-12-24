// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Maple Tree Square with the wedge between Powell and Alexander, and both streets up to Columbia. Outlines from OpenStreetMap, heights from the federal laser scan of 2016.
// Colours, windows and ground floors: photos from Wikimedia Commons where an entry says `seen`, otherwise a guess.
// Shop names are invented. The descriptions are in the .json beside this file. 3D made with: Claude Opus 5.6
import { rows } from '../../../src/world/oldfront.js';
import data from './maple-tree-square.json' with { type: 'json' };

export const at = { x: 1290, y: -140, radius: 100 };
export const build = (s) => rows(s, data.buildings);
