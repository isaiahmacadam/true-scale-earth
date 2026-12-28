// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Canada Place: the pier with its walk-round deck, the podium with the five sails, the round hall, the hall at the harbour
// end and the hotel at the street. Outlines and heights are read from the federal LiDAR (2016), finishes from photos (2022). 3D made with: Claude Opus 5.6
import * as THREE from 'three';
import { FINISH } from '../../../src/world/site.js';
import { tents } from '../../../src/world/tent.js';
import { raise } from '../../../src/world/flags.js';
import { shrubBody } from '../../../src/world/vines.js';
import { hotel, W } from './canada-place-hotel.js';
import { entrance } from './canada-place-entrance.js';
import { Front, frame as wallAt, near } from '../../../src/world/front.js';
import { PODIUM, north, northGround } from './canada-place-north.js';

const white = { c: '#e4e5e2', r: .5, finish: FINISH.panels }, plain = { c: '#e9eae7', r: .45 }, shade = { c: '#9da2a3', r: .7, finish: FINISH.panels }, roof = { c: '#c3c4bf', r: .8 }, dark = { c: '#2a3338', r: .12, m: .2 }, beacon = { c: '#c0281c', r: .4, glow: .8 }, faint = { c: '#b3b8b8', r: .6 }, groove = { c: '#8e9495', r: .6 };
const glass = { c: '#8fb3ba' }, green = { c: '#3fae90' }, behind = { c: '#2b7567', r: .5, glow: .1 }, frame = { c: '#d5d8d7', r: .4 }, black = { c: '#252b2f', r: .4, m: .4 }, pane = { c: '#4f707c', r: .08, m: .35 };
const grey = { c: '#8a8a88', r: .85, finish: FINISH.slabs }, jade = { c: '#2f7c6c', r: .18, m: .2 }, quay = { c: '#77756f', r: .95, finish: FINISH.concrete }, brick = { c: '#96604a', r: .85, finish: FINISH.tiles }, soil = { c: '#3a2f27', r: 1 };
const sheet = { c: '#dcdedb', r: .45, m: .1, finish: FINISH.ribs }, gloom = { c: '#4b5052', r: .9, finish: FINISH.panels }, night = [{ c: '#54503f', r: .08, m: .35, glow: .7 }, { c: '#26333a', r: .06, m: .45 }, { c: '#2b3a42', r: .06, m: .45 }], louvre = { c: '#9da3a4', r: .7, finish: FINISH.slats }, shutter = { c: '#8b9294', r: .6, finish: FINISH.ribs }, deep = { c: '#2b3033', r: .8 }, view = [{ c: '#8d8464', r: .08, m: .6, glow: .7 }, { c: '#6c7b74', r: .08, m: .3 }, { c: '#727f77', r: .08, m: .3 }, { c: '#667670', r: .08, m: .3 }];
const wood = { c: '#2f4a3c', r: .7, finish: FINISH.slats }, iron = { c: '#1c1f21', r: .5, m: .5 }, globe = { c: '#e6efee' }, candle = { c: '#f4f3ea', r: .4, glow: 1.1 }, pine = ['#2f4a2a', '#3b5833', '#48663a'].map((c) => ({ c, r: 1 })), metal = { c: '#d2d4d2', r: .35, m: .25 };

const N = null, DECK = 16.4, TOP = 24.9, QUAY = 4.2;
const kerb = { c: '#6a5b48', r: .9 };
const EDGE = [[486, 380.1], [560, 420], [640, 463.1], [700, 495.4], [768, 532], [860, 545.2], [957, 559], [963.7, 557.5], [967.2, 551.5], [963.5, 543.1], [880, 498.3], [790, 450], [700, 401.5], [611.9, 353.6]];   // the rim of the deck, from the street round the tip and back
const WHARF = [[492, 372.5], [489, 390], [560, 430.5], [615, 460], [700, 505.5], [768, 543], [860, 556.5], [957, 570], [974, 567], [978, 552], [968, 535], [880, 487.5], [800, 445.5], [700, 391.5], [640, 359], [617, 345]];
const HALL = [[583, 425], [642, 453], [672, 472], [688, 480], [736, 506], [766, 519], ...PODIUM, [774, 443], [692, 400], [662, 383], ...[[68, 1], [68, 8.3], [1.1, 8.3], [-.1, 12.1], [-14.9, 24.3], [-21.1, 37], [-21.1, 65.5], [10.2, 65.5], [10.2, 71]].map((p) => W(...p))];

export const at = { x: 730, y: 450, radius: 330 };

