// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The street level of the ballroom at 868 Granville Street: tiled piers with black edges, shops behind rounded openings, flat canopies of steel and glass, the two
// curved canopies of the ends, the entrance with its ticket windows, and the neon sign over the doors.
// Measured: piers, openings, canopies and the entrance, on a straightened photo of 2010, the depth of the canopies in the laser scan of 2016. The lines of the neon follow photos of 2006 and 2009.
// Which shops stand empty and what the others sell comes from the City's list of 2026. Their names and the name in the neon are our own.
// Estimated: the depth of the doorways, the rooms behind the glass, what is on the empty shops' windows, the number of lamps.
// Source: open photos and the laser scan of 2016, see docs/OLD-BUILDINGS.md.
// 3D made with: Claude Opus 5.6
import { rnd } from '../../../../src/world/front.js';
import { fill, mould, rib, segment, wall } from '../../../../src/world/gothic.js';
import { room } from '../../../../src/world/lobby.js';
import { bent, channel, GLYPHS, tubes } from '../../../../src/world/neon.js';
import { letters, textWidth } from '../../../../src/world/oldfront.js';
import { sheetOn, wash } from '../../../../src/world/wash.js';
import { BASE, NO, black, brick, cream, ends, gold, hole, iron, level, main, make, plaster, pt, shade, shoulders, stroke, tile, white, wine } from './ballroom-parts.js';
import { BAND } from './ballroom-front.js';

const red = { c: '#6b3335', r: .55 }, panel = { c: '#dcd7ca', r: .75, glow: .03 }, soffit = { c: '#d8cbac', r: .85, glow: .02 }, bulb = { c: '#fff0cf', r: .35, glow: 1 }, paper = { c: '#a99a7e', r: .95 }, sill = { c: '#77736b', r: .6 }, dark = { c: '#15161a', r: .12, m: .2 }, wood = { c: '#3d2119', r: .45 }, clear = { c: '#a9bcbc' }, warm = { c: '#5a4a38', r: .12, glow: .55 }, blue = { c: '#1f4fb0', r: .5, glow: .5 }, carved = { c: '#a8804a', r: .7 }, notice = { c: '#d9d5c8', r: .75 };
// the openings: from, to, top, underside of the plaster, what is in them
const SHOPS = [[-14.85, -7.9, 5.65, 4.45, 'stripes'], [-7.4, -2.95, 5.35, 4.3, null], [-2.4, 2.05, 5.35, 4.25, 'bronze'], [2.5, 7, 5.3, 4.2, null], [7.5, 14.35, 4.98, 4.05, null]];
const all = [...SHOPS.map((o) => [main, ...o]), [ends, -22.45, -15.25, 6.08, 4.72, 'lucy']], ground = (s, x, d = .3) => s.height(pt(x, d)) - BASE, base0 = (s, a, b) => Math.max(ground(s, a), ground(s, b)) + .03;
const low = (x) => { const b = BAND.find((q) => x < q[1] + .01) || BAND[2]; return b[2] + .06; };

