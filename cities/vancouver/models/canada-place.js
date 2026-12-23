// Canada Place: the pier with its walk-round deck, the podium with the five sails, the round hall, the hall at the harbour
// end and the hotel at the street. Outlines and heights are read from the federal LiDAR (2016), finishes from photos (2022).
import * as THREE from 'three';
import { FINISH } from '../../../src/world/site.js';
import { tents } from '../../../src/world/tent.js';
import { hotel, W } from './canada-place-hotel.js';
import { entrance } from './canada-place-entrance.js';

const white = { c: '#d9dbd9', r: .5, finish: FINISH.panels }, plain = { c: '#e4e5e2', r: .45 }, shade = { c: '#9da2a3', r: .7, finish: FINISH.panels }, roof = { c: '#c3c4bf', r: .8 }, dark = { c: '#2a3338', r: .12, m: .2 }, groove = { c: '#8e9495', r: .6 };
const glass = { c: '#8fb3ba' }, green = { c: '#5fb79c' }, frame = { c: '#d5d8d7', r: .4 }, black = { c: '#252b2f', r: .4, m: .4 }, pane = { c: '#4f707c', r: .08, m: .35 };
const grey = { c: '#8a8a88', r: .85, finish: FINISH.slabs }, sand = { c: '#93877a', r: .9, finish: FINISH.slabs }, band = { c: '#80574c', r: .92, finish: FINISH.pavers }, jade = { c: '#2f7c6c', r: .18, m: .2 }, quay = { c: '#77756f', r: .95, finish: FINISH.concrete }, brick = { c: '#8b4a39', r: .85, finish: FINISH.tiles }, soil = { c: '#3a2f27', r: 1 };
const bench = { c: '#2f4a3c', r: .7, finish: FINISH.slats }, iron = { c: '#1c1f21', r: .5, m: .5 }, globe = { c: '#eef0ea', r: .15, glow: .9 }, bark = { c: '#4b3a2d', r: 1 }, pine = ['#2f4a2a', '#3b5833', '#48663a'].map((c) => ({ c, r: 1 })), metal = { c: '#d2d4d2', r: .35, m: .25 };

const N = null, DECK = 16.4, TOP = 24.9, QUAY = 4.2;
const kerb = { c: '#6a5b48', r: .9 };
const EDGE = [[486, 380.1], [560, 420], [640, 463.1], [700, 495.4], [768, 532], [860, 545.2], [957, 559], [963.7, 557.5], [967.2, 551.5], [963.5, 543.1], [880, 498.3], [790, 450], [700, 401.5], [611.9, 353.6]];   // the rim of the deck, from the street round the tip and back
const WHARF = [[492, 372.5], [489, 390], [560, 430.5], [615, 460], [700, 505.5], [768, 543], [860, 556.5], [957, 570], [974, 567], [978, 552], [968, 535], [880, 487.5], [800, 445.5], [700, 391.5], [640, 359], [617, 345]];
const HALL = [[583, 425], [642, 453], [672, 472], [688, 480], [736, 506], [766, 519], [776, 523.5], [790, 521.5], [798, 519], [806, 462], [774, 443], [692, 400], [662, 383], ...[[68, 1], [68, 8.3], [1.1, 8.3], [-.1, 12.1], [-14.9, 24.3], [-21.1, 37], [-21.1, 65.5], [10.2, 65.5], [10.2, 71]].map((p) => W(...p))];
const END = [[812, 532], [876, 541], [887, 539.6], [896, 536.8], [901.8, 533], [904.4, 527.8], [903, 521.6], [896.5, 514], [876, 501.5], [852, 487], [824, 470], [812, 463.5]];

export const at = { x: 730, y: 450, radius: 330 };

