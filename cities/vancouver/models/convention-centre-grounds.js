// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The ground around the convention centre: here the seawall on its two levels and the promenade over
// the harbour; the planted banks, the plaza and the street corners are in the files beside this one.
// Outlines: OpenStreetMap (via Overture, 2025). Heights: federal LiDAR 2016, read at each corner. Finishes: seen in photos.
// 3D made with: Claude Opus 5.6, GPT-6.3 Astra
import { Site } from '../../../src/world/site.js';
import { bar, brick, edge, kerb, lampglow, post, seat, slab, smooth, tube, wall, white } from './convention-centre-finishes.js';
import { bank, lot, R, ROWS } from './convention-centre-bank.js';
import { burrard, E, pavement, thurlow } from './convention-centre-corners.js';
import { apron, kerbs } from './convention-centre-harbour.js';
import { plaza, Q } from './convention-centre-plaza.js';
import { CORNER, MEETS, seats, shore } from './convention-centre-shore.js';

const N = null;                                       // this corner takes the height of the street it joins

// The seawall from west to east and round to Burrard Street: [water side], [land side]
const WALK = [
  [[143, 586.5, N], [143, 575.5, N]], [[157, 591, 3.42], [161, 577.5, 3.45]], [[168, 592, 3.66], [171.5, 580, 3.76]], [[176, 596, 4.06], [181, 584.5, 4.22]], [[184, 600.3, 4.55], [189, 588.7, 4.7]], [[197.5, 606.7, 5.3], [202.9, 597.3, 5.55]],
  [[212, 618.3, 6.22], [218.4, 608.8, 6.45]], [[220.7, 626, 6.77], [228.4, 617.1, 7.06]], [[228, 632.7, 7.2], [237, 624, 7.6]], [[235, 640.7, 7.65], [245, 631, 8.13]], [[244.2, 652.8, 8.2], [247.6, 630.3, 8.27]], [[256.5, 645.7, 8.48], [250.7, 629.4, 8.52]],
  [[265.6, 640, 8.7], [257, 626.5, 8.9]], [[274, 635.2, 9], [268, 621.5, 9.36]], [[289.3, 625, 9.28], [280, 616.5, 9.37]], [[306, 614.2, 9.27], [297, 610, 9.32]], [[315, 609, 9.26], [309.6, 603.6, 9.37]], [[320, 607.2, 9.27], [314, 601.4, 9.37]],
  [[328.5, 604, 9.26], [322, 595.4, 9.34]], [[351.5, 594.4, 9.25], [343.5, 583.3, 9.46]], [[378, 583.6, 9.3], [375, 570.4, 9.42]], [[410, 570.3, 9.3], [407, 557.5, 9.42]], [[431, 561.7, 9.3], [428, 549, 9.42]], [[463, 551.3, 9.25], [457, 537, 9.42]],
  [[486, 543.8, 9.1], [478, 528.3, 9.42]], [[508, 536.5, 8.8], [486, 525, 9.2]], [[501.5, 525, 8.82], [484, 522.4, 9.6]], [[495, 515.3, 9.03], [481.5, 519, 9.65]], [[489, 506.5, 9.35], [476, 511.9, 9.6]], [[478.5, 489.2, 9.45], [466, 498.7, 9.55]],
  [[466, 473, 10.3], [455, 484.3, 10.4]], [[455, 456.3, 11.3], [442, 467.2, 11.35]], [[444.3, 439.5, 12.3], [428, 448.8, 12.5]],
];
const OPEN = 19;                                      // from here on the walk is a deck on columns over the water
const CUTS = [0, .035, .50, .515, .84, 1], BANDS = [edge, brick, kerb, smooth, brick];