// tile round an opening, its black edge and the black inside of the frame
function frameOf(F, f, a, b, top, foot, head, x0, x1, deep = .38, r = .42) {
  const line = shoulders(a, b, top, foot, r, r * 1.4, F.far ? 2 : 6), up = line.slice(1, -1); wall(F, f, a, b, up, head, [], tile); F.rect(f, x0, foot, a, head[0][1] ?? head, 0, tile).rect(f, b, foot, x1, head.at?.(-1)[1] ?? head, 0, tile);
  if (F.far) return; for (let i = 1; i < line.length; i++) { const [p, q] = [line[i - 1], line[i]]; F.quad(f(...p, 0), f(...p, -deep), f(...q, -deep), f(...q, 0), black); } rib(F, f, shoulders(a - .085, b + .085, top + .085, foot, r + .06, r * 1.4 + .06), .17, 0, .025, black); F.block(f, a - .17, foot, a, foot + 1.0, 0, .03, black, NO).block(f, b, foot, b + .17, foot + 1.0, 0, .03, black, NO);
}
function shops(F, s) {
  all.forEach(([f, a, b, top, head, kind], i) => {
    const left = f === ends, x0 = left ? -22.82 : i === 4 ? 7.05 : a - .25, x1 = left ? -14.85 : i === 3 ? 7.05 : b + .25, foot = Math.min(ground(s, a), ground(s, b)) - .5, floor = base0(s, a, b), up = left ? 6.72 : null, m = (a + b) / 2, w = left ? 1.4 : Math.min(1.9, (b - a) * .29), door = left ? a + .55 : m - 1.15;
    const h = left ? [[x0, up], [x1, up]] : [[x0, low(m)], [x1, low(m)]]; frameOf(F, f, a, b, top, foot, h, x0, x1);
    const back = (x, z, d = 0) => f(x, z, d - .36), o = segment(m, w, head, head + .02, .66, 7); wall(F, back, a, b, head, top + .02, left ? [] : [[o, 0]], plaster); if (F.far) { F.rect(back, a, foot, b, head, 0, kind ? warm : paper); if (!left) fill(F, back, o, 0, dark); return; }
    F.block(back, a, head - .13, b, head, 0, .09, wine, NO); if (!left) { mould(F, back, o, [[.12, 0], [.12, .06], [0, .06], [0, -.12]], wine); fill(F, back, o, -.12, dark); }
    if (kind) { if (F.part !== 'fine') room(F, s, level(left ? 0 : -.1), a, b, floor + BASE, head - .13 + BASE, { kind: 'shop', deep: 3.4, id: 40 + i, d: -.42, bar: iron, doors: [door], rail: 2.35, foot: .05, land: (x, y) => s.height([x, y]) }); for (const [p, q] of [[a, door - .1], [door + 2.4, b]]) if (q - p > .2) F.block(f, p, foot, q, floor + .42, -.42, -.32, black, { back: false }); }
    else {      // closed: paper behind the glass, one notice
      F.rect(back, a, foot, b, floor + .4, .03, black).rect(back, a, floor + .4, b, floor + .43, .04, iron); for (let k = 0, n = Math.round((b - a) / .92); k < n; k++) { const p = a + k * (b - a) / n, q = a + (k + 1) * (b - a) / n; F.rect(back, p, floor + .4, q, head - .13, -.05, paper); F.fine(() => { F.bar(back, p - .025, floor + .4, p + .025, head - .13, -.05, .03, iron); F.rect(back, p + .05, floor + .5 + rnd(i, k) * .3, p + .056, head - .2, -.045, shade).rect(back, p + .04, floor + 1.2 + rnd(k, i, 3), q - .04, floor + 1.206 + rnd(k, i, 3), -.045, shade); }); }
      F.rect(back, door, floor, door + 2.3, floor + 2.3, .02, iron).rect(back, door + .12, floor + .3, door + 1.1, floor + 2.18, .025, dark).rect(back, door + 1.2, floor + .3, door + 2.18, floor + 2.18, .025, dark); F.fine(() => { const u = b - 1.3; F.rect(back, u - .36, floor + 1.25, u + .36, floor + 1.72, .035, notice); for (const [t, z, k] of [['FOR', 1.52, .14], ['LEASE', 1.31, .14]]) letters(F, back, t, u - textWidth(t, k) / 2, floor + z, k, .04, red, 1.4); for (const x of [door + 1.05, door + 1.25]) F.s.rod(back(x, floor + .9, .08), back(x, floor + 1.5, .08), .018, cream, 5); });
    } F.rect(f, a, floor - 1, b, floor, -.3, sill).quad(f(a, floor, -.3), f(b, floor, -.3), f(b, floor, -.45), f(a, floor, -.45), sill);
    if (kind === 'stripes') { F.fine(() => { F.shape(back, Array.from({ length: 22 }, (_, k) => [m + Math.cos(k / 11 * Math.PI) * .34, head + .26 + Math.sin(k / 11 * Math.PI) * .34]), .06, .16, blue); for (let k = 0; k < 4; k++) stroke(F, back, [m - .2 + k * .11, head + .1], [m - .1 + k * .11, head + .22 + k * .06], .06, .165, bulb); }); }
    if (kind === 'bronze') { const t = 'BRONZE AGE', k = .44; letters(F, back, t, m - textWidth(t, k) / 2, head + .42, k, .12, gold, 1.7); F.fine(() => letters(F, back, t, m - textWidth(t, k) / 2 + .02, head + .4, k, .1, carved, 2.3)); }
    if (kind === 'lucy') F.fine(() => { const u = -17.35, z = 5.32, e = (rx, rz, d, st, n = 24) => F.shape(back, Array.from({ length: n }, (_, k) => { const t = k / n * Math.PI * 2, q = 1 + .06 * Math.cos(t * 6); return [u + Math.cos(t) * rx * q, z + Math.sin(t) * rz * q]; }), 0, d, st); e(.62, .5, .05, carved); e(.42, .33, .08, wood); const t = "LUCY'S"; letters(F, back, t, u - textWidth(t, .2) / 2, z - .1, .2, .09, gold, 1.5); for (const q of [-1, 1]) for (let k = 0; k < 7; k++) { const t0 = k * .8, t1 = t0 + .8, r = (v) => .2 * (1 - v / 7); stroke(F, back, [u + q * (.72 + Math.cos(t0) * r(t0)), z - .42 + Math.sin(t0) * r(t0)], [u + q * (.72 + Math.cos(t1) * r(t1)), z - .42 + Math.sin(t1) * r(t1)], .07, .05, carved); } });
  });
  for (const [x, z] of [[-14.85, 6.75], [14.62, 6.15]]) { const a = x < 0 ? 0 : -.12, b = x < 0 ? -.12 : 0, z0 = ground(s, x) - .5; F.quad(ends(x, z0, a), ends(x, z0, b), ends(x, z, b), ends(x, z, a), tile); }      // the ends stand a little in front of the middle
  // the white band above the tile, going down in two steps, with a black line under it
  BAND.forEach(([a, b, z0, z1], i) => { F.block(main, a, z0, b, z1, 0, .1, white, NO).rect(main, a, z0 - .1, b, z0, .015, black); if (i < 2) { const n = BAND[i + 1]; F.block(main, b - .17, n[3] - .01, b, z0, 0, .1, white, { back: false, top: false }).block(main, b - .27, n[2] - .1, b - .17, z0, 0, .015, black, NO); } });
}

