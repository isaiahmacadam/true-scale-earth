// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// TEMPLATE: a small shop you can walk into. Copy to cities/<city>/rooms/<name>.js, add an entry to rooms.json there, and read docs/ROOMS.md.
// Say here what is measured and what is a design. This one is a design.
// 3D made with: Claude Opus 5.6
import { ROOM } from '../src/world/room-material.js';        // from cities/<city>/rooms/ this is '../../../src/world/room-material.js'

// styles are shared objects at the top: colour, roughness, metal, and a finish that is drawn in code
const floor = { c: '#8a7a68', r: .5, finish: ROOM.planks }, wall = { c: '#b9c4b4', r: .9, finish: ROOM.plaster }, sky = { c: '#e8e2d4', r: .9 }, frame = { c: '#4a3324', r: .6, finish: ROOM.wood }, top = { c: '#a9794a', r: .45, finish: ROOM.wood }, shade = { c: '#2f5b55', r: .5 }, bulb = { c: '#ffd9a0', glow: 1.2 };
const OUT = Math.PI / 2;                                     // the way somebody looks who faces the street

export function build(r) {                                   // r is a Room, see src/world/rooms.js: u along the front, q into the room, h up
  const { W, D, H } = r; r.wall = wall.c;                    // the colour that the walls throw back on everything
  r.shell({ floor, wall, ceiling: sky, frame });             // floor, walls and ceiling, with the real windows and door of the front

  // a counter across the back: what you see, its shadow on the floor, and what you bump into
  r.box(1, D - 2, 0, W - 1, D - 1.4, 1, top); r.plate(W / 2, D - 1.7, 1, W / 2 - 1, .3).solid(1, D - 2, W - 1, D - 1.4);
  // a stool in the window, and where you stand when you get up
  const u = W - 1.2; r.drum(u, 1.2, 0, .45, .16, .16, shade).plate(u, 1.2, .45, .16).seat(u, 1.2, .45, OUT, [u, 1.9]);
  // two lamps: the light, and the thing it comes from
  for (const x of [W * .3, W * .7]) { r.lamp(x, D / 2, H - 1); r.drum(x, D / 2, H - .98, H - .8, .16, .05, shade).drum(x, D / 2, H - 1.01, H - .99, .06, .06, bulb).drum(x, D / 2, H - .8, H, .006, .006, frame, 6); }
  // who works here, and words on the wall
  r.person({ u: W / 2, q: D - .9, way: OUT, clip: 'stand' });
  // the picture is 1 wide and t high; letters come out clean when they are drawn large and scaled down
  r.text(W / 2, D - .01, 2.1, 1.6, .4, OUT, (g, t) => { g.scale(.001, .001); g.fillStyle = '#33241a'; g.textAlign = 'center'; g.font = '700 180px Georgia, serif'; g.fillText('Come in', 500, t * 700); });
}