const P = ([x, y], z) => [x, z, -y], ring = (x, y, r, z, n = 40) => Array.from({ length: n }, (_, i) => [x + Math.cos(i / n * Math.PI * 2) * r, z, -y - Math.sin(i / n * Math.PI * 2) * r]);
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), len = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
// points every `step` metres along a line, with the heading and the direction to its right
const along = (line, step, from = step / 2) => { const o = []; let d = from; for (let i = 0; i < line.length - 1; i++) { const [a, b] = [line[i], line[i + 1]], L = len(a, b), u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; for (; d < L; d += step) o.push({ p: [a[0] + u[0] * d, a[1] + u[1] * d], a: Math.atan2(u[1], u[0]), r: [u[1], -u[0]] }); d -= L; } return o; };

export function build(s) {
  const rail = (line) => railing(s, line), lamp = (x, y, z, a = 0) => globes(s, x, y, z, a), seat = (x, y, z, a) => bench(s, x, y, z, a), tub = (...a) => planter(s, ...a);
  grounds(s, rail); gallery(s); podium(s); north(s, { rail, lamp, seat, planter: tub }); hotel(s); sails(s); entrance(s); street(s); furniture(s, lamp, seat);
  near(s, [at.x, at.y], 330, (d) => { for (const p of GLOBES.splice(0)) d.thin.ball(.37, globe, ...p, 10); });      // from further off only the light in them is seen
}

function grounds(s, rail) {
  // where the pier meets the street, then the deck all the way round
  const front = plaza(s); s.ground([[590.8, 317.4, 15.45], [592.6, 321, 15.6], [595.8, 328, 15.88], [599, 335, 16.2], [604, 335, 16.24], [611.9, 353.6, DECK], [586, 338.5, 15.75]], grey, { under: 1 });
  s.ground([[582.2, 317.4, N], [584.3, 314.4, N], [586.2, 312.6, N], [587.2, 312.6, 15.4], [588.2, 314.8, 15.44], [589.4, 316.8, 15.44], ...front], grey, { under: 1 });      // the sidewalk in front of the footbridge's end: the measured ground falls away below the bridge there, and the paving went down with it
  s.coping([[590.8, 317.4, 14.4], [592.6, 321, 14.55], [595.8, 328, 14.85], [599, 335, 15.15], [604, 335, 15.2], [608.9, 347, 15.4]], 0, .3, { c: '#b9b8b3', r: .95, finish: FINISH.concrete }, { solid: false, sink: 18 });      // the wall of the street goes on below the forecourt, as far as the wharf: without it the forecourt hung over open water. That it is closed is a guess, what stands below is not to be seen in any free photo
  s.coping([[597.15, 315.05, 15.6], [597.3, 314.35, 15.6], [597.85, 313.45, 15.62]], .85, .3, { c: '#b9b8b3', r: .95, finish: FINISH.concrete });      // between the bridge's low wall and the wall along the street the measured map leaves a metre open, 10 m above the quay
  s.ground([...EDGE.slice(0, 6), EDGE[10], ...EDGE.slice(11), [586, 338.5], [548, 347], [530, 366]].map(([x, y]) => [x, y, x === 586 ? 15.75 : x === 548 ? 15.95 : x === 530 ? 16.3 : DECK]), grey, { under: 1 }); northGround(s);
  s.ground([...WHARF.slice(1).map((p) => [...p, QUAY])], quay); s.clear(WHARF);
  s.ledges(plain); rail([[497, 386.1], ...EDGE.slice(1)].map((p) => [...p, DECK]));      // open to the walk along the basin
  s.coping([...WHARF.slice(1), WHARF[1]].map((p) => [...p, QUAY]), .45, .4, kerb);      // the timber that stops wheels at the edge of the quay
  s.overlay([[492, 377], [560, 414], [640, 457.5], [700, 490], [768, 526.6], [806, 534.5]], .5, jade);      // a strip of green glass along the west side
}