// the entrance at the right end: ticket windows, dark wooden doors with curved white lines, and a second door beside it
function entrance(F, s) {
  const f = ends, back = (x, z, d = 0) => f(x, z, d - .34), foot = ground(s, 22) - .5, z0 = base0(s, 15, 19), T = [[14.62, 6.13], [19.37, 6.13]]; frameOf(F, f, 14.98, 19.15, 5.56, foot, T, 14.62, 19.37, .36, .72); frameOf(F, f, 19.6, 21.98, 5.56, foot, [[19.37, 6.13], [22.8, 6.13]], 19.37, 22.8, .36, .8);
  F.rect(back, 14.98, 4.08, 19.15, 5.58, 0, plaster).rect(back, 19.6, 4.0, 21.98, 5.58, 0, plaster); if (F.far) { F.rect(back, 14.98, foot, 16.5, 4.08, 0, tile).rect(back, 16.5, foot, 19.15, 4.08, 0, wood).rect(back, 19.6, foot, 21.98, 4, 0, wood); return; }
  // a wall of tile with the board and two windows, a shelf below them
  F.rect(back, 14.98, z0 + .95, 16.55, 4.08, 0, tile).rect(back, 14.98, foot, 16.55, z0 + .95, .02, black).block(back, 14.98, z0 + .93, 16.55, z0 + 1.0, 0, .2, sill, NO); F.block(back, 15.03, 3.66, 16.45, 4.02, 0, .05, notice, NO);
  F.fine(() => { const t = 'BOX OFFICE', k = .17; letters(F, back, t, 15.74 - textWidth(t, k) / 2, 3.755, k, .055, iron, 1.5); for (const [a, b, c, d] of [[15.06, 3.69, 16.42, 3.7], [15.06, 3.98, 16.42, 3.99]]) F.rect(back, a, b, c, d, .055, iron);
    for (const x of [15.3, 16.16]) { F.block(back, x - .26, 2.42, x + .26, 3.58, 0, .03, iron, NO).rect(back, x - .22, 2.46, x + .22, 3.54, .032, warm); F.rect(back, x - .15, 3.08, x + .15, 3.46, .036, notice).rect(back, x - .12, 3.2, x + .12, 3.42, .04, x < 16 ? blue : { c: '#c07a2c', r: .6 }); F.shape(back, Array.from({ length: 12 }, (_, i) => [x + Math.cos(i / 6 * Math.PI) * .06, 2.82 + Math.sin(i / 6 * Math.PI) * .06]), .032, .04, shade); } });
  const D = -.75, q = (x, z, d = 0) => back(x, z, D + d), top = 3.98; F.rect(back, 16.55, top, 19.15, 4.09, .005, wine).quad(back(16.55, top, D), back(19.15, top, D), back(19.15, top, 0), back(16.55, top, 0), soffit).quad(back(16.55, foot, 0), back(16.55, foot, D), back(16.55, top, D), back(16.55, top, 0), tile).quad(back(18.75, foot, D), back(18.75, foot, 0), back(18.75, top, 0), back(18.75, top, D), black).rect(back, 18.75, foot, 19.15, top, 0, black);
  F.quad(back(16.55, z0, 0), back(18.75, z0, 0), back(18.75, z0, D), back(16.55, z0, D), sill).rect(back, 16.55, foot, 18.75, z0, 0, sill).rect(q, 16.55, z0, 18.75, top, 0, iron); doors(F, q, 17.65, z0, 1.02, top - .28);
  // the side door, No. 870
  const e = (x, z, d = 0) => back(x, z, d - .3), y0 = base0(s, 19.7, 21.9); F.quad(back(19.6, 4, -.3), back(21.98, 4, -.3), back(21.98, 4, 0), back(19.6, 4, 0), plaster).rect(e, 19.6, foot, 21.98, 4, 0, black).rect(e, 21.42, y0, 21.98, 4, .01, plaster).quad(back(19.6, y0, 0), back(21.98, y0, 0), back(21.98, y0, -.3), back(19.6, y0, -.3), sill).rect(back, 19.6, foot, 21.98, y0, 0, sill); F.quad(back(19.6, foot, 0), back(19.6, foot, -.3), back(19.6, 4, -.3), back(19.6, 4, 0), black).quad(back(21.98, foot, -.3), back(21.98, foot, 0), back(21.98, 4, 0), back(21.98, 4, -.3), black);
  F.block(e, 20.0, y0, 21.05, 3.62, 0, .05, wood, NO); F.fine(() => { letters(F, e, '870', 20.42, 3.1, .13, .056, gold, 1.4); F.rect(e, 20.42, 2.55, 20.6, 2.78, .056, notice); F.s.rod(e(20.16, y0 + .85, .12), e(20.16, y0 + 1.35, .12), .02, cream, 5); });
}
// two dark leaves; white lines swing out from the middle, discs stand along the foot
function doors(F, q, m, z0, w, z1) {
  for (const s of [-1, 1]) { const [a, b] = s > 0 ? [m + .01, m + w] : [m - w, m - .01]; F.rect(q, a, z0 + .02, b, z1, .05, wood); F.fine(() => { for (const k of [0, 1, 2]) { const l = Array.from({ length: 9 }, (_, i) => { const t = i / 8; return [m + s * (.1 + k * .09 + (w - .3) * (1 - Math.sqrt(1 - (1 - t) ** 2 * .98)) * .95), z1 - .08 - t * 1.25 + k * .02]; }); for (let i = 1; i < l.length; i++) if (Math.abs(l[i - 1][0] - m) < w - .02) stroke(F, q, l[i - 1], l[i], .014, .056, notice); } for (const [x, z, r] of [[.25, .16, .11], [.48, .16, .11], [.71, .16, .11], [.3, .72, .1]]) F.shape(q, Array.from({ length: 14 }, (_, i) => [m + s * x + Math.cos(i / 7 * Math.PI) * r, z0 + z + Math.sin(i / 7 * Math.PI) * r]), .05, .06, notice);
    F.s.rod(q(m + s * .1, z0 + .8, .12), q(m + s * .1, z0 + 1.55, .12), .022, iron, 6); for (const k of [.35, .55, .75]) stroke(F, q, [m + s * k, z0 + 1.1], [m + s * (k + .16), z0 + 1.35], .012, .056, hole); }); }
}

