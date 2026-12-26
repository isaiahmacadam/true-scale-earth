// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import { SEAT } from './gait.js';
const CHAIR = { front: .22, fall: 0 }, { cos, sin } = Math;
// What somebody of the city sits on: `floor`, how high the ground before it is, seen from where the figure is put (its seat is SEAT above that), and
// the shape of the seat. In a room p.high says how high the seat is above it, outside the ground does. seats: from seatsNear, surface: (x, y, z) -> height,
// was: what this said before, which holds for as long as they stay there
export function perch(p, seats, surface, was) {
  if (was?.z === p.z) return was;
  const { front, fall, back } = seats?.find((s) => s.key === p.key) || CHAIR, floor = p.high ? SEAT - p.high : (surface?.(p.x + cos(p.a) * .4, p.y + sin(p.a) * .4, p.z) ?? p.z) - p.z; return { floor, front, fall, back, z: p.z };
}
