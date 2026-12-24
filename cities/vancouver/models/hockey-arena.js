// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The hockey arena on Expo Boulevard (1995), between the two viaducts: a pale shallow dome over a ring of glass and louvres that dark piers cut
// into bays, a sharp wing to the north, offices with a blue tower on the street in the east.
// Measured in the 2016 federal laser scan: the ring (a rounded rectangle of 119 by 91 m, turned 10 degrees), the curve of the dome up to 42.4 m, the
// comb on top at 44.9 m, wing 38.55 m, offices 28.9 m, blue tower 38.05 m, stair tower 32.6 m, terraces at 9.46 and 17.7 m, the stair in the south.
// Photos on Wikimedia Commons, looked at 2026-12-24: "Rogers Arena (Vancouver).jpg", Quintin Soloviev, 2026 (roof, offices, blue tower, banners), "Rogers
// Arena, Vancouver (2012).JPG", Another Believer, and "Rogers Arena.jpg", Hucul002, 2011 (north side: bays, windows, louvres, wing).
// Guessed: the west side, doors, heights of the window rows to about 30 cm, everything indoors, the terraces' railings. The gates of 1995 in the west are gone, a
// residential tower stands there. Name, emblem and banners are our own joke, no team, no sponsor. 3D made with: Claude Opus 5.6
import { FINISH } from '../../../src/world/site.js';
import { Front, frame, near, pick, rnd } from '../../../src/world/front.js';
import { row } from '../../../src/world/groundfloor.js';
import { canopy, glassFront } from '../../../src/world/lobby.js';
import { letters, textWidth } from '../../../src/world/oldfront.js';

const C = [889.8, -751], T = -.18, EDGE = 29.65, DECK = 17.72, LOW = 9.46, BAYS = 36, SUB = 4;
export const at = { x: 889, y: -745, radius: 88 }, overGround = true;      // Expo Boulevard's sidewalk goes on below the terrace

const steel = { c: '#8f9393', r: .55, m: .2, finish: FINISH.cladding }, plain = { c: '#8a8e8e', r: .6, m: .15 }, louvre = { c: '#83888a', r: .55, m: .25, finish: FINISH.slats }, dark = { c: '#3b3f43', r: .6, m: .15 }, slit = { c: '#272a2d', r: .7 }, gutter = { c: '#b9bebf', r: .45, m: .3 }, base = { c: '#8d8b85', r: .92, finish: FINISH.courses }, cast = { c: '#9b978e', r: .92, finish: FINISH.concrete }, floor = { c: '#a5a099', r: .92, finish: FINISH.slabs }, tar = { c: '#77787a', r: .95 }, gravel = { c: '#a7a59f', r: .96 }, shutter = { c: '#c3b48f', r: .7, finish: FINISH.slats };
const membrane = { c: '#b4c1c7', r: .62 }, blue = { c: '#2456b4', r: .5, m: .1, finish: FINISH.cladding, glow: .035 }, frameOf = { c: '#73788a', r: .5, m: .3 }, silver = { c: '#c9cdce', r: .35, m: .5 }, red = { c: '#e8262c', r: .5, glow: 1 }, white = { c: '#eef0ee', r: .7, glow: .3 }, navy = { c: '#16264f', r: .8, glow: .06 }, green = { c: '#1f8a55', r: .8, glow: .1 }, bulb = { c: '#fff4dc', r: .4, glow: 1.2 };
const panes = [{ c: '#9c7f56', r: .12, m: .1, glow: .42 }, { c: '#2d3338', r: .08, m: .5 }, { c: '#383f47', r: .08, m: .5 }, { c: '#434a56', r: .1, m: .45 }], bluish = [{ c: '#5a7fae', r: .12, m: .2, glow: .35 }, { c: '#2b3f63', r: .08, m: .5 }, { c: '#31486f', r: .08, m: .5 }];

// a point on the ring, g metres outside of it, and the ring cut into equal pieces
const shape = (a, b, n, g = 0) => (w) => { const c = Math.cos(w), s = Math.sin(w), x = (a + g) * Math.sign(c) * Math.abs(c) ** (2 / n), y = (b + g) * Math.sign(s) * Math.abs(s) ** (2 / n); return [C[0] + x * Math.cos(T) - y * Math.sin(T), C[1] + x * Math.sin(T) + y * Math.cos(T)]; };
const RING = (() => { const p = shape(59.7, 45.4, 3.12), N = 7200, L = [0]; let q = p(0); for (let i = 1; i <= N; i++) { const r = p(i / N * 2 * Math.PI); L.push(L[i - 1] + Math.hypot(r[0] - q[0], r[1] - q[1])); q = r; } const out = []; let k = 0; for (let i = 0; i < BAYS * SUB; i++) { while (L[k] < L[N] * i / (BAYS * SUB)) k++; out.push(p(k / N * 2 * Math.PI)); } return out; })();
const piece = (i) => frame(RING[i % RING.length], RING[(i + 1) % RING.length]), wall = (a, b) => frame(a, b), part = (f, a, b) => { const v = (u, z, d) => f(a + u, z, d); v.l = b - a; v.a = f.a; return v; };

