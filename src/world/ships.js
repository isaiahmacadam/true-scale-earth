// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Bulk carriers in metres: forward is +x, up is +y, and the origin floats at the waterline of a fully loaded ship. Lift one and
// its red underside comes out of the water, as on an empty ship. Our own plain designs, with no names or company marks.
// 3D made with: Claude Opus 5.6
import { Kit } from './kit.js';
import { skin, plate } from './boats.js';

const paint = { c: '#ffffff', r: .55, paint: 1 }, red = { c: '#84332a', r: .8 }, oxide = { c: '#6c3d33', r: .9, glow: .03 }, green = { c: '#43594b', r: .9, glow: .03 }, white = { c: '#dfdfd8', r: .5, glow: .01 }, cream = { c: '#cfc6ac', r: .6, glow: .006 }, glass = { c: '#141b20', r: .1, m: .3, glow: 0 }, lit = { c: '#6b5a44', r: .3, glow: 1.8 }, dark = { c: '#25292b', r: .7 }, steel = { c: '#8b908f', r: .6, m: .3 }, orange = { c: '#d5561f', r: .5 }, bronze = { c: '#9b7a3e', r: .4, m: .7 };

// length, beam, depth of the hull, draught loaded, number of holds, cranes on deck, storeys below the bridge, colour of the deck
export const SHIPS = { handy: { L: 180, B: 30, D: 14.8, T: 9.8, holds: 5, cranes: 4, floors: 5, deck: green }, supra: { L: 200, B: 32.3, D: 18.5, T: 12.8, holds: 5, cranes: 4, floors: 5, deck: oxide }, panamax: { L: 229, B: 32.3, D: 20.1, T: 14.3, holds: 7, cranes: 0, floors: 6, deck: oxide }, cape: { L: 292, B: 45, D: 24.7, T: 18, holds: 9, cranes: 0, floors: 7, deck: green } };
// stern to bow: [place along the length, lowest point as a share of the draught, half widths at the keel, the bilge, the loaded waterline and the deck, how far the deck leans out forward]
const LINES = [[-.5, .06, .05, .25, .4, .8, 0], [-.475, -.12, .05, .3, .58, .9, 0], [-.44, -.6, .04, .2, .78, .97, 0], [-.4, -1, .06, .38, .92, 1, 0], [-.33, -1, .45, .8, 1, 1, 0], [-.25, -1, .86, .98, 1, 1, 0], [.35, -1, .86, .98, 1, 1, 0], [.41, -1, .55, .82, .92, 1, 0], [.45, -1, .24, .5, .64, .93, .002], [.478, -1, .07, .22, .34, .72, .007], [.494, -.95, .01, .04, .07, .4, .013], [.498, -.9, .004, .01, .015, .1, .017], [.4985, -.88, 0, 0, 0, 0, .0182]];
const HOUSE = [-.42, -.345], LINE = .9, FORE = 2.7, FLOOR = 2.9;      // the deckhouse along the length; where the red paint ends; height of the raised bow and of a storey, m