const area = (p) => p.reduce((a, q, i) => { const r = p[(i + 1) % p.length]; return a + (q[0] * r[1] - r[0] * q[1]) / 2; }, 0);
// moves every side of an outline inwards by d
const inset = (poly, d) => { const p = area(poly) < 0 ? [...poly].reverse() : poly, N = p.length, dir = (i) => { const a = p[i], b = p[(i + 1) % N], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; }; return p.map((q, i) => { const a = dir((i + N - 1) % N), b = dir(i), k = Math.max(.5, 1 + a[0] * b[0] + a[1] * b[1]); return [q[0] + (a[0] + b[0]) / k * d, q[1] + (a[1] + b[1]) / k * d]; }); };
const P = ([x, y], z) => [x, z, -y], ring = (x, y, r, z, n = 40) => Array.from({ length: n }, (_, i) => [x + Math.cos(i / n * Math.PI * 2) * r, z, -y - Math.sin(i / n * Math.PI * 2) * r]);
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), len = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
// points every `step` metres along a line, with the heading and the direction to its right
const along = (line, step, from = step / 2) => { const o = []; let d = from; for (let i = 0; i < line.length - 1; i++) { const [a, b] = [line[i], line[i + 1]], L = len(a, b), u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; for (; d < L; d += step) o.push({ p: [a[0] + u[0] * d, a[1] + u[1] * d], a: Math.atan2(u[1], u[0]), r: [u[1], -u[0]] }); d -= L; } return o; };

export function build(s) {
  grounds(s); gallery(s); podium(s); end(s); hotel(s); sails(s); entrance(s); street(s); furniture(s);
}

function grounds(s) {
  // where the pier meets the street, then the deck all the way round
  s.ground([[471, 372, N], [512, 354, N], [554, 334.5, N], [596, 315, N], [604, 335, 16.1], [611.9, 353.6, DECK], [586, 338.5, 15.75], [548, 347, 15.95], [530, 366, 16.3], [486, 380.1, DECK]], grey, { under: 1 });
  s.ground([...EDGE, [586, 338.5], [548, 347], [530, 366]].map(([x, y]) => [x, y, x === 586 ? 15.75 : x === 548 ? 15.95 : x === 530 ? 16.3 : DECK]), grey, { under: 1 });
  s.ground([...WHARF.slice(1).map((p) => [...p, QUAY])], quay); s.clear(WHARF);
  s.ledges(plain); s.railing([[497, 386.1], ...EDGE.slice(1)].map((p) => [...p, DECK]), 1.12, plain, 1.8);      // open to the walk along the basin
  s.coping([...WHARF.slice(1), WHARF[1]].map((p) => [...p, QUAY]), .45, .4, kerb);      // the timber that stops wheels at the edge of the quay
  // paving: a strip of green glass along the west side; pale slabs framed with brick at the harbour end
  s.overlay([[492, 377], [560, 414], [640, 457.5], [700, 490], [768, 526.6], [806, 534.5]], .5, jade);
  s.face([[806, 534.3, DECK + .012], [874, 544.2, DECK + .012], [954, 555.6, DECK + .012], [961, 554.4, DECK + .012], [963.4, 550.9, DECK + .012], [960.8, 545.4, DECK + .012], [906, 516, DECK + .012], [878, 500.6, DECK + .012], [876, 501.5, DECK + .012], [903, 521.6, DECK + .012], [904.4, 527.8, DECK + .012], [896, 536.8, DECK + .012], [876, 541, DECK + .012], [812, 532, DECK + .012]], sand);
  for (const l of [[[878, 541.5], [954, 552.4], [960, 548], [908, 520]], [[906, 531], [930, 536.4], [954, 548.6]], [[912, 543.4], [930, 536.4], [918, 525.6]], [[934, 546.8], [942, 542], [936, 535]]]) s.overlay(l, 1.7, band, .02);
}

