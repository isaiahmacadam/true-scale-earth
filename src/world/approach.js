// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Near scenery. Keep the street range at eye level. In the air allow for the ground in view below the camera,
// up to one more range. Always test the slant distance to the object itself, including its elevation.
export const range = (metres, above) => metres + Math.min(metres, 2 * Math.max(0, above - 5));

// City already looks down the route. For work that takes several pictures use only the first third of that lead,
// at most 50 m. A turn never takes away anything in reach now. A map jump leaves the old forecast behind.
export function ahead(city, x, y) {
  const { eye, lead } = city || {};
  if (!lead || !eye || Math.hypot(x - eye[0], y - eye[1]) > 50) return [x, y];
  const dx = lead[0] - eye[0], dy = lead[1] - eye[1], k = Math.min(1 / 3, 50 / (Math.hypot(dx, dy) || 1));
  return [x + dx * k, y + dy * k];
}

// Nearest edge, including the ends of long rows. Size breaks a close race in favour of a bigger piece of the picture.
export const distance = (p, x, y, up) => Math.hypot(Math.max(0, Math.abs(p.x - x) - p.rx), Math.max(0, Math.abs(p.y - y) - p.ry), p.z - up);
export const priority = (p, d) => d / (1 + Math.min(1, (p.rx + p.ry) / 100));
