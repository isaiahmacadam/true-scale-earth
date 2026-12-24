// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// 3D made with: Claude Opus 5.6
// The bike in the lit lens of a light for bikes, 14 cm wide: two wheels, a frame, a handlebar and a saddle out of thin rods.
import { Kit } from './kit.js';

const WHEEL = .026, AXLE = -.018, REAR = [-.038, AXLE], FRONT = [.038, AXLE], PEDALS = [-.004, AXLE], SEAT = [-.018, .022], HEAD = [.024, .022];
const FRAME = [[REAR, SEAT], [SEAT, HEAD], [HEAD, PEDALS], [PEDALS, SEAT], [PEDALS, REAR], [FRONT, [.02, .038]], [[-.028, .03], [-.008, .03]]];

export function symbol({ head: [x, h], face }) {      // see BIKE_SIGNAL in props.js
  const k = new Kit(), at = ([z, y]) => [x - face - .022, h + y, z], line = (a, b) => k.rod(at(a), at(b), .0055, {}, 3, true);
  for (const [z, y] of [REAR, FRONT]) for (let i = 0; i < 8; i++) line(...[i, i + 1].map((q) => [z + Math.cos(q * Math.PI / 4) * WHEEL, y + Math.sin(q * Math.PI / 4) * WHEEL]));
  for (const [a, b] of FRAME) line(a, b); return k.build();
}
