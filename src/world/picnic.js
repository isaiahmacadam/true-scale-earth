// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// What lies on the lawn at a picnic (life/picnic.js): a woven blanket, plates, a basket, a cooler box and drinks, and the food, which
// has the same shapes as in people's hands. 3D made with: Claude Opus 5.6. Own designs, no makes.
import { Kit, kitMaterial } from './kit.js';
import { Food } from './lunch.js';
import { Pool } from './scatter.js';
import { SLOTS } from '../life/picnic.js';

// 2.6 by 2.3 m: broad bands that cross darker, a thin pale line beside each, and a fringe at both ends
function blanket() {
  const k = new Kit(), cloth = (c, paint = 1) => ({ c, r: .97, paint }), pale = cloth('#e9e1cc', 0), W = 2.6, D = 2.3, N = 6, M = 5, y = .012, flat = (x, z, w, d, s, up = 0) => k.loft([z + d / 2, z - d / 2].map((v) => [[x - w / 2, y + up, v], [x + w / 2, y + up, v]]), s, { keep: true });
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) flat((i + .5) / N * W - W / 2, (j + .5) / M * D - D / 2, W / N, D / M, cloth(['#ffffff', '#9a9a9a', '#4e4e4e'][i % 2 + j % 2]));
  for (let i = 0; i < N; i++) flat((i + .5) / N * W - W / 2 + (i % 2 ? -.16 : .16), 0, .026, D, pale, .005); for (let j = 0; j < M; j++) flat(0, (j + .5) / M * D - D / 2 + (j % 2 ? -.17 : .17), W, .026, pale, .004);
  const hem = (x, z, w, d) => k.box(w, .040, d, cloth('#b9b9b9'), x, -.0075, z); hem(0, D / 2, W, .016); hem(0, -D / 2, W, .016); hem(W / 2, 0, .016, D); hem(-W / 2, 0, .016, D);
  for (const s of [1, -1]) for (let j = 0; j < 40; j++) k.box(.06, .006, .010, pale, s * (W / 2 + .035), .004, (j + .5) / 40 * D - D / 2); return k.build();
}
function hamper() {
  const k = new Kit(), cane = { c: '#a9783f', r: .85 }, dark = { c: '#7c5228', r: .85 }, white = { c: '#efece2', r: .35 }, box = { c: '#2c6e8f', r: .4 }, lid = { c: '#e8e6df', r: .4 }, glass = { c: '#8fae5a', r: .12 }, lemon = { c: '#ecd35a', r: .2 }, y = .014;
  for (const [f, e] of SLOTS) k.cyl(.085, .115, .012, 14, white, f, y + .008, -e).cyl(.080, .080, .003, 14, { c: '#dcd7c8', r: .4 }, f, y + .0145, -e);
  // the basket, with its lid half open, at the corner towards the view
  const B = [1.02, 0, .60]; for (let i = 0; i < 5; i++) k.box(.44 + i * .012, .040, .30 + i * .012, i % 2 ? cane : dark, B[0], y + .022 + i * .043, B[2]); k.box(.48, .016, .17, cane, B[0], y + .245, B[2] - .085).box(.48, .016, .17, cane, B[0], y + .300, B[2] + .125, .75, 0, 0); k.torus(.19, .011, dark, B[0], y + .20, B[2], 0, 0, Math.PI, 14);
  k.box(.10, .012, .28, { c: '#c23a2b', r: .95 }, B[0] - .13, y + .252, B[2] - .02);
  // the cooler box at the other one, a jug of lemonade, a bottle, cups and a stack of napkins
  const C = [1.04, 0, -.62]; k.box(.42, .25, .28, box, C[0], y + .125, C[2]).box(.44, .05, .30, lid, C[0], y + .275, C[2]).tube([[C[0] - .19, y + .20, C[2] - .15], [C[0] - .19, y + .36, C[2] - .06], [C[0] - .19, y + .36, C[2] + .06], [C[0] - .19, y + .20, C[2] + .15]], .010, lid, 8, 6);
  k.cyl(.055, .048, .19, 12, lemon, .72, y + .095, .16).cyl(.057, .057, .03, 12, white, .72, y + .205, .16).torus(.045, .008, white, .72, y + .11, .225, 0, Math.PI / 2, Math.PI * 2, 10); k.cyl(.036, .036, .19, 10, glass, .70, y + .095, -.12).cyl(.036, .013, .06, 10, glass, .70, y + .22, -.12).cyl(.014, .014, .06, 8, glass, .70, y + .275, -.12);
  for (const [x, z] of [[-.66, .16], [-.72, -.12], [.52, -.02]]) k.cyl(.027, .037, .095, 10, { c: '#d9efe9', r: .25 }, x, y + .048, z); k.box(.13, .03, .13, white, -.70, y + .015, .34, 0, .3, 0);
  // a watermelon in slices
  for (let i = 0; i < 3; i++) { const x = -.05 + i * .10, z = .02 + .56, half = (r, w) => Array.from({ length: 9 }, (_, j) => { const t = j / 8 * Math.PI; return [x + w, y + .002 + Math.sin(t) * r, z + Math.cos(t) * r]; }); k.loft([half(.112, -.013), half(.112, .013)], { c: '#2f6b35', r: .5 }, { closed: true, caps: true }).loft([half(.100, -.0145), half(.100, .0145)], { c: '#dd4a46', r: .45 }, { closed: true, caps: true }); }
  return k.build();
}
// adds the shapes to those that people play with (world/play.js)
export function serve(scene, play) {
  const mat = kitMaterial(), on = (g, most, cast) => { const p = new Pool(scene, g, mat, most, { cast }); p.lay = (t, near) => p.put(t.x, t.y, t.z, t.a, 1, 1, 1, t.tone, t.tilt, near, -t.rise); return p; }, food = new Food(scene, 48);
  play.pools.blanket = on(blanket(), 14, false); play.pools.hamper = on(hamper(), 14, true); play.pools.food = { begin: () => food.begin(), end: () => food.end(), lay: (t) => food.put(t.what, t, t.size) };
}