// outlines measured in the scan
const WING = [[855.5, -702.5], [887.5, -677.5], [890, -690], [906, -691.5], [927, -707], [924.5, -712.5], [917, -712.6], [862, -706]], OFFICE = [[925.5, -803.5], [957.4, -803.5], [958.4, -743.5], [946, -744.2], [943, -765], [937, -778], [925.5, -789]], TOWER = [[945, -783], [949, -787.6], [957.75, -787.6], [958.1, -771], [949.5, -771], [944.5, -779]], STAIR = [[925.7, -803.3], [943.5, -803.3], [936, -793], [925.7, -793]], REAR = [[826.6, -729], [832.5, -716.5], [840, -714], [840, -748], [834.5, -748]], REST = [[826.8, -777], [829.5, -769], [838, -779], [833, -784.3]];

export function build(s) {
  const F = new Front(s); dome(s); comb(s); ring(s, F); wing(s, F); offices(s, F); decks(s, F); boxes(F); F.done();
  s.solid(RING.filter((_, i) => i % 4 === 0), EDGE); s.solid(WING, 38); s.solid(OFFICE, 28);
}

// the dome: rings of equal height from the scan, smooth over each other
function dome(s) {
  const K = [[29.62, 60.1, 45.8, 3.12], [30.3, 59.2, 44.8, 3.12], [32, 56.9, 42.1, 3.15], [34, 54.2, 38.6, 3.1], [36, 50.4, 34.4, 3.1], [38, 45.8, 29.2, 3.3], [39.2, 42.6, 25.6, 3.6], [40.2, 39.2, 22, 3.9], [41.2, 34, 16.8, 4], [41.9, 28, 11.5, 3.6], [42.3, 19, 6.5, 3], [42.42, 9, 2.5, 2.4], [42.45, .05, .05, 2]], N = 96;
  s.kit.loft(K.map(([z, a, b, n]) => { const p = shape(a, b, n); return Array.from({ length: N + 1 }, (_, i) => { const [x, y] = p(i / N * 2 * Math.PI); return [x, z, -y]; }); }).reverse(), membrane);
}

// ten dark trestles with slats across them on top of the dome
function comb(s) {
  const c = Math.cos(T), n = Math.sin(T), q = (u, v, z) => [891 + u * c - v * n, -751.3 + u * n + v * c, z], F = new Front(s), l = 14.9;
  for (let i = 0; i < 10; i++) { const u = -l + .4 + i * (2 * l - .8) / 9, a = q(u, -3.7, 0), b = q(u, 3.7, 0), f = frame(a, b); F.shape(f, [[1.6, 42.2], [5.8, 42.2], [f.l, 44.5], [f.l, 44.75], [0, 44.75], [0, 44.5]], -.09, .09, dark).shape(frame(b, a), [[1.6, 42.2], [5.8, 42.2], [f.l, 44.5], [f.l, 44.75], [0, 44.75], [0, 44.5]], .09, .1, dark); }
  for (let k = 0; k < 9; k++) { const v = -3.5 + k * .875, f = frame(q(-l, v, 0), q(l, v, 0)); F.block(f, 0, 44.75, f.l, 44.92, -.16, .16, dark, { back: true }); } F.done();
}

