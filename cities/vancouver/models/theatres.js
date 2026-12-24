// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The two old theatres of Granville Street with their tall neon signs. Each is a file of its own that gives base(s), what is always there, and its parts, each
// with its shape from afar, near by and in every detail. Where the measurements come from and what is estimated stands in each of these files and in docs/OLD-BUILDINGS.md.
// Source of the shapes and measurements: docs/OLD-BUILDINGS.md names the scan and every photo.
// 3D made with: Claude Opus 5.6
import { later } from '../../../src/world/later.js';
import * as orpheum from './orpheum-theatre.js';
import * as vogue from './vogue-theatre.js';
export const at = { x: 5, y: -510, radius: 95 };
export function build(s) { const list = [vogue, orpheum]; for (const c of list) c.base(s); later(s, list.flatMap((c) => c.parts), { size: 1 }); }
