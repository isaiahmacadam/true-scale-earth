// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// One bay of the thin curved wall along the passage of the Central Library, as it is seen from the passage. The outside of the library
// (models/central-library.js) and its inside (central-library-passage.js) both build it from here.
// From photos: tall openings above each other with rows of small square ones between them, open galleries behind, lanterns on long arms.
// Measured: where the wall stands and how high it is. Estimated: the heights of the openings.
// 3D made with: Claude Opus 5.6
import * as THREE from 'three';
import { ROOF } from './central-library-plan.js';

export const DECKS = [5.1, 14.4, 23.7], HEADS = [11.7, 21.1, 27.5], SHOP = 4.35, PIER = 1.5, THICK = .7;      // above the floor of the passage: its galleries, how high their openings go, and the shops below; half a pier; how thick the wall is

// f: the frame of the bay, looking at it from the passage. z: the floor. foot: how deep its piers go. style: { stone, pane }; with a pane the openings are closed. free: only the lowest one is, the galleries above are open
export function bay(F, f, z, foot, { stone, side = stone, pane = null, sill = stone, free = false }) {
  const l = f.l, x = [PIER, l - PIER]; F.hole(f, 0, foot, l, z + SHOP, [.8, foot, l - .8, z + SHOP - .02], THICK, { wall: stone, side, pane });
  DECKS.forEach((d, k) => {
    const lo = k ? DECKS[k] - .4 : SHOP, hi = HEADS[k] + .65, top = k < 2 ? DECKS[k + 1] - .4 : ROOF - z; F.hole(f, 0, z + lo, l, z + hi, [x[0], z + d, x[1], z + HEADS[k]], THICK, { wall: stone, side, pane: free ? null : pane });
    if (k < 2) for (let j = 0; j < 3; j++) { const m = l * (2 * j + 1) / 6, y = z + (hi + top) / 2; F.hole(f, l * j / 3, z + hi, l * (j + 1) / 3, z + top, [m - .4, y - .4, m + .4, y + .4], THICK, { wall: stone, side, pane: pane && sill }); } else F.rect(f, 0, z + hi, l, z + top, 0, stone);
  });
}

// A lantern as on every pier: a cage that ends in a point, a lamp in it, a round cap on top. It hangs at 0, 0, 0; the arm goes back to x = -arm
export const lantern = ({ iron, bulb, arm = 1.7 }) => (k) => {
  const cone = new THREE.ConeGeometry(.34, .42, 4, 1, true).rotateX(Math.PI).rotateY(Math.PI / 4); k.add(cone, bulb, 0, -.21, 0); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4, e = a + Math.PI / 2, p = [Math.cos(a) * .37, 0, Math.sin(a) * .37], q = [Math.cos(e) * .37, 0, Math.sin(e) * .37]; k.rod(p, [0, -.47, 0], .014, iron, 4).rod(p, q, .02, iron, 4).rod([p[0] * .5, -.23, p[2] * .5], [q[0] * .5, -.23, q[2] * .5], .008, iron, 3); }
  k.add(new THREE.SphereGeometry(.34, 10, 4, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, .62, 1), iron, 0, .02, 0); if (arm) k.rod([-arm, .12, 0], [-.3, .12, 0], .035, iron, 6).rod([-arm, 1.35, 0], [-.05, .22, 0], .008, iron, 3).box(.05, .3, .14, iron, -arm + .02, .12, 0);
};
