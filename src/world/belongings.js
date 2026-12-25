// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// What the people of life/neighbours.js have with them: a cart that is pushed along, packed the way somebody packs who takes care of
// their things, and a dog that dozes with its head on its paws. Own design, no store's cart and no breed in particular.
// 3D made with: Claude Opus 5.6
import { Kit, kitMaterial } from './kit.js';
import { Pool } from './scatter.js';

// 1.04 m high at the handle, which is behind (-x); it rolls along +x. y is up
function cart() {
  const k = new Kit(), wire = { c: '#9aa0a2', r: .4, m: .6 }, grip = { c: '#a83c33', r: .6 }, tyre = { c: '#1c1d1e', r: .9 }, bag = { c: '#ffffff', r: .34, paint: 1 }, red = { c: '#7d3b3b', r: 1 }, blue = { c: '#2f62a0', r: .6 }, card = { c: '#a9845a', r: .95 }, tan = { c: '#a08a62', r: 1 };
  const T = [[-.44, -.27], [.44, -.24], [.44, .24], [-.44, .27]], B = T.map(([x, z]) => [x * .86, z * .84]), y0 = .42, y1 = .98, rod = (a, b, r, s, n = 4) => k.tube([a, b], r, s, 2, n);
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4, m = i % 2 ? 6 : 10; rod([B[i][0], y0, B[i][1]], [B[j][0], y0, B[j][1]], .011, wire); rod([T[i][0], y1, T[i][1]], [T[j][0], y1, T[j][1]], .011, wire); for (let q = 0; q < m; q++) { const t = q / m, l = (p, y) => [p[i][0] + (p[j][0] - p[i][0]) * t, y, p[i][1] + (p[j][1] - p[i][1]) * t]; rod(l(B, y0), l(T, y1), .0045, wire, 3); } for (const y of [.60, .79]) { const t = (y - y0) / (y1 - y0), l = (q) => [B[q][0] + (T[q][0] - B[q][0]) * t, y, B[q][1] + (T[q][1] - B[q][1]) * t]; rod(l(i), l(j), .0045, wire, 3); } }
  rod([-.52, 1.04, -.25], [-.52, 1.04, .25], .016, grip, 8); for (const z of [-.22, .22]) { rod([-.52, 1.04, z], [-.40, .42, z], .012, wire); rod([-.40, .20, z], [.42, .16, z], .012, wire); rod([-.38, .42, z], [-.38, .10, z], .012, wire); rod([.36, .42, z * .9], [.40, .10, z], .012, wire); for (const x of [-.38, .40]) k.cyl(.058, .058, .028, 12, tyre, x, .058, z, Math.PI / 2, 0, 0); }
  // rolled bedding, two bags, a folded box down the side and a blanket over the front, tied with a cord
  const soft = (rings, s) => k.loft(rings.map(([x, y, z, a, b], i) => Array.from({ length: 12 }, (_, j) => { const t = j / 12 * Math.PI * 2, w = 1 + .07 * Math.sin(t * 3 + i * 1.7) + .05 * Math.sin(t * 5 + i); return [x + Math.cos(t) * a * w, y + .012 * Math.sin(t * 4 + i), z + Math.sin(t) * b * w]; })), s, { closed: true, caps: true });
  soft([[-.02, .45, 0, .33, .18], [-.02, .62, 0, .35, .20], [-.02, .85, 0, .36, .215], [-.03, 1.02, 0, .34, .20], [-.04, 1.09, 0, .22, .13]], tan); soft([[-.16, .98, .02, .17, .16], [-.17, 1.10, .02, .22, .20], [-.17, 1.24, .01, .20, .18], [-.16, 1.34, .01, .10, .09], [-.15, 1.38, .01, .035, .035], [-.15, 1.43, .01, .055, .05]], bag);
  soft([[.20, .98, -.02, .17, .19], [.21, 1.08, -.02, .20, .22], [.20, 1.18, -.02, .17, .19], [.19, 1.23, -.02, .09, .10]], red); k.cyl(.075, .075, .54, 14, blue, .22, 1.262, 0, Math.PI / 2, 0, 0); for (const z of [-.14, .14]) k.torus(.077, .005, { c: '#d8d5cb', r: .9 }, .22, 1.262, z);
  k.box(.60, .46, .018, card, 0, .66, .275, .10, 0, .04); return k.build();
}
const ring = (x, y, w, h, n = 10, z = 0) => Array.from({ length: n }, (_, j) => { const t = j / n * Math.PI * 2; return [x, y + Math.sin(t) * h, Math.cos(t) * w + z]; });
// lying on its belly, 1 m from nose to rump at full size, looking along +x
function dozer() {
  const k = new Kit(), fur = { c: '#ffffff', r: .88, paint: 1 }, dark = { c: '#0d0b0a', r: .4 };
  k.loft([ring(-.42, .10, .05, .05), ring(-.38, .125, .12, .115), ring(-.27, .135, .150, .130), ring(-.08, .135, .130, .130), ring(.10, .145, .125, .140), ring(.21, .160, .105, .130), ring(.30, .165, .075, .095), ring(.36, .150, .062, .072)], fur, { closed: true, caps: true });
  // the head on the paws
  k.loft([ring(.33, .155, .045, .050), ring(.38, .150, .070, .072), ring(.45, .138, .066, .064), ring(.50, .115, .042, .044), ring(.565, .098, .034, .033), ring(.60, .094, .018, .018)], fur, { closed: true, caps: true }); k.ball(.015, dark, .605, .104, 0, 6);
  for (const e of [1, -1]) {
    k.tube([[.468, .158, e * .050], [.476, .152, e * .057], [.486, .148, e * .056]], .0045, dark, 3, 4);                    // eyes closed
    k.loft([ring(.385, .205, .012, .010, 6, e * .060), ring(.375, .165, .010, .032, 6, e * .082), ring(.385, .115, .004, .012, 6, e * .090)], fur, { closed: true, caps: true });
    k.tube([[.20, .12, e * .085], [.27, .040, e * .095], [.42, .034, e * .075], [.56, .030, e * .055]], .034, fur, 8, 7).ball(.040, fur, .57, .032, e * .052, 7);
    k.loft([ring(-.36, .10, .035, .085, 8, e * .125), ring(-.24, .105, .050, .100, 8, e * .150), ring(-.12, .070, .035, .065, 8, e * .160), ring(-.06, .045, .015, .025, 8, e * .160)], fur, { closed: true, caps: true }).tube([[-.26, .032, e * .170], [-.12, .030, e * .190], [.00, .028, e * .185]], .028, fur, 5, 6);
  }
  k.tube([[-.40, .11, 0], [-.50, .05, .05], [-.52, .028, .18], [-.44, .026, .27]], .022, fur, 8, 6); k.torus(.088, .010, { c: '#7a2320', r: .6 }, .315, .160, 0, 0, Math.PI / 2, Math.PI * 2, 12); return k.build();
}
// adds both to the things that world/play.js draws
export function bring(scene, play) {
  const mat = kitMaterial(), a = new Pool(scene, cart(), mat, 4), b = new Pool(scene, dozer(), mat, 6); play.pools.cart = a; play.pools.dozer = b;
  b.lay = (t, near) => b.put(t.x, t.y, t.z, t.a, t.size, t.size * (t.puff || 1), t.size, t.tone, 0, near);
}
