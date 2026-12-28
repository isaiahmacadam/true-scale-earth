// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import { allParts, carModels, carBlock, CAR_KINDS, taxiSign, poles } from '../src/world/cars.js';

export function* traffic() {
  // Allow for the 3 m hysteresis and the longest traffic range in drive.js.
  // Round the earliest change (23.8 m on a phone) down to include the approach.
  const full = { to: allParts(1.5) + 3 };
  const simple = { from: Math.floor(allParts(.42)), to: 330 * (.4 + .6 * 1.5) };
  for (const [i, list] of carModels().entries()) for (const [k, g] of list.entries()) yield [CAR_KINDS[i] + ' ' + k, g, k ? simple : full];
  yield ['distant traffic', carBlock(34, 1).geo];
  yield ['taxi sign', taxiSign()];
  yield ['trolley poles', poles()];
}
