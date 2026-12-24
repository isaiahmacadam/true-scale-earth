// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The Hastings Street half of Sinclair Centre: the old post office of 1910 with its clock tower and the grey offices of 1911 beside it. The other half is
// in sinclair-cordova.js. Each building is a file of its own that gives base(s), what is always there, and part, its shape from afar, near by and in every detail.
// Where the measurements come from and what is estimated stands in each of these files and in docs/OLD-BUILDINGS.md.
// Source of the shapes and measurements: docs/OLD-BUILDINGS.md names the scan and every photo.
// 3D made with: Claude Opus 5.6
import { later } from '../../../src/world/later.js';
import * as post from './old-post-office.js';
import * as offices from './howe-offices.js';
export const at = { x: 519, y: 152, radius: 62 };
export function build(s) { const list = [post, offices]; for (const c of list) c.base(s); later(s, list.map((c) => c.part), { size: 1 }); }
