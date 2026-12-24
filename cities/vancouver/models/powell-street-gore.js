// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Powell and Alexander from Main to Gore: iron works beside the tracks, small shops, and housing in steps.
// Outlines from OpenStreetMap, heights from the federal laser scan of 2016. Colours, windows and shops are guesses that fit age and written
// sources, named in the data. Shop names are invented. 3D made with: Claude Opus 5.6
import { rows } from '../../../src/world/oldfront.js';
import '../../../src/world/worn.js';
import data from './powell-street-gore.json' with { type: 'json' };

export const at = { x: 1629, y: -116, radius: 140 };
export const build = (s) => rows(s, data.buildings);
