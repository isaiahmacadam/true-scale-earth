// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The two street corners of the convention centre: the stepped entrance at Thurlow Street with its long low seats and the ramp
// beside the glass, the pavement below the roof along Canada Place, and the stepped entrance and open corner at Burrard Street.
// Levels, step edges, walls, the glass canopy and the light markers: federal LiDAR 2016, read at each corner. Outlines also from
// OpenStreetMap. Finishes and the shape of the markers: seen in photos of 2009 to 2025. Guesses: the lines in the paving and the light at night at
// Burrard Street and the exact number of rails.
// 3D made with: Claude Opus 5.6
import { bar, bollards, brick, clear, edge, flight, frost, handrail, marker, night, pale, post, pylon, signWall, slate, steel, tube, wall, white } from './convention-centre-finishes.js';
import { FINISH } from '../../../src/world/site.js';

const N = null, mid = (a, b, t) => a.map((v, k) => v === null ? null : v + (b[k] - v) * t);

export function thurlow(s) {
  // three steps up from the pavement and the plaza, a landing of dark slabs, three more, and the landing at the doors
  const a = [242.2, 483.4, 15.9], b = [248.2, 488.6, 15.9], c = [257, 480, 15.9], d = [252.3, 474, 15.9];
  flight(s, [240.9, 483.5, 15.42], [250.5, 472.1, 15.3], a, d); flight(s, [247.4, 489.5, 15.74], [240.9, 483.5, 15.42], b, a, { rise: .053, lights: 0 });
  s.ground([a, b, c, d], slate); const e = [248.95, 489.35, 16.42], f = [257.75, 480.75, 16.42]; flight(s, b, c, e, f, { rise: .17 });
  flight(s, [247.4, 489.5, 15.74], [252.3, 494.9, 15.93], e, [253.3, 494.2, 16.42], { rise: .17, lights: 0 }); s.ground([[247.4, 489.5, 15.74], b, e], pale);
  s.ground([e, f, [259.8, 483, 16.42], [264.3, 488.2, 16.42], [257.99, 494.55, 16.42], [253.3, 494.2, 16.42]], slate);
  // the ramp falls from there along the glass to the pavement
  s.run([[[259.8, 483, 16.42], [264.3, 488.2, 16.42]], [[264.5, 478.6, 16.4], [269, 483.5, 16.4]], [[270.6, 472.9, 16.13], [275, 477.5, 16.13]], [[276.2, 467.6, 15.88], [280.6, 471.9, 15.88]], [[281.8, 462.3, 15.58], [286.3, 466.2, 15.55]]], slate); s.ground([[281.8, 462.3, 15.58], [280.5, 460.5, N], [287, 462, N], [288.8, 463.73, 15.36], [286.3, 466.2, 15.55]], brick);
  // long low seats fan out between the pavement and the ramp
  s.steps([251.5, 473, 15.58], [280.5, 460.5, 15.58], [259.8, 483, 17.05], [281.8, 462.3, 16], pale, { rise: .245 }); s.coping([[251.5, 473, 15.6], [280.5, 460.5, 15.6]], 0, .3, edge, { solid: false, sink: .5 });
  signWall(s, [260.6, 483.65], [250.95, 472.45], 17, 1.8, .7, 1.1, 'VANCOUVER CONVERSATION CENTRE');
  const rail = { top: tube, post, bar }, ridge = [[259.8, 483, 17.05], [264.5, 478.6, 16.83], [270.6, 472.9, 16.54], [276.2, 467.6, 16.27], [281.8, 462.3, 16]]; s.seaRail(ridge, rail, { h: .95, bars: 3, lean: 0, every: 1.8 }); handrail(s, [.2, .36, .52, .68, .84, .98].map((t) => { const p = mid([255.7, 478, 16.33], [281.1, 461.4, 15.85], t); return [p[0], p[1], p[2] - .05]; }), .8);
  for (const t of [.12, .5]) { handrail(s, [mid([241.3, 483.2, 15.42], [250.3, 472.4, 15.3], t), mid(a, d, t)]); handrail(s, [mid(b, c, t), mid(e, f, t)]); } handrail(s, [[250.3, 473, 15.33], [251.2, 473.7, 15.9]]); handrail(s, [[256.5, 479.9, 15.9], [257.2, 480.7, 16.42]]); handrail(s, [[241.3, 484.5, 15.46], [242.9, 483.9, 15.9]]);
  bollards(s, [[236.3, 485.8], [239.6, 487.9]]); const g = (x, y) => s.terrain.ground(x, y) + .15; marker(s, [235.2, 481.4, g(235.2, 481.4)], 8.5, [.7, .7]); pylon(s, 230.6, 476.8, g(230.6, 476.8), .8, 3.1);
}

