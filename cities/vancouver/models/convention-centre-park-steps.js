// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The broad steps from the seawall up to the west side of the convention centre, the high wall beside them, the paved walk at
// their head and the terrace of lawn that juts out over the park. Heights, edges and the number of steps are measured in the
// federal LiDAR of 2016 (0.3 m along the steps, edges within about 15 cm). That the walk is paved with stones, and that a
// railing runs along the wall, is in OpenStreetMap. Guesses, for no free photo shows them: the colours, the bars of the
// railing, where the handrails and the lamps stand, the low walls on the west side, and the hedge between the walk and the terrace.
// 3D made with: Claude Opus 5.6
import { bar, black, edge, flight, handrail, lampglow, lawn, post, tube, wall } from './convention-centre-finishes.js';
import { FINISH } from '../../../src/world/site.js';

const N = null, WIDE = -11.7, stone = { c: '#77716a', r: .92, finish: FINISH.pavers };
// p metres up the steps along the wall, q metres from the wall towards the harbour
const P = (p, q, z) => [131.87 + .7638 * p + .6455 * q, 566.96 - .6455 * p + .7638 * q, z];

// Where each flight begins and ends, with its heights. Between them the landings rise by a few centimetres.
const FLIGHTS = [[-4.55, 3.6, -.65, 5.55], [2.9, 5.64, 6.8, 7.57], [11.8, 7.69, 15.7, 9.65], [19.25, 9.71, 21.35, 10.72]], RISE = .15, TREAD = .3;
const HEAD = [[21.35, 10.72], [24.2, 10.78], [27.5, 10.84], [32, 10.92], [37, 10.98], [42, 11.06]];      // the walk from the last step to where the paths meet

export const TIP = [157.05, 558.15];                                   // the corner of the terrace, the farthest out over the park
const BEND = P(24.2, 0);                                               // where the wall turns out to that corner
const RIM = [[...TIP, 9.57], [159.2, 556.35, 9.8], [162.7, 553.4, 10.3], [166.1, 550.6, 10.73], [167.6, 549.4, 10.95]];
export const FOOT = [[...TIP, 3.62], [162.3, 553.75, 3.58], [167.6, 549.4, 3.58]];      // the lawn below that wall
export const LAST = P(42, 0, 11.06);
const TERRACE = [[24.2, 9.6], [27.5, 9.72], [30, 9.95], [32, 10.16], [34, 10.3], [36, 10.5], [38, 10.65], [40, 11.02]].map(([p, z]) => P(p, 0, z));