// which bays stand free: the others are inside the wing, the offices or behind the tower in the west
const covered = (k) => k >= 8 && k <= 12 || k >= 32 || k === 0 || k === 1, tall = (k) => k >= 24 && k <= 31 || k >= 4 && k <= 7;
function ring(s, F) {
  for (let k = 0; k < BAYS; k++) {
    if (covered(k)) continue; const list = Array.from({ length: SUB }, (_, j) => piece(k * SUB + j)), low = Math.min(...list.map((f) => s.height(f(0, 0, 1).slice(0, 2)))) - .8;
    list.forEach((f, j) => {
      const L = f.l, id = k * SUB + j, out = tall(k) ? 2 : 0, in_ = (z) => -.45 * Math.max(0, (z - 24.3) / 4.6);
      // the foot: pale blocks, small windows, doors for the trucks on Expo Boulevard
      const gate = k >= 14 && k <= 16 && (j === 1 || j === 2), y = s.height(f(L / 2, 0, 1).slice(0, 2)), win = !gate && (j === 1 || j === 2) && !tall(k); if (tall(k)) { const a = f(0, 0, 0), b = f(L, 0, 0), m = (q) => { const d = Math.hypot(q[0] - C[0], q[1] - C[1]); return [q[0] + (q[0] - C[0]) / d * out, q[1] + (q[1] - C[1]) / d * out]; }, g = frame(m(a), m(b)); F.rect(g, 0, low, g.l, 14.3, 0, base).quad([...m(a), 14.3], [...m(b), 14.3], [b[0], b[1], 14.3], [a[0], a[1], 14.3], cast).rect(f, 0, 14.3, L, DECK, 0, base); if (k === 4 || k === 31) { const [p, e] = k === 4 && j === 0 ? [a, m(a)] : k === 31 && j === 3 ? [m(b), b] : []; if (p) F.rect(frame(...(k === 4 ? [p, e] : [p, e])), 0, low, 2, 14.3, 0, base); } if (k === 7 && j === 3) F.rect(frame(m(b), b), 0, low, 2, 14.3, 0, base); if (k === 24 && j === 0) F.rect(frame(a, m(a)), 0, low, 2, 14.3, 0, base); }
      else if (gate) { F.hole(f, 0, low, L, 11.4, [j === 1 ? .35 : 0, y, j === 1 ? L : L - .35, y + 4.4], .4, { wall: base, side: plain, pane: shutter }); F.rect(f, 0, 11.4, L, DECK, 0, base); }
      else F.rect(f, 0, low, L, 11.4, 0, base); if (win || gate) F.block(f, .5, 11.8, L - .5, 13.7, 0, .07, pick(panes, .2, id, 1), { back: false }).block(f, .7, 15.5, L - .7, 16.3, 0, .07, panes[1], { back: false }); if (!tall(k) && !gate) F.rect(f, 0, 11.4, L, DECK, 0, base);
      // two rows of glass, louvres between and above them, a pale gutter
      const e = -.25; F.quad(f(0, DECK, 0), f(L, DECK, 0), f(L, DECK, e), f(0, DECK, e), plain).rect(f, 0, DECK, L, 20.5, e, pick(panes, .5, id, 2)).rect(f, 0, 20.5, L, 21.4, e, louvre).rect(f, 0, 21.4, L, 24.2, e, pick(panes, .5, id, 3)); F.block(f, 0, 24.2, L, 24.45, e, .04, gutter, { ends: false, back: false });
      for (let i = 0; i < 3; i++) { const [a, b] = [24.45 + i * 1.5, 24.45 + (i + 1) * 1.5]; F.quad(f(0, a, in_(a)), f(L, a, in_(a)), f(L, b, in_(b)), f(0, b, in_(b)), louvre); } F.quad(f(0, 28.95, in_(28.95)), f(L, 28.95, in_(28.95)), f(L, 29.02, .3), f(0, 29.02, .3), plain).rect(f, 0, 29.02, L, EDGE, .3, gutter).quad(f(0, EDGE, .3), f(L, EDGE, .3), f(L, EDGE + .02, -.7), f(0, EDGE + .02, -.7), gutter);
    });
    // a dark pier at the beginning of the bay, with a lamp on its head
    const f = list[0], p = f(0, 0, 0), a = piece((k * SUB + BAYS * SUB - 1) % (BAYS * SUB)).a, m = a + Math.atan2(Math.sin(f.a - a), Math.cos(f.a - a)) / 2, g = frame([p[0] - Math.cos(m) * .5, p[1] - Math.sin(m) * .5], [p[0] + Math.cos(m) * .5, p[1] + Math.sin(m) * .5]); const z0 = tall(k) ? 14.2 : low;
    F.block(g, 0, z0, 1, 28.6, -.5, .75, dark, { back: false, top: false }).quad(g(0, 28.6, .75), g(1, 28.6, .75), g(1, 29.9, .3), g(0, 29.9, .3), dark).quad(g(0, 29.9, .3), g(1, 29.9, .3), g(1, 30.05, -.6), g(0, 30.05, -.6), dark).quad(g(0, 28.6, -.5), g(0, 28.6, .75), g(0, 29.9, .3), g(0, 30, -.5), dark).quad(g(1, 28.6, .75), g(1, 28.6, -.5), g(1, 30, -.5), g(1, 29.9, .3), dark); const h = g(.5, 29.5, .62); s.kit.ball(.17, bulb, h[0], h[2], -h[1], 8); s.sparks([h], { c: '#fff0d0', size: .8, power: .6 });
  }
  // the bars of the windows
  for (const from of [2, 13, 22, 27]) { const to = { 2: 8, 13: 22, 22: 27, 27: 32 }[from], mid = RING[Math.round((from + to) / 2) * SUB]; near(s, mid, 230, (d) => { const E = new Front(d); for (let k = from; k < to; k++) for (let j = 0; j < SUB; j++) { const f = piece(k * SUB + j), L = f.l; for (const [a, b] of [[DECK, 20.5], [21.4, 24.2]]) { for (const u of [.05, L / 2]) E.bar(f, u - .05, a, u + .05, b, -.25, -.14, frameOf); for (const z of [a + .07, (a + b) / 2, b - .07]) E.bar(f, 0, z - .05, L, z + .05, -.25, -.15, frameOf); } } E.done(); }); }
}