// the pavement below the overhanging roof, from the mapped sidewalk to the glass
export function pavement(s) {
  const line = [[[396.3, 409.5, N], [397.42, 413.55, 13.12]], [[380, 416, N], [381.64, 419.87, 13.62]], [[360, 425, N], [361.6, 428.9, 14.1]], [[340, 434, N], [341.6, 437.9, 14.5]], [[320, 441.6, N], [320, 446.1, 14.85]], [[298, 450, N], [296.88, 454.92, 15.12]], [[287, 462, N], [288.8, 463.73, 15.36]]], rows = [line[0]];
  for (let i = 1; i < line.length; i++) for (const t of [.25, .5, .75, 1]) rows.push(line[i].map((q, k) => mid(line[i - 1][k], q, t))); s.run(rows, slate);
}

// Burrard Street has its own grid: e metres along the building's face from the street corner, o metres out from the roof edge.
export const E = (e, o, z) => [400 + .548 * e + .836 * o, 408 + .836 * e - .548 * o, z];

// Small dark pavers with a broad band of larger ones across them (photos 2020 and older)
const stone = { c: '#4f4e53', r: .9, finish: FINISH.pavers }, broad = { c: '#645e5f', r: .9, finish: FINISH.slabs };

export function burrard(s) {
  const top = 14.05, low = [E(16.9, 2.7), E(27.6, 2.7), E(31.3, 4.2), E(17, 10.6)].map(([x, y]) => [x, y]), street = [[402, 405, N], [407.5, 402.2, N], [413, 399.5, N], [424.5, 396, N], [436, 396, N], [446, 402, 14.05]];
  const near = [[402.5, 407, 12.93], E(2, 8.2, 12.93), [413.5, 403, 12.87], [424.5, 400, 13.1], [435, 400, 13.42], [442.5, 404.5, 13.85]], pale = (line, width = .35) => ({ line, width, style: edge, on: stone }), dark = (line) => ({ line, width: .9, style: night, on: stone });
  s.inlay([{ line: [[413.3, 398.2], [418.5, 404.5], [426, 413.5], [427.3, 424], [429.5, 436.5], [433, 447]], width: 3.2, style: broad, on: stone }, pale([[400, 407.2], [410, 403.8], [424, 401.4], [436, 400.4], [446, 405]], .45), pale([[400, 406.2], [410, 402.8], [424, 400.4], [436, 399.4], [446, 404]], .45), pale([[405, 403], [416, 409.5], [428.4, 416.8], [440, 423.5]]), pale([[424, 436], [441, 429]]), dark([[424, 399], [442, 409]]), dark([[428, 397.5], [442, 405.4]])], () => {
    s.run([street, near], stone); s.ground([[396.3, 409.5, N], street[0], near[0], near[1], E(2, -4.6, 13.1), [397.42, 413.55, 13.12]], stone);
    s.run([near.slice(1), [E(13.2, 8.2, 13.1), [418, 411, 13.1], [424, 408, 13.2], [432.5, 406.5, 13.42], [441, 407, 13.74]]], stone).ground([near[5], [446, 402, 14.05], [441, 407, 13.74]], stone);
    s.run([[E(13.2, 8.2, 13.1), [418, 411, 13.1], [424, 408, 13.2], [432.5, 406.5, 13.42], [441, 407, 13.74]], [E(17, 10.6, 13.16), E(17.4, 12.4, 13.18), [426, 414, 13.28], [433, 413, 13.42], [440, 412.5, 13.58]]], stone);
    s.ground([E(13.2, 8.2, 13.1), E(17, 10.6, 13.16), E(16.4, 8, 13.15), E(13.8, 8, 13.12)], stone);
    s.run([[E(17.4, 12.4, 13.18), [426, 414, 13.28], [433, 413, 13.42], [440, 412.5, 13.58]], [E(20.2, 11.6, 13.2), [427, 418.5, 13.22], [433, 419, 13.28], [438.5, 419, 13.3]], [E(24.6, 9.6, 13.14), [427, 424.5, 13.1], [433, 425, 13.08], [438.5, 425, 13.07]], [E(29.3, 7.3, 13.08), [428, 429.5, 13], [434, 430, 12.95], [440.3, 430.5, 12.82]], [E(33.6, 5.2, 13.04), [429, 434.5, 12.9], [436, 435.5, 12.75], [442.2, 434.8, 12.6]], [E(38, 3.6, 13.04), [429, 440.5, 12.75], [436, 442, 12.55], [444.3, 439.5, 12.32]]], stone);
    s.ground([E(33.6, 5.2, 13.04), E(38, 3.6, 13.04), E(36.6, 3.6, 13.05)], stone).ground([E(38, 3.6, 13.04), [429, 440.5, 12.75], [436, 442, 12.55], [444.3, 439.5, 12.32], [428, 448.8, 12.5], E(37.2, -.15, 13.08), E(37.2, 2.3, 13.06), E(38, 2.3, 13.05)], stone).ground([E(37.2, 2.3, 13.06), E(35.2, 2.14, 13.08), E(36.6, 2.3, 13.06)], stone);
  });
  // seven steps wrap the corner up to the doors
  // a low block of concrete between the side of the stairs and the corner of the glass
  const c = [397.42, 413.55, 13.5], d = E(2, -4.6, 13.5); s.ground([d, E(5.2, -5.2, 14.1), c], wall, { under: 1 }); s.panel(E(2, -4.6, 12.9), [c[0], c[1], 12.9], c, d, wall).panel(d, E(5.2, -5.2, 14.1), E(5.2, -5.2, 12.9), E(2, -4.6, 12.9), wall);
  flight(s, E(2, 8.2, 12.93), E(2, -4.6, 13.1), E(5.2, 3.3, top), E(5.2, -5.2, top), { rise: .16 }); flight(s, E(2, 8.2, 12.93), E(13.2, 8.2, 13.1), E(5.2, 3.3, top), E(13.2, 3.3, top), { rise: .136 });
  s.ground([E(5.2, -5.2, top), E(5.2, 3.3, top), E(13.2, 3.3, top), E(13.8, 6.2, 13.93), E(16.4, 6.2, 13.93), E(17.2, 2.7, 14), E(17.6, 1.1, 14), E(27.6, 1.1, 13.98), E(33, 1.9, 13.97), E(35.2, 2.14, 13.97), E(35.2, 0, 13.97), [417.16, 438.2, top], [407.2, 423, top], [404.69, 424.64, top]], slate);
  flight(s, E(13.8, 8, 13.12), E(16.4, 8, 13.15), E(13.8, 6.2, 13.93), E(16.4, 6.2, 13.93), { lights: 0 }); flight(s, E(37.2, -.15, 13.08), E(37.2, 2.3, 13.06), E(35.2, 0, 13.97), E(35.2, 2.14, 13.97), { rise: .15, lights: 0 });
  // a ramp goes round the low glass roof beside them: down along the building, round its tip and back along the plaza
  s.ground([E(17.6, 1.1, 14), E(17.2, 2.7, 14), E(27.6, 2.7, 13.76), E(27.6, 1.1, 13.79)], slate).ground([E(27.6, 1.1, 13.79), E(27.6, 2.7, 13.76), E(31.3, 4.2, 13.65), E(33.6, 5.2, 13.6), E(36.6, 3.6, 13.52), E(36.6, 2.3, 13.52), E(33, 1.9, 13.62)], slate);
  s.run([[E(31.3, 4.2, 13.65), E(33.6, 5.2, 13.6)], [E(28.3, 5.54, 13.57), E(29.3, 7.3, 13.57)], [E(23.5, 7.69, 13.42), E(24.6, 9.6, 13.42)], [E(19.5, 9.48, 13.27), E(20.2, 11.6, 13.28)], [E(17, 10.6, 13.16), E(17.4, 12.4, 13.18)]], slate); flight(s, E(38, 2.3, 13.05), E(38, 3.6, 13.04), E(36.6, 2.3, 13.52), E(36.6, 3.6, 13.52), { rise: .16, lights: 0 });
  // the low glass roof itself: a concrete kerb with sloping panes between white bars
  const z = [14.55, 14.47, 14.43, 14.02], lift = low.map((p, i) => [...p, z[i]]); s.coping([...lift, lift[0]].map(([x, y, h]) => [x, y, h - .1]), 0, .28, wall, { sink: 1.6, solid: false }); s.solid(low, 14.3); s.face(lift, frost); for (let i = 0; i <= 8; i++) s.rod(mid(lift[0], mid(lift[1], lift[2], i / 8), i / 8), mid(lift[3], lift[2], i / 8), .035, white, 4);
  s.coping([E(18, 1.05, 14), E(28, 1.05, 13.98)], .12, .22, wall, { solid: false }).coping([E(28, 1.05, 14.02), E(33, 1.95, 14.07), E(38.8, 2.05, 14.07)], 0, .3, wall, { sink: 1.1 }).coping([E(36.5, 3.75, 13.52), E(33.6, 5.35, 13.6), E(29.3, 7.45, 13.57), E(24.6, 9.75, 13.42), E(20.2, 11.75, 13.28)], .1, .3, wall, { solid: false, sink: .6 });
  signWall(s, E(13.5, 2.9), E(13.5, 10.3), 14.55, 1.6, .55, .95, 'VANCOUVER CONVERSATION CENTRE'); canopy(s);
  // rails, bollards, the bent marker and the glass pylon
  for (const e of [.15, .5, .85]) handrail(s, [mid(E(2, 8, 12.95), E(13.2, 8, 13.1), e), mid(E(5.2, 3.2, top), E(13.2, 3.2, top), e)]); for (const o of [.35, .75]) handrail(s, [mid(E(2.1, 8.2, 12.93), E(2.1, -4.6, 13.1), o), mid(E(5.2, 3.3, top), E(5.2, -5.2, top), o)]);
  handrail(s, [E(13.9, 7.9, 13.12), E(13.9, 6.2, 13.93)]);
  s.seaRail([[444.3, 439.5, 12.32], [440.3, 430.5, 12.82], [438.5, 425, 13.07], [438.5, 419, 13.3], [440, 412.5, 13.58], [441, 407, 13.74]], { top: tube, post, bar });
  bollards(s, [[404, 405.4], [413, 401], [424.5, 397.4], [435.5, 397.4]]); bollards(s, [[423.6, 420], [424.2, 427], [425, 432]], 3.4); marker(s, [427.2, 403.8, 13.2], 15, [.7, .7]); pylon(s, 427.4, 415.9, 13.32, .9, 3.1);
  // the marker, the canopy and the pylon light the forecourt at night. How strong is a guess.
  for (const [x, y, z, h, reach, power] of [[427, 405, 13.2, 7, 17, .8], [414, 415, 13.6, 4, 9, .7], [428.5, 417.5, 13.3, 4, 10, .6], [433, 431, 13, 6, 14, .6], [437.2, 402.6, 13.5, 4, 9, .5]]) s.lamp(x, y, z + h, h, { reach, power, glow: false });
  s.rod([437.2, 403.6, 13.5], [437.2, 403.6, 17.4], .07, steel, 8); s.box(437.2, 403.6, 14.6, .06, .9, 1.5, frost, .3); s.solid([[437.1, 403.6], [437.3, 403.6]], 17, false);
}