// Under the deck, on both sides: a glazed gallery over an open quay, on white columns
function gallery(s) {
  const back = { c: '#a99e88', r: .9, glow: .75 }, high = { c: '#6d6a62', r: .9, glow: .5 }, bulbs = [];      // the lit gallery behind its glass, seen across the water in photos; how it is furnished is not known
  const side = (line) => { for (let i = 0; i < line.length - 1; i++) {
    const [a, b] = [line[i], line[i + 1]], L = len(a, b), r = [(b[1] - a[1]) / L, -(b[0] - a[0]) / L], q = (p, d, z) => [p[0] + r[0] * d, p[1] + r[1] * d, z];        // r points in, under the deck
    s.panel(q(b, .2, 11.4), q(a, .2, 11.4), q(a, .2, 15.4), q(b, .2, 15.4), glass, s.glass).panel(q(b, 4.5, 11.3), q(a, 4.5, 11.3), q(a, 4.5, 15.3), q(b, 4.5, 15.3), back).panel(q(a, .2, 11.35), q(b, .2, 11.35), q(b, 4.5, 11.35), q(a, 4.5, 11.35), high).panel(q(b, .2, 15.2), q(a, .2, 15.2), q(a, 4.5, 15.2), q(b, 4.5, 15.2), high); s.panel(q(b, 0, 10.2), q(a, 0, 10.2), q(a, 0, 11.4), q(b, 0, 11.4), plain); s.panel(q(a, 0, 10.2), q(b, 0, 10.2), q(b, 9, 10.2), q(a, 9, 10.2), shade); s.panel(q(b, 8, QUAY), q(a, 8, QUAY), q(a, 8, 10.2), q(b, 8, 10.2), shade);
    for (let d = 1.5; d < L; d += 3) { const p = mix(a, b, d / L); s.rod(q(p, .1, 11.4), q(p, .1, 15.4), .07, frame, 4); } for (const z of [12.7, 14]) s.rod(q(a, .12, z), q(b, .12, z), .05, frame, 4);
    for (let d = 4; d < L; d += 8.4) { const p = mix(a, b, d / L); s.rod(q(p, .7, QUAY), q(p, .7, 10.2), .42, plain, 10); bulbs.push(q(p, 4, 9.9)); if (Math.round(d / 8.4) % 2) { const m = q(p, 4, 9.9); s.lamp(...m, 5.7, { reach: 11, power: .7, glow: false }); } if (Math.round(d / 8.4) % 3 === 1) { const m = mix(a, b, Math.min(1, (d + 3) / L)); s.panel(q(m, 7.9, QUAY), q(p, 7.9, QUAY), q(p, 7.9, 8.6), q(m, 7.9, 8.6), black); } }
  } }; side(EDGE.slice(0, 7)); side([...EDGE.slice(8, -1), [644.4, 371.3]]); s.sparks(bulbs, { c: '#ffe6c0', size: .9, power: .8 });
  const [a, b, c] = [EDGE[6], EDGE[7], EDGE[8]]; for (const [p, q] of [[a, b], [b, c], [c, EDGE[9]]]) s.panel([...q, QUAY], [...p, QUAY], [...p, 15.4], [...q, 15.4], white);
}