// A flat canopy: a frame of black steel that rises a little towards the street, glass on it, bars up to the wall
const CANOPIES = [[-14.95, -7.75, 5.62, 5.85], [-7.6, 7.1, 5.35, 5.6], [7.25, 14.85, 5.02, 5.24]], OUT = 2.45;
function canopies(F) {
  for (const [a, b, zw, zf] of CANOPIES) {
    const f = main, z = (d) => zw + (zf - zw) * d / OUT, n = Math.round((b - a) / 2.42); if (F.far) { F.quad(f(a, zf, OUT), f(b, zf, OUT), f(b, zw, 0), f(a, zw, 0), iron).quad(f(a, zw - .02, 0), f(b, zw - .02, 0), f(b, zf - .02, OUT), f(a, zf - .02, OUT), iron); F.rect(f, a, zf - .12, b, zf + .04, OUT, iron); continue; }
    F.block(f, a, zf - .13, b, zf + .03, OUT - .1, OUT, iron, { back: true }).block(f, a, zw - .08, b, zw + .1, 0, .1, iron, NO); if (F.part !== 'fine') F.s.panel(f(a, z(.05) + .04, .05), f(b, z(.05) + .04, .05), f(b, z(OUT - .05) + .04, OUT - .05), f(a, z(OUT - .05) + .04, OUT - .05), clear, F.s.glass);
    for (let i = 0; i <= n; i++) { const x = a + .04 + (b - a - .08) * i / n, t = .035; F.quad(f(x - t, zw - .16, 0), f(x + t, zw - .16, 0), f(x + t, zf - .1, OUT), f(x - t, zf - .1, OUT), iron); for (const e of [-1, 1]) { const p = [f(x + e * t, zw - .16, 0), f(x + e * t, zf - .1, OUT), f(x + e * t, zf + .03, OUT), f(x + e * t, zw + .03, 0)]; F.quad(...(e < 0 ? p : p.reverse()), iron); } F.quad(f(x - t, zf + .045, OUT), f(x + t, zf + .045, OUT), f(x + t, zw + .045, 0), f(x - t, zw + .045, 0), iron); }
    F.fine(() => { for (const d of [.62, 1.23, 1.84]) F.block(f, a, z(d) - .02, b, z(d) + .03, d - .02, d + .02, iron); for (let i = 0; i <= n; i++) { const x = Math.min(b - .15, Math.max(a + .15, a + (b - a) * i / n)), top = f(x, zw + 1.42, .03); F.s.rod(f(x, zf + .02, OUT - .15), top, .018, iron, 5); F.s.rod(f(x, zw + 1.42, 0), f(x, zw + 1.42, .07), .06, iron, 8); } });
  }
}

