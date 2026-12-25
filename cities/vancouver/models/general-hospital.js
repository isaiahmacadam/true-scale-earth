// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Vancouver General Hospital between Heather and Laurel Street, in one file to load: the stepped tower, the cross-shaped pavilion, the health care centre.
// The source of every fact (laser scan, photos, texts) and what is estimated: in the head of each part and in docs/HOSPITALS-AND-MALLS.md.
// 3D made with: Claude Opus 5.6
import { build as one } from './parts/general-hospital-tower.js';
import { build as two } from './parts/general-hospital-cross.js';
import { build as three } from './parts/diamond-health-centre.js';

export const at = { x: -262, y: -2585, radius: 165 };
export function build(s) { one(s); two(s); three(s); }
