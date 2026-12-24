// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// What people eat by the water, small enough for a hand, and what a gull carries off in its bill. 3D made with: Claude Opus 5.6.
// Own designs, no makes. All kinds are one shape that is drawn in one go: they stand a metre above each other, and each copy shows only
// the one that its first number of `tone` names.
import { Kit, kitMaterial } from './kit.js';
import { Pool } from './scatter.js';

export const KINDS = ['fry', 'fries', 'icecream', 'donut', 'hotdog', 'sushi', 'croissant', 'nanaimo', 'pizza'];
export const GRIP = { fries: -.045, icecream: .02, donut: -.055, hotdog: -.02, sushi: -.005, croissant: -.02, nanaimo: -.015, pizza: -.005 };   // m, how far the middle hangs below a bill
const GOLD = { c: '#e0ab3e', r: .7 }, BREAD = { c: '#c9873f', r: .8 }, CRUST = { c: '#a9632a', r: .8 }, CREAM = { c: '#f4ead2', r: .6 }, RED = { c: '#c23a2b', r: .5 }, WHITE = { c: '#f6f4ee', r: .7 }, DARK = { c: '#3a2217', r: .6 }, PINK = { c: '#e58fa6', r: .35 }, GREEN = { c: '#24362a', r: .7 }, SALMON = { c: '#ee8157', r: .4 };
const ring = (x, y, w, h, n = 6) => Array.from({ length: n }, (_, j) => { const t = j / n * Math.PI * 2; return [x, y + Math.sin(t) * h, Math.cos(t) * w]; }), solid = { closed: true, caps: true };
const DRAW = {
  fry: (k, y) => k.box(.085, .013, .013, GOLD, 0, y, 0),
  fries: (k, y) => { k.loft([[[-.028, y - .05, -.034], [.028, y - .05, -.034], [.028, y - .05, .034], [-.028, y - .05, .034]], [[-.040, y + .045, -.052], [.040, y + .045, -.052], [.040, y + .045, .052], [-.040, y + .045, .052]]], RED, solid).box(.082, .022, .104, WHITE, 0, y + .012, 0); for (const [x, z, h, a] of [[-.02, -.03, .07, .1], [.015, -.012, .095, -.12], [-.012, .01, .082, .06], [.02, .032, .075, .18], [-.02, .038, .06, -.1], [.0, -.035, .085, -.2]]) k.box(.013, .075, .013, GOLD, x, y + h, z, a, 0, a); },
  icecream: (k, y) => k.cyl(.006, .034, .115, 8, BREAD, 0, y - .02, 0).ball(.043, PINK, 0, y + .062, 0, 8).ball(.036, CREAM, .004, y + .115, .002, 8),
  donut: (k, y) => k.torus(.042, .025, BREAD, 0, y + .02, 0, 0, Math.PI / 2, Math.PI * 2, 10).torus(.042, .0225, PINK, .006, y + .02, 0, 0, Math.PI / 2, Math.PI * 2, 10),
  hotdog: (k, y) => { for (const s of [1, -1]) k.loft([ring(-.085, y + .012, .012, .012), ring(-.06, y + .010, .021, .025), ring(.06, y + .010, .021, .025), ring(.085, y + .012, .012, .012)].map((r) => r.map(([a, b, c]) => [a, b, c + s * .021])), BREAD, solid); k.loft([ring(-.105, y + .032, .008, .008), ring(-.092, y + .032, .017, .017), ring(.092, y + .032, .017, .017), ring(.105, y + .032, .008, .008)], RED, solid); for (let i = 0; i < 5; i++) k.box(.036, .006, .008, GOLD, -.066 + i * .033, y + .050, 0, 0, i % 2 ? .6 : -.6, 0); },
  sushi: (k, y) => { k.box(.13, .008, .075, DARK, 0, y, 0); for (const x of [-.042, 0, .042]) k.cyl(.0195, .0195, .032, 9, GREEN, x, y + .020, 0).cyl(.0175, .0175, .034, 9, WHITE, x, y + .021, 0).cyl(.008, .008, .036, 6, SALMON, x, y + .022, 0); },
  croissant: (k, y) => { const N = 7; k.loft(Array.from({ length: N }, (_, i) => { const t = (i / (N - 1) - .5) * 2, a = t * 1.25, w = .012 + .026 * Math.cos(t * 1.4) + (i % 2) * .006, cx = -.055 + .062 * Math.cos(a), cz = .072 * Math.sin(a); return Array.from({ length: 7 }, (_, j) => { const u = j / 7 * Math.PI * 2, r = Math.cos(u) * w; return [cx + r * Math.cos(a), y + .015 + Math.sin(u) * w * .85, cz + r * Math.sin(a)]; }); }), BREAD, solid); },
  nanaimo: (k, y) => k.box(.075, .022, .055, DARK, 0, y, 0).box(.074, .018, .054, CREAM, 0, y + .020, 0).box(.075, .008, .055, { c: '#24130d', r: .25 }, 0, y + .033, 0),
  pizza: (k, y) => {
    const tri = (h, g) => [[.135 - g * 2, y + h, 0], [-.10, y + h, .082 - g], [-.10, y + h, -.082 + g]]; k.loft([tri(-.006, 0), tri(.006, 0)], BREAD, solid).loft([tri(.006, .006), tri(.011, .008)], { c: '#eebf5e', r: .4 }, solid);
    k.loft([-.088, 0, .088].map((z) => ring(0, y + .004, .016, .016).map(([, b, c]) => [c - .106 - Math.abs(z) * .02, b, z])), CRUST, solid); for (const [x, z] of [[-.055, .03], [-.045, -.034], [.015, .012], [.065, -.004]]) k.cyl(.017, .017, .006, 7, RED, x, y + .013, z);
  },
};
export class Food {
  constructor(scene, most = 24) {
    const k = new Kit(); KINDS.forEach((n, i) => DRAW[n](k, i)); const only = 'float k_ = floor(position.y + .5); transformed.y -= k_; if (abs(k_ - tone.x) > .5) transformed = vec3(0.);';
    this.most = most; this.pool = new Pool(scene, k.build(), kitMaterial({ key: 'lunch', vMain: only }), most, { cast: false }); this.n = [0, 0, 0, 1]; this.pool.m.visible = false;
  }
  begin() { this.pool.begin(); }
  // a little larger than life, so that it can be made out from the air
  put(kind, { x, y, z, a = 0 }, size = 1.25, tilt = 0) { this.n[0] = KINDS.indexOf(kind); return this.pool.put(x, y, z, a, size, size, size, this.n, tilt, false); }
  end() { this.pool.end(); }
}
