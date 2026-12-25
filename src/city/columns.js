// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Columns below bridges, in rows that pipeline/posts.py lays across each deck. The game and tools/check-columns.mjs share this.
export const HIGH = 4.5;                                                                 // metres that a deck lies above the ground before columns are drawn below it
export const thick = (from, to) => Math.min(1.1, Math.max(.4, (to - from) * .18));      // radius of a column below a deck of this width: a footbridge stands on slim ones
