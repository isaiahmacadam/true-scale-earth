// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// A cruise ship at the east berth of Canada Place, 290 m long and 32 m wide, the size that calls here in season.
// Our own design with no cruise line's marks. It is a visitor: Settings can send it back to sea.
// 3D made with: GPT Astra 6.3
const white = { c: '#f0f1ef', r: .4 }, navy = { c: '#1b2f4a', r: .4 }, dark = { c: '#141b21', r: .12, m: .3, glow: .35 }, cabin = { c: '#20292f', r: .15, m: .2 }, lit = { c: '#4a4234', r: .12, m: .2, glow: .7 }, deck = { c: '#a58a66', r: .85 }, orange = { c: '#d8642a', r: .5 }, steel = { c: '#cfd4d6', r: .4, m: .3 }, pool = { c: '#3f9fc0', r: .1, glow: .3 }, green = { c: '#5f7f6a', r: .9 }, red = { c: '#7a2b26', r: .7 };

export const at = { x: 796, y: 430, radius: 200 };
export const optional = 'Cruise ship at Canada Place';

const chance = (a, b) => { const h = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return h - Math.floor(h); };
export function build(s) {
  const X = 796, Y = 429, A = .494, c = Math.cos(A), n = Math.sin(A), sea = .35, k = s.kit;               // bow points out into the harbour
  const P = (f, l, z) => [X + c * f - n * l, sea + z, -(Y + n * f + c * l)];                               // forward, to port, up from the water
  const loft = (rows, m, o) => k.loft(rows.map((r) => r.map((p) => P(...p))), m, o), box = (f, l, z, L, W, H, m) => k.box(L, H, W, m, ...P(f, l, z + H / 2), 0, A, 0), rod = (a, b, r, m, q = 8) => k.rod(P(...a), P(...b), r, m, q);
  // hull, stern to bow: [forward, half beam at the water, half beam at the deck, deck height]
  const H = [[-145, 9, 14.5, 13], [-141, 12.5, 15.8, 13], [-128, 15.6, 16.1, 13], [-60, 16.1, 16.1, 13], [40, 16.1, 16.1, 13], [80, 14.2, 16.0, 13.2], [105, 10.0, 14.6, 14], [125, 5.0, 11.2, 15.2], [138, 1.6, 6.6, 16.4], [147, .1, .5, 17.6]];
  const ring = (t0, t1) => H.map(([f, w, d, h]) => { const at_ = (t) => [f + (f > 100 ? t * 0 : 0), w + (d - w) * Math.min(1, t * 1.15), -1 + (h + 1) * t]; const a = at_(t0), b = at_(t1); return [[a[0], -a[1], a[2]], [b[0], -b[1], b[2]], [b[0], b[1], b[2]], [a[0], a[1], a[2]]]; });
  // Close the bow with the same corners and paint as each band of the hull.
  // The last band follows the crown of the deck all the way to the centre.
  for (const [t0, t1, m] of [[0, .16, red], [.16, .5, navy], [.5, .56, white], [.56, 1, white]]) {
    const rows = ring(t0, t1), [a, b, d, e] = rows.at(-1);
    for (const side of [0, 1]) loft(rows.map((r) => side ? [r[2], r[3]] : [r[0], r[1]]), m);
    loft([[a, [a[0], 0, a[2]], e], [b, [b[0], 0, b[2] + (t1 === 1 ? .05 : 0)], d]], m, { keep: true });
  }
  k.loft(H.map(([f, , d, h]) => [P(f, -d, h), P(f, 0, h + .05), P(f, d, h)]), deck); const q = ring(0, 1)[0]; loft([[q[0], q[3]], [q[1], q[2]]], navy);
  const side = (f, z) => { const i = Math.max(1, H.findIndex((r) => r[0] >= f)), a = H[i - 1], b = H[i], t = (f - a[0]) / (b[0] - a[0]), at = ([, w, d, h]) => w + (d - w) * Math.min(1, (z + 1) / (h + 1) * 1.15); return at(a) + (at(b) - at(a)) * t; };      // half the beam at a height
  for (const z of [5.4, 8.6]) for (let f = -132; f < 96; f += 3.4) for (const l of [1, -1]) { if (z > 6 || f % 2) box(f, l * side(f, z + .45), z, 1.1, .3, .9, chance(f, z * l) < .45 ? lit : cabin); }
  // decks of cabins: a dark recess, a white floor edge and a divider for every balcony
  const D = 2.85, decks = 9; for (let i = 0; i < decks; i++) {
    const z = 16.2 + i * D, a = -136 + i * 1.6 + (i > 6 ? 6 : 0), b = 92 - i * 2.6, L = b - a, m = (a + b) / 2, w = 15.2; box(m, 0, z, L, w * 2 - 2.6, D, cabin); box(m, 0, z + D - .32, L + 1.2, w * 2 + .5, .32, white); box(b + .2, 0, z, .9, w * 2 - 1.5, D, white); box(a - .2, 0, z, .9, w * 2 - 2, D, white); box(b + .7, 0, z + 1.0, .3, w * 2 - 4, 1.1, dark);
    for (const l of [1, -1]) { box(m, l * (w + .05), z + .02, L, .06, .95, { c: '#9fb3bb', r: .1, m: .1 }); for (let f = a + 1.4; f < b; f += 2.9) { box(f, l * (w - .715), z, .14, 1.47, D - .3, white); if (f + 2.9 < b && chance(f, i * l) < .42) box(f + 1.45, l * (w - 1.3), z + .1, 2.7, .12, D - .5, lit); } }      // some guests are in, some are not
  }
  box(-22, 0, 13, 236, 28.5, 3.2, dark); box(-22, 0, 16.0, 232, 31.6, .3, white);
  for (let i = 0; i < 9; i++) for (const l of [1, -1]) { const f = -104 + i * 19; k.loft([[-5.2, .3, .7], [-4.4, 1.6, 1.5], [0, 1.9, 1.7], [4.4, 1.6, 1.5], [5.2, .3, .7]].map(([x, w, h]) => [[x, 0, -h], [x, w, -.2], [x, w * .8, h], [x, -w * .8, h], [x, -w, -.2]].map(([u, v, y]) => P(f + u, l * 15.7 + v, 14.6 + y))), i % 2 ? white : orange, { caps: true }); }     // lifeboats
  // bridge with its wings, then the open decks
  const top = 16.2 + decks * D; box(71, 0, top - D * 2, 9, 35, 3, white); box(75.6, 0, top - D * 2 + 1.2, .3, 33, 1.3, dark); box(-28, 0, top, 176, 29, .3, deck); box(28, 0, top, 34, 25, 3.4, white); box(28, 0, top + .8, 34.2, 25.2, 1.8, dark); box(28, 0, top + 3.4, 36, 27, .3, white);
  box(-6, 0, top + .3, 15, 8, .25, pool); box(-6, 0, top + .28, 18, 11, .18, white); box(-88, 0, top, 34, 24, 3.2, white); box(-88, 0, top + .8, 34.2, 24.2, 1.7, dark); box(-88, 0, top + 3.2, 34, 24, .15, green); for (const l of [1, -1]) for (let i = 0; i < 22; i++) rod([-60 + i * 4, l * 14.4, top + .3], [-60 + i * 4, l * 14.4, top + 1.5], .05, steel, 4), i < 21 && rod([-60 + i * 4, l * 14.4, top + 1.5], [-56 + i * 4, l * 14.4, top + 1.5], .05, steel, 4);
  // raked funnel and masts
  // The stripe belongs to the funnel skin. A second sleeve over it changed
  // sides as the stack leaned away from the eye.
  const section = (f, w, l, z) => Array.from({ length: 19 }, (_, i) => {
    const g = i * Math.PI / 9;
    return [f + Math.cos(g) * l, Math.sin(g) * w, top + z];
  });
  const foot = section(-52, 6.2, 9, 0), low = section(-53.5, 5.84, 8.4, 3.6);
  const high = section(-54.33, 5.64, 8.07, 5.6), cap = section(-57, 4.8, 6.6, 12.5);
  loft([foot, low], navy); loft([low, high], white); loft([high, cap], navy);
  // Span the two halves of the oval rim. A rectangular lid poked through the sloping sides.
  loft([cap.slice(0, 9), cap.slice(9, 18).reverse()], dark, { keep: true });
  for (const l of [-1.6, 0, 1.6]) rod([-57, l, top + 12], [-59.5, l, top + 15], .55, dark); rod([36, 0, top + 3.5], [34, 0, top + 14], .5, white); box(35, 0, top + 9, 1, 8, .5, white); box(35, 0, top + 11.4, .6, 5, .4, steel); for (const l of [5, -5]) k.ball(2, white, ...P(20, l, top + 5.4), 14);
  // mooring lines to the pier
  for (const [f, g] of [[-140, -158], [-136, -120], [118, 102], [130, 146]]) rod([f, side(f, 11.5), 11.5], [g, 21, 4], .07, steel, 4);
}
