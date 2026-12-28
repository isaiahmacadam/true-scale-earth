// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import { SEAT } from './gait.js'; import { ASIDE, SHOES } from '../play/seats.js';
const CHAIR = { front: .22, fall: 0 }, TOES = .72, STRETCH = 1.5, { cos, sin, max } = Math;      // TOES: how far ahead the toes of somebody of usual height are on level ground, in metres; STRETCH: how much farther for each metre that the ground is higher
// How they sit on a bench: against its back, upright or forwards. Whoever leans back has the hips so far behind the middle of the seat that their back
// touches it, whoever sits upright a little, and whoever leans forwards is nearer to the edge. REST: how far a back reaches behind the hip, for somebody of usual height
const REST = .155, UPRIGHT = .05;
const tall = (b, height) => height > (b.front + b.back) * 2.06;      // whoever is shorter has thighs shorter than the seat is deep, and would have their feet in the air if they sat that far back
export const way = (b, two, phone, height, r) => { const rest = b.back && tall(b, height); return two ? rest && r < .8 ? 'sitBackTalk' : 'sitTalk' : phone ? rest && r < .75 ? 'sitBackPhone' : 'sitPhone' : rest && r < .7 ? 'sitBack' : r < .85 || height < b.high * 2 ? 'sit' : 'sitForward'; };
export const leans = (clip) => clip.startsWith('sitBack'), behind = (b, clip, height) => !b.back ? 0 : leans(clip) ? max(0, b.back - REST * height) : clip === 'sitForward' ? -.04 : tall(b, height) ? UPRIGHT : 0;
// What somebody of the city sits on: `floors`, how high the ground under the left and the right shoe is at its highest of the places read, so that no toe is in a slope or a kerb, and `floor`, the higher of the two, seen from where the figure is put (its seat is SEAT above that), and
// the shape of the seat: how far it goes on in front, how far behind the back begins, whether that stands upright, as on the chairs of a room, and how high the top of a table before it is. In a room p.high says how high the seat is above it and p.on which seat it is, outside the ground and `seats` do. p.set: how far behind the middle of the seat they are. seats: from seatsNear, surface: (x, y, z) -> height,
// was: what this said before, which holds for as long as they stay there
export function perch(p, seats, surface, was) {
  if (was?.z === p.z) return was;
  const set = p.set || 0, { front = CHAIR.front, fall = 0, back, tilt, tall: top, high = SEAT } = p.on || seats?.find((s) => s.key === p.key) || CHAIR, c = cos(p.a), n = sin(p.a), z = p.z + SEAT - high; const floors = [0, 0].fill(p.high ? SEAT - p.high : surface ? -9 : 0);
  if (!p.high && surface) for (const u of SHOES) {
    const toes = () => TOES * (p.height || 1) + STRETCH * max(0, max(...floors) - max(0, SEAT - high)), v = Math.min(u, toes()); for (const k of [-ASIDE, 0, ASIDE]) { const up = surface(p.x + c * v - n * k, p.y + n * v + c * k, z) - p.z; if (k >= 0) floors[0] = max(floors[0], up); if (k <= 0) floors[1] = max(floors[1], up); }
    if (u >= toes()) break;      // up to the very end of the toes, and that is farther ahead the higher the ground is
  }
  return { floor: max(...floors), floors, front: front + set, fall, back: back && back - set, tilt, top, leans: leans(p.clip || ''), upright: !!p.on, table: p.on?.table && p.on.table - p.on.high + SEAT, z: p.z };
}
