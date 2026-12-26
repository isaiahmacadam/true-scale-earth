// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The seaplane and the helicopter, which come after the program that starts the game: it asks for them at once, but doesn't wait.
// They are at their places long before the city can be seen. Whoever was flying when the page closed waits for them.
import './flight.js'; import { Seaplane } from './seaplane.js'; import { Helicopter } from './helicopter.js';

export function wheelOut({ scene, garage, rider, ripples, planes }) {
  for (const [kind, ride] of [['seaplane', new Seaplane(scene)], ['helicopter', new Helicopter(scene)]]) { ride.wake.ripples = ripples; garage.join(kind, ride); if (rider.walk || garage.last !== kind) garage.settle(kind); }
  planes.fly(garage.rides.seaplane);
}
