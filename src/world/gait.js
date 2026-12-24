// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// What a gull's walk and the drawing of its legs have to agree on.
export const STAND = .18;                        // m from the feet to the middle of the body, for a gull of size 1
// How far a gull gets with two steps at this speed; whoever moves one turns its `stride` by the way over this and over its size, so that no foot slides
export const strideLength = (v) => Math.min(.5, .23 + .12 * Math.abs(v));