// louvres under a dark cap along the top of a wall, posts in front of them and dark sails between the posts
function crown(F, f, u0, u1, z0, z1, id, { bay = 6.8, win = true, back = .3 } = {}) {
  F.quad(f(u0, z0, 0), f(u1, z0, 0), f(u1, z0, -back), f(u0, z0, -back), plain).rect(f, u0, z0, u1, z1 - .5, -back, louvre).block(f, u0, z1 - .5, u1, z1, -back, .12, plain, { back: false }); const n = Math.max(1, Math.round((u1 - u0) / bay)), e = (u1 - u0) / n, h = z1 - .5;
  for (let i = 0; i <= n; i++) { const u = Math.min(u1 - .2, Math.max(u0 + .2, u0 + i * e)); F.block(f, u - .13, z0, u + .13, h, -back, .06, gutter, { back: false }); if (i === n) break; const a = u0 + i * e + .33, b = u0 + (i + 1) * e - .33, m = (a + b) / 2; F.quad(f(a, h - .55, .02), f(m, h - 1.05, .02), f(m, h, .02), f(a, h, .02), dark).quad(f(m, h - 1.05, .02), f(b, h - .55, .02), f(b, h, .02), f(m, h, .02), dark); if (win) for (const x of [m - 2.05, m + .15]) if (e > 5) F.block(f, x, z0 + .55, x + 1.9, h - 1.12, -back, -back + .07, pick(panes, .35, id, i, x), { back: false }); }
}

// the sharp wing in the north with the gate at its tip
function wing(s, F) {
  const W = wall(WING[1], WING[0]), E = wall(WING[2], WING[1]), N = wall(WING[3], WING[2]), M = wall(WING[4], WING[3]), R = wall(WING[5], WING[4]), foot = 3.2, G = 4.6, H = 22.6, top = 33.4, cap = 38.55;
  // the walls below the terrace
  for (const f of [W, E, N, M, R]) F.rect(f, 0, foot, f.l, DECK, 0, base);
  // glass round the tip, metal panels beside it
  F.rect(W, G, DECK, W.l, top, 0, steel).rect(W, 0, H, G, top, 0, steel).rect(E, 0, DECK, E.l - G, top, 0, steel).rect(E, E.l - G, H, E.l, top, 0, steel); for (const [f, a, b] of [[W, 0, G], [E, E.l - G, E.l]]) { F.rect(f, a, DECK, b, H, -.12, f === W ? panes[1] : panes[2]); for (let i = 0; i <= 3; i++) { const u = a + (b - a) * i / 3; F.bar(f, Math.max(a, u - .06), DECK, Math.min(b, u + .06), H, -.12, .03, frameOf); } for (const z of [DECK + .1, DECK + 2.45, DECK + 3.6, H - .08]) F.bar(f, a, z - .06, b, z + .06, -.12, .03, frameOf); const x = f === W ? b : a; F.quad(...(f === W ? [f(x, DECK, -.12), f(x, DECK, 0), f(x, H, 0), f(x, H, -.12)] : [f(x, DECK, 0), f(x, DECK, -.12), f(x, H, -.12), f(x, H, 0)]), steel).quad(f(a, H, -.12), f(b, H, -.12), f(b, H, 0), f(a, H, 0), plain); }
  F.rect(N, 0, DECK, N.l, top, 0, steel).rect(M, 0, DECK, M.l, top - 2, 0, steel).rect(R, 0, DECK, R.l, cap - 1.6, 0, steel); crown(F, W, 0, W.l, top, cap, 3, { win: false }); crown(F, E, 0, E.l, top, cap, 4, { win: false }); crown(F, N, 0, N.l, top, cap, 5); crown(F, M, 0, M.l, top - 2, cap - 1.6, 6);
  F.flat([...WING.slice(0, 4), [917, -699.6], ...WING.slice(6)].map((p) => [...p, cap - .02]), gravel).flat([[917, -699.6], WING[4], WING[5], WING[6]].map((p) => [...p, cap - 1.62]), gravel).rect(wall(WING[6], [917, -699.6]), 0, cap - 1.62, 13, cap, 0, louvre).rect(wall(WING[0], WING[7]), 0, 4, len2(WING[0], WING[7]), cap, 0, louvre).rect(wall(WING[7], WING[6]), 0, 4, len2(WING[7], WING[6]), cap, 0, louvre).rect(wall(WING[6], WING[5]), 0, 4, len2(WING[6], WING[5]), cap - 1.62, 0, louvre);
  F.prism([[861, -703], [917.5, -711], [918.5, -719.5], [862, -712.5]], 30, 33.4, louvre, gravel); for (const [x, y] of [[868, -697], [877, -692], [882, -685], [884, -699], [899, -701]]) F.prism([[x - 1.1, y - 1.1], [x + 1.1, y - 1.1], [x + 1.1, y + 1.1], [x - 1.1, y + 1.1]], cap, cap + 1.1, plain, tar);
  // small windows in pairs, lamps, the big banner and the sign towards downtown
  for (const [f, u, z] of [[W, 7.2, 21.2], [W, 9.4, 21.2], [W, 30.5, 27.4], [W, 32.6, 27.4], [W, 34, 21.8], [W, 36, 21.8], [E, 2.4, 27.2], [E, 4.4, 27.2]]) F.block(f, u, z, u + 1.35, z + 1.4, 0, .07, pick(panes, .4, u, z), { back: false }); banner(F, W, 15, 24.2, 27.6, 33); sign(F, W, 7.8, 28.2, 1.25);
  // the gate: two pairs of doors on the east side of the tip, a steel canopy on both sides
  const a = E.l - 4.4; for (const u of [a, a + 2.1]) { F.block(E, u, DECK, u + 1.9, DECK + 2.4, -.1, .06, panes[0], { back: false }); for (const x of [u, u + .95, u + 1.9]) F.bar(E, x - .05, DECK, x + .05, DECK + 2.4, .06, .13, silver); } canopy(F, s, E, E.l - 7, E.l - .3, DECK + 3.1, 2.2, dark, { thick: .22 }); canopy(F, s, W, .3, 5.4, DECK + 3.1, 1.8, dark, { thick: .22 });
  for (const [f, u] of [[W, 12.5], [W, 27], [W, 38], [E, 2]]) { F.block(f, u - .2, DECK + 3.1, u + .2, DECK + 3.7, 0, .3, dark, { back: false }); const [x, y] = f(u, 0, 1.4); s.lamp(x, y, DECK, 3.2, { reach: 10, power: .7, glow: false }); }
}
const len2 = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);