// The plaza rises gently from the kerb, whose height follows the street, to the deck. It is laid in rows across, about 3 m apart: long
// thin triangles between a kerb with many corners and a deck with few would look like waves.
function plaza(s) {
  const kerbs = [[471, 372], [512, 354], [554, 334.5], [582, 321.5], [590.8, 317.4]], deck = [[486, 380.1, DECK], [530, 366, 16.3], [548, 347, 15.95], [586, 338.5, 15.75]], at = (line, stops, d) => { let i = 0; while (i < stops.length - 2 && d > stops[i + 1]) i++; return line[i].map((v, k) => v + (line[i + 1][k] - v) * (d - stops[i]) / (stops[i + 1] - stops[i])); };
  const K = kerbs.reduce((l, p, i) => [...l, i ? l[i - 1] + len(kerbs[i - 1], p) : 0], []), end = K[4], D = [0, 54, 79, end], stops = [...new Set([...K, ...D])].sort((a, b) => a - b), rows = [];
  stops.forEach((a, i) => { const b = stops[i + 1] ?? a, n = Math.max(1, Math.round((b - a) / 3)); for (let j = 0; j < (i < stops.length - 1 ? n : 1); j++) { const d = a + (b - a) * j / n, p = at(kerbs, K, d), q = at(deck, D, d), last = s.height(kerbs[3]) + .05, z = d > K[3] - .01 ? last + (15.45 - last) * (d - K[3]) / (end - K[3]) : s.height(p), curve = Math.min(1, d / 15, (end - d) / 15); rows.push([0, .15, .35, .65, 1].map((f) => [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f, z + (q[2] - z) * (f + curve * f * (1 - f))])); } });
  s.run(rows, grey, { step: 4, under: 1 }); return rows.map((r) => r[0]).filter((p) => p[0] > 581.99).reverse();
}

// The white rail of the deck: a low kerb, square posts and five level bars under a round top rail (photos of 2011 and 2022)
function railing(s, line) {
  for (let i = 0; i < line.length - 1; i++) {
    const [a, b] = [line[i], line[i + 1]], L = len(a, b), n = Math.max(1, Math.round(L / 2.1)), at = (t, z) => [...mix(a, b, t).slice(0, 2), a[2] + (b[2] - a[2]) * t + z], g = Math.atan2(b[1] - a[1], b[0] - a[0]); if (L < .05) continue;
    s.rails.push(a[0], a[1], b[0], b[1], Math.max(a[2], b[2]) + 1.12, Math.min(a[2], b[2]) - .4); s.rod(at(0, 1.1), at(1, 1.1), .042, plain, 6); for (const h of [.26, .42, .58, .74, .9]) s.rod(at(0, h), at(1, h), .014, plain, 3, true);
    for (let k = 0; k <= n; k++) s.kit.box(.07, 1.08, .09, plain, at(k / n, 0)[0], at(k / n, 0)[2] + .54, -at(k / n, 0)[1], 0, g, 0); if (Math.abs(a[2] - b[2]) < .1) { const m = at(.5, 0); s.kit.box(L, .14, .16, plain, m[0], m[2] + .07, -m[1], 0, g, 0); }
  }
}

