// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Chinatown Millennium Gate (2002) across Pender Street at Taylor Street: three tiled roofs on four round columns.
// Measured in the 2016 federal laser scan: place, direction, length, ridges (19.4 and 17.8 m above sea level), eaves and
// column tops; outline of the roofs from OpenStreetMap. From a photo of 2025: spacing of the columns, depth of the beams, colours.
// The gate and the lions are registered artworks, so this is a stand-in of our own with the same outline: no lettering, no
// copied paintings, simpler lions. 3D made with: Claude Opus 5.6
import { Front, frame, near } from '../../../src/world/front.js';

const tile = { c: '#c4641d', r: .42 }, ridge = { c: '#cf7426', r: .4 }, under = { c: '#2b2420', r: .85 }, bracket = { c: '#4c3a2c', r: .8 }, green = { c: '#4d7a5f', r: .6 }, gold = { c: '#c9a24a', r: .45, m: .3 }, blue = { c: '#1f4aa0', r: .5, glow: .06 }, olive = { c: '#8c9a5b', r: .6 }, stone = { c: '#a5a49e', r: .75 }, carved = { c: '#918f88', r: .9 }, granite = { c: '#6f6d6a', r: .6 }, lion = { c: '#e2e0d8', r: .7 }, lattice = { c: '#dcdccb', r: .6 }, lamp = { c: '#ffdca6', r: .5, glow: 1.2 };

const C = [1141.8, -438], U = [.2733, .9619], at_ = (u, d) => [C[0] + U[0] * u - U[1] * d, C[1] + U[1] * u + U[0] * d];        // u along the gate to the north, d to the west, where people arrive from downtown
export const at = { x: C[0], y: C[1], radius: 14 };

// [middle, half length, half depth, eave, ridge, beam from, beam to]
const SPANS = [[0, 3.5, 2.45, 17.45, 19.3, 13.2, 16.1], [-6.95, 2.72, 2.3, 15.75, 17.7, 12.1, 14.65], [6.95, 2.72, 2.3, 15.75, 17.7, 12.1, 14.65]];
const COLUMNS = [[-3.95, .42, 21.2], [3.95, .42, 21.2], [-9.95, .38, 19.4], [9.95, .38, 19.4]];