// our own emblem: bars of a phone that go up in a ring, the last one missing, and the invented name
function sign(F, f, u, z, h) {
  const st = red, r = h * .95, n = 20, m = u - r - h * .45, y = z - h * .35; for (let i = 0; i < n; i++) { const [a, b] = [i, i + 1].map((k) => k / n * 2 * Math.PI), q = (w, k) => f(m + Math.cos(w) * r * k, y + Math.sin(w) * r * k, .16); F.quad(q(a, .8), q(a, 1), q(b, 1), q(b, .8), st); }
  for (let i = 0; i < 3; i++) F.block(f, m - r * .46 + i * r * .27, y - r * .42, m - r * .46 + i * r * .27 + r * .17, y - r * .42 + r * (.26 + .24 * i), .1, .18, st, { back: false }); letters(F, f, 'ROAMERS', u, z, h, .18, st, 1.35); letters(F, f, 'ARENA', u, z - h * 1.45, h, .18, st, 1.35);
}

// a white cloth with crossed sticks and a puck, a blue and a green stripe
function banner(F, f, u0, z0, u1, z1) {
  const w = u1 - u0, H = z1 - z0, m = (u0 + u1) / 2, d = .14, wide = w > H, k = Math.min(w, H * .8), y = wide ? z0 + H * .60 : z0 + H * .62; F.block(f, u0, z0, u1, z1, .03, d, white, { back: false }).rect(f, u0, z0 + H * .06, u1, z0 + H * .1, d + .05, navy).rect(f, u0, z0 + H * .115, u1, z0 + H * .17, d + .05, green); const at_ = wide ? u0 + w * .22 : m, r = k * .27;
  for (const e of [1, -1]) { const q = (a, b) => f(at_ + e * a * r, y + b * r, d + (e > 0 ? .06 : .12)), S = [[[-.95, 1.05], [-.8, 1.1], [.72, -.72], [.58, -.82]], [[.58, -.82], [.72, -.72], [1.2, -.66], [1.2, -.86]]]; for (const p of S) { const c = p.map(([a, b]) => q(a, b)); F.quad(...(e > 0 ? [c[0], c[3], c[2], c[1]] : c), navy); } }
  F.block(f, at_ - r * .3, y - r * 1.15, at_ + r * .3, y - r * .98, d, d + .1, green, { back: false }); const text = wide ? [['THIS IS', 0], ['OUR YEAR', 1]] : [['THIS IS', 0], ['OUR', 1], ['YEAR', 2]], room = wide ? w * .5 : w * .74, h = Math.min(H * (wide ? .2 : .1), room / textWidth('OUR YEAR', 1) * (wide ? 1 : 1.25)); text.forEach(([t, i]) => letters(F, f, t, (wide ? u0 + w * .68 : m) - textWidth(t, h) / 2, wide ? z0 + H * .60 - i * h * 1.5 : z0 + H * .40 - i * h * 1.4, h, d + .06, navy, 1.6));
}

// a cloth that stands out from the wall on two arms, blue with a green hem
function clothOut(F, f, u, z0, z1, id) {
  const w = 1.15, o = .35, x = .035, m = z0 + 1.9; for (const [a, b, st] of [[m, z1, navy], [m - .35, m, white], [m - .9, m - .35, green], [z0, m - .9, navy]]) F.block(f, u - x, a, u + x, b, o, o + w, st, { top: false, under: false }); F.block(f, u - .05, z1, u + .05, z1 + .1, 0, o + w + .1, dark, { back: false }).block(f, u - .05, z0 - .1, u + .05, z0, 0, o + w + .1, dark, { back: false }); const h = .3, t = id % 2 ? 'NOISE' : 'LOUD'; for (const e of [1, -1]) { const v = (a, z, d) => f(u + e * d, z, o + (e > 0 ? w - a : a)); [...t].forEach((c, i) => letters(F, e > 0 ? (a, z, d) => v(a, z, d) : (a, z, d) => v(a, z, d), c, w / 2 - textWidth(c, h) / 2, z1 - 1 - i * .55, h, x + .05, white, 1.4)); }
}