export function parkSteps(s, walk) {
  const across = (p, z, y = z) => [P(p, 0, z), P(p, WIDE / 2, y === N ? z : (z + y) / 2), P(p, WIDE, y)], guard = [{ top: tube, post, bar }, { h: 1.05, bars: 5, lean: 0, every: 1.6 }];
  // pale bands along both edges and across the walk, laid into the paving
  const bands = [-.55, WIDE + .45].map((q) => ({ line: [P(-7.5, q), P(42, q)], width: .5, style: edge, on: stone })); for (const p of [-4.8, -.4, 2.65, 7.05, 11.55, 15.95, 19, 21.6, 27.5, 33.5, 39.5]) bands.push({ line: [P(p, -.8), P(p, WIDE + .7)], width: .4, style: edge, on: stone });
  s.inlay(bands, () => {
    s.run([[-7.5, N], [-4.55, 3.6]].map(([p, z]) => [0, -3, -6, -9, WIDE].map((q) => P(p, q, z))), stone);
    FLIGHTS.slice(0, 3).forEach(([, , p, z], i) => { const [q, y] = FLIGHTS[i + 1]; s.run(i === 1 ? [across(p, z), across(p + 1.2, z + .02, N), across(q - 1.2, y - .02, N), across(q, y)] : [across(p, z), across(q, y)], stone); });      // from the second landing a level lawn goes on to the west
    s.run(HEAD.map(([p, z], i) => across(p, z, i ? N : z)), stone);
    // the paths meet: the walk, the one from the street, the lower path of the bank and the stairs up to the plaza
    s.ground([LAST, P(42, WIDE / 2, 11.06), P(42, WIDE, N), [164, 530, N], [165.25, 533, 11.1], [167.15, 535.4, 11.12], [164.6, 538.4, 11.1]], stone);
  });
  for (const [p, z, q, y] of FLIGHTS) { flight(s, P(p, 0, z), P(p, WIDE, z), P(q, 0, y), P(q, WIDE, y), { rise: RISE, lights: 0 }); for (const o of [-.45, WIDE / 3, WIDE * 2 / 3, WIDE + .4]) handrail(s, [P(p - .3, o, z), P(q, o, y)]); }
  // slim lamps on the landings, beside the lawn
  for (const [p, z] of [[-5.6, 3.65], [1.4, 5.62], [9.6, 7.64], [17.4, 9.68], [26, 10.82], [36.5, 10.98]]) { const [x, y] = P(p, WIDE + .55); s.box(x, y, z, .22, .22, .06, black); s.rod([x, y, z], [x, y, z + 4.1], .055, black, 8); s.rod([x, y, z + 3.98], P(p, WIDE + 1.5, z + 4.12), .035, black, 6); const [u, v] = P(p, WIDE + 1.35); s.box(u, v, z + 4.02, .5, .2, .07, black, Math.atan2(.7638, .6455)); s.box(u, v, z + 4, .42, .15, .02, lampglow, Math.atan2(.7638, .6455)); s.lamp(u, v, z, 4, { reach: 12, power: .8 }); }

  // The wall: one straight line, its top a hand above the steps, down into the ground everywhere. Then around the terrace.
  const nose = FLIGHTS.flatMap(([p, z, q, y]) => [[p - TREAD, z], [q - TREAD, y]]), top = (o, l = nose) => l.map(([p, z]) => P(p, o, z));      // along the front edges of the steps
  const high = [P(-6, -.1, 3.6), ...top(-.1), P(24.2, -.1, 10.78)], out = [...TERRACE.slice(0, 1), ...RIM, [169.04, 550.07, 11.33]];
  s.coping(high, .12, .3, wall, { sink: 8 }).coping(out, .12, .3, wall, { sink: 8.5 });
  // the railing follows the steps and then the walk, not the wall: nobody is meant to be on the terrace
  const step = [...HEAD.slice(1, 5).map(([p, z]) => P(p, -.1, z)), LAST]; s.seaRail([...high.slice(1), ...step.slice(1)].map(([x, y, z]) => [x, y, z + .12]), ...guard);
  // low walls hold the planted slope on the west side, open where the lawn is level with the second landing
  for (const l of [[[-7.5, 3.65], [nose[0][0], 4], ...nose.slice(1, 4)], nose.slice(4)]) s.coping(top(WIDE - .15, l), .45, .3, wall, { sink: 1.6 });

  // the terrace of lawn, up to 1.2 m below the walk, with a hedge and two small trees below the step
  s.ground([...TERRACE, LAST, [167.04, 547.47, 11.27], [169.04, 550.07, 11.33], ...RIM.toReversed()], lawn);
  s.coping(step, .12, .3, wall, { sink: 1.6 });
  for (let p = 27.2; p < 31.8; p += .62) s.shrub(...P(p, .62, 9.7 + Math.max(0, p - 27.5) * .1), .52, 1.6, .3 + .2 * Math.sin(p * 7));
  s.tree(155.66, 548.95, 6, 1.7).tree(161.35, 543.8, 9.3, 2.3);

  // the park's lawn from the foot of the wall to the seawall
  const [a, b] = walk.map(([, l]) => [l[0], l[1], s.height(l)]), quay = (t) => a.map((v, k) => v + (b[k] - v) * t);
  s.run([[P(-7.5, 0, N), P(-7.5, 1.2, N), P(-7.5, 2.5, N)], [P(-4.55, 0, 3.6), [130, 572.4, 3.56], [131, 575, N]], [P(0, 0, 3.78), [133.3, 571.5, 3.62], [134.5, 575.3, N]], [P(6, 0, 3.94), [137.3, 569.8, 3.74], [138, 575.4, N]], [P(12, 0, 3.97), [142, 568, 3.8], a],
    [P(18, 0, 3.93), [147.4, 566.3, 3.8], quay(1 / 3)], [[BEND[0], BEND[1], 3.88], [152.6, 564.5, 3.7], quay(2 / 3)], [FOOT[0], [159, 568, 3.62], b]], lawn);
}
