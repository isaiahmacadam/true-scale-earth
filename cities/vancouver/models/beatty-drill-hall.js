// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The drill hall at 620 Beatty Street, built from 1899 to 1901 by the architect Thomas William Fuller as a small fortress for the city's militia,
// with the two old tanks and the ship's guns that stand in front of it.
// drill-hall-front.js has the side towards Beatty Street, drill-hall-ends.js the hall with its gables, drill-hall-yard.js all that stands on the sidewalk, drill-hall-parts.js
// what they share. Where the measurements come from and what is estimated stands in each of these files and in docs/OLD-BUILDINGS.md.
// Source of the shapes and measurements: docs/OLD-BUILDINGS.md names the scan and every photo.
// 3D made with: Claude Opus 5.6
import { later } from '../../../src/world/later.js';
import * as front from './drill-hall-front.js';
import * as ends from './drill-hall-ends.js';
import * as yard from './drill-hall-yard.js';
export const at = { x: 749, y: -580, radius: 44 };
export function build(s) { const list = [front, ends, yard]; for (const c of list) c.base(s); later(s, list.flatMap((c) => c.parts), { size: 1 }); }
