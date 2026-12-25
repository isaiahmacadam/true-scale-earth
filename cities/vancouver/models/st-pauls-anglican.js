// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// St. Paul's Anglican Church at Jervis and Pendrell Street in the West End, built in 1905 by the architect W. H. Archer, with the parish hall beside it.
// jervis-church.js has the church, jervis-hall.js the hall, jervis-yard.js the garden, the steps and the ramp, jervis-parts.js what they share. Where the measurements come from
// and what is estimated stands in each of these files and in docs/CHURCHES.md.
// Source of the shapes and measurements: docs/CHURCHES.md names the scan and every photo.
// 3D made with: Claude Opus 5.6
import { later } from '../../../src/world/later.js';
import * as church from './jervis-church.js';
import * as hall from './jervis-hall.js';
import * as yard from './jervis-yard.js';
export const at = { x: -930, y: -157, radius: 44 };
export function build(s) { const list = [church, hall, yard]; for (const c of list) c.base(s); s.hem({ step: 1.6 }); later(s, list.flatMap((c) => c.parts), { size: 1 }); }
