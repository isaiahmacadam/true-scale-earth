// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Beside the convention centre: the restaurant building on Jack Poole Plaza and the white light posts.
// Positions are from OpenStreetMap; sizes are read from the LiDAR and from photos.
// 3D made with: Claude Opus 5.6
import { restaurant } from './plaza-restaurant.js';

const white = { c: '#eceeed', r: .5 }, lamp = { c: '#fff4de', r: .4, glow: 1 };

export const at = { x: 360, y: 550, radius: 200 };

export function build(s) {
  restaurant(s); lights(s);
}

// tall white posts bent over at the top, in two rows
function lights(s) {
  for (const [x, y, z, d] of [[243, 590.5, 15.2, 1], [240, 582, 15.4, 1], [237.5, 573, 15.7, 1], [235, 564.5, 15.9, 1], [232.5, 555, 16.1, 1], [230, 546, 16.2, 1], [274, 547, 16.2, -1], [270.5, 540, 16.5, -1], [266.5, 533, 16.6, -1], [278, 555, 15.8, -1]]) {
    const at = (h, o) => [x + d * o * .97, y + d * o * .25, z + h]; s.rod(at(0, 0), at(8.2, 1.1), .13, white, 8).rod(at(8.2, 1.1), at(9.4, 3.1), .11, white, 8); const [a, b, c] = at(9.25, 2.9); s.box(a, b, c - .12, 1, .35, .12, lamp, .25); s.lamp(a, b, c - .2, c - .2 - z, { reach: 22 }); s.solid([[x - .15, y], [x + .15, y]], z + 5, false);
  }
}