// the lower walk at the water, a ramp down from the seawall to the seaplane docks
const LOW = [[[155, 595.3, 3.42], [157, 591, 3.42]], [[164.5, 596.8, 3.4], [168, 592, 3.66]], [[174.3, 601, 3.5], [176, 596, 3.55]], [[182, 605.4, 3.5], [184, 600.3, 3.5]], [[194, 612.6, 3.5], [197.5, 606.7, 3.5]], [[210.5, 623.8, 3.5], [212, 618.3, 3.5]], [[218.2, 629, 3.5], [220.7, 626, 3.5]], [[224.5, 635.2, 3.5], [228, 632.7, 3.5]], [[231.5, 645, 3.5], [235, 640.7, 3.5]], [[243.9, 660, 3.5], [244.2, 652.8, 3.5]], [[258.5, 650.3, 3.5], [256.5, 645.7, 3.5]], [[267.6, 644.8, 3.5], [265.6, 640, 3.5]], [[275.5, 639.2, 3.5], [274, 635.2, 3.5]], [[291.3, 629.2, 3.5], [289.3, 625, 3.5]], [[308.7, 618.7, 3.5], [306, 614.2, 3.5]]];       // from here on the platform of the seaplane docks takes over

// the opening in the railing of the lower walk where the ramp to the west docks starts, see harbour-flight-centre.js
export const RAMP = [[233.35, 647.24, 3.5], [235.52, 649.86, 3.5]];

export const at = { x: 250, y: 570, radius: 220 };

export function build(s) {
  s.clear([[306, 614.2], [308.7, 618.7], [318, 612.9], [322.4, 606.3], [320, 607.2], [315, 609]], -2);                      // below the platform of the seaplane docks, so that the wall behind it reaches down
  // the harbour in front of the walk, up to the very line of its wall: a strip of old land left between the two would show in front of the concrete
  s.clear([[143, 586.5], MEETS.slice(0, 2), CORNER.slice(0, 2), ...LOW.map(([a]) => a.slice(0, 2)), [318, 612.9], [322.4, 606.3], [328.5, 604], [351.5, 594.4], [378, 583.6], [410, 570.3], [431, 561.7], [463, 551.3], [486, 543.8], [508, 536.5], [495, 515.3], [466, 473], [440.3, 430.5], [441, 412.5], [446, 402], [458, 415], [500, 480], [530, 545], [470, 575], [330, 632], [252, 664], [222, 652], [180, 622], [143, 600]], -2);
  const rows = WALK.map(([a, b]) => Site.across(a, b, CUTS));
  // pale bands cross the bricks every nine metres
  const cross = []; for (let i = 3; i < WALK.length - 1; i++) { const [[a, b], [c, d]] = [WALK[i], WALK[i + 1]], n = Math.max(1, Math.round(Math.hypot(c[0] - a[0], c[1] - a[1]) / 9)); for (let k = 0; k < n; k++) { const t = (k + .5) / n, m = (p, q) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]; cross.push({ line: [m(a, c), m(b, d)], width: .35, style: edge, on: brick }); } }
  s.inlay(cross, () => { s.run(rows.slice(0, OPEN + 1), BANDS); s.run(rows.slice(OPEN), BANDS, { under: 1.1 }); });
  apron(s, WALK.slice(24).map(([, p]) => p));
  s.run(LOW, slab); shore(s, slab);

  bank(s, WALK); seats(s);
  plaza(s); thurlow(s); pavement(s); burrard(s);
  s.ledges(wall, -2, lot);
  s.coping([[444.3, 439.5, 12.28], [440.3, 430.5, 12.78], [438.5, 425, 13.03], [438.5, 419, 13.26], [440, 412.5, 13.54], [441, 407, 13.7]], 0, .3, wall, { solid: false, sink: 16 });      // the quay below the corner at Burrard Street

  // --- on top: rails, low walls, benches and light posts --------------------------------------------------------------------
  const rail = { top: tube, post, bar }, rim = WALK.map(([a]) => a), low = LOW.map(([a]) => a);
  s.seaRail(rim.slice(3), rail).seaRail([MEETS, CORNER, ...low.slice(0, 9), RAMP[0]], rail, { h: 1 }).seaRail([RAMP[1], ...low.slice(9)], rail, { h: 1 });      // open where the ramp to the west docks starts
  s.coping(WALK.slice(2, 10).map(([, b]) => b), .5, .35, edge, { solid: false });
  const along = (i, t, u) => { const [a, b] = WALK[i], [c, d] = WALK[i + 1], m = (p, q) => p.map((v, k) => v + (q[k] - v) * t), P = m(a, c), Q = m(b, d); return { p: P.map((v, k) => v + (Q[k] - v) * u), a: Math.atan2(c[1] - a[1], c[0] - a[0]) }; };
  for (let i = 3; i < WALK.length - 1; i++) { const [a] = WALK[i], [c] = WALK[i + 1], L = Math.hypot(c[0] - a[0], c[1] - a[1]), n = Math.round(L / 13); for (let k = 0; k < n; k++) { const under = i >= 18 && i < 24; if (i === 24) continue;
    const b = along(i, (k + .5) / n, i < 18 ? .72 : .40), z = b.p[2]; if (i > 13 && !under) { s.box(b.p[0], b.p[1], z, 5.6, .85, .42, edge, b.a); s.box(b.p[0], b.p[1], z + .42, 5.2, .8, .07, seat, b.a); s.box(b.p[0], b.p[1], z + .49, 5.2, .1, .42, seat, b.a); const c1 = Math.cos(b.a) * 2.8, s1 = Math.sin(b.a) * 2.8; s.solid([[b.p[0] - c1, b.p[1] - s1], [b.p[0] + c1, b.p[1] + s1]], z + .9, false); }
    if (!under) { const l = along(i, (k + .08) / n, .46), c2 = Math.cos(l.a), s2 = Math.sin(l.a); s.box(l.p[0], l.p[1], l.p[2], .5, .45, .3, edge, l.a); for (const o of [-.14, .14]) s.box(l.p[0] + c2 * o, l.p[1] + s2 * o, l.p[2] + .3, .1, .22, 4.6, white, l.a); s.box(l.p[0], l.p[1], l.p[2] + 4.8, .38, .22, .1, white, l.a); s.box(l.p[0], l.p[1], l.p[2] + 2.6, .17, .1, 2.1, lampglow, l.a); s.lamp(l.p[0], l.p[1], l.p[2] + 3.7, 3.7, { reach: 15 }); } } }
  kerbs(s, along); nightLight(s, along);
}

