// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Small buildings that float: the marina shops and offices in Coal Harbour and the boat rental at Granville Island. Roofs from the federal
// laser scan of 2016, see pipeline/roofs.py. Doors, windows and wall colours are a guess. 3D made with: Claude Opus 5.6
import { group } from '../../../src/world/sheds.js';
import data from './marina-buildings.json' with { type: 'json' };

export const at = { x: -760, y: 120, radius: 1500 };
export function build(s) { group(s, data.buildings); }
