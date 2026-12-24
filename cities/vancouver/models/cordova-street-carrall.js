// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Carrall Street and East Cordova up to Columbia, and two warehouses on Powell Street: hotels, a hardware warehouse of 1906, a stone one of 1898.
// Outlines from OpenStreetMap, heights from the federal laser scan of 2016. Colours, windows and shops are guesses that fit age and written
// sources, named in the data. Shop names are invented. 3D made with: Claude Opus 5.6
import { rows } from '../../../src/world/oldfront.js';
import '../../../src/world/worn.js';
import data from './cordova-street-carrall.json' with { type: 'json' };

export const at = { x: 1266, y: -240, radius: 111 };
export const build = (s) => rows(s, data.buildings);