// Under the deck, on both sides: a glazed gallery over an open quay, on white columns
function gallery(s) {
  const back = { c: '#a99e88', r: .9, glow: .16 }, high = { c: '#6d6a62', r: .9, glow: .1 }, bulbs = [];      // the lit gallery behind its glass, seen across the water in photos; how it is furnished is not known
  const side = (line) => { for (let i = 0; i < line.length - 1; i++) {
    const [a, b] = [line[i], line[i + 1]], L = len(a, b), r = [(b[1] - a[1]) / L, -(b[0] - a[0]) / L], q = (p, d, z) => [p[0] + r[0] * d, p[1] + r[1] * d, z];        // r points in, under the deck
    s.panel(q(b, .2, 11.4), q(a, .2, 11.4), q(a, .2, 15.4), q(b, .2, 15.4), glass, s.glass).panel(q(b, 4.5, 11.3), q(a, 4.5, 11.3), q(a, 4.5, 15.3), q(b, 4.5, 15.3), back).panel(q(a, .2, 11.35), q(b, .2, 11.35), q(b, 4.5, 11.35), q(a, 4.5, 11.35), high).panel(q(b, .2, 15.2), q(a, .2, 15.2), q(a, 4.5, 15.2), q(b, 4.5, 15.2), high); s.panel(q(b, 0, 10.2), q(a, 0, 10.2), q(a, 0, 11.4), q(b, 0, 11.4), plain); s.panel(q(a, 0, 10.2), q(b, 0, 10.2), q(b, 9, 10.2), q(a, 9, 10.2), shade); s.panel(q(b, 8, QUAY), q(a, 8, QUAY), q(a, 8, 10.2), q(b, 8, 10.2), gloom);
    for (let d = 1.5; d < L; d += 3) { const p = mix(a, b, d / L); s.rod(q(p, .1, 11.4), q(p, .1, 15.4), .07, frame, 4); } for (const z of [12.7, 14]) s.rod(q(a, .12, z), q(b, .12, z), .05, frame, 4);
    for (let d = 4; d < L; d += 8.4) { const p = mix(a, b, d / L); s.rod(q(p, .7, QUAY), q(p, .7, 10.2), .42, plain, 10); bulbs.push(q(p, 4, 9.9)); if (Math.round(d / 8.4) % 2) { const m = q(p, 4, 9.9); s.lamp(...m, 5.7, { reach: 11, power: .7, glow: false }); } if (Math.round(d / 8.4) % 3 === 1) { const m = mix(a, b, Math.min(1, (d + 3) / L)); s.panel(q(m, 7.9, QUAY), q(p, 7.9, QUAY), q(p, 7.9, 8.6), q(m, 7.9, 8.6), black); } }
  } }; side(EDGE.slice(0, 7)); side([...EDGE.slice(8, 12), [766.1, 437.1]]); side([[659, 379.2], [644.4, 371.3]]);
  // Along the east basin a long glass gallery stands out from the pier on two rows of columns, under a sloping white roof (scan of 2016, photos of June 2022). `low`: the short piece beside the stair
  const f = new Front(s), w = wallAt([659, 379.2], [766.1, 437.1]), OUT = 3.5, piece = (a, b, low = 0) => {
    const F = 8.2, G = 9.4, H = 14 - low, E = 15.35 - low, n = Math.round((b - a) / 5.6), bay = (b - a) / n;
    f.block(w, a, F, b, G, -8, OUT, plain, { back: false }).block(w, a, H, b, E, 0, OUT + .15, plain, { back: false }).quad(w(a, E, OUT + .25), w(b, E, OUT + .25), w(b, E + .65, 0), w(a, E + .65, 0), sheet); if (low) f.rect(w, a, H, b, 16, 0, white);
    f.glazing(w, a, b, G, H, { bay: bay / 4, floor: (H - G) / 3, list: view, lit: .22, id: 400 + Math.round(a), line: frame, w: .05, d: OUT - .2, out: OUT - .12 }); f.quad(w(a, G, -.3), w(a, G, OUT), w(a, E, OUT), w(a, E + .7, -.3), white).quad(w(b, G, OUT), w(b, G, -.3), w(b, E + .7, -.3), w(b, E, OUT), white);
    for (let i = 0; i <= n; i++) { const u = Math.min(b - .3, Math.max(a + .3, a + i * bay)); f.block(w, u - .24, G, u + .24, H, OUT - .2, OUT + .06, plain, { top: false, under: false, back: false }); s.rod(w(u, QUAY, OUT - .5), w(u, F, OUT - .5), .36, plain, 10); s.rod(w(u, QUAY, 0), w(u, F, 0), .36, plain, 8); if (i % 2) { const m = w(u + 2.8, F - .3, -1); bulbs.push(m); s.lamp(...m, F - QUAY, { reach: 10, power: .7, glow: false }); } }
    f.rect(w, a - .2, QUAY - .1, b + .2, F + .1, -8, gloom); for (let i = 1; i < n; i += 3) f.rect(w, a + i * bay, QUAY, a + i * bay + 3.2, F - .6, -7.9, black);
  };
  piece(0, 79.5); piece(88.5, 96.5, 1.6); piece(96.5, w.l); side([w(88.5, 0, 0), w(79.5, 0, 0)].map(([x, y]) => [x, y]));
  // the open stair between two of its parts, from the quay to the gallery
  const [a, b, c, d] = [[80.2, 4.3], [87.6, 9.5]].flatMap(([u, z]) => [w(u, z, 1.3), w(u, z, 3)]); s.slab([a, b, d, c], .32, { top: shade, edge: plain }); f.block(w, 87.4, 9.2, 88.5, 9.5, 0, 3, plain); for (const e of [0, 1]) for (const h of [.55, 1.05]) { const [p, q] = e ? [b, d] : [a, c]; s.rod([p[0], p[1], p[2] + h], [q[0], q[1], q[2] + h], .035, plain, 5); } for (let i = 0; i <= 5; i++) for (const [p, q] of [[a, c], [b, d]]) { const m = mix(p, q, i / 5); s.rod(m, [m[0], m[1], m[2] + 1.05], .03, plain, 4); }
  f.done(); s.sparks(bulbs, { c: '#ffe6c0', size: .9, power: .8 });
  const [i, j, k] = [EDGE[6], EDGE[7], EDGE[8]]; for (const [p, q] of [[i, j], [j, k], [k, EDGE[9]]]) s.panel([...q, QUAY], [...p, QUAY], [...p, 15.4], [...q, 15.4], white);
}