// offices and shops on the street in the east, the blue tower in the middle of them
function offices(s, F) {
  const E = wall(OFFICE[1], OFFICE[2]), S = wall(OFFICE[0], OFFICE[1]), N = wall(OFFICE[2], OFFICE[3]), g = (u) => s.height(E(u, 0, .8).slice(0, 2)), top = 25, cap = 28.9, SHOP = 13.6, a = 22.6, b = 29.6, foot = Math.min(g(0), g(60)) - 1;
  // street level: the team's shop, the doors, a grill, the tickets
  const o = { wall: steel, roof: dark, high: 4.6, gap: 1.3, ends: [.9, .9] }; row(F, s, part(E, 2.8, a), SHOP, ['NEXT YEAR TEAM STORE', '', 'JERSEYS'], { ...o, id: 3 }); row(F, s, part(E, b, 60), SHOP, ['', 'OVERTIME GRILL', 'TICKETS', ''], { ...o, id: 8 });
  // the corner of blue glass
  F.rect(E, 0, foot, 2.8, foot + 1.5, 0, base).rect(S, 28.6, foot, S.l, foot + 1.5, 0, base); for (const [f, u0, u1] of [[E, 0, 2.8], [S, 28.6, S.l]]) { const z0 = foot + 1.5, n = 14, h = (top + 1 - z0) / n; for (let i = 0; i < n; i++) F.rect(f, u0, z0 + i * h, u1, z0 + (i + 1) * h, 0, pick(bluish, .3, i, u0)); for (let i = 0; i <= n; i++) F.bar(f, u0, z0 + i * h - .05, u1, z0 + i * h + .05, 0, .08, gutter); F.bar(f, u0 < 1 ? u1 - .1 : u0, z0, u0 < 1 ? u1 : u0 + .1, top + 1, 0, .1, gutter); F.rect(f, u0, top + 1, u1, cap, 0, steel); }
  // rows of windows in pairs beside every banner
  const L = [11.5, 18], R = [34.2, 41, 47.7, 54.4], pair = (l) => l.flatMap((u) => [u - 1.95, u + 1.95]), look = { wall: steel, panes, w: 2.7, deep: .16, lit: .35, sill: plain }; F.grid(E, 2.8, a, SHOP, top, pair(L), [[15.4, 17.1]], { ...look, id: 1 }).grid(E, b, 60, SHOP, top, pair(R), [[15.4, 17.1], [18.5, 20.2]], { ...look, id: 2 });
  for (const u of pair([...L, ...R])) F.block(E, u - 1.35, 22, u + 1.35, 22.7, 0, .06, slit, { back: false }).block(E, u - .04, 22, u + .04, 22.7, .06, .12, plain, { back: false }); [...L, ...R].forEach((u, i) => clothOut(F, E, u, 14.9, 23.9, i)); crown(F, E, 2.8, 15.9, top, cap, 1); crown(F, E, 32.5, 60, top, cap, 2);
  // the blue wall runs from the street into the tower
  F.rect(E, a, foot, b, top, .35, blue).quad(E(a, foot, 0), E(a, foot, .35), E(a, top, .35), E(a, top, 0), blue).quad(E(b, foot, .35), E(b, foot, 0), E(b, top, 0), E(b, top, .35), blue); const P = TOWER, B = wall(P[2], P[3]); F.rect(B, 0, top, B.l, 38.05, .02, blue); for (const [i, j] of [[0, 1], [1, 2], [3, 4], [4, 5], [5, 0]]) F.rect(wall(P[i], P[j]), 0, top, len2(P[i], P[j]), 38.05, 0, louvre); F.flat(P.map((p) => [...p, 38.03]), tar); F.quad(B(0, top, .02), B(0, top, -.6), B(B.l, top, -.6), B(B.l, top, .02), blue); sign(F, B, 5.4, 34.2, 1.7); { const v = (u, z, d) => E(u, z, d + .36); banner(F, v, 24, 10.4, 28.2, 23.8); }; { const y = g(26) + .05; F.block(E, 27, y, 28.1, y + 2.2, .35, .42, dark, { back: false }); }
  // the side along the viaduct, with its own banners, and the one towards the other viaduct
  F.rect(S, 0, 4, 28.6, 15.5, 0, base).grid(S, 0, 28.6, 15.5, top, pair([8, 15, 22]), [[19.2, 20.9]], { ...look, id: 5 }); for (const u of pair([8, 15, 22])) F.block(S, u - 1.35, 22.2, u + 1.35, 22.9, 0, .06, slit, { back: false }); [8, 15, 22].forEach((u, i) => clothOut(F, S, u, 17.6, 23.7, i + 1)); crown(F, S, 0, S.l, top, cap, 7); F.rect(N, 0, 4, N.l, DECK, 0, steel).grid(N, 0, N.l, DECK, top, [3.2, 6.1], [[18.8, 20.5]], { ...look, id: 6 }); crown(F, N, 0, N.l, top, cap, 9, { bay: 5 });
  const back = [OFFICE[3], OFFICE[4], OFFICE[5], OFFICE[6], OFFICE[0]]; for (let i = 0; i < 4; i++) F.rect(wall(back[i], back[i + 1]), 0, 4, len2(back[i], back[i + 1]), 25, 0, steel).rect(wall(back[i], back[i + 1]), 0, 25, len2(back[i], back[i + 1]), cap, 0, louvre); F.flat(OFFICE.map((p) => [...p, cap - .02]), gravel).prism(STAIR, 25, 32.6, louvre, gravel); s.rod([927.5, -801, 32.6], [927.5, -801, 34.8], .45, silver, 12); for (const [x, y] of [[950, -796], [952, -760], [950, -752]]) F.prism([[x - 2, y - 1.4], [x + 2, y - 1.4], [x + 2, y + 1.4], [x - 2, y + 1.4]], cap, cap + 1.5, plain, tar);
  // a low annex in the north with a gate of its own
  const A = [[949, -744.1], [958.4, -743.5], [958.6, -736.6], [951, -736.2]], e = wall(A[1], A[2]), n = wall(A[2], A[3]); F.rect(e, 0, foot, e.l, 17.7, 0, steel).rect(n, 0, foot, n.l, 17.7, 0, steel).flat(A.map((p) => [...p, 17.68]), gravel); { const y = s.height(e(3.4, 0, .8).slice(0, 2)) + .04; F.block(e, .8, y, e.l - .8, y + 5, 0, .07, panes[2], { back: false }); for (let i = 0; i <= 4; i++) { const u = .8 + i * (e.l - 1.6) / 4; F.bar(e, u - .06, y, u + .06, y + 5, .07, .16, frameOf); } F.bar(e, .8, y + 2.4, e.l - .8, y + 2.55, .07, .16, frameOf); }
  for (const u of [8, 20, 26, 34, 48, 57]) { const [x, y] = E(u, 0, 2); s.lamp(x, y, s.height([x, y]), 3, { reach: 9, power: .6, glow: false }); }
}

