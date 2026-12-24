// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Vancouver Harbour Flight Centre: the floating docks, their terminals, the ramps down to them, and the footbridge with the lift.
// Outlines of the docks: OpenStreetMap (via Overture, 2025), checked against the federal laser scan of 2016. That scan also gave
// the platform, ramps, bridge, lift tower and huts their places and heights, and shows every plane where it stands here. Looks
// follow photos. Guessed: windows and doors of the huts, the stairs' inner layout, small things on the docks.
// 3D made with: Claude Opus 5.6
import * as THREE from 'three';
import { FINISH } from '../../../src/world/site.js';
import { floatplane, LIVERY, OWN } from '../../../src/world/craft.js';
import { RAMP } from './convention-centre-grounds.js';

// [east, north, nose 1 = north or -1 = south, wingspan]. The one at 189 lies in a slip that is only open to the south.
const PLANES = [[200.2, 742.5, -1, 17.7], [196.5, 723, -1, 17.7], [192.5, 701.5, -1, 17.7], [188, 680.3, -1, 17.7], [182.5, 657.3, -1, 17.7], [189, 643, 1, 17.7], [219, 734, 1, 17.7], [215.5, 716, 1, 17.7], [211.5, 697, 1, 17.7], [266.5, 715, -1, 14.6], [263.5, 698.5, -1, 14.6], [260.5, 680.8, -1, 14.6], [279, 674.8, 1, 14.6], [332, 687.5, -1, 15.2], [327.5, 663.5, -1, 17.7]];
const DOCK = 1.374;                                     // the docks run this way, in radians from east
const TOP = .97, WALK = 3.5, PLAZA = 18;               // heights: the docks (0.5 m above the water in the scan), the lower walk, the terrace

// The seaplane that visitors can fly: our own addition at the open end of the east dock, facing the harbour. People board
// it from the dock beside it.
const BERTH = { x: 336.9, y: 712, a: DOCK, gate: [341.1, 710.5], name: 'Seaplane dock' };

// all docks are joined: west, a link, middle, a wide walk along the shore, east
const DOCKS = [[180.9, 635.8], [203.9, 747.4], [219.2, 744.1], [207, 684.9], [257.7, 674.7], [261, 673.1], [273, 736.1], [287.8, 733.3], [275.2, 661.1], [298.6, 648.6], [309.7, 642.8], [314.8, 642.4], [318.4, 648.2], [327.5, 648], [341.2, 723.5], [356.3, 720.9], [341.3, 636.8], [339, 619], [334.8, 619.9], [336.4, 632], [327.6, 633.3], [311.5, 636.4], [305, 637], [295.6, 637.6], [291.5, 643.7], [284.5, 648.4], [259.5, 664.4], [260.7, 671], [257, 671.7], [256.7, 670], [206.4, 680.1], [204.5, 671.4], [209.6, 670.3], [224.2, 667.6], [222.3, 660], [219.8, 658], [213, 659.3], [211.1, 650.1], [207.6, 641], [199.8, 640.2], [199.6, 632.3], [191.9, 633.4], [195, 648.1], [188.1, 649.8], [185.2, 634.9]];
const POOLS = [[[191.6, 665.5], [189.4, 654.9], [195.6, 653.6], [197.8, 664.3]], [[195.1, 683.2], [192.4, 669.7], [198.7, 668.5], [201.4, 682]], [[198.5, 698.9], [196.3, 687.9], [202.6, 686.6], [204.9, 697.6]], [[199.2, 703], [205.6, 701.7], [208, 713.3], [201.5, 714.6]], [[202.5, 718.6], [208.9, 717.3], [211.5, 730.6], [205.2, 731.8]], [[205.9, 736.1], [212.7, 734.7], [214.1, 741.4], [207.3, 742.8]],
  [[264, 666.3], [271.8, 664.9], [274.9, 681.4], [266.3, 683]], [[266.8, 686.3], [275.5, 684.7], [277.9, 697.9], [269.2, 699.5]], [[269.8, 703], [278.4, 701.3], [280.9, 714.4], [272.2, 716.1]], [[273, 719.1], [281.5, 717.6], [283.9, 730.8], [275.3, 732.3]],
  [[329.3, 639.6], [338.2, 638.1], [340.9, 653.5], [332, 655]], [[332.7, 658.4], [341.5, 656.9], [343.8, 669.8], [335, 671.3]], [[335.7, 674.7], [344.4, 673.2], [346.6, 686], [338, 687.5]], [[338.5, 690.9], [347.2, 689.3], [349.6, 702.2], [340.9, 703.8]], [[341.4, 707.1], [350.1, 705.7], [352.4, 718.4], [343.8, 719.9]]];