export function build(s) {
  const F = new Front(s), P = (u, d, z) => [...at_(u, d), z], N = 12, T = 6;
  // curved roof: steep at the ridge, almost flat at the eaves, corners turned up
  const roofAt = ([m, L, D, eave, top], i, t, side) => { const x = i / N * 2 - 1, k = t / T; return [m + x * (L + .28 * (1 - k)), side * D * (1 - k), eave + (top - eave) * k ** 1.55 + .42 * Math.abs(x) ** 5 * (1 - k)]; };
  for (const S of SPANS) {
    const [m, L, D, eave, top, b0, b1] = S;
    for (const side of [1, -1]) for (let i = 0; i < N; i++) for (let t = 0; t < T; t++) {
      const q = [roofAt(S, i, t, side), roofAt(S, i + 1, t, side), roofAt(S, i + 1, t + 1, side), roofAt(S, i, t + 1, side)], [a, b, c, d] = side < 0 ? q : [q[1], q[0], q[3], q[2]]; F.quad(P(...a), P(...b), P(...c), P(...d), tile);
      if (!t) { const low = (p) => P(p[0], p[1], p[2] - .22); F.quad(low(a), low(b), P(...b), P(...a), ridge); }
    }
    // gables, the dark underside and three rows of brackets that step in towards the beam
    for (const i of [0, N]) for (let t = 0; t < T; t++) { const a = roofAt(S, i, t, 1), b = roofAt(S, i, t + 1, 1), z = eave - .1; F.quad(P(a[0], a[1], z), P(a[0], -a[1], z), P(b[0], -b[1], b[2]), P(b[0], b[1], b[2]), under); }
    const slab = (l, d, z0, z1, st) => F.prism([at_(m - l, -d), at_(m + l, -d), at_(m + l, d), at_(m - l, d)], z0, z1, st, st, true);
    slab(L + .1, D - .25, eave - .12, eave + .1, under); [[.85, .1], [.62, .42], [.4, .74]].forEach(([k, z]) => slab(L - .05, D * k, eave - z - .36, eave - z, z === .42 ? bracket : under));
    // the beam: painted bands with open lattice windows between them
    const w = L + .1, h = b1 - b0, bar = (z0, z1, d, st) => slab(w, d, z0, z1, st); bar(b1 - .42, b1, .34, olive); bar(b0 + .12, b0 + h * .42, .34, olive); bar(b0, b0 + .14, .4, green); bar(b0 + h * .42, b0 + h * .48, .4, green); bar(b1 - .46, b1 - .4, .4, gold); bar(b0 + h * .20, b0 + h * .23, .37, gold);
    const n = m ? 4 : 3, z0 = b0 + h * .48, z1 = b1 - .46; for (let i = 0; i <= n; i++) { const u = m - w + 2 * w * i / n; F.prism([at_(u - .13, -.3), at_(u + .13, -.3), at_(u + .13, .3), at_(u - .13, .3)], z0, z1, green); }
    for (let i = 0; i < n; i++) { const u = m - w + 2 * w * (i + .5) / n, e = w / n - .13; if (!m && i === 1) { F.prism([at_(u - e - .2, -.45), at_(u + e + .2, -.45), at_(u + e + .2, .45), at_(u - e - .2, .45)], z0 - .1, z1 + .15, gold, gold, true); F.prism([at_(u - e, -.5), at_(u + e, -.5), at_(u + e, .5), at_(u - e, .5)], z0 + .08, z1 - .03, blue, blue, true); } }
    for (const side of [-1, 1]) { const e = m + side * (L + .1); F.tri(P(e, .2, b0), P(e, .2, b0 - .55), P(e - side * .85, .2, b0), green).tri(P(e, -.2, b0), P(e - side * .85, -.2, b0), P(e, -.2, b0 - .55), green); }
    s.rod(P(m - L, 0, top + .1), P(m + L, 0, top + .1), .17, ridge, 6); for (const side of [-1, 1]) { s.rod(P(m + side * L, 0, top), P(m + side * (L + .12), 0, top + .75), .13, ridge, 5); for (const d of [-1, 1]) s.rod(P(m + side * L, 0, top + .05), P(m + side * (L + .2), d * D * .97, eave + .5), .12, ridge, 5); }
    s.box(...P(m, 0, b0 - .06), .5, .5, .06, lamp);
  }
  for (const [u, r, top] of COLUMNS) {
    const [x, y] = at_(u, 0), g = s.terrain.ground(x, y), cyl = (r0, r1, z0, z1, st, n = 16) => s.kit.cyl(r0, r1, z1 - z0, n, st, x, (z0 + z1) / 2, -y);
    cyl(r, r, g - .3, top, stone); cyl(r + .05, r + .05, top - 1.35, top + .02, carved); cyl(r + .1, r + .1, top - .05, top + .12, stone); cyl(r + .32, r + .22, g - .3, g + 1.05, granite, 8); cyl(r + .4, r + .4, g - .3, g + .35, granite, 8);
    s.solid(Array.from({ length: 8 }, (_, i) => [x + Math.cos(i * Math.PI / 4) * (r + .3), y + Math.sin(i * Math.PI / 4) * (r + .3)]), top);
  }
  F.done();

  near(s, C, 150, (d) => {
    const E = new Front(d);
    for (const S of SPANS) {
      const [m, L, , , , b0, b1] = S, n = Math.round(L * 2 / .3); for (const side of [1, -1]) for (let i = 0; i <= n; i++) { let a = null; for (let t = 0; t <= T; t += 1) { const p = roofAt(S, i / n * N, t, side), q = P(p[0], p[1], p[2] + .03); if (a) d.rod(a, q, .055, ridge, 4); a = q; } }
      const w = L + .1, h = b1 - b0, z0 = b0 + h * .48, z1 = b1 - .46, k = m ? 4 : 3; for (let i = 0; i < k; i++) { if (!m && i === 1) continue; const u0 = m - w + 2 * w * i / k + .13, u1 = u0 + 2 * w / k - .26; for (let j = 1; j < 9; j++) { const u = u0 + (u1 - u0) * j / 9; d.rod(P(u, 0, z0), P(u, 0, z1), .022, lattice, 4); } for (let j = 1; j < 6; j++) { const z = z0 + (z1 - z0) * j / 6; d.rod(P(u0, 0, z), P(u1, 0, z), .022, lattice, 4); } }
      for (let i = 0; i < k * 2; i++) for (const side of [1, -1]) { const u = m - w + 2 * w * (i + .5) / (k * 2), f = side < 0 ? frame(at_(u - .3, -.36), at_(u + .3, -.36)) : frame(at_(u + .3, .36), at_(u - .3, .36)); E.rect(f, 0, b0 + .2, .6, b0 + h * .19, 0, blue).rect(f, 0, b0 + h * .26, .6, b0 + h * .39, 0, green); }
    } E.done();
    // two seated stone lions of our own, simple and round, looking towards downtown
    for (const u of [-10.9, 10.9]) { const [x, y] = at_(u, 1.7), g = d.terrain.ground(x, y) + .15, ball = (du, dd, z, r) => { const p = at_(u + du, 1.7 + dd); d.kit.ball(r, lion, p[0], g + z, -p[1], 14); }, a = Math.atan2(U[1], U[0]); d.box(x, y, g, 1.1, 1.7, .55, stone, a); ball(0, -.3, .95, .5); ball(0, .05, 1.3, .46); ball(0, .3, 1.85, .4); ball(0, .62, 1.72, .22); for (let i = 0; i < 9; i++) { const t = i * .7 - 1.2; ball(Math.cos(t) * .42, .12, 1.85 + Math.sin(t) * .42, .16); } for (const e of [-.26, .26]) { ball(e, .5, .75, .17); ball(e * 1.05, .22, 2.18, .13); ball(e, .28, 1.62, .24); ball(e * 1.5, -.35, .75, .26); } d.solid([[-.6, .8], [.6, .8], [.6, 2.6], [-.6, 2.6]].map(([p, q]) => at_(u + p, q)), g + 2); }
  });
}
