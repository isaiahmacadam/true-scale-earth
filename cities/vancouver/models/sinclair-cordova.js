// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The Cordova Street half of Sinclair Centre: the federal building of 1939, the brick customs warehouse of 1913 and the glass court of 1986 that joins all
// four old buildings. The other half, with the clock tower, is in sinclair-centre.js, where it says how these files work together.
// Source of the shapes and measurements: docs/OLD-BUILDINGS.md names the scan and every photo.
// 3D made with: Claude Opus 5.6
import { later } from '../../../src/world/later.js';
import * as federal from './federal-building.js';
import * as warehouse from './customs-warehouse.js';
import * as court from './sinclair-court.js';
export const at = { x: 519, y: 152, radius: 62 };
export function build(s) { const list = [federal, warehouse, court]; for (const c of list) c.base(s); later(s, list.map((c) => c.part), { size: 1 }); }