// Besides the light posts. Seen in photos: small downlights over the walk on the harbour side. Guesses, so that no
// public path is black at night: the low lights beside the lower walk, the planted paths and the stairs.
function nightLight(s, along) {
  for (let i = 18; i < 24; i++) { const [a] = WALK[i], [c] = WALK[i + 1], n = Math.round(Math.hypot(c[0] - a[0], c[1] - a[1]) / 6); for (let k = 0; k < n; k++) for (const u of [.28, .8]) { const { p } = along(i, (k + .5) / n, u); s.lamp(p[0], p[1], p[2] + 8, 8, { reach: 12, power: .4, glow: false }); } }
  const low = (line, every, h, look) => { for (let i = 0; i < line.length - 1; i++) { const [a, b] = [line[i], line[i + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / every)); for (let k = 0; k < n; k++) { const t = (k + .5) / n, q = a.map((v, j) => v + (b[j] - v) * t); s.lamp(q[0], q[1], q[2] + h, h, look); } } }, soft = { reach: 7, power: .55, glow: false };
  low(LOW.map(([, b]) => [b[0], b[1], 3.5]), 6, 1.2, { ...soft, glow: true }); low(ROWS.map(([p, z]) => R(p, .7, z)), 7, .9, soft); low(ROWS.map(([p, , [v], [w, z]]) => R(p, (v + w) / 2, z)), 7, .9, soft);
  low([Q(-14, 81.3, 15.05), Q(-14, 98.2, 9.56)], 5, 1, soft); low([Q(46.7, 86.9, 14.23), Q(46.7, 98.4, 9.55)], 4, 1, soft); low([[166.2, 534.2, 11.1], [172.7, 527.6, 15.2]], 4, 1, soft); low([[186, 556.5, 11.8], [191.5, 551, 15.2]], 4, 1, soft); low([E(4, 5.5, 13.4), E(12, 5.5, 13.4)], 4, 1, soft);
  for (let v = 84; v < 99; v += 5) for (const u of [-6, 6, 18, 30]) s.lamp(...Q(u, v, 17), 1.2, { reach: 8, power: .5, glow: false });      // the viewing deck
  low([[277.5, 522.6, 18], [294, 543.5, 17.9], [305.8, 581.9, 18.1], [311.8, 597.2, 18.1]], 8, 1, soft);                                    // the terrace at the west doors
}
