// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Vancouver Harbour Heliport: a platform on piles off the rail yard, with four pads round a large square in the middle, and two
// bridges to the shore. Outline, height and bridges: the federal laser scan of 2016 and OpenStreetMap (via Overture, 2025). Sizes
// of the pads, two of 52 feet, two of 44 and a square of 90: the published data of aerodrome CBC7 at skyvector.com and
// ourairports.com, read 2026-12-23. Guessed: which pad lies where, all markings, the shelter and the small things around it.
// 3D made with: Claude Opus 5.6
import { FINISH } from '../../../src/world/site.js';
import { ramp } from './harbour-flight-centre.js';

const TOP = .95, C = [1086.1, 250.2], T = -.4224, U = [Math.cos(T), Math.sin(T)], V = [-Math.sin(T), Math.cos(T)], L = 45.2, W = 18;      // m: the deck above the sea, its middle, the way it runs, half its length and width
const P = (u, v, z = TOP) => [C[0] + U[0] * u + V[0] * v, C[1] + U[1] * u + V[1] * v, z], xy = (u, v) => P(u, v).slice(0, 2);
// middle along the platform, middle across it, half a side, number
const PADS = [[-37.7, 8.6, 6.7, 4], [-22.4, 8.6, 7.9, 3], [22.4, 8.6, 7.9, 2], [37.7, 8.6, 6.7, 1]], SQUARE = [0, 3, 13.7];
const plain = { c: '#a3a6a5', r: .65, m: .3, finish: FINISH.ribs, run: T }, deck = { c: '#8b8983', r: .92, finish: FINISH.concrete }, pad = { c: '#5b5f61', r: .94, finish: FINISH.concrete }, paint = { c: '#e9e8e2', r: .75 }, yellow = { c: '#e0b02c', r: .75 }, concrete = { c: '#a19e96', r: .9, finish: FINISH.concrete }, steel = { c: '#a9b0b3', r: .4, m: .7 }, tube = { c: '#a3a7a8', r: .3, m: .75 }, white = { c: '#e4e6e3', r: .55 }, trim = { c: '#3f4a50', r: .5, m: .3 }, red = { c: '#c8402c', r: .55 }, clear = { c: '#cfe3e2', r: .05 }, wood = { c: '#8a6a4a', r: .8, finish: FINISH.slats }, light = { c: '#fff1d6', r: .4, glow: 1.1 };

export const at = { x: C[0], y: C[1], radius: 60 };
// the helicopter that anyone can fly stands here, looking out over the harbour
const [px, py] = PADS[1], HOME = P(px, py), BERTH = { x: HOME[0], y: HOME[1], z: TOP, a: T + Math.PI / 2, ground: true, name: 'Harbour heliport' };

// what is painted on a pad: a frame, a ring, the letter, and its number at the edge towards the shore
const ring = (u, v, r) => Array.from({ length: Math.round(r * 6) + 1 }, (_, i, a = i * Math.PI * 2 / Math.round(r * 6)) => xy(u + Math.cos(a) * r, v + Math.sin(a) * r)), frame = (u, v, h) => [[-h, -h], [h, -h], [h, h], [-h, h], [-h, -h]].map(([a, b]) => xy(u + a, v + b));
const DIGITS = { 1: [[[-.1, .35], [.12, .5], [.12, -.5]]], 2: [[[-.3, .3], [-.12, .48], [.14, .48], [.3, .28], [.24, .05], [-.3, -.46], [.33, -.46]]], 3: [[[-.3, .46], [.28, .46], [-.02, .1], [.2, .06], [.31, -.16], [.2, -.42], [-.08, -.48], [-.3, -.36]]], 4: [[[.16, -.5], [.16, .5], [-.32, -.18], [.34, -.18]]] };
const letter = (u, v, h, w) => [[[-.32, .5], [-.32, -.5]], [[.32, .5], [.32, -.5]], [[-.32 + w / h / 2, 0], [.32 - w / h / 2, 0]]].map((l) => ({ line: l.map(([a, b]) => xy(u + a * h, v + b * h)), width: w, style: paint }));
const marks = ([u, v, h, n]) => [...letter(u, v, 3, .42), ...(DIGITS[n] || []).map((l) => ({ line: l.map(([a, b]) => xy(u + h - 1.35 + a * 1.2, v - h + 1.5 + b * 1.4)), width: .2, style: paint })), { line: ring(u, v, h * .62), width: .34, style: yellow }, { line: frame(u, v, h - .45), width: .3, style: paint }];

