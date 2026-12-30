// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import { U } from '../core/shared.js';

// The eye may be on a bridge even at the edge of the rideable strip. Never count a deck overhead.
export function height(terrain, x, y, up) {
  const z = terrain.ground(x, y);
  if (up - z <= 5) return up - z;
  const deck = terrain.deck?.(x, y);
  return deck != null && deck <= up && up - deck <= 5 ? up - deck : up - z;
}

// Near scenery. Keep the street range at eye level. In the air allow for the ground in view below the camera,
// up to one more range. Always test the slant distance to the object itself, including its elevation.
// Small things need the extra reach most. Stop widening once we cover 100 m across the ground.
// Include enough for the next update on long steps such as the bank's, without a jump on take-off.
export const ACROSS = 100;
export function range(city, metres, above, step = 0) {
  if (!city?.high || above <= 5) return metres;
  const rise = above - 5, ground = metres + Math.min(2.5 * rise, Math.max(0, ACROSS - metres));
  return Math.min(2 * metres, Math.hypot(ground, rise)) + Math.min(rise, step);
}

// City already looks down the route. For work that takes several pictures use only the first third of that lead,
// at most 50 m. A turn never takes away anything in reach now. A map jump leaves the old forecast behind.
export const LEAD = 50;
export function ahead(city, x, y) {
  const { eye, lead } = city || {};
  if (!lead || !eye || Math.hypot(x - eye[0], y - eye[1]) > LEAD) return [x, y];
  const dx = lead[0] - eye[0], dy = lead[1] - eye[1], k = Math.min(1 / 3, LEAD / (Math.hypot(dx, dy) || 1));
  return [x + dx * k, y + dy * k];
}

// Going over the edge of a bridge can change the height above ground in a single step.
// Limit the change in drawing distance, in metres per update. A jump starts fresh.
// Finish a change even if the drone stops moving. While moving, give the usual distance
// check another tenth of a second per metre travelled, so a steady flight does no extra scans.
const CHANGE = 12, PAUSE = .5;
export function waiting(layer, moved) {
  if (layer.nextRange) return U.uTime.value < layer.nextRange + moved * .1;
  if (!layer.city.high || !moved) return true;
  // Even a few centimetres can cross the deck cutoff. Each scan replaces at. Check once
  // more when the distance from that point stays within 2% for half a second.
  if (layer.watchFrom !== layer.at || Math.abs(moved - layer.progress) > moved * .02) {
    layer.watchFrom = layer.at; layer.progress = moved; layer.checkAt = U.uTime.value + PAUSE;
  }
  return U.uTime.value < layer.checkAt;
}
export function steady(layer, last, target, moved) {
  if (!layer.city.high || !last || moved > LEAD || Math.abs(target - last) <= CHANGE) return target;
  layer.nextRange = U.uTime.value + PAUSE;
  return last + Math.sign(target - last) * CHANGE;
}

// Nearest edge, including the ends of long rows. Size breaks a close race in favour of a bigger piece of the picture.
export const distance = (p, x, y, up) => Math.hypot(Math.max(0, Math.abs(p.x - x) - p.rx), Math.max(0, Math.abs(p.y - y) - p.ry), p.z - up);
export const priority = (d, soon, size = 0) => Math.min(d, soon + 25) / (1 + Math.min(1, size / 100));
