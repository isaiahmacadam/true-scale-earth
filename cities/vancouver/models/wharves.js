// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The piers that stand on piles. Outlines are from OpenStreetMap, heights from the federal laser scan (pipeline/gangways.py writes both).
// Planks, beams and railings are a guess, and so is concrete on the large ones. 3D made with: Claude Opus 5.6, GPT Astra 6.3
import { visited } from '../../../src/world/later.js';
import { DRY, SUNK, ashore, deck, joined, legs, open, plate, top } from '../../../src/world/wharf.js';
import data from './wharves.json' with { type: 'json' };
import ways from './gangways.json' with { type: 'json' };

export const at = { x: -760, y: -1300, radius: 60 }, overGround = true, overQuay = true;
export function build(s) {
  const level = (x, y) => s.terrain.level(x, y);
  for (const [i, [z, poly]] of data.wharves.entries()) {
    const h = top(level, z, poly), edges = open(poly, joined(level, data.wharves, poly), h, { gates: ways.ways });
    const dry = ashore(poly, level, h) > DRY, follows = dry && data.follows?.includes(i);
    const floor = follows ? (p) => s.height(p) : h;
    deck(s, poly, floor, edges); plate(s, poly, follows ? (p) => floor(p) - SUNK : dry ? h - SUNK : h); const n = poly.length, m = [0, 1].map((k) => poly.reduce((q, p) => q + p[k], 0) / n); visited(s, m, 260, [(d) => legs(d, poly, floor, edges)]);
  }
}
