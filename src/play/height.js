// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// How high things fly.
export const CEILING = 3500;         // m above the sea, for the seaplane in a city that doesn't say otherwise: twice the height of the peaks around Vancouver, below what a real one can do

// How much of its climb an aircraft, or a gull, has left at the height where it is: all of it for the first three quarters of the way
// up, then less and less, because the air gets thinner. Nothing stops it, the climb just comes to an end. Every city has its own air:
// one with higher mountains writes `"ceiling": 5000` in its city.json, and everything that flies there goes higher in the same proportion.
export const summit = (r, ceiling = r.spec.ceiling) => ceiling * (r.city?.man?.ceiling || CEILING) / CEILING;
export function thin(r, ceiling) { const top = summit(r, ceiling), t = Math.min(1, Math.max(0, (r.z - top * .74) / (top * .26))); return 1 - t * t * (3 - 2 * t); }