// White panel walls from the deck up to the roof terrace, planters along its rim, green glass vaults over the doors
function podium(s) {
  const west = [[583, 425], [642, 453], [672, 472], [688, 480], [736, 506], [766, 519]], east = [PODIUM.at(-1), [774, 443], [692, 400], [662, 383]], f = new Front(s);
  s.solid(HALL, TOP).face(HALL.map((p) => [...p, TOP]), roof); const isEast = (p) => east.some((q) => len(p, q) < .1); HALL.forEach((b, i) => { const a = HALL[(i + 1) % HALL.length], w = wallAt(a, b); if (!isEast(a) || !isEast(b)) f.rect(w, 0, DECK - 1, w.l, TOP, 0, white); });
  // The side to the east basin: a white band above, below it openings and doors set back in the shade, of uneven width as in the photos of 2022
  for (let i = east.length - 1, id = 0; i > 0; i--) {
    const w = wallAt(east[i], east[i - 1]); f.block(w, 0, 21.2, w.l, TOP, 0, .3, white, { back: false }); let u = 0; for (const [gap, l, z0, z1, d] of [[1.5, 9, 16.4, 20.4, 2.2], [2.2, 2.2, 18.2, 19.6, .2], [2.4, 3.4, 16.4, 19.2, .6], [3, 13, 16.4, 20.4, 2.2], [1.8, 2.2, 18.2, 19.6, .2], [4.6, 11, 16.4, 20.4, 2.2], [2.6, 2.4, 16.4, 18.9, .4], [2.4, 7.5, 16.9, 19.4, .3], [2, 14, 16.4, 20.4, 2.2]]) {
      const x = u + gap, y = x + l; if (y > w.l - 1) break; f.hole(w, u, DECK - 1, y, 21.2, [x, z0, y, z1], d, { wall: white, side: plain, pane: d > 2 ? deep : null }); if (d > 2) { const m = Math.round(l / 4.4); for (let k = 0; k < m; k++) (id + k) % 3 ? f.glazing(w, x + (k + .12) * l / m, x + (k + .88) * l / m, z0, z1 - .9, { bay: 1.5, floor: 9, list: view, lit: .4, id: 440 + id * 5 + k, line: frame, w: .06, d: -d + .05, out: -d + .1 }) : f.rect(w, x + (k + .1) * l / m, z0, x + (k + .9) * l / m, z1 - .5, -d + .05, shutter); s.lamp(...w((x + y) / 2, 20.2, -.7), 3.8, { reach: 8, power: .7 }); } else f.glazing(w, x, y, z0, z1, { bay: 1.3, floor: 9, list: night, lit: .3, id: 440 + id, line: frame, w: .06, d: -d, out: -d + .06 }); u = y; id++;
    } f.rect(w, u, DECK - 1, w.l, 21.2, 0, white); for (let g = 9; g < w.l - 3; g += 23) f.rect(w, g, 23, g + 3.6, 24.1, .33, louvre);
  } f.done();
  const windows = (line, z0, z1) => { for (let i = 0; i < line.length - 1; i++) { const [a, b] = [line[i], line[i + 1]], L = len(a, b), r = [(b[1] - a[1]) / L * -.06, (b[0] - a[0]) / L * .06], q = (p, z) => [p[0] + r[0], p[1] + r[1], z]; s.panel(q(b, z0), q(a, z0), q(a, z1), q(b, z1), dark); for (let d = 0; d < L; d += 2.4) { const p = mix(a, b, d / L); s.rod(q(p, z0), q(p, z1), .06, frame, 4); } s.rod(q(a, z0 + 2.05), q(b, z0 + 2.05), .05, frame, 4); s.rod(q(a, z0 + .1), q(b, z0 + .1), .1, frame, 4); } };
  windows([[590, 428.3], [642, 453], [650, 458]], DECK + .1, DECK + 2.6); windows([[688, 480], [736, 506], [760, 516.4]], DECK + .1, DECK + 2.6);
  // two rows of quarter-round green glass over the doors, the upper one set back, with broad white arches at their ends (photos of 2022)
  const vault = (a, b, z, r, out, upper = false) => { const L = len(a, b), n = Math.round(L / 2.1), K = 8, o = [-(b[1] - a[1]) / L, (b[0] - a[0]) / L], at = (t, g, R = r) => { const p = mix(a, b, t), d = out + Math.cos(g) * R; return [p[0] + o[0] * d, p[1] + o[1] * d, z + Math.sin(g) * R * .95]; }, G = Array.from({ length: K + 1 }, (_, k) => k / K * Math.PI / 2), foot = (t, h, d = .05) => { const p = mix(a, b, t); return [p[0] + o[0] * d, p[1] + o[1] * d, h]; };
    s.glass.loft(G.map((g) => [at(0, g), at(1, g)].map(([x, y, h]) => [x, h, -y])), green); s.panel(foot(1, z), foot(0, z), foot(0, z + r * .95), foot(1, z + r * .95), behind);
    for (let i = 0; i <= n; i++) for (let k = 0; k < K; k++) s.rod(at(i / n, G[k]), at(i / n, G[k + 1]), i % n ? .06 : .13, frame, 5, true); for (const g of [0, 3, 6]) s.rod(at(0, G[g]), at(1, G[g]), g ? .045 : .08, frame, 5);
    for (const t of [0, 1]) for (let k = 0; k < K; k++) s.raw([at(t, G[k]), at(t, G[k + 1]), foot(t, z, out)].flatMap(([x, y, h]) => [x, h, -y]), green, s.glass);
    if (!upper) s.prism([foot(0, 0, 0), foot(1, 0, 0), at(1, 0, r + .35), at(0, 0, r + .35)].map(([x, y]) => [x, y]), z - .32, z - .04, plain); };
  for (const [a, b] of [[[691, 481.6], [734, 504.9]], [[600, 433], [639, 451.6]]]) { vault(a, b, 19.4, 2.8, 0); vault(mix(a, b, .06), mix(a, b, .94), 21.25, 2.2, 0, true); }
  // roof buildings between the hotel and the sails, and the hall below the sails
  s.prism([[600, 422], [628, 435.5], [643, 443], [711, 419], [694, 412], [672, 401], [652, 408], [640, 411]], TOP, 29.5, white, { top: metal }).stand([[600, 422], [628, 435.5], [643, 443], [711, 419], [694, 412], [672, 401], [652, 408], [640, 411]], 29.5);
  s.prism([[643, 443], [728, 489.5], [764, 503.5], [798, 468.5], [711, 420]], TOP, 27.6, white, { top: roof }).stand([[643, 443], [728, 489.5], [764, 503.5], [798, 468.5], [711, 420]], 27.6);
  // the round hall behind the last sail
  const X = 790.5, Y = 481, R = 15.6, rows = [[R, TOP], [R, 36.6], [R - .25, 37.8], [R - 1.1, 38.8], [R - 2.6, 39.5], [R - 6, 40], [.1, 40.3]]; s.kit.loft(rows.map(([r, z]) => [...ring(X, Y, r, z, 64), ring(X, Y, r, z)[0]]), plain);
  for (const z of [27.8, 31, 34.2]) s.kit.torus(R + .02, .06, faint, X, z, -Y, Math.PI / 2, 0, Math.PI * 2, 48); s.kit.torus(R + .1, .28, plain, X, 36.9, -Y, Math.PI / 2, 0, Math.PI * 2, 48);
  // planters with small pines along the rim, rails between them
  // (photos of June 2022: along the west side a pole on the outer face of each planter, in turn the flag of Canada and a white one)
  const rim = (line, z, step, flags = false) => { let k = 0; for (const { p, a, r } of along(line, step, 9)) { if (flags) raise(s, k++ % 2 ? 'pier' : 'canada', [p[0] + r[0] * .1, p[1] + r[1] * .1, z], 5.4, { long: 1.8, r: .04, solid: false }); planter(s, p[0] + r[0] * 1.5, p[1] + r[1] * 1.5, z, 9.5, 2.5, 1.25, a, 3); lantern(s, p[0] + r[0] * .9 + Math.cos(a) * 5.4, p[1] + r[1] * .9 + Math.sin(a) * 5.4, z); } railing(s, line.map((q) => [...q, z])); };
  rim(west, TOP, 21, true); rim([...east], TOP, 21); s.panel([671, 472.2, 18], [667.6, 470, 18], [667.6, 470, 22], [671, 472.2, 22], groove);
}

