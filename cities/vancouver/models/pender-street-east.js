// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Pender Street from Columbia to Main Street: the society buildings with their recessed balconies.
// Outlines from OpenStreetMap, heights from the federal laser scan of 2016. Floors, balconies, half floors and cornices: Canada's
// Historic Places (historicplaces.ca) and the City's study of the society buildings, where an entry says so. The register names hardly
// any colours, so colours are guesses unless an entry gives the date of a photo. The names on the gables are only dates, shop names are
// invented, and the four Chinese signs are plain words: rice, tea, jade, flowers. No society's name or crest is shown.
// The descriptions are in the .json beside this file. 3D made with: Claude Opus 5.6
import { rows } from '../../../src/world/oldfront.js';
import '../../../src/world/worn.js';
import '../../../src/world/market.js';
import data from './pender-street-east.json' with { type: 'json' };

export const at = { x: 1450, y: -468, radius: 130 };
export const build = (s) => rows(s, data.buildings);
