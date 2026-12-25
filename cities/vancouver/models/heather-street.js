// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Heather Street from 10th to 12th Avenue, in one file to load: the hospital's old granite wings, the health centre on 12th Avenue, the cancer research centre.
// The source of every fact (laser scan, photos, texts) and what is estimated: in the head of each part and in docs/HOSPITALS-AND-MALLS.md.
// 3D made with: Claude Opus 5.6
import { build as one } from './parts/general-hospital-granite.js';
import { build as two } from './parts/general-hospital-health-centre.js';
import { build as three } from './parts/cancer-research-centre.js';

export const at = { x: 55, y: -2545, radius: 140 };
export function build(s) { one(s); two(s); three(s); }