// A curved canopy over one end: white panels between red bars, a wave as its upper edge, a scalloped hem, lamps under its ceiling. z: where the red bar above the hem begins
const MARQUEES = [[-23, -15, 6.35], [15, 22.95, 5.78]], DEEP = 3.5, swell = (t) => .5 - .5 * Math.cos(2 * Math.PI * t), lampRows = (a, b) => Array.from({ length: 24 }, (_, i) => [a + .5 + (i % 8) * (b - a - 1) / 7, .55 + Math.floor(i / 8) * 1.2]);
function side(F, w, L, H, z, ribs) {
  const lift = (t) => .72 + H * swell(t) ** .8, n = F.far ? 8 : L > 5 ? 18 : 10, P = (t, o = 0) => [t * L, z + lift(t) + o]; for (let i = 0; i < n; i++) { const [a, b] = [i / n, (i + 1) / n]; F.quad(w(a * L, z + .2, 0), w(b * L, z + .2, 0), w(...P(b), 0), w(...P(a), 0), panel);
    F.quad(w(...P(a, -.09), .06), w(...P(b, -.09), .06), w(...P(b, .05), .06), w(...P(a, .05), .06), red).quad(w(...P(a, .05), .06), w(...P(b, .05), .06), w(...P(b, .05), -.14), w(...P(a, .05), -.14), red).quad(w(...P(b, .05), -.14), w(...P(a, .05), -.14), w(a * L, z + .15, -.14), w(b * L, z + .15, -.14), shade); if (!F.far) F.quad(w(...P(a, -.09), 0), w(...P(b, -.09), 0), w(...P(b, -.09), .06), w(...P(a, -.09), .06), red); }
  F.block(w, 0, z, L, z + .22, -.05, .07, red, { back: false }); if (F.far) return; F.block(w, 0, z + .48, L, z + .55, 0, .04, red, NO); F.rect(w, 0, z - .02, L, z, .04, red);
  F.fine(() => {
    for (const t of [0, 1]) F.block(w, t ? L - .1 : 0, z + .2, t ? L : .1, z + .72, 0, .05, red, NO); for (const t of ribs) { F.block(w, t * L - .035, z + .5, t * L + .035, z + lift(t) - .05, 0, .04, red, NO); const e = t < .5 ? -1 : 1; for (const a of [18, 40, 63]) { const c = Math.cos(a * Math.PI / 180), k = Math.sin(a * Math.PI / 180); let r = .1; while (r < .75 && t * L + e * c * r > .1 && t * L + e * c * r < L - .1 && k * r + .55 < lift((t * L + e * c * r) / L) - .1) r += .03; if (r > .2) stroke(F, w, [t * L + e * .03, z + .54], [t * L + e * c * r, z + .54 + k * r], .035, .03, red); } }
    for (const t of L > 5 ? [.12, .36, .64, .88] : [.5]) F.block(w, t * L - .03, z + .2, t * L + .03, z + .5, 0, .04, red, NO);
    // the hem: small tongues
    const m = Math.round(L / .17), u = L / m; for (let i = 0; i < m; i++) { const x = i * u; for (const d of [.055, -.01]) { const c = [[x, z], [x, z - .1], [x + u * .25, z - .16], [x + u * .75, z - .16], [x + u, z - .1], [x + u, z]].map(([p, q]) => w(p, q, d)); const k = d > 0 ? c.reverse() : c; if (d > 0) c.reverse(); F.quad(...(d > 0 ? [c[1], c[4], c[5], c[0]] : [c[0], c[5], c[4], c[1]]), panel).quad(...(d > 0 ? [c[2], c[3], c[4], c[1]] : [c[1], c[4], c[3], c[2]]), panel); } }
  });
}
function marquees(F) {
  for (const [a, b, z] of MARQUEES) {
    const f = ends, cut = (g, l) => Object.assign(g, { l }); side(F, (u, h, d = 0) => f(a + u, h, DEEP + d), b - a, .78, z, [.24, .76]); side(F, cut((u, h, d = 0) => f(a - d, h, u), DEEP), DEEP, .42, z, [.6]); side(F, cut((u, h, d = 0) => f(b + d, h, DEEP - u), DEEP), DEEP, .42, z, [.4]);
    F.quad(f(a, z + .1, 0), f(b, z + .1, 0), f(b, z + .1, DEEP), f(a, z + .1, DEEP), soffit).quad(f(a + .1, z + .42, DEEP - .1), f(b - .1, z + .42, DEEP - .1), f(b - .1, z + .5, 0), f(a + .1, z + .5, 0), iron); if (F.far) continue;
    F.fine(() => { for (const x of [.25, .5, .75]) F.block(f, a + (b - a) * x - .05, z + .02, a + (b - a) * x + .05, z + .1, .05, DEEP - .1, panel, { back: false }); if (F.mute) return; for (const [x, d] of lampRows(a, b)) { const [p, q, r] = f(x, z + .06, d); F.s.kit.ball(.055, bulb, p, r, -q, 6); }
      for (const x of [a + .02, b - .02]) { const o = (h) => f(x, z + .75 + h, DEEP - .02); F.s.rod(o(0), o(.14), .1, red, 8); F.s.rod(o(.14), o(.2), .15, red, 8); F.s.rod(o(.2), o(.42), .1, red, 8); F.s.rod(o(.42), o(.56), .045, red, 6); const e = x < (a + b) / 2 ? 1 : -1, t = f(x + e * .75, 9.75, .2); F.s.rod(f(x + e * .1, z + .78, DEEP - .15), t, .022, iron, 5); F.s.rod(f(x + e * .75, 9.75, .1), f(x + e * .75, 9.75, .3), .12, iron, 10); } });
  }
}