// low: with fewer parts, for further off. 'solid': the same, but with the beams of the cranes as they are close by, for whoever sits on one
export function ship(kind, low) {
  const { L, B, D, T, holds, cranes, floors, deck } = SHIPS[kind], k = new Kit(), top = D - T, R = low ? LINES.filter((_, i) => ![1, 4, 8].includes(i)) : LINES, X = (t) => t * L, half = B / 2;
  const at = ([t, d, a, b, c, e, lean], j) => { const y0 = Math.min(.5, d * T), z = [a, b, c, e][j] * half; return j === 0 ? [X(t), y0, z] : j === 1 ? [X(t), y0 + (LINE - y0) * .22, z] : j === 2 ? [X(t), LINE, z] : [X(t + lean), top, z]; };
  for (const s of [1, -1]) { const row = (js) => R.map((q) => js.map((j) => { const p = at(q, j); return [p[0], p[1], p[2] * s]; })); skin(k, row([0, 1, 2]), [0, -.4, s], red); skin(k, row([2, 3]), [0, -.1, s], paint);
    const bow = R.filter((q) => q[0] >= .41); skin(k, bow.map((q) => { const p = at(q, 3); return [[p[0], top, p[2] * s], [p[0] + q[6] * L * .35, top + FORE, p[2] * s]]; }), [0, 0, s], paint); }
  const q = R[0], a = [1, 2, 3].map((j) => at(q, j)); for (const [i, m] of [[0, red], [1, paint]]) plate(k, [a[i], a[i + 1], [a[i + 1][0], a[i + 1][1], -a[i + 1][2]], [a[i][0], a[i][1], -a[i][2]]], [-1, 0, 0], m);
  skin(k, R.map((r) => { const p = at(r, 3); return [[p[0], top, -p[2]], [p[0], top + .25, 0], [p[0], top, p[2]]]; }), [0, 1, 0], deck); const bow = R.filter((r) => r[0] >= .41).map((r) => { const p = at(r, 3); return [p[0] + r[6] * L * .35, p[2]]; });
  skin(k, bow.map(([x, z]) => [[x, top + FORE, -z], [x, top + FORE + .1, 0], [x, top + FORE, z]]), [0, 1, 0], deck); plate(k, [[bow[0][0], top, -bow[0][1]], [bow[0][0], top + FORE, -bow[0][1]], [bow[0][0], top + FORE, bow[0][1]], [bow[0][0], top, bow[0][1]]], [-1, 0, 0], white);
  // the bulb below the bow, the rudder and the propeller: only an empty ship shows them
  k.loft([[.47, .02, .02], [.485, .09, .15], [.505, .085, .13], [.518, .04, .06], [.521, .006, .01]].map(([t, w, h]) => Array.from({ length: low ? 6 : 12 }, (_, i, n = low ? 6 : 12) => { const g = i / n * 6.2832; return [X(t), -T * .6 + Math.sin(g) * h * T * 1.6, Math.cos(g) * w * B]; })), red, { closed: true, caps: true }); k.box(L * .026, T * .78, .7, red, X(-.482), -T * .52, 0);
  if (!low) { for (let i = 0; i < 4; i++) k.box(.35, T * .52, 1.1, bronze, X(-.458), -T * .62, 0, i * Math.PI / 4, .35, 0); k.cyl(.7, .7, 3, 8, bronze, X(-.452), -T * .62, 0, 0, Math.PI / 2); }
  // holds: a coaming and a cover each, with the cranes standing between them
  const from = X(-.325), to = X(.4), step = (to - from) / holds, long = step * (cranes ? .66 : .74), wide = B * (cranes ? .56 : .5); for (let i = 0; i < holds; i++) { const x = from + step * (i + .5); k.box(long, 2, wide, deck, x, top + 1.1, 0).box(long + .7, .7, wide + .8, i % 2 && kind === 'supra' ? steel : deck, x, top + 2.45, 0); if (!low) for (let n = 1; n < 6; n++) k.box(.18, .22, wide + .3, dark, x - long / 2 + long * n / 6, top + 2.86, 0); }
  for (let i = 0; i < cranes; i++) { const x = from + step * (i + 1), y = top + 10.5, out = i === cranes - 1 ? -1 : 1, reach = step * .92; k.cyl(1.25, 1.45, 10.5, low ? 6 : 12, cream, x, top + 5.25, 0).box(3.8, 5.4, 4.2, cream, x, y + 2.7, 0); if (low === true) k.box(reach, .8, 2, cream, x + out * (reach / 2 + 1.9), y + 1.2, 0); else { for (const s of [1, -1]) k.rod([x + out * 1.9, y + 1, s * 1.5], [x + out * (reach + 1.9), y + 1.7, s * .5], .34, cream, 6); if (!low) for (const s of [1, -1]) k.rod([x, y + 5.3, s * .8], [x + out * (reach + 1.5), y + 1.9, s * .3], .05, dark, 3); for (let n = 1; n < 8; n++) k.box(.25, .25, 3 - n * .25, cream, x + out * (1.9 + reach * n / 8), y + 1 + .7 * n / 8, 0); k.box(.12, 1.5, 2.4, glass, x + out * 1.92, y + 3.6, 0).box(2.2, 2, 1.8, dark, x + out * (reach - 2), top + 4, 0); for (const s of [1, -1]) k.rod([x + out * (reach - 2), top + 4.9, s * .5], [x + out * (reach - 2), y + 1.6, s * .75], .06, dark, 3); } }
  // the deckhouse at the stern: storeys with windows, the bridge with its wings, the funnel, the lifeboat on its slide
  const h0 = X(HOUSE[0]), h1 = X(HOUSE[1]), hx = (h0 + h1) / 2, hl = h1 - h0, hw = B * .74, H = top + floors * FLOOR; k.box(hl + 5, FLOOR, hw + 3, white, hx - 1.5, top + FLOOR / 2, 0).box(hl, (floors - 1) * FLOOR, hw, white, hx, top + FLOOR + (floors - 1) * FLOOR / 2, 0).box(hl * .72, 3.1, B * .62, white, hx + hl * .1, H + 1.55 + .3, 0).box(hl * .5, .3, B + .6, white, hx + hl * .2, H + .15, 0).box(hl * .8, .3, B * .66, white, hx + hl * .1, H + 3.55, 0);
  k.box(.2, 1.25, B * .58, glass, hx + hl * .46 + .03, H + 2.2, 0); for (const s of [1, -1]) k.box(hl * .6, 1.2, .2, glass, hx + hl * .1, H + 2.2, s * (B * .31 + .02)).box(hl * .5, 1.15, .15, white, hx + hl * .2, H + .85, s * (B / 2 + .2)).box(.15, 1.15, B * .19, white, hx + hl * .45, H + .85, s * B * .405);
  if (low) for (let f = 1; f < floors; f++) k.box(.2, .8, hw * .86, glass, h1 + .03, top + (f + .56) * FLOOR, 0);
  else for (let f = 0; f < floors; f++) { const y = top + (f + .56) * FLOOR, w = f ? hw : hw + 3, e = f ? 0 : 1; for (let n = 0; n < 9; n++) k.box(.16, .85, .8, (f * 7 + n * 5) % 4 ? glass : lit, h1 + e + .03, y, (n - 4) * w * .1); for (let n = 0; n < 5; n++) for (const s of [1, -1]) k.box(.8, .85, .16, (f * 5 + n * 2 + s + 1) % 4 ? glass : lit, h0 + hl * (n + .7) / 5.4, y, s * (w / 2 + .03)); if (f) k.box(hl + 1.6, .12, hw + 1.6, white, hx, top + f * FLOOR + .1, 0); }
  const fx = X(-.452); k.box(L * .042, 8, B * .4, white, fx, top + 4, 0).box(L * .026, 9.5, B * .2, paint, fx, top + 12.7, 0).box(L * .027, 1.8, B * .206, dark, fx, top + 17.6, 0); k.box(9, 2.6, 2.8, orange, X(-.483), top + 6.6, B * .12, 0, 0, .45).box(1, 5, 1.6, steel, X(-.474), top + 2.5, B * .12);
  k.rod([hx + hl * .1, H + 3.6, 0], [hx + hl * .1, H + 12, 0], .35, white, low ? 4 : 8).box(.4, .4, 5, white, hx + hl * .1 + .5, H + 8.6, 0).rod([X(.455), top + FORE, 0], [X(.455), top + 15, 0], .45, cream, low ? 4 : 8);
  if (low) return k.build();
  k.box(.35, .5, 4.4, dark, hx + hl * .1 + .5, H + 9.4, 0).ball(1.1, white, hx - hl * .1, H + 4.7, B * .18, 10).ball(.8, white, hx - hl * .1, H + 4.4, -B * .2, 10); for (const s of [1, -1]) {
    // railings, winches, mooring bollards and the anchor in its pocket
    const line = LINES.filter((r) => r[0] <= .41).map((r) => at(r, 3)); for (const y of [.55, 1.1]) for (let i = 0; i < line.length - 1; i++) k.rod([line[i][0], top + y, s * (line[i][2] - .15)], [line[i + 1][0], top + y, s * (line[i + 1][2] - .15)], .04, white, 3); for (let x = X(-.3); x < X(.41); x += 4.5) { const i = line.findIndex((q) => q[0] > x), t = (x - line[i - 1][0]) / (line[i][0] - line[i - 1][0]), z = s * (line[i - 1][2] + (line[i][2] - line[i - 1][2]) * t - .15); k.rod([x, top - .05, z], [x, top + 1.1, z], .045, white, 3); }
    for (let i = 0; i < bow.length - 1; i++) k.rod([bow[i][0], top + FORE + 1.1, s * (bow[i][1] - .1)], [bow[i + 1][0], top + FORE + 1.1, s * (bow[i + 1][1] - .1)], .05, white, 3); for (const [x, z] of bow) k.rod([x, top + FORE - .1, s * (z - .1)], [x, top + FORE + 1.1, s * (z - .1)], .045, white, 3); k.cyl(.9, .9, 3, 10, dark, X(.44), top + FORE + 1, s * B * .16, Math.PI / 2).cyl(.35, .35, 1, 8, dark, X(.425), top + FORE + .5, s * B * .32).cyl(.35, .35, 1, 8, dark, X(-.47), top + .6, s * B * .3);
    if (s < 0) k.box(1.6, 2.6, .6, dark, X(.462), top - 1.6, s * B * .425);
  }
  k.rod([X(.468), top - 1.4, B * .4], [X(.468) + 42, -T - 12, B * .28], .16, dark, 5); k.box(14, .25, .9, steel, X(-.3), top * .55, half + .42, 0, 0, .5); return k.build();
}
// where its lights hang at night: the anchor lights at both ends, then the floodlights over the deck
export function lights(kind) {
  const { L, D, T, B, holds, cranes, floors } = SHIPS[kind], top = D - T, H = top + floors * FLOOR, from = -.325 * L, step = .725 * L / holds, l = [[.455 * L, top + 15.2, 0], [-.497 * L, top + 4, 0], [HOUSE[1] * L + .6, H + .8, B * .36], [HOUSE[1] * L + .6, H + .8, -B * .36]];
  for (let i = 1; i <= (cranes || Math.floor(holds / 2)); i++) l.push(cranes ? [from + step * i, top + 16.4, 0] : [from + step * i * 2, top + 5, (i % 2 ? 1 : -1) * B * .42]); return l;
}
// how high a ship stands above the loaded waterline, at a place along it and across it: for whatever could fly or sail into it
export function height(kind, u, v) {
  const { L, B, D, T, cranes, floors } = SHIPS[kind], t = u / L, top = D - T; if (t < -.5 || t > .515) return -1e9; const half = B / 2 * (t > .41 ? Math.max(.12, 1 - (t - .41) / .1) : t < -.45 ? .9 : 1); if (Math.abs(v) > half + .5) return -1e9;
  return t < HOUSE[1] + .01 ? top + (t < HOUSE[0] ? 18.5 : floors * FLOOR + (Math.abs(v) < 3 ? 12 : 4)) : t > .41 ? top + FORE + (Math.abs(v) < 2 && t > .445 && t < .465 ? 12.5 : 1.2) : cranes && Math.abs(v) < 3 ? top + 16 : top + 3;
}
