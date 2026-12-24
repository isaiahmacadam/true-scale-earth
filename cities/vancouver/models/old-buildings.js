// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Old stores and banks of the inner city, each in a file of its own beside this one, where its sources (laser scan, OpenStreetMap,
// heritage records, photos) are listed. From far away all of them together are one simple shape; whoever comes near gets the one in detail.
// 3D made with: Claude Opus 5.6
import { later } from '../../../src/world/later.js';
import * as store from './old-department-store.js';

export const at = { x: 291, y: -230, radius: 75 };
export function build(s) { const list = [store]; for (const c of list) c.base(s); later(s, list.map((c) => c.part), { size: 1 }); }