// ---- the neon over the doors. Handwriting in units of a small letter: [how far to the next letter, lines]
const HAND = {
  T: [1.35, [[[.02, 1.75], [.3, 2.2], [.9, 2.25], [1.5, 2.35]], [[.85, 2.25], [.7, 1.2], [.52, .3], [.28, .02], [.05, .2]]]], F: [1.3, [[[0, 1.7], [.3, 2.2], [.9, 2.25], [1.6, 2.4]], [[.85, 2.25], [.65, 1.1], [.45, .1], [.2, -.35], [-.1, -.1]], [[.25, 1.15], [1.1, 1.3]]]],
  h: [.98, [[[-.2, .18], [.12, .8], [.42, 1.75], [.42, 2.3], [.24, 2.35], [.13, 1.8], [.08, .9], [.06, .02]], [[.07, .3], [.3, .88], [.52, .98], [.6, .7], [.58, .25], [.7, .04], [.92, .2]]]], e: [.8, [[[-.1, .22], [.2, .4], [.48, .72], [.38, .98], [.16, .85], [.08, .45], [.2, .08], [.45, .04], [.85, .42]]]],
  a: [.98, [[[.72, .82], [.45, 1], [.14, .75], [.08, .3], [.3, .02], [.56, .25], [.74, .92], [.7, .35], [.78, .05], [1, .22]]]], b: [.92, [[[-.1, .22], [.2, .95], [.44, 1.8], [.38, 2.32], [.2, 2.2], [.12, 1.4], [.1, .4], [.3, .02], [.58, .2], [.64, .62], [.44, .9], [.62, .78], [.92, .86]]]],
  u: [1.06, [[[-.08, .2], [.08, .95], [.06, .4], [.16, .05], [.38, .06], [.58, .45], [.66, .95], [.62, .4], [.7, .06], [.96, .22]]]], l: [.6, [[[-.12, .2], [.2, .8], [.44, 1.75], [.42, 2.3], [.25, 2.35], [.15, 1.7], [.13, .5], [.22, .08], [.5, .22]]]],
  o: [.92, [[[.5, .95], [.22, .88], [.08, .45], [.26, .04], [.56, .14], [.66, .6], [.48, .94], [.64, .78], [.92, .84]]]], s: [.75, [[[-.12, .22], [.2, .7], [.4, 1.05], [.46, .6], [.5, .22], [.3, .02], [.08, .16]]]],
  B: [1.3, [[[.4, 2.1], [.34, 1], [.22, 0]], [[0, 1.7], [.4, 2.3], [.95, 2.2], [1, 1.6], [.42, 1.18], [.95, 1], [1.05, .35], [.6, 0], [.1, .1]]]], r: [.68, [[[-.1, .22], [.14, .9], [.24, 1.05], [.36, .92], [.42, .5], [.5, .08], [.7, .22]]]], m: [1.35, [[[-.08, .25], [.1, .95], [.12, .03]], [[.12, .5], [.34, .95], [.52, .85], [.54, .05]], [[.54, .5], [.78, .95], [.96, .85], [.98, .2], [1.1, .03], [1.35, .22]]]],
};
function hand(t, x, z, h, rise = .1, lean = .14) { const out = []; for (const c of t) { const [w, l] = HAND[c]; for (const p of l) out.push(bent(p.map(([a, b]) => [x + (a + b * lean) * h, z + b * h + (a * h + x - 16) * rise]), 2)); x += w * h; } return out; }
// the middle of every stroke of the block letters, on a square of 1
const bow = (y, r, a, b, n = 7) => Array.from({ length: n + 1 }, (_, i) => { const t = (a + (b - a) * i / n) * Math.PI; return [.5 + Math.cos(t) * .34, y + Math.sin(t) * r]; });
const LINE = { C: [[[.84, .68], ...bow(.72, .18, 0, 1), ...bow(.28, .18, 1, 2), [.84, .32]]], O: [[...bow(.72, .18, 0, 1), ...bow(.28, .18, 1, 2), [.84, .72]]], M: [[[.12, .06], [.12, .92], [.5, .24], [.88, .92], [.88, .06]]], T: [[[.08, .92], [.92, .92]], [[.5, .92], [.5, .06]]], I: [[[.5, .06], [.5, .94]]], N: [[[.13, .06], [.13, .92], [.87, .08], [.87, .94]]] };
const WORD = 'COMMOTION', W0 = 15.98, PITCH = .238, LW = .195, LZ = 4.5, LH = .4, board = (x, z, d = 0) => ends(x, z, d - .34);
const seat = (i) => { let x = W0; for (let k = 0; k < i; k++) x += WORD[k] === 'I' ? PITCH * .6 : PITCH; return x; };
function sign(F) {
  if (F.far) return F.rect(board, W0, LZ, 18.03, LZ + LH, .02, { c: '#b3201d', r: .5, glow: .3 }); const paint = { c: '#b3201d', r: .5, glow: .22 }; [...WORD].forEach((c, i) => channel(F, board, GLYPHS.plain[c], c === 'I' ? seat(i) - .04 : seat(i), LZ, LW, LH, 0, .07, paint));
  F.block(board, 16.05, 4.17, 17.95, 4.28, 0, .03, paint, NO).block(board, 16.2, 5.02, 17.8, 5.09, 0, .02, paint, NO); F.fine(() => { for (const [x, z] of [[16.75, 5.42], [17.05, 5.46], [17.35, 5.42]]) F.shape(board, Array.from({ length: 10 }, (_, i) => { const a = (i / 5 + .5) * Math.PI, r = i % 2 ? .025 : .06; return [x + .25 + Math.cos(a) * r, z - .02 + Math.sin(a) * r]; }), 0, .015, paint); });
}

