// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The covered moorings in Coal Harbour. Every roof: federal laser scan 2016 to 2018, see pipeline/boathouses.py.
// Guessed: every colour. 3D made with: Claude Opus 5.6
import { boathouses } from '../../../src/world/boathouses.js';
import data from '../boathouses.json' with { type: 'json' };

export const at = { x: -580, y: 1170, radius: 460 };
export function build(s) { boathouses(s, data.rows.filter((r) => r.b[0][0] < 500), [{ top: '#5d8b86', edge: '#4d7b76' }, { top: '#6b958f', edge: '#4d7b76' }, { top: '#8f9a9b', edge: '#c9cdca' }, { top: '#5d8b86', edge: '#d3d6d2' }]); }