// White panel walls from the deck up to the roof terrace, planters along its rim, green glass vaults over the doors
function podium(s) {
  s.prism(HALL, DECK - 1, TOP, white, { solid: true, top: roof }); s.prism([[789, 521.8], [798, 520], [812, 532], [812, 463.5], [805, 461.5]], DECK - .5, 21.5, white, { solid: true, top: roof });
  const west = [[583, 425], [642, 453], [672, 472], [688, 480], [736, 506], [766, 519]], east = [[806, 462], [774, 443], [692, 400], [662, 383]];
  const windows = (line, z0, z1) => { for (let i = 0; i < line.length - 1; i++) { const [a, b] = [line[i], line[i + 1]], L = len(a, b), r = [(b[1] - a[1]) / L * -.06, (b[0] - a[0]) / L * .06], q = (p, z) => [p[0] + r[0], p[1] + r[1], z]; s.panel(q(b, z0), q(a, z0), q(a, z1), q(b, z1), dark); for (let d = 0; d < L; d += 2.4) { const p = mix(a, b, d / L); s.rod(q(p, z0), q(p, z1), .06, frame, 4); } } };
  windows([[590, 428.3], [642, 453], [650, 458]], DECK + .3, DECK + 3); windows(east, DECK + .5, DECK + 2.9); windows([[688, 480], [736, 506], [760, 516.4]], DECK + .2, DECK + 2.8);
  // two rows of quarter-round glass, the upper one set back
  const vault = (a, b, z, r, out) => { const L = len(a, b), n = Math.round(L / 2.1), o = [-(b[1] - a[1]) / L, (b[0] - a[0]) / L], at = (t, g) => { const p = mix(a, b, t), d = out + Math.cos(g) * r; return [p[0] + o[0] * d, p[1] + o[1] * d, z + Math.sin(g) * r * .95]; }, G = [0, .32, .64, .96, 1.28, Math.PI / 2];
    for (let i = 0; i <= n; i++) for (let k = 0; k < 5; k++) { s.rod(at(i / n, G[k]), at(i / n, G[k + 1]), .07, frame, 5); if (i < n) s.panel(at((i + 1) / n, G[k]), at(i / n, G[k]), at(i / n, G[k + 1]), at((i + 1) / n, G[k + 1]), green, s.glass); }
    for (const g of [0, .64]) s.rod(at(0, g), at(1, g), .07, frame, 5); for (const t of [0, 1]) for (let k = 0; k < 5; k++) s.raw([at(t, G[k]), at(t, G[k + 1]), [...mix(a, b, t).map((v, i) => v + o[i] * out), z]].flatMap(([x, y, h]) => [x, h, -y]), green, s.glass); };
  for (const [a, b] of [[[691, 481.6], [734, 504.9]], [[600, 433], [639, 451.6]]]) { vault(a, b, 19.4, 2.8, 0); vault(mix(a, b, .06), mix(a, b, .94), 22, 2.2, -.1); }
  // roof buildings between the hotel and the sails, and the hall below the sails
  s.prism([[600, 422], [628, 435.5], [643, 443], [711, 419], [694, 412], [672, 401], [652, 408], [640, 411]], TOP, 29.5, white, { top: metal });
  s.prism([[643, 443], [728, 489.5], [764, 503.5], [798, 468.5], [711, 420]], TOP, 27.6, white, { top: roof });
  // the round hall behind the last sail
  const X = 790.5, Y = 481, R = 15.6, rows = [[R, TOP], [R, 36.6], [R - .25, 37.8], [R - 1.1, 38.8], [R - 2.6, 39.5], [R - 6, 40], [.1, 40.3]]; s.kit.loft(rows.map(([r, z]) => [...ring(X, Y, r, z), ring(X, Y, r, z)[0]]), plain);
  for (const z of [27.8, 31, 34.2]) s.kit.torus(R + .02, .09, groove, X, z, -Y, Math.PI / 2, 0, Math.PI * 2, 48); s.kit.torus(R + .1, .28, plain, X, 36.9, -Y, Math.PI / 2, 0, Math.PI * 2, 48);
  // planters with small pines along the rim, rails between them
  const rim = (line, z, step) => { for (const { p, a, r } of along(line, step, 9)) planter(s, p[0] + r[0] * 1.5, p[1] + r[1] * 1.5, z, 9.5, 2.5, 1.25, a, 3); s.railing(line.map((q) => [...q, z]), 1.1, plain, 2.2); };
  rim(west, TOP, 21); rim(east, TOP, 21); s.panel([671, 472.2, 18], [667.6, 470, 18], [667.6, 470, 22], [671, 472.2, 22], groove);
}

