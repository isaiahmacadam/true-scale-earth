// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Hastings Street from Carrall to Columbia: brick hotels on the corner, the former City Hall annex of 1911 and tall housing blocks beside low shops.
// Outlines from OpenStreetMap, heights from the federal laser scan of 2016. How the shops are closed follows the City's count of spring 2026,
// what lies on the sidewalk the research in docs/OLD-STREETS.md. Colours and windows are guesses that fit age and written sources.
// Shop and hotel names are invented. The descriptions are in the .json beside this file. 3D made with: Claude Opus 5.6
import { rows } from '../../../src/world/oldfront.js';
import '../../../src/world/worn.js';
import data from './hastings-street-columbia.json' with { type: 'json' };

export const at = { x: 1305, y: -360, radius: 100 };
export const build = (s) => rows(s, data.buildings);