export function base(s) {
  const runs = [], put = (p, d, look, closed) => runs.push({ p: p.map(([x, z]) => board(x, z, d)), closed, ...look }), snow = { c: '#dbe8ff', r: .009, glow: .045, power: .42 }, sun = { c: '#ffd83a', r: .009, glow: .05, power: .6 };
  [...WORD].forEach((c, i) => { for (const l of LINE[c]) put(l.map(([x, z]) => [(c === 'I' ? seat(i) - .04 : seat(i)) + x * LW, LZ + z * LH]), .1, sun); }); for (const l of [...hand('The', 16.08, 5.21, .115), ...hand('Fabulous', 16.45, 4.98, .14), ...hand('Ballroom', 16.5, 4.13, .14)]) put(l, .085, snow); tubes(s, runs, { reach: 260 });
  const lamps = [16.2, 16.7, 17.3, 17.8].map((x) => ({ at: board(x, 4.7, .5), c: '#ff2818', power: .04 })); for (const x of [16.8, 17.2]) lamps.push({ at: board(x, 5.15, .4), c: '#cfe0ff', power: .008 }); wash(s, [[sheetOn(board, 15.02, 4.1, 19.1, 5.45, .012), 18, 8, lamps]], { veil: .8 });
  for (const [a, b, z] of MARQUEES) { s.sparks(lampRows(a, b).filter((_, i) => i % 2).map(([x, d]) => ends(x, z + .02, d)), { c: '#ffdca0', size: .4, power: .4 }); for (const x of [a + 2, b - 2]) { const p = ends(x, z, 1.9); s.lamp(p[0], p[1], p[2] - .5, z - .5 - ground(s, x, 1.9), { reach: 6, power: a > 0 ? .2 : .14, glow: false }); } }
  for (const x of [-11.3, -.2, 4.6, 10.8]) { const p = main(x, 5.2, 1.3); s.lamp(p[0], p[1], p[2], 3.4, { reach: 6, power: .14, glow: false }); }
}
function draw(F, s) { shops(F, s); entrance(F, s); canopies(F); marquees(F); sign(F); }
export const parts = [make([...pt(0, 0), 31], 24, draw)];
