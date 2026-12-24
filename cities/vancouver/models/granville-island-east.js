// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Granville Island: the east side: the former art school, the long studios and the hotel. The shape of every roof and wall comes from the federal
// laser scan of 2016 and outlines from OpenStreetMap, see pipeline/roofs.py. Colours after photos on Wikimedia Commons where a building can be told
// apart there. Doors, windows and awnings are placed by rule and are a guess. 3D made with: Claude Opus 5.6
import { group } from '../../../src/world/sheds.js';
import data from './granville-island-east.json' with { type: 'json' };

export const at = { x: -860, y: -1600, radius: 130 };
export function build(s) { group(s, data.buildings); }
