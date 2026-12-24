// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Read first what went wrong before: docs/COMMON_FAULTS.md#buildings
// TEMPLATE: a small harbour kiosk with a glass front. Copy to cities/<city>/models/<name>.js and add the name to `_models`
// in landmarks.json. Say here what you measured, with source and date: outline from OpenStreetMap, height from the laser scan.
// 3D made with: by hand
import { FINISH } from '../src/world/site.js';        // from cities/<city>/models/ this is '../../../src/world/site.js'

// styles are shared objects at the top: colour, roughness, metal, and a finish that is drawn in code
const wall = { c: '#cfd3d1', r: .8, finish: FINISH.panels }, roof = { c: '#6f7f7a', r: .5, m: .4 }, steel = { c: '#a9b0b3', r: .4, m: .7 }, glass = { c: '#9fb8bb' }, bulb = { c: '#ffd9a0', glow: 1.5 };

export const at = { x: 480, y: 250, radius: 12 };      // where it stands, in city metres, and how far it reaches

export function build(s) {                             // s is a Site, see src/world/site.js
  const { x, y } = at, z = s.terrain.ground(x, y), box = (w, d) => [[x - w, y - d], [x + w, y - d], [x + w, y + d], [x - w, y + d]];
  s.prism(box(3, 2), z, z + 3, wall, { solid: true });  // `solid` makes a wall you bump into, exactly where the visible one is
  s.prism(box(3.4, 2.4), z + 3, z + 3.2, roof);
  s.curtain([x - 2.5, y - 2.06, z + .4], [x + 2.5, y - 2.06, z + .4], [x - 2.5, y - 2.06, z + 2.6], [x + 2.5, y - 2.06, z + 2.6], { bay: 1.25, row: 1.1, glass, frame: steel });
  for (const k of [-1, 0, 1]) s.box(x + k * 2, y - 2.2, z + 2.75, .3, .12, .12, bulb);
}
