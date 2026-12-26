// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import { SEAT } from './gait.js'; import { ASIDE, SHOES } from '../play/seats.js';
const CHAIR = { front: .22, fall: 0 }, TOES = .7, { cos, sin, max } = Math;      // TOES: how far ahead the toes of somebody of usual height are on level ground, in metres
// What somebody of the city sits on: `floor`, how high the ground under their shoes is at its highest, so that no toe is in a slope, seen from where the figure is put (its seat is SEAT above that), and
// the shape of the seat: how far it goes on in front, how far behind the back begins, whether that stands upright, as on the chairs of a room, and how high the top of a table before it is. In a room p.high says how high the seat is above it and p.on which seat it is, outside the ground and `seats` do. seats: from seatsNear, surface: (x, y, z) -> height,
// was: what this said before, which holds for as long as they stay there
export function perch(p, seats, surface, was) {
  if (was?.z === p.z) return was;
  const { front = CHAIR.front, fall = 0, back, high = SEAT } = p.on || seats?.find((s) => s.key === p.key) || CHAIR, c = cos(p.a), n = sin(p.a), z = p.z + SEAT - high; let floor = p.high ? SEAT - p.high : surface ? -9 : 0;
  if (!p.high && surface) for (const u of SHOES) { if (u > TOES * (p.height || 1) + max(0, floor)) break; for (const k of [-ASIDE, 0, ASIDE]) floor = max(floor, surface(p.x + c * u - n * k, p.y + n * u + c * k, z) - p.z); }      // the higher the ground, the farther ahead they put their feet
  return { floor, front, fall, back, upright: !!p.on, table: p.on?.table && p.on.table - p.on.high + SEAT, z: p.z };
}