export function build(s) {
  s.mooring(BERTH, 'helicopter'); s.clear([[-L - 1, -W - 1], [L + 1, -W - 1], [L + 1, W + 1], [-L - 1, W + 1]].map(([u, v]) => xy(u, v)));
  // --- the deck, in pieces that share their edges, with the markings cut into it ------------------------------------------
  const quad = (u0, u1, v0, v1, style) => { if (u1 - u0 > .01 && v1 - v0 > .01) { s.tri(P(u0, v0), P(u1, v0), P(u1, v1), style, .9); s.tri(P(u0, v0), P(u1, v1), P(u0, v1), style, .9); } }, all = [...PADS, SQUARE].sort((a, b) => a[0] - b[0]); let u = -L;
  for (const p of all) { const [m, v, h] = p; quad(u, m - h, -W, W, deck); quad(m - h, m + h, -W, v - h, deck); s.inlay(marks(p), () => quad(m - h, m + h, v - h, v + h, pad)); quad(m - h, m + h, v + h, W, deck); u = m + h; } quad(u, L, -W, W, deck);
  const rim = [[-L, -W], [L, -W], [L, W], [-L, W]].map(([a, b]) => xy(a, b)); rim.forEach((a, i) => { const b = rim[(i + 1) % 4]; s.panel([...a, TOP - .9], [...b, TOP - .9], [...b, TOP], [...a, TOP], concrete); s.walls.push(...a, ...b, TOP - .05); });
  for (let i = 0; i < 9; i++) for (const v of [-15, -5, 5, 15]) { const q = xy(-40 + i * 10, v); s.rod([...q, -8], [...q, TOP - .9], .38, concrete, 6); }
  // a low kerb where the deck ends over the water, painted yellow
  const kerb = (a, b) => s.coping([P(...a), P(...b)], .16, .22, yellow, { solid: false, sink: .02 }), E = .11; kerb([-L + E, -W + 6], [-L + E, W]); kerb([-L + .22, W - E], [L - .22, W - E]); kerb([L - E, W], [L - E, -W + 6]);

  // --- the two bridges to the shore, and the railing along that side --------------------------------------------------------
  const bridges = [[-37.95, 1045.7, 225.2], [18.6, 1095.6, 200.6]].map(([, x, y]) => { const d = [x - C[0], y - C[1]], m = d[0] * U[0] + d[1] * U[1]; return { m, foot: d[0] * V[0] + d[1] * V[1] }; });
  for (const { m, foot } of bridges) { const a = xy(m - 1.5, foot), b = xy(m + 1.5, foot); s.clear([xy(m - 2.6, -W - .9), xy(m + 2.6, -W - .9), xy(m + 2.6, foot + 3.2), xy(m - 2.6, foot + 3.2)]); ramp(s, [[...a, s.height(a)], [...b, s.height(b)]], [P(m - 1.5, -W), P(m + 1.5, -W)]);
    const on = (u, v) => { const p = xy(u, v); return [...p, s.height(p) + (v < foot ? .02 : 0)]; }, plate = [on(m - 1.5, foot - 2), on(m + 1.5, foot - 2), on(m + 1.5, foot), on(m - 1.5, foot)]; s.run([[plate[0], plate[1]], [plate[3], plate[2]]], plain, { under: .06 }); s.slab(plate.map(([x, y, z]) => [x, y, z - .05]), .1, { top: plain, edge: plain, under: plain }); }      // the shore bends away from the foot: a plate reaches over to it
  const rails = [[-L, bridges[0].m - 1.55], [bridges[0].m + 1.55, bridges[1].m - 1.55], [bridges[1].m + 1.55, L]]; for (const [a, b] of rails) for (let x = a, n = Math.max(1, Math.round((b - a) / 9)), i = 0; i < n; i++, x += (b - a) / n) s.railing([P(x, -W + .12), P(x + (b - a) / n, -W + .12)], 1.1, tube, 2.1); for (const e of [-1, 1]) s.railing([P(e * (L - .12), -W + .12), P(e * (L - .12), -W + 5.9)], 1.1, tube, 2);
  { // the western one has a roof of glass over it: the scan shows something that stands 6 m above the water there
    const { m, foot } = bridges[0], z0 = s.height(xy(m, foot)), n = 7, up = (t) => z0 + (TOP - z0) * t + 2.75, row = Array.from({ length: n + 1 }, (_, i) => i / n), V_ = (t) => foot + (-W - foot) * t; for (const t of row) { for (const e of [-1, 1]) s.rod(P(m + e * 1.62, V_(t), up(t) - 2.75), P(m + e * 1.62, V_(t), up(t)), .05, white, 5); s.rod(P(m - 1.62, V_(t), up(t)), P(m, V_(t), up(t) + .45), .045, white, 4); s.rod(P(m, V_(t), up(t) + .45), P(m + 1.62, V_(t), up(t)), .045, white, 4); }
    for (let i = 0; i < n; i++) for (const e of [-1, 1]) { const [a, b] = [row[i], row[i + 1]], q = [P(m + e * 1.8, V_(a), up(a) - .02), P(m + e * 1.8, V_(b), up(b) - .02), P(m, V_(b), up(b) + .48), P(m, V_(a), up(a) + .48)]; s.panel(...(e > 0 ? q : [...q].reverse()), clear, s.glass); s.rod(P(m + e * 1.62, V_(a), up(a)), P(m + e * 1.62, V_(b), up(b)), .045, white, 6); }
  }

  // --- a shelter to wait in, and what lies ready beside the pads ------------------------------------------------------------
  const box = (a, b, z, l, w, h, c) => s.box(...P(a, b, z), l, w, h, c, T), [sx, sy] = [-9.5, -14.6], hut = [[-4, -1.5], [4, -1.5], [4, 1.5], [-4, 1.5]].map(([a, b]) => [sx + a, sy + b]); hut.forEach(([a, b]) => s.rod(P(a, b), P(a, b, TOP + 2.7), .06, white, 8)); for (const a of [-1.33, 1.33]) s.rod(P(sx + a, sy - 1.5), P(sx + a, sy - 1.5, TOP + 2.7), .04, white, 6);
  for (const [i, j] of [[0, 1], [1, 2], [3, 0]]) { const a = hut[i], b = hut[j]; s.panel(P(...a, TOP + .92), P(...b, TOP + .92), P(...b, TOP + 2.45), P(...a, TOP + 2.45), clear, s.glass); for (const [p, q] of [[a, b], [b, a]]) s.panel(P(...p, TOP + .15), P(...q, TOP + .15), P(...q, TOP + .9), P(...p, TOP + .9), steel); s.rod(P(...a, TOP + .91), P(...b, TOP + .91), .025, white, 5); s.rod(P(...a, TOP + .15), P(...b, TOP + .15), .03, white, 5); s.walls.push(...xy(...a), ...xy(...b), TOP + 2.4); } s.slab([[-4.5, -2], [4.5, -2], [4.5, 2.2], [-4.5, 2.2]].map(([a, b]) => P(sx + a, sy + b, TOP + 2.95 + b * .06)), .2, { top: white, edge: trim, under: wood });
  box(sx, sy - 1, TOP + .42, 6.4, .45, .06, wood); for (const a of [-2.8, 0, 2.8]) box(sx + a, sy - 1, TOP, .08, .4, .42, trim); box(sx, sy + .2, TOP + 2.66, 4.5, .12, .06, light); s.lamp(...P(sx, sy), TOP + 2.6, 2.6, { reach: 9, power: .8 });
  for (const [a, b] of [[-29.8, -16.6], [11.5, -16.6], [31, -16.6]]) { box(a, b, TOP, .9, .5, 1.25, red); box(a, b, TOP + 1.25, .96, .56, .05, white); }                                    // fire hoses
  for (const [a, b] of [[-2.6, -15.8], [27.2, -16.2]]) { box(a, b, TOP + .42, 1.7, .9, .06, steel); for (const [c, d] of [[-.65, -.38], [.65, -.38], [-.65, .38], [.65, .38]]) s.rod(P(a + c, b + d - .04, TOP + .2), P(a + c, b + d + .04, TOP + .2), .2, trim, 8); s.rod(P(a - .82, b - .4, TOP + .45), P(a - .82, b - .4, TOP + 1.05), .02, steel, 5).rod(P(a - .82, b + .4, TOP + .45), P(a - .82, b + .4, TOP + 1.05), .02, steel, 5).rod(P(a - .82, b - .4, TOP + 1.05), P(a - .82, b + .4, TOP + 1.05), .02, steel, 5); }
  for (const [a, b, l, c] of [[-2.9, -15.9, .62, '#2f4f7c'], [-2.2, -15.6, .55, '#7a2f35'], [-2.3, -16.1, .5, '#33383b']]) box(a, b, TOP + .48, l, .34, .26, { c, r: .8 });                 // luggage
  // the windsock
  const mast = P(15.2, -16.8, TOP); s.rod(mast, [mast[0], mast[1], TOP + 6.4], .06, white, 8); s.solid([xy(15.1, -16.9), xy(15.3, -16.9), xy(15.3, -16.7), xy(15.1, -16.7)], TOP + 6); const sock = s.part((k) => { for (let i = 0; i < 5; i++) k.cyl(.36 - i * .045, .36 - (i + 1) * .045, .52, 14, { c: i % 2 ? '#f1efe9' : '#e2502f', r: .9 }, .3 + i * .52, 0, 0, 0, 0, -Math.PI / 2); }); sock.position.set(mast[0], TOP + 6.3, -mast[1]); let t = 0; s.moving.push((dt, m) => { t += dt; sock.rotation.set(0, (m.wind === 'east' ? Math.PI : 0) + Math.sin(t * .6 + 2) * .22 + Math.sin(t * 1.7) * .08, -.32 + Math.sin(t * 2.3) * .07); });
  // low lights along the edge, green as at every heliport, and round the pads
  const edge = [], N = 14; for (let i = 0; i <= N; i++) edge.push([-L + .5 + i * (2 * L - 1) / N, W - .5]); for (const e of [-1, 1]) for (const b of [-11, -4, 3, 10]) edge.push([e * (L - .5), b]); for (const [a, b] of edge) s.rod(P(a, b), P(a, b, TOP + .16), .07, trim, 8).box(...P(a, b, TOP + .16), .1, .1, .07, { c: '#4fdc8a', r: .4, glow: .9 }, T); s.sparks(edge.map(([a, b]) => P(a, b, TOP + .24)), { c: '#48ff9a', size: .9 });
  for (const [a, b] of [[-30.1, -17.2], [4, -17.2], [30.2, -17.2]]) { s.rod(P(a, b), P(a, b, TOP + 3.3), .05, trim, 8); box(a, b + .12, TOP + 3.25, .3, .36, .08, light); s.lamp(...P(a, b + .3), TOP + 3.2, 3.2, { reach: 14, power: 1 }); }
}
