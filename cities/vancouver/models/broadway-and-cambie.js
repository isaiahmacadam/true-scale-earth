// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The malls at Broadway and Cambie Street, in one file to load: homes on a roof, blue glass offices over shops, the parking roof beside the bridge.
// The source of every fact (laser scan, photos, texts) and what is estimated: in the head of each part and in docs/HOSPITALS-AND-MALLS.md.
// 3D made with: Claude Opus 5.6
import { build as one } from './parts/village-roof-mall.js';
import { build as two } from './parts/blue-glass-mall.js';
import { build as three } from './parts/cambie-parking-roof.js';

export const at = { x: 450, y: -2240, radius: 165 };
export function build(s) { one(s); two(s); three(s); }