// the platform on columns beside the lower walk, from the wall of the upper walk outward
const PLATFORM = [[306, 614.2], [308.7, 618.7], [310.3, 620.3], [312.9, 624.9], [316.4, 629.2], [325.4, 626.9], [327.5, 631.8], [332.1, 629.8], [330.05, 625.1], [333.85, 623], [331.9, 618.6], [327.3, 620.6], [323.4, 609.9], [321, 606.9], [315, 609]];
// the footbridge from the terrace to the lift: its end, the way it runs and the way to its right
const END = [327.7, 625.9], U = [.4, .9165], R = [.9165, -.4], on = (s, p, z) => [END[0] + U[0] * s + R[0] * p, END[1] + U[1] * s + R[1] * p, z];

const planks = { c: '#a59d8f', r: .92, finish: FINISH.concrete }, slab = { c: '#7c7a77', r: .85, finish: FINISH.slabs }, fender = { c: '#3a352f', r: .95 }, float = { c: '#1f2122', r: .9 }, concrete = { c: '#a19e96', r: .9, finish: FINISH.concrete }, steel = { c: '#a9b0b3', r: .4, m: .7 }, white = { c: '#e4e6e3', r: .55 }, cladding = { c: '#dcdfdc', r: .6, finish: FINISH.ribs }, trim = { c: '#3f4a50', r: .5, m: .3 }, roof = { c: '#7f888c', r: .6, m: .3, finish: FINISH.ribs }, wood = { c: '#8a6a4a', r: .8, finish: FINISH.slats };
const pane = { c: '#18242b', r: .06, m: .3, glow: .35 }, clear = { c: '#cfe3e2', r: .05 }, tube = { c: '#a3a7a8', r: .3, m: .75 }, post = { c: '#2b2f32', r: .5, m: .4 }, bar = { c: '#7d8386', r: .4, m: .6 }, grate = { c: '#6f7577', r: .7, m: .4 }, lamp = { c: '#fff1d6', r: .4, glow: 1.1 };

export const at = { x: 262, y: 685, radius: 90 };

