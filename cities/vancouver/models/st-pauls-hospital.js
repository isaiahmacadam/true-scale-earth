// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// St. Paul's Hospital at 1081 Burrard Street, its old red brick front: the middle building of 1913 with its pavilion, and the wings of 1931 and 1940.
// hospital-wings.js has the wings, hospital-centre.js all that stands between them, hospital-brick.js the windows, belts and bands they share.
// Where the measurements come from and what is estimated stands in each of these files and in docs/OLD-BUILDINGS.md.
// Source of the shapes and measurements: docs/OLD-BUILDINGS.md names the scan and every photo.
// 3D made with: Claude Opus 5.6
import { later } from '../../../src/world/later.js';
import * as wings from './hospital-wings.js';
import * as centre from './hospital-centre.js';
import * as yard from './hospital-yard.js';
export const at = { x: -525, y: -445, radius: 66 };
export function build(s) { const list = [wings, centre, yard]; for (const c of list) c.base(s); later(s, list.flatMap((c) => c.parts), { size: 1 }); }