// Tiled boxes framed in white, with low pines bent by the wind
function planter(s, x, y, z, l, w, h, a, trees, solid = false) {
  const c = Math.cos(a), n = Math.sin(a), at = (u, v) => [x + c * u - n * v, y + n * u + c * v]; s.box(x, y, z, l, w, h, brick, a); s.box(x, y, z + h, l + .25, w + .25, .22, plain, a); s.box(x, y, z + h + .2, l - .3, w - .3, .06, soil, a); s.box(x, y, z, l + .1, w + .1, .16, plain, a); for (const i of [-1, 1]) for (const j of [-1, 1]) s.kit.box(.3, h, .3, plain, at(i * (l / 2 - .1), j * (w / 2 - .1))[0], z + h / 2, -at(i * (l / 2 - .1), j * (w / 2 - .1))[1], 0, a, 0);
  const q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => at(i * l / 2, j * w / 2)); if (solid) s.solid(q, z + h + .2);
  for (let i = 0; i < trees; i++) { const k = Math.abs(Math.sin(x * 3.1 + y + i * 1.7)), p = at(((i + .5) / trees - .5) * (l - 1.2), (k - .5) * (w - 1.6)); for (const [e, o] of [[0, 1], [1, .8], [2, .62]]) s.tree(p[0] + e * .42 * Math.cos(i * 2.6 + x + e * 2), p[1] + e * .42 * Math.sin(i * 2.6 + x + e * 2), (1.5 + k * .8) * o, 1.2 + k * .3, 5, z + h + .2); }
}
// the slim lamp beside the planters: a small clear lantern on a white pole
function lantern(s, x, y, z) { s.rod([x, y, z], [x, y, z + 3.3], .055, plain, 7); s.kit.cyl(.1, .14, .5, 8, candle, x, z + 3.58, -y); s.kit.cyl(.17, .17, .07, 8, plain, x, z + 3.88, -y); }