// a flat surface to walk on with water or air below it, with its edge and any holes in it
function deck(s, line, holes, z, thick, top, edge) {
  const V = (l) => l.map(([x, y]) => new THREE.Vector2(x, y)), all = [line, ...holes].flat(); for (const t of THREE.ShapeUtils.triangulateShape(V(line), holes.map(V))) s.tri(...t.map((i) => [...all[i], z]), top, thick);
  const turn = (l) => l.reduce((n, [x, y], i) => { const q = l[(i + 1) % l.length]; return n + x * q[1] - q[0] * y; }, 0) > 0; [line, ...holes].forEach((l, k) => { const p = turn(l) === !k ? l : [...l].reverse(); p.forEach((a, i) => { const b = p[(i + 1) % p.length]; s.panel([...a, z - thick], [...b, z - thick], [...b, z], [...a, z], edge); s.walls.push(...a, ...b, z - .05); }); });
}
// A ramp between two edges: a deck to walk on, girders and railings on both sides. Edges go left to right, looking down the ramp.
export function ramp(s, [a, b], [c, d]) {
  s.run([[a, b], [c, d]], grate, { under: .3 }); s.slab([a, b, d, c].map(([x, y, z]) => [x, y, z - .015]), .22, { top: grate, edge: steel, under: steel });
  for (const [p, q] of [[a, c], [b, d]]) { const L = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.round(L / 2.1), m = (t, h) => [0, 1, 2].map((k) => p[k] + (q[k] - p[k]) * t + (k === 2 ? h : 0)); for (let k = 0; k < 6; k++) s.railing([m(k / 6, 0), m((k + 1) / 6, 0)], 1.12, tube, 2.1); for (let i = 0; i < n; i++) s.rod(m((i + i % 2) / n, .05), m((i + 1 - i % 2) / n, 1.08), .022, steel, 4); s.rod(m(0, .02), m(1, .02), .06, steel, 6); }
}
// A small terminal: ribbed walls on a dark plinth, windows between posts, doors, and a roof that leans to one side with a deep edge.
function terminal(s, x, y, l, w, low, high, { door = [], blank = [] } = {}) {
  const c = Math.cos(DOCK), n = Math.sin(DOCK), P = (u, v, z) => [x + c * u + n * v, y + n * u - c * v, z], h = (v) => low + (high - low) * (v / w + .5), box = (u0, u1, v0, v1, z0, z1, style) => s.prism([[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map(([u, v]) => P(u, v).slice(0, 2)), z0, z1, style);
  box(-l / 2 - .12, l / 2 + .12, -w / 2 - .12, w / 2 + .12, TOP, TOP + .22, trim);
  const sides = [[(t) => [t, -w / 2], l, 0], [(t) => [t, w / 2], l, 1], [(t) => [-l / 2, t], w, 2], [(t) => [l / 2, t], w, 3]];
  for (const [at, L, side] of sides) {
    const bays = Math.max(2, Math.round(L / 1.55)), b = L / bays, out = side === 0 || side === 2 ? -1 : 1, off = (t, d, z) => { const [u, v] = at(t); return side < 2 ? P(u, v + out * d, z) : P(u + out * d, v, z); }, top = (t) => TOP + (side < 2 ? h(side ? w / 2 : -w / 2) : h(t));
    s.panel(off(-L / 2, 0, TOP + .2), off(L / 2, 0, TOP + .2), off(L / 2, 0, top(L / 2)), off(-L / 2, 0, top(-L / 2)), cladding);
    for (let i = 0; i < bays; i++) {
      const t0 = -L / 2 + i * b + .14, t1 = t0 + b - .28, key = side * 10 + i; if (blank.includes(key)) continue; const isDoor = door.includes(key), z0 = TOP + (isDoor ? .24 : 1.0), z1 = TOP + 2.3;
      s.panel(off(t0, .03, z0), off(t1, .03, z0), off(t1, .03, z1), off(t0, .03, z1), pane); for (const [a, b2, e, f] of [[t0 - .05, t1 + .05, z1, z1 + .08], [t0 - .05, t1 + .05, z0 - .07, z0], [t0 - .05, t0 + .02, z0, z1], [t1 - .02, t1 + .05, z0, z1], ...(isDoor ? [[(t0 + t1) / 2 - .03, (t0 + t1) / 2 + .03, z0, z1]] : [])]) { s.panel(off(a, .07, e), off(b2, .07, e), off(b2, .07, f), off(a, .07, f), trim); s.panel(off(a, .0, f), off(b2, .0, f), off(b2, .07, f), off(a, .07, f), trim); }
      if (isDoor) { s.rod(off((t0 + t1) / 2 - .12, .12, z0 + .85), off((t0 + t1) / 2 - .12, .12, z0 + 1.25), .015, steel, 6); const a = off(t0 - .2, .02, z1 + .22), q = off(t1 + .2, .02, z1 + .22), e = off(t1 + .2, 1.0, z1 + .16), g = off(t0 - .2, 1.0, z1 + .16); s.slab([a, q, e, g], .08, { top: trim }); s.box(...off((t0 + t1) / 2, .5, z1 + .05), .3, .3, .04, lamp); }
    }
  }
  const o = .55, T = (u, v) => P(u, v, TOP + h(v) + .16); s.slab([T(-l / 2 - o, -w / 2 - o), T(l / 2 + o, -w / 2 - o), T(l / 2 + o, w / 2 + o), T(-l / 2 - o, w / 2 + o)], .3, { top: roof, edge: trim, under: wood });
  s.solid([P(-l / 2, -w / 2), P(l / 2, -w / 2), P(l / 2, w / 2), P(-l / 2, w / 2)], TOP + high + .2);
  for (const u of [-.25, .22]) { const q = P(u * l, w * .1, 0); s.box(q[0], q[1], TOP + h(w * .1) + .12, 1.1, .9, .7, white, DOCK); }
}

export function build(s) {
  s.fleet(floatplane(), [...PLANES.map(([x, y, n, span], i) => ({ x, y, z: 0, a: n > 0 ? DOCK : DOCK + Math.PI, s: span / 15.8, span, tone: LIVERY[i % LIVERY.length] })), { x: BERTH.x, y: BERTH.y, z: 0, a: BERTH.a, s: 1, span: 15.8, tone: OWN, spare: true }]);
  s.mooring(BERTH);

  // --- the docks -----------------------------------------------------------------------------------------------------------
  s.clear(DOCKS); deck(s, DOCKS, POOLS, TOP, .3, planks, fender); for (const l of [DOCKS, ...POOLS]) l.forEach((a, i) => { const b = l[(i + 1) % l.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / 9)), nx = -(b[1] - a[1]) / L, ny = (b[0] - a[0]) / L, q = [0, 1].map((k) => (k ? b : a));
    s.panel([q[0][0], q[0][1], -.4], [q[1][0], q[1][1], -.4], [q[1][0], q[1][1], TOP - .3], [q[0][0], q[0][1], TOP - .3], float); if (L < 6) return;
    for (let k = 0; k < n; k++) { const t = (k + .5) / n, side = l === DOCKS ? -1 : 1, x = a[0] + (b[0] - a[0]) * t + nx * .3 * side * turn(l), y = a[1] + (b[1] - a[1]) * t + ny * .3 * side * turn(l), h = Math.atan2(b[1] - a[1], b[0] - a[0]); s.box(x, y, TOP, .34, .12, .05, trim, h); s.rod([x - Math.cos(h) * .2, y - Math.sin(h) * .2, TOP + .1], [x + Math.cos(h) * .2, y + Math.sin(h) * .2, TOP + .1], .025, trim, 5); } });
  terminal(s, 206.2, 656.4, 14.3, 8.2, 2.7, 3.45, { door: [13, 24], blank: [2, 32, 33] }); terminal(s, 322.6, 644.1, 6.6, 7.8, 2.6, 3.4, { door: [11, 32], blank: [20] }); terminal(s, 221.1, 665.5, 3.6, 4.6, 2.4, 2.8, { door: [20], blank: [0, 1, 30, 31] });
  // power posts with a lamp, piles that hold the docks, drums, bins, life rings and the windsock
  for (const [x, y] of [[190.7, 667.5], [194.2, 685.4], [197.8, 701.2], [201.2, 716.7], [204.4, 734], [214.5, 733], [211, 716], [207.6, 699.5], [232, 678], [262.6, 666.4], [265.3, 684.8], [268.6, 701.3], [271.6, 717.6], [283.6, 716], [280.4, 699.8], [285, 655.2], [312, 640.2], [330.8, 656.8], [333.8, 673], [337.2, 689.2], [340.2, 705.3], [351.4, 703.8], [348.4, 687.6], [345.4, 671.6]]) { s.box(x, y, TOP, .22, .22, .8, white, DOCK); s.box(x, y, TOP + .8, .28, .28, .1, lamp, DOCK); s.box(x, y, TOP + .9, .3, .3, .04, trim, DOCK); }
  for (const [x, y] of [[180.6, 641], [186.1, 668], [192.3, 698], [199.6, 733], [216.8, 730], [211.3, 703], [237, 673.2], [262.6, 684], [270.6, 726], [286.6, 722], [281.4, 693], [282, 650], [343.6, 646], [349.3, 678], [354.9, 709.5], [331.6, 668.6], [335.8, 692.6]]) { s.rod([x, y, -8], [x, y, 3.1], .2, { c: '#6d6a64', r: .8 }, 12); s.rod([x, y, 3.1], [x, y, 3.45], .14, white, 10); }
  for (const [x, y, c] of [[214.8, 661.5, '#2b5f9e'], [215.5, 662, '#2b5f9e'], [264.3, 663.8, '#2b5f9e'], [265.1, 663.4, '#2b5f9e'], [265.7, 662.8, '#b8402f'], [313.2, 638.4, '#2b5f9e'], [314, 638.2, '#2b5f9e']]) s.rod([x, y, TOP], [x, y, TOP + .88], .29, { c, r: .5 }, 14);
  for (const [x, y, c] of [[276, 659.4, '#33383b'], [276.9, 658.9, '#2f5a46'], [277.8, 658.4, '#2f4f7c'], [338.6, 634.6, '#33383b'], [339.5, 634.4, '#2f4f7c']]) { s.box(x, y, TOP, .6, .65, 1.0, { c, r: .7 }, -.5); s.box(x, y, TOP + 1, .66, .7, .08, { c, r: .6 }, -.5); }
  for (const [x, y] of [[272, 700.7], [339.4, 688.9], [203.6, 716.4]]) { s.box(x, y, TOP, .1, .1, 1.2, white); s.part((k) => k.torus(.3, .06, { c: '#e2502f', r: .6 }, x, TOP + 1.05, -y - .09, 0, DOCK)); }
  s.rod([272.6, 700.4, TOP], [272.6, 700.4, 8], .05, white, 8); const sock = s.part((k) => { for (let i = 0; i < 5; i++) k.cyl(.36 - i * .045, .36 - (i + 1) * .045, .52, 14, { c: i % 2 ? '#f1efe9' : '#e2502f', r: .9 }, .3 + i * .52, 0, 0, 0, 0, -Math.PI / 2); }); sock.position.set(272.6, 7.9, -700.4); let t = 0; s.moving.push((dt, m) => { t += dt; sock.rotation.set(0, (m.wind === 'east' ? Math.PI : 0) + Math.sin(t * .6) * .22 + Math.sin(t * 1.7) * .08, -.32 + Math.sin(t * 2.3) * .07); });

  // --- the platform beside the lower walk, and the two ramps ----------------------------------------------------------------
  deck(s, PLATFORM, [], WALK, .55, slab, concrete); s.face([...PLATFORM].map(([x, y]) => [x, y, WALK - .55]), concrete, false); for (const [x, y] of [[311, 619], [315.5, 625.5], [322, 625], [316.5, 615], [322.3, 612.5], [325.6, 624], [330.8, 628], [331.5, 621.5]]) s.rod([x, y, -8], [x, y, WALK - .5], .42, concrete, 14);
  const rail = { top: tube, post, bar }, Z = (p) => [p[0], p[1], WALK], [a, b] = [PLATFORM[3], PLATFORM[4]], along = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], head = [along(.19), along(.81)], out = (p, d) => [p[0] - .776 * d, p[1] + .631 * d];
  s.seaRail([PLATFORM[1], PLATFORM[2], a, head[0]].map(Z), rail, { h: 1 }).seaRail([head[1], b, ...PLATFORM.slice(5, 14)].map(Z), rail, { h: 1 });
  ramp(s, head.map(Z), head.map((p) => [...out(p, 22), TOP + .01])); const foot = (p) => [p[0] - .7707 * 20.5, p[1] + .6371 * 20.5, TOP + .01]; ramp(s, RAMP, RAMP.map(foot));

  // --- the footbridge from the terrace, the lift tower and its stairs ---------------------------------------------------------
  const W = 2, T0 = 16.5, near = -29.2; s.steps(on(near, -W, 17.1), on(near, W, 17.1), [311.9, 597.21, PLAZA], [315.95, 597.5, PLAZA], slab, { under: .4 }); s.run([[on(near, -W, 17.1), on(near, W, 17.1)], [on(-4.8, -W, T0), on(-4.8, W, T0)], [on(0, -W, T0), on(0, W, T0)]], slab, { under: .5 });
  s.slab([on(near, -W, 17.08), on(near, W, 17.08), on(0, W, T0 - .02), on(0, -W, T0 - .02)], .75, { top: slab, edge: white, under: concrete }); s.slab([[311.9, 597.21, PLAZA - .3], [315.95, 597.5, PLAZA - .3], on(near, W, 17.0), on(near, -W, 17.0)], .6, { top: slab, edge: white, under: concrete });
  const guard = (p, q) => { s.railing([p, q], 1.15, tube, 2.2); s.panel([p[0], p[1], p[2] + .1], [q[0], q[1], q[2] + .1], [q[0], q[1], q[2] + 1.05], [p[0], p[1], p[2] + 1.05], clear, s.glass); };
  guard([311.9, 597.21, PLAZA], on(near, -W, 17.1)); guard([315.95, 597.5, PLAZA], on(near, W, 17.1)); guard(on(near, -W, 17.1), on(0, -W, T0)); guard(on(near, W, 17.1), on(-4.9, W, T0));
  for (const k of [-18.8, -8.5]) { const p = on(k, 0, 0); s.rod([p[0], p[1], WALK - .1], [p[0], p[1], 16.1], .38, concrete, 16); s.solid([on(k - .35, -.35), on(k - .35, .35), on(k + .35, .35), on(k + .35, -.35)], 16); }
  s.floats(...on(-14, 0).slice(0, 2), 4, 14); s.floats(...on(-8, 0).slice(0, 2), 4, 14); s.floats(...on(-1, 2).slice(0, 2), 7, 18); s.floats(320, 619, 7, 4);
  // lift: a glass shaft in a pale frame with a slanted roof
  const L = [[-4.6, 2.3], [-4.6, 6.4], [-.4, 6.4], [-.4, 2.3]], high = [20.7, 19.5, 19.5, 20.7]; L.forEach(([u, v], i) => { const j = (i + 1) % 4, [u2, v2] = L[j]; s.rod(on(u, v, WALK), on(u, v, high[i]), .16, white, 8); s.panel(on(u, v, WALK), on(u2, v2, WALK), on(u2, v2, high[j]), on(u, v, high[i]), clear, s.glass); for (let z = WALK + 2.3; z < 19.3; z += 2.3) s.rod(on(u, v, z), on(u2, v2, z), .06, white, 5); s.rod(on(u, v, high[i]), on(u2, v2, high[j]), .16, white, 6); }); s.slab(L.map(([u, v], i) => on(u + Math.sign(u + 2.5) * .4, v + Math.sign(v - 4.3) * .4, high[i] + .25)), .22, { top: trim });
  s.solid(L.map(([u, v]) => on(u, v)), 20); const cage = [[-3.7, 3.1], [-3.7, 5.6], [-1.3, 5.6], [-1.3, 3.1]]; s.prism(cage.map(([u, v]) => on(u, v).slice(0, 2)), WALK + .1, WALK + 2.4, { c: '#7f8685', r: .5, m: .3, glow: .03 }); for (const v of [3.0, 5.7]) s.rod(on(-2.5, v, WALK), on(-2.5, v, 19), .07, trim, 6);
  for (const z of [WALK, T0]) s.panel(on(-3.4, 2.24, z), on(-1.6, 2.24, z), on(-1.6, 2.24, z + 2.2), on(-3.4, 2.24, z + 2.2), trim);
  // six flights between the bridge and the platform, turning at each end
  const run = 3.7, turnAt = [[run, run + 1.45], [-1.45, 0]], rise = (T0 - WALK) / 6; for (let i = 0; i < 6; i++) {
    const down = i % 2 === 0, z1 = T0 - i * rise, z0 = z1 - rise, p0 = down ? -2.2 : .06, p1 = down ? -.06 : 2.2, s1 = down ? 0 : run, s0 = down ? run : 0; s.steps(on(s0, p0, z0), on(s0, p1, z0), on(s1, p0, z1), on(s1, p1, z1), grate, { rise: .18, under: .25 }); for (const p of [p0, p1]) { s.slab([on(s0, p - .04, z0 + .05), on(s0, p + .04, z0 + .05), on(s1, p + .04, z1 + .05), on(s1, p - .04, z1 + .05)], .34, { top: white }); s.railing([on(s0, p, z0), on(s1, p, z1)], 1.05, tube, 1.9); }
    if (i === 5) break; const [q0, q1] = turnAt[down ? 0 : 1], land = [on(q0, -2.2, z0), on(q0, 2.2, z0), on(q1, 2.2, z0), on(q1, -2.2, z0)]; s.run([[land[0], land[1]], [land[3], land[2]]], grate, { under: .25 }); s.slab(land.map(([x, y, z]) => [x, y, z - .015]), .2, { top: grate, edge: white }); const far = down ? q1 : q0, inner = down ? q0 : q1; s.railing([on(inner, -2.2, z0), on(far, -2.2, z0), on(far, 2.2, z0), on(inner, 2.2, z0)], 1.05, tube, 1.6);
  }
  for (const [u, v] of [[run + 1.45, -2.25], [run + 1.45, 2.25], [0, -2.25], [0, 2.25]]) s.rod(on(u, v, WALK), on(u, v, T0 + (u > 0 ? 1.05 : 0)), .09, white, 8);
  s.railing([on(0, .06, T0), on(0, 2.2, T0)], 1.15, tube, 2); s.railing([on(-.4, W, T0), on(0, W, T0)], 1.15, tube, 2);
}
const turn = (l) => (l.reduce((n, [x, y], i) => { const q = l[(i + 1) % l.length]; return n + x * q[1] - q[0] * y; }, 0) > 0 ? -1 : 1);
