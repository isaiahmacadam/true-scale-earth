// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The covered moorings in the marina at Mosquito Creek in North Vancouver. Every roof: federal laser scan 2016 to 2018, see pipeline/boathouses.py.
// Colours: a guess. 3D made with: Claude Opus 5.6
import { boathouses } from '../../../src/world/boathouses.js';
import data from '../boathouses.json' with { type: 'json' };

export const at = { x: 2210, y: 3020, radius: 420 };
export function build(s) { boathouses(s, data.rows.filter((r) => r.b[0][0] > 500), [{ top: '#8d989c', edge: '#d3d6d2' }, { top: '#6f8d9c', edge: '#c9cdca' }, { top: '#a7a9a4', edge: '#7c8688' }, { top: '#7c8f86', edge: '#cfd2ce' }]); }