function planter(s, x, y, z, l, w, h, a, trees) {
  s.box(x, y, z, l, w, h, brick, a); s.box(x, y, z + h, l + .25, w + .25, .22, plain, a); s.box(x, y, z + h + .2, l - .3, w - .3, .06, soil, a); const c = Math.cos(a), n = Math.sin(a);
  for (let i = 0; i < trees; i++) { const t = ((i + .5) / trees - .5) * (l - 1.5), k = Math.abs(Math.sin(x * 3.1 + y + i * 1.7)), H = 2 + k * 1.8, px = x + c * t, py = y + n * t, lean = .5 * Math.sin(x + i * 2.3); s.rod([px, py, z + h], [px + lean, py + lean * .3, z + h + H * .8], .09, bark, 5); for (let j = 0; j < 13; j++) { const g = j * 2.4 + k * 6, u = j / 12, d = j ? (.35 + .95 * Math.abs(Math.sin(j * 1.9 + k * 5))) * (1.15 - u * .75) : 0; s.kit.add(blob(), pine[j % 3], px + lean * (.5 + .5 * u) + Math.cos(g) * d, z + h + H * (.5 + .58 * u), -(py + lean * .3 + Math.sin(g) * d), .25 * Math.sin(j), g, .25 * Math.cos(j * 2)); } }
}
let BLOB;
// a flattened, uneven clump of needles
function blob() {
  if (BLOB) return BLOB; BLOB = new THREE.SphereGeometry(.62, 7, 5); const p = BLOB.attributes.position;
  for (let i = 0; i < p.count; i++) { const k = .82 + .36 * Math.abs(Math.sin(p.getX(i) * 9 + p.getZ(i) * 7)); p.setXYZ(i, p.getX(i) * k, p.getY(i) * .6 * k, p.getZ(i) * k); }
  BLOB.computeVertexNormals(); return BLOB;
}

// The hall at the harbour end: a rounded white roof over a band of windows, green glass round its nose
function end(s) {
  const p = END, r = (d, z) => inset(p, d).map((q) => [...q, z]), wall = (A, B, style) => A.forEach((a, i) => { const j = (i + 1) % A.length; s.panel(a, A[j], B[j], B[i], style); });
  wall(r(0, DECK), r(0, DECK + .9), brick); s.solid(p, 27); const nose = (a, b) => a[0] > 874 && b[0] > 874, A = r(0, DECK + .9), W = r(0, 19.2), S = r(1, 21.3), T = r(4.4, 21.7);
  A.forEach((a, i) => { const j = (i + 1) % A.length; if (nose(a, A[j])) { s.panel(a, A[j], W[j], W[i], pane); s.curtain(a, A[j], W[i], W[j], { bay: 1.5, row: 1.2, glass: green, frame }); s.panel(W[i], W[j], S[j], S[i], green, s.glass); s.panel(S[i], S[j], T[j], T[i], green, s.glass); s.rod(W[i], S[i], .06, frame, 5); s.rod(S[i], T[i], .06, frame, 5); s.panel(r(3, 17)[i], r(3, 17)[j], T[j], T[i], shade); } else { s.panel(a, A[j], W[j], W[i], dark); const L = len(a, A[j]); for (let d = 0; d < L; d += 1.9) { const q = mix(a, A[j], d / L), v = mix(W[i], W[j], d / L); s.rod(q, v, .05, frame, 4); } } });
  // the white roof swells up from the eave and over the crown
  const skin = [[0, 19.2], [.05, 20.2], [.7, 21.1], [2, 21.5], [4.5, 21.6]].map(([d, z]) => r(d, z)), crown = [[4.6, 21.6], [4.6, 24.6], [5, 25.3], [6.2, 25.9], [8.4, 26.4], [12, 26.75]].map(([d, z]) => r(d, z));
  const rows = (R, skip) => { for (let k = 0; k < R.length - 1; k++) R[k].forEach((a, i) => { const j = (i + 1) % R[k].length; if (skip && nose(a, R[k][j])) return; s.panel(a, R[k][j], R[k + 1][j], R[k + 1][i], metal); }); }; rows(skin, true); rows(crown, false); s.face(r(12, 26.75), metal);
  const V = r(4.55, 22.2), U = r(4.55, 24.2); V.forEach((a, i) => { const j = (i + 1) % V.length; if (nose(a, V[j])) { s.panel(a, V[j], U[j], U[i], dark); } });
}