function sails(s) {
  const ridges = [[644.7, 444.3, 712.3, 421.4], [666.1, 454.7, 733.3, 433.1], [687.8, 467.6, 755.4, 444.6], [708.5, 478.8, 776.4, 456], [730.1, 490.5, 798.3, 468.9]], feet = [];
  s.extra.push(tents({ ridges, peak: 55, sag: 40.3, valley: 36.4, eave: 28, first: 29.9, base: TOP, stays: [9.6, TOP + .4] }));
  // floodlights at the foot of the masts and between them, as in the photo of 2005, and a small red lamp on every mast
  const red = []; ridges.forEach(([a, b, c, d], k) => { const L = len([a, b], [c, d]), x = (c - a) / L, y = (d - b) / L, n = ridges[k + 1]; for (const [p, q, e, i] of [[a, b, 1, 0], [c, d, -1, 2]]) { red.push([p, q, 58]); s.kit.ball(.16, beacon, p, 57.9, -q, 6); for (const [u, v] of [[p + x * e * 1.6 - y * 1.5, q + y * e * 1.6 + x * 1.5], ...(n ? [[(p + n[i]) / 2, (q + n[i + 1]) / 2]] : [])]) { s.box(u, v, TOP + .1, .5, .4, .45, iron, Math.atan2(y, x)); feet.push([u, v, TOP + .7]); } } });
  s.sparks(red, { c: '#ff3a28', size: .8 });
  s.sparks(feet, { c: '#cfe0ff', size: 1.6, power: .9 });
}

// The glass roofs over the doors on the street side, and the round kiosk
function street(s) {
  const bubble = (x, y, r, z, h) => { const prof = Array.from({ length: 7 }, (_, i) => { const g = i / 6 * Math.PI / 2; return ring(x, y, Math.max(.05, Math.cos(g) * r), z + Math.sin(g) * h, 24); }); s.glass.loft(prof.map((q) => [...q, q[0]]), glass); for (let k = 0; k < 24; k += 2) for (let i = 0; i < 6; i++) s.kit.rod(prof[i][k], prof[i + 1][k], .06, frame, 4); for (const i of [0, 2, 4]) for (let k = 0; k < 24; k++) s.kit.rod(prof[i][k], prof[i][(k + 1) % 24], i ? .05 : .14, frame, 4); for (let k = 0; k < 24; k += 4) { const q = prof[0][k]; s.rod([q[0], -q[2], s.land.at(q[0], -q[2]) ?? 15.8], [q[0], -q[2], z], .14, plain, 8); } };
  bubble(...W(-33, 29.5), 9.4, 20, 4.2); bubble(...W(-19, 10), 6.6, 20, 3);
  // the long glass roof along the white wall, round at its end, on thin white posts
  const R = 4.6, H = 3.1, half = (g) => [...Array.from({ length: 9 }, (_, i) => [-27.4 - Math.cos(i / 8 * Math.PI / 2) * R * Math.cos(g), 60.5 + Math.sin(i / 8 * Math.PI / 2) * R * Math.cos(g)]).reverse(), ...[55, 50, 45, 40].map((v) => [-27.4 - R * Math.cos(g), v])].map(([u, v]) => { const [x, y] = W(u, v); return [x, 20 + Math.sin(g) * H, -y]; }), G = [0, .35, .7, 1.1, Math.PI / 2 - .01].map(half); s.glass.loft(G, glass).loft([...G].reverse(), glass);
  for (const [k, q] of G.entries()) for (let i = 0; i < q.length - 1; i++) { if (k < 4) s.kit.rod(q[i], q[i + 1], k ? .05 : .16, frame, k ? 4 : 6); if (k < 4) s.kit.rod(q[i], G[k + 1][i], .05, frame, 4); } for (const i of [2, 5, 9, 10, 11]) { const [x, , y] = G[0][i]; s.rod([x, -y, s.land.at(x, -y) ?? 15.8], [x, -y, 20], .14, plain, 8); }
  const K = [517, 362.5], z = s.land.at(...K) ?? 16.2, r = (R, h) => { const q = ring(...K, R, z + h, 24); return [...q, q[0]]; }; s.kit.loft([r(3.6, -.2), r(3.6, .9)], plain).loft([r(4.1, 3), r(4.4, 3.2), r(4.4, 3.7), r(3.4, 4.2), r(.05, 4.4)], plain); s.glass.loft([r(3.5, .9), r(3.5, 3)], glass); for (let k = 0; k < 24; k += 2) { const q = ring(...K, 3.5, 0, 24)[k]; s.rod([q[0], -q[2], z + .9], [q[0], -q[2], z + 3], .05, frame, 4); } s.solid(ring(...K, 3.6, 0, 8).map(([x, , y]) => [x, -y]), z + 4);
}