// The tilted canopy of steel and glass over the steps, on arms that lean out from behind the low wall, with a glass screen below its low edge.
function canopy(s) {
  const c = [[411.5, 421.5, 17.1], [417.8, 417.5, 16.8], [417.4, 408.2, 19], [409, 414, 18.7]], at = (u, v, dz = 0) => { const p = mid(mid(c[0], c[1], u), mid(c[3], c[2], u), v); return [p[0], p[1], p[2] + dz]; };
  s.panel(c[0], c[1], c[2], c[3], clear, s.glass); for (let i = 0; i <= 5; i++) s.rod(at(i / 5, 0, -.09), at(i / 5, 1, -.09), .045, steel, 4); for (let i = 0; i <= 4; i++) s.rod(at(0, i / 4, -.2), at(1, i / 4, -.2), i === 4 ? .13 : .09, steel, 4);
  for (const u of [.12, .5, .88]) { const base = E(17.3, 3.2 + 6.8 * u, 14.3); s.rod(base, at(u, .3, -.42), .15, steel, 4).rod(at(u, .02, -.34), at(u, .85, -.34), .12, steel, 4); }
  const low = [E(16.6, 2.9, 14.3), E(16.6, 10.4, 13.3)]; s.panel(low[0], low[1], c[1], c[0], clear, s.glass); for (let i = 0; i <= 5; i++) s.rod(mid(low[0], low[1], i / 5), at(i / 5, 0), .05, white, 4); for (const k of [.33, .66]) s.rod(mid(low[0], c[0], k), mid(low[1], c[1], k), .04, white, 4); s.solid(low, 15.5, false);
}
