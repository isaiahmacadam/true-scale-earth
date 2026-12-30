// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The outdoor stairs of the city that no other model has: parks, plazas, the doors of the City Hall. Lines from OpenStreetMap, heights from the
// federal laser scan, widths and materials mostly guessed (pipeline/21_stairs.py). 3D made with: Claude Opus 5.6, GPT Astra 6.3
import { stairs } from '../../../src/world/stairs.js';
import list from './outdoor-stairs.json' with { type: 'json' };

// Flights span the city. Load the list everywhere and let stairs() draw only nearby flights.
export const overGround = true, overQuay = true;
export function build(s) { stairs(s, list.flights, list.up, list.ramps); }