const GLOBES = [];
// a pair of clear globes on white poles, each round a white cylinder with the light in it
function globes(s, x, y, z, a) { const c = Math.cos(a) * .8, n = Math.sin(a) * .8; for (const [o, h] of [[0, 4.6], [1, 3.8]]) { const [p, q] = [x + c * o, y + n * o]; s.rod([p, q, z], [p, q, z + h], .06, plain, 8); s.kit.cyl(.12, .12, .4, 8, candle, p, z + h + .3, -q); s.kit.cyl(.13, .09, .1, 8, plain, p, z + h + .02, -q); GLOBES.push([p, z + h + .33, -q]); } s.lamp(x, y, z + 4.8, 4.8, { reach: 15, power: 1 }); s.solid([[x - .1, y], [x + c + .1, y + n]], z + 4, false); }
function bench(s, x, y, z, a) { s.box(x, y, z + .42, 2.1, .5, .07, wood, a); s.box(x - Math.sin(a) * .28, y + Math.cos(a) * .28, z + .5, 2.1, .07, .37, wood, a); const c = Math.cos(a), n = Math.sin(a); for (const o of [-.85, .85]) s.box(x + c * o - n * .05, y + n * o + c * .05, z, .07, .6, .42, iron, a).box(x + c * o - n * .335, y + n * o + c * .335, z + .42, .07, .04, .4, iron, a); s.solid([[x - c, y - n], [x + c, y + n]], z + .87, false); }

function furniture(s, lamp, seat) {
  for (const { p, r, a } of along(EDGE.slice(0, 7), 18, 11)) lamp(p[0] + r[0] * 1.1, p[1] + r[1] * 1.1, DECK, a); for (const { p, r, a } of along(EDGE.slice(9), 18, 9)) if (p[0] > 872) lamp(p[0] + r[0] * 1.1, p[1] + r[1] * 1.1, DECK, a);
  for (const { p, r, a } of along(EDGE.slice(0, 7), 27, 31)) seat(p[0] + r[0] * 1.3, p[1] + r[1] * 1.3, DECK, a); for (const { p, r, a } of along(EDGE.slice(9), 27, 25)) if (p[0] > 872) seat(p[0] + r[0] * 1.3, p[1] + r[1] * 1.3, DECK, a);
  for (const [x, y] of [[494, 368], [586, 324.4]]) { const z = s.land.at(x, y) ?? 16, q = (R, h) => { const g = ring(x, y, R, z + h, 16); return [...g, g[0]]; }; s.kit.loft([q(.75, 0), q(1.05, .8), q(.9, .8), q(.85, .7), q(.05, .72)], { c: '#a29d92', r: .9, finish: FINISH.concrete }); s.kit.add(shrubBody(.6).scale(.5, .5, .5), pine[0], x, z + .8, -y); for (let j = 0; j < 7; j++) { const r = j ? .4 : .55, u = x + (j ? Math.cos(j * 1.05) * .42 : 0), v = y + (j ? Math.sin(j * 1.05) * .42 : 0); s.shrub(u, v, z + (j ? .7 : .85), r, r * 1.5); } s.kit.cyl(.84, .84, .04, 16, soil, x, z + .74, -y); s.solid([[x - .7, y - .7], [x + .7, y - .7], [x + .7, y + .7], [x - .7, y + .7]], z + 1); }
}
