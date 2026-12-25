// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Waterfront Station, the SeaBus with its terminal, and the rail yard between them. Each has a file of its own; they are drawn as
// one model because that takes far fewer draw calls, which phones are short of.
// Their sources, OpenStreetMap and the federal laser scan, are named there. 3D made with: Claude Opus 5.6
import { build as station } from './waterfront-station.js';
import { build as seabus } from './seabus.js';
import { build as yard } from './rail-yard.js';

export const at = { x: 760, y: 170, radius: 200 }, overGround = true;      // the walkway passes over the tracks, whose ground stays
export function build(s) { station(s); seabus(s); yard(s); s.hem(); }
