// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The raised loading docks of Yaletown, on Mainland, Hamilton and Helmcken Street. Measures and guesses, each with its source: ../docks.json 3D made with: Claude Opus 5.6
import { docks } from '../../../src/world/docks.js';
import data from '../docks.json' with { type: 'json' };

export const at = { x: -40, y: -970, radius: 260 };
export function build(s) { docks(s, data.docks); }