function sails(s) {
  const ridges = [[644.7, 444.3, 712.3, 421.4], [666.1, 454.7, 733.3, 433.1], [687.8, 467.6, 755.4, 444.6], [708.5, 478.8, 776.4, 456], [730.1, 490.5, 798.3, 468.9]], feet = [];
  s.extra.push(tents({ ridges, peak: 55, sag: 40.3, valley: 36.4, eave: 28, first: 29.9, base: TOP, stays: [9.6, TOP + .4] }));
  // floodlights at the foot of the masts, as in the photo of 2005
  for (const [a, b, c, d] of ridges) { const L = len([a, b], [c, d]), x = (c - a) / L, y = (d - b) / L; for (const [p, q, e] of [[a, b, 1], [c, d, -1]]) for (const o of [-1.5, 1.5]) { const f = [p + x * e * 1.6 - y * o, q + y * e * 1.6 + x * o, TOP + .1]; s.box(...f, .5, .4, .45, iron, Math.atan2(y, x)); feet.push([f[0], f[1], f[2] + .6]); } }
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

function furniture(s) {
  const lamp = (x, y, z) => { for (const [o, h] of [[0, 4.6], [.9, 3.9]]) { s.rod([x + o, y, z], [x + o, y, z + h], .06, plain, 8); s.kit.ball(.36, globe, x + o, z + h + .3, -y, 10); } s.solid([[x - .1, y], [x + 1, y]], z + 4, false); };
  const seat = (x, y, z, a) => { s.box(x, y, z + .42, 2.1, .5, .07, bench, a); s.box(x - Math.sin(a) * .28, y + Math.cos(a) * .28, z + .5, 2.1, .07, .45, bench, a); const c = Math.cos(a), n = Math.sin(a); for (const o of [-.85, .85]) s.box(x + c * o, y + n * o, z, .07, .5, .44, iron, a); s.solid([[x - c, y - n], [x + c, y + n]], z + .95, false); };
  for (const { p, r } of along(EDGE.slice(0, 7), 27, 20)) lamp(p[0] + r[0] * 1.1, p[1] + r[1] * 1.1, DECK); for (const { p, r } of along(EDGE.slice(9), 27, 14)) if (p[0] > 830) lamp(p[0] + r[0] * 1.1, p[1] + r[1] * 1.1, DECK);
  for (const { p, r, a } of along(EDGE.slice(0, 7), 27, 31)) seat(p[0] + r[0] * 1.3, p[1] + r[1] * 1.3, DECK, a); for (const { p, r, a } of along(EDGE.slice(9), 27, 25)) if (p[0] > 830) seat(p[0] + r[0] * 1.3, p[1] + r[1] * 1.3, DECK, a);
  for (const [x, y, l, w, a] of [[922, 533.5, 5, 5, .5], [936, 541, 6.5, 4, .5], [920, 543.6, 3.4, 3.4, .15], [928, 525.2 + 4, 3.4, 3.4, .5]]) { planter(s, x, y, DECK, l, w, 1.1, a, l > 4 ? 2 : 1); const c = Math.cos(a) * l / 2, n = Math.sin(a) * l / 2, e = Math.cos(a) * w / 2, f = Math.sin(a) * w / 2; s.solid([[x - c + f, y - n - e], [x + c + f, y + n - e], [x + c - f, y + n + e], [x - c - f, y - n + e]], DECK + 1.3); }
  for (const [x, y] of [[494, 368], [586, 324.4]]) { const z = s.land.at(x, y) ?? 16, q = (R, h) => { const g = ring(x, y, R, z + h, 16); return [...g, g[0]]; }; s.kit.loft([q(.75, 0), q(1.05, .8), q(.9, .8), q(.85, .7), q(.05, .72)], { c: '#a29d92', r: .9, finish: FINISH.concrete }); for (let j = 0; j < 4; j++) s.kit.ball(.38, pine[j % 3], x + Math.cos(j * 1.6) * .4, z + .95, -y - Math.sin(j * 1.6) * .4, 7); s.solid([[x - .7, y - .7], [x + .7, y - .7], [x + .7, y + .7], [x - .7, y + .7]], z + 1); }
}
