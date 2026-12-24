// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Small things that a bird is interested in. 3D made with: Claude Opus 5.6. Own designs, no makes. As in lunch.js all of them are one
// shape that is drawn in one go: they stand a metre above each other, and a copy shows the one that its first number of `tone` names.
import { Kit, kitMaterial } from './kit.js';
import { Pool } from './scatter.js';

const { cos, sin, PI } = Math, GOLD = { c: '#d9a93a', r: .25, m: .9 }, STEEL = { c: '#c9ced2', r: .2, m: .95 }, BLACK = { c: '#17181a', r: .35 }, WOOD = { c: '#b98a55', r: .8 }, RED = { c: '#c8372c', r: .5 }, WHITE = { c: '#f5f3ec', r: .6 }, PINK = { c: '#c98079', r: .35 }, BLUE = { c: '#2d6fb0', r: .4 };
const tube = (pts, r, n = 6) => pts.map(([x, y, z], i) => { const q = r * (i && i < pts.length - 1 ? 1 : .45); return Array.from({ length: n }, (_, j) => { const t = j / n * 2 * PI; return [x, y + sin(t) * q, z + cos(t) * q]; }); }), solid = { closed: true, caps: true };
const DRAW = {
  // lies along x and hangs from its middle
  worm: (k, y) => k.loft(tube(Array.from({ length: 9 }, (_, i) => { const t = i / 8 - .5; return [t * .15, y - .012 + cos(t * 7) * .012, sin(t * 9) * .012]; }), .0055), PINK, solid),
  shades: (k, y) => { for (const s of [1, -1]) k.box(.012, .042, .056, BLACK, .062, y + .024, s * .034).box(.13, .008, .006, BLACK, -.002, y + .036, s * .066, 0, s * .03, -.12); k.box(.01, .008, .02, BLACK, .062, y + .036, 0); },
  key: (k, y) => k.torus(.019, .0045, GOLD, -.03, y + .005, 0, PI / 2, 0, PI * 2, 12).box(.062, .005, .008, GOLD, .02, y + .005, 0).box(.006, .005, .014, GOLD, .044, y + .005, .008).box(.006, .005, .011, GOLD, .032, y + .005, .007),
  spoon: (k, y) => k.box(.105, .004, .009, STEEL, -.03, y + .006, 0, 0, 0, .05).ball(.02, STEEL, .042, y + .003, 0, 9),
  coin: (k, y) => k.cyl(.0135, .0135, .003, 16, GOLD, 0, y + .003, 0),
  // the good silver paper of a chocolate egg
  foil: (k, y) => { k.ball(.024, STEEL, 0, y + .02, 0, 5).ball(.017, STEEL, .016, y + .017, .012, 4); },
  cork: (k, y) => k.cyl(.011, .012, .044, 10, WOOD, 0, y + .012, 0, PI / 2, .5, 0),
  boat: (k, y) => { k.loft([[-.07, .012], [-.03, .026], [.03, .024], [.08, .003]].map(([x, w]) => [[x, y + .036, -w], [x, y + .006, -w * .5], [x, y + .006, w * .5], [x, y + .036, w]]), RED, solid).box(.13, .003, .036, WHITE, -.002, y + .034, 0).rod([.005, y + .03, 0], [.005, y + .17, 0], .0025, WOOD, 5).loft([[[0, y + .165, 0], [0, y + .165, .001]], [[0, y + .05, 0], [-.062, y + .05, .001]]], WHITE); },
  puck: (k, y) => k.cyl(.038, .038, .025, 18, BLACK, 0, y + .0127, 0),
  mitten: (k, y) => { k.loft([[-.075, .034], [-.03, .036], [.02, .042], [.055, .035], [.078, .014]].map(([x, w]) => [[x, y + .002, -w], [x, y + .022, -w * .6], [x, y + .022, w * .6], [x, y + .002, w]]), RED, solid).ball(.02, RED, .0, y + .012, .046, 7).box(.022, .026, .078, WHITE, -.076, y + .013, 0); },
  // a small flag from the first of July
  flag: (k, y) => { k.rod([-.14, y + .006, 0], [.16, y + .006, 0], .0028, WOOD, 5); for (const [x, w, s] of [[.032, .03, RED], [.077, .06, WHITE], [.122, .03, RED]]) k.box(w, .002, .08, s, x, y + .008, .042); k.box(.022, .003, .022, RED, .077, y + .008, .042, 0, PI / 4, 0); },
  shell: (k, y) => { for (let i = -3; i <= 3; i++) k.box(.05, .006, .011, i % 2 ? WHITE : { c: '#e9cfc0', r: .5 }, cos(i * .3) * .024, y + .009 - Math.abs(i) * .001, sin(i * .3) * .036, 0, -i * .3, .12); },
  bead: (k, y) => { for (let i = 0; i < 9; i++) k.ball(.009, i % 3 ? BLUE : WHITE, cos(i * .7) * .042, y + .009, sin(i * .7) * .038, 6); },
  // a gull's nest: hardly more than a ring of dry stalks, pressed down in the middle
  nest: (k, y) => { const H = ['#8b7550', '#6c5738', '#a4906a', '#57452d', '#7d7a55']; for (let i = 0; i < 74; i++) { const a = i * 2.39996, r = .135 + (i * 7 % 11) * .0075, h = .006 + (i * 5 % 13) * .0042, b = a + PI / 2 + ((i * 3 % 7) - 3) * .13, l = .055 + (i % 4) * .016, t = ((i % 5) - 2) * .006; k.rod([cos(a) * r - cos(b) * l, y + h - t, sin(a) * r - sin(b) * l], [cos(a) * r + cos(b) * l, y + h + t, sin(a) * r + sin(b) * l], .0022 + (i % 3) * .0006, { c: H[i % 5], r: .95 }, 3); } k.cyl(.135, .12, .012, 14, { c: '#4d3f2a', r: 1 }, 0, y + .004, 0); },
};
export const TRINKETS = Object.keys(DRAW);

export class Trinkets {
  constructor(scene, most = 24) {
    const k = new Kit(); TRINKETS.forEach((n, i) => DRAW[n](k, i)); this.pool = new Pool(scene, k.build(), kitMaterial({ key: 'trinkets', vMain: 'float k_ = floor(position.y + .5); transformed.y -= k_; if (abs(k_ - tone.x) > .5) transformed = vec3(0.);' }), most, { cast: false }); this.n = [0, 0, 0, 1]; this.pool.m.visible = false;
  }
  begin() { this.pool.begin(); }
  put(kind, { x, y, z, a = 0 }, size = 1.3, tilt = 0) { this.n[0] = TRINKETS.indexOf(kind); return this.pool.put(x, y, z, a, size, size, size, this.n, tilt, false); }
  end() { this.pool.end(); }
}