// what stands between the dome and the residential tower in the west
function boxes(F) { for (const [p, z] of [[REAR, 35.95], [REST, 38.05]]) { F.prism(p, 3.5, DECK, base); F.prism(p, DECK, z, louvre, gravel); } F.prism([[830.5, -748], [838, -748], [838, -779], [829.5, -769]], 24, 33, louvre, gravel); }

// the terraces round the arena: along Expo Boulevard, at the tip of the wing, and the stairs in the south and the east
function decks(s, F) {
  const T_ = s.terrain, deck = (x, y) => T_.deck?.(x, y) ?? null, under = cast, thick = .9, lay = (poly) => { s.ground(poly, floor, { under: null }); F.flat(poly.map(([x, y, z]) => [x, y, z - thick]), under, false); };
  const rail = (line) => { for (let i = 0; i < line.length - 1; i++) { const [a, b] = [line[i], line[i + 1]], f = frame(a, b); F.quad(f(0, a[2] - thick, .16), f(f.l, b[2] - thick, .16), f(f.l, b[2] + .85, .16), f(0, a[2] + .85, .16), cast).quad(f(f.l, b[2], -.1), f(0, a[2], -.1), f(0, a[2] + .85, -.1), f(f.l, b[2] + .85, -.1), cast).quad(f(0, a[2] + .85, .16), f(f.l, b[2] + .85, .16), f(f.l, b[2] + .85, -.1), f(0, a[2] + .85, -.1), cast); s.rod(f(0, a[2] + 1.05, .03), f(f.l, b[2] + 1.05, .03), .05, dark, 6); s.walls.push(a[0], a[1], b[0], b[1], Math.max(a[2], b[2]) + 1); } };
  const z = DECK, o = [[786.5, -746.6], [852, -698], [880.5, -674.8]].map((p) => [...p, z]), i = [[886.5, -679], [857.5, -703.5], [845, -711.5], [829, -727], [797, -750.5], [788, -757]].map((p) => [...p, z]);
  lay([...o, ...i]); rail([...o].reverse()); for (let k = 0; k < 9; k++) { const t = .06 + k * .11, x = 786.5 + (880.5 - 786.5) * t, y = -746.6 + (-674.8 + 746.6) * t - 1.2, h = s.height([x, y]); s.rod([x, y, h - .5], [x, y, z - thick], .42, cast, 10); }
  // the plaza at the tip reaches as far as the viaduct does in the map
  const rows = []; for (let k = 0; k <= 9; k++) { const t = k / 9, a = [880.5 + (922 - 880.5) * t, -674.8 + (-703.5 + 674.8) * t], b = k < 2 ? [886.8, -679.5] : [889 + (921 - 889) * (k - 2) / 7, -689 + (-703.6 + 689) * (k - 2) / 7 - 1.5]; let q = a, end = z; for (let r = 0; r < 14; r += .5) { const x = a[0] + r * .57, y = a[1] + r * .82, d = deck(x, y); if (d !== null && Math.abs(d - z) < 1.2) { q = [x, y]; end = d - .03; break; } q = k ? a : [x, y]; if (k === 0) { q = a; break; } } rows.push([[...b, z], [...q, end]]); }
  s.run(rows, [floor]); for (let k = 0; k < 9; k++) { const [a, b] = rows[k], [c, d] = rows[k + 1]; const low = (p) => [p[0], p[1], p[2] - thick]; F.quad(low(b), low(d), low(c), low(a), under); }
  { const [a, b] = rows[9]; rail([b, a]); }
  // the stair in the south, down to a terrace over the back doors, and on to the street
  const P = [[848.5, -794.6, 16.86], [860, -798, 14.2], [866, -799.6, 14.2], [878.5, -802.4, LOW], [925.5, -806.6, LOW], [934, -806.6, null]], w = 2.7, across = (p, q, r) => { const a = Math.atan2(q[1] - p[1], q[0] - p[0]), t = [Math.sin(a), -Math.cos(a)]; return [[r[0] - t[0] * w / 2, r[1] - t[1] * w / 2, r[2]], [r[0] + t[0] * w / 2, r[1] + t[1] * w / 2, r[2]]]; }, X = P.map((p, k) => across(P[Math.max(0, k - 1)], P[Math.min(5, k + 1)], p).map((q) => [q[0], q[1], q[2] ?? s.height(q.slice(0, 2))]));
  s.steps(X[1][0], X[1][1], X[0][0], X[0][1], floor); s.run([X[1], X[2]], [floor]); s.steps(X[3][0], X[3][1], X[2][0], X[2][1], floor); s.steps(X[5][0], X[5][1], X[4][0], X[4][1], floor);
  const inner = Array.from({ length: 14 }, (_, k) => [878.5 + k * 47 / 13, -802.4 - 4.2 * k / 13]); s.run(inner.map(([x, y]) => [[x, y + 7, LOW], [x, y - 1.3, LOW]]), [floor]); { const f = frame([...X[3][1].slice(0, 2)], [...X[4][1].slice(0, 2)]); F.rect(f, 0, 3.8, f.l, LOW, 0, base); }
  for (const [a, b] of [[X[0][1], X[1][1]], [X[1][1], X[2][1]], [X[2][1], X[3][1]], [X[4][1], X[5][1]]]) { const f = frame(a, b); F.quad(f(0, 3.8, .02), f(f.l, 3.8, .02), f(f.l, b[2], .02), f(0, a[2], .02), base); }
  for (const [a, b] of [[X[1][0], X[0][0]], [X[2][0], X[1][0]], [X[3][0], X[2][0]], [X[5][0], X[4][0]]]) { const f = frame(a, b); F.quad(f(0, 3.8, .02), f(f.l, 3.8, .02), f(f.l, b[2], .02), f(0, a[2], .02), base); }
  { const E = frame(X[0][0], X[0][1]); F.rect(E, 0, 3.8, w, X[0][0][2], .02, base); const G = frame([925.5, -805.5], [925.5, -803.4]); F.rect(G, 0, 3.8, G.l, LOW, 0, base); } s.railing([...X.slice(0, 5).map((q) => q[1]), X[5][1]], 1.05, silver);
  // the terrace in the east, with steps down to the street
  const q = [[942, -716.4], [957.6, -728.8], [957.6, -736.4], [946, -735]].map((p) => [...p, LOW]); s.ground(q, floor); const e = frame(q[2], q[1]), n = frame(q[1], q[0]), y = s.height([963.8, -732.5]); for (const [a, b] of [[q[0], q[3]], [q[3], q[2]]]) { const f = frame(a, b); F.rect(f, 0, 3.5, f.l, LOW, 0, base); } F.rect(e, 0, 3.5, e.l, LOW, 0, base).rect(n, 0, 3, n.l, LOW, 0, base); s.steps([963.9, -736.2, y], [963.9, -729.4, y], [957.6, -736.2, LOW], [957.6, -729.4, LOW], floor); for (const v of [-736.2, -729.4]) { const g = v < -733 ? frame([957.6, v], [963.9, v]) : frame([963.9, v], [957.6, v]), t = [LOW, y]; if (v > -733) t.reverse(); F.quad(g(0, 3.5, .01), g(g.l, 3.5, .01), g(g.l, t[1], .01), g(0, t[0], .01), base); s.railing([[957.6, v, LOW], [963.9, v, y]], 1.05, silver); } s.railing([q[1], q[0]], 1.05, silver);
  for (const [x, u, h] of [[800, -734.5, DECK], [822, -718.6, DECK], [842, -703.6, DECK], [866, -684, DECK], [900, -684.5, DECK], [900, -803.5, LOW]]) s.lamp(x, u, h, 3, { reach: 10, power: .6, glow: false });
}
