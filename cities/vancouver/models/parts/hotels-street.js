// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The street level of the three hotels with cornices, 1018, 1046 and 1060 Granville Street: shop windows, doors, ledges, a long canopy of iron and glass.
// Measured: ledges, doors, windows and canopy on photos of 2010 with the laser scan of 2016. Their looks today follow photos of 2020 to 2026.
// What is in the shops comes from the City's list of storefronts of 2026. All names are our own.
// Estimated: the rooms behind the glass, goods and notices, the colours of 1046, which was painted over several times.
// Source: open photos, the laser scan of 2016 and opendata.vancouver.ca, see docs/OLD-BUILDINGS.md.
// 3D made with: Claude Opus 5.6
import { rnd } from '../../../../src/world/front.js';
import { room } from '../../../../src/world/lobby.js';
import { sheetOn, wash } from '../../../../src/world/wash.js';
import { NO, black, brown, caps, front, ground, iron, loaf, make, metal, north, pane, pt, sill, south, steel, white, words } from './hotels-parts.js';

const f = front(), paper = { c: '#b9b3a4', r: .95 }, chalk = { c: '#bdbcb7', r: .8 }, soot = { c: '#8d8c88', r: .85 }, board = { c: '#e4e6e6', r: .5, glow: .12 }, lit = { c: '#f4f1e6', r: .5, glow: .5 }, rust = { c: '#8e2f22', r: .6 }, sun = { c: '#e3b62c', r: .5, glow: .3 }, sea = { c: '#1f4f9c', r: .45, glow: .15 }, dark = { c: '#15181a', r: .1, m: .25 };
const CLOTH = ['#7c2f35', '#30506b', '#c79b3f', '#4d6b4a', '#c9c2b2', '#6a4a7a', '#2c2f36', '#b5583a', '#7fa3a8'].map((c) => ({ c, r: .95 }));
const opts = (F, s) => ({ bar: iron, foot: .05, land: (x, y) => s.height([x, y]) });
// walls around openings: solid from a to b except for the gaps [from, to]
const piers = (F, a, b, gaps, z0, z1, d, st, back = -.3) => { let u = a; for (const [p, q] of [...gaps, [b, b]]) { if (p > u + .01) F.rect(f, u, z0, p, z1, d, st); if (q > p) F.quad(f(p, z0, d), f(p, z0, back), f(p, z1, back), f(p, z1, d), st).quad(f(q, z0, back), f(q, z0, d), f(q, z1, d), f(q, z1, back), st).quad(f(p, z1, back), f(q, z1, back), f(q, z1, d), f(p, z1, d), st); u = q; } };
const shop = (F, s, a, b, z0, z1, id, doors, kind = 'lobby', deep = 4) => { if (F.far) F.rect(f, a, z0 - .6, b, z1, -.3, dark); else if (F.part !== 'fine') room(F, s, f, a, b, z0, z1, { ...opts(F, s), kind, deep, id, doors, d: -.36 }); };
const leaf = (F, a, b, z0, z1, d, st, grip = 1) => { F.block(f, a, z0, b, z1, d, d + .05, st, NO); if (!F.far) F.fine(() => { F.block(f, a + .16, z0 + 1.0, b - .16, z1 - .18, d + .05, d + .06, dark, NO); F.s.rod(f(grip > 0 ? b - .1 : a + .1, z0 + .85, d + .12), f(grip > 0 ? b - .1 : a + .1, z0 + 1.25, d + .12), .016, steel, 5); }); };

// 1018: two shops behind one black front, with a band of small upper windows
function hostel(F, s) {
  const a = 15.24, b = 30.48, z0 = ground(s, 20) + .06, gaps = [[15.62, 22.44], [22.88, 30.1]], y = 28.36;
  for (const [u, g] of [[a, north(a)], [b, south(b)]]) F.rect(g, u === a ? 0 : -.05, 25.2, u === a ? .05 : 0, 31.24, 0, black); F.rect(f, a, 30.15, b, 31.24, .05, black).quad(f(a, 30.15, -.12), f(b, 30.15, -.12), f(b, 30.15, .05), f(a, 30.15, .05), black).rect(f, a, y, b, 28.71, .05, black).quad(f(a, 28.71, .05), f(b, 28.71, .05), f(b, 28.71, -.12), f(a, 28.71, -.12), black);
  piers(F, a, b, gaps, 25.2, y, .05, black, -.36); const n = 13, w = (b - a) / n; for (let i = 0; i < n; i++) F.rect(f, a + i * w, 28.71, a + i * w + w, 30.15, -.12, pane(.4, 181, i)); if (!F.far) for (let i = 0; i <= n; i++) F.bar(f, Math.max(a, a + i * w - .04), 28.71, Math.min(b, a + i * w + .04), 30.15, -.12, .05, black);
  shop(F, s, 15.62, 22.44, z0, y, 21, [19.18]); shop(F, s, 22.88, 30.1, z0, y, 24, [25.4]); if (F.far) return;
  F.fine(() => {
    F.block(f, 15.7, 27.68, 18.95, 28.34, .0, .1, board, NO); [['TATTOOING AND PIERCING', .15], ['THINK TWO TIMES FIRST', .15], ['EVERY DAY', .15]].forEach(([t, h], i) => words(F, f, t, 17.32, 28.12 - i * .2, h, .11, black, 1.3));
    caps(F, f, 'SOME SUN HOSTEL', 26.6, 30.5, .42, .05, white); words(F, f, 'EAT - SLEEP - MISS THE LAST BUS', 26.5, 28.46, .15, .06, white, 1.3); caps(F, f, 'NO REGRETS', 18.8, 30.52, .36, .05, chalk);
    F.block(f, 21.62, 26.6, 22.34, 27.9, -.3, -.25, paper, NO); F.block(f, 29.55, 26.7, 30.02, 27.5, -.3, -.26, sun, NO);
  });
}
// 1046: painted over in grey and white, half of it empty
function rigel(F, s) {
  const a = 53.34, b = 68.58, z0 = ground(s, 57) + .05, z1 = ground(s, 61) + .05, y = 28.7;
  F.rect(f, a, 29.2, b, 30.5, .02, chalk); loaf(F, f, a, b, F.far ? [[0, 30.3], [.2, 30.4], [.2, 30.5], [0, 30.52]] : [[.02, 30.28], [.08, 30.3], [.12, 30.38], [.22, 30.42], [.22, 30.5], [0, 30.53]], soot); loaf(F, f, a, b, [[.02, 29.1], [.1, 29.12], [.12, 29.2], [.02, 29.24]], soot);
  piers(F, a, 60.2, [[53.9, 59.85]], 24.9, y, .02, chalk, -.36); F.rect(f, a, y, 60.2, 29.2, .02, chalk); shop(F, s, 53.9, 59.85, z0, y, 46, [57.4], 'shop');
  F.rect(f, 60.2, 28.4, b, 29.2, .02, chalk).rect(f, 60.2, 24.9, 60.34, 28.4, .02, chalk).rect(f, 61.8, 24.9, b, 28.4, .02, chalk).quad(f(60.34, 24.9, .02), f(60.34, 24.9, -.9), f(60.34, 28.4, -.9), f(60.34, 28.4, .02), chalk).quad(f(61.8, 24.9, -.9), f(61.8, 24.9, .02), f(61.8, 28.4, .02), f(61.8, 28.4, -.9), chalk).quad(f(60.34, 28.4, -.9), f(61.8, 28.4, -.9), f(61.8, 28.4, .02), f(60.34, 28.4, .02), chalk).quad(f(60.34, z1, .02), f(61.8, z1, .02), f(61.8, z1, -.9), f(60.34, z1, -.9), sill).rect(f, 60.34, 24.9, 61.8, z1, .02, sill).rect(f, 60.34, z1, 61.8, 28.4, -.9, brown);
  if (F.far) return; leaf(F, 60.5, 61.64, z1, z1 + 2.15, -.9, black); F.block(f, 60.44, z1 + 2.22, 61.7, 28.3, -.88, -.85, pane(1, 3), NO);
  for (const [l, z, r, t] of [[62.7, 27.6, 63.55, 28.95], [64.0, 27.95, 65.1, 28.5], [65.4, 27.95, 66.5, 28.5]]) { F.block(f, l - .07, z - .07, r + .07, t + .07, .02, .07, soot, NO).rect(f, l, z, r, t, .075, pane(0, l)); F.fine(() => { for (let u = l + .12; u < r; u += .14) F.s.rod(f(u, z, .11), f(u, t, .11), .01, iron, 4); }); }
  F.block(f, 66.85, 25, 67.95, 27.8, .02, .07, soot, NO);
  F.fine(() => {
    F.block(f, 54.0, 29.42, 59.75, 30.12, .02, .16, sea, NO); caps(F, f, 'THE DAILY DIBS', 56.88, 29.57, .42, .16, sun); for (const [u, t] of [[54.6, 'SNACKS'], [56.0, 'MILK'], [58.9, 'UMBRELLAS']]) words(F, f, t, u, y + .1, .16, .03, rust, 1.4);
    F.block(f, 59.95, 27.75, 61.15, 28.3, .02, .5, sun, NO); words(F, f, 'ROOMS', 60.55, 27.94, .19, .51, sea, 1.7); F.block(f, 62.75, 26.0, 64.6, 27.3, .02, .035, paper, NO); words(F, f, 'WHAT SHALL', 63.67, 26.85, .16, .04, black, 1.3); words(F, f, 'WE OPEN HERE', 63.67, 26.55, .16, .04, black, 1.3); words(F, f, 'WRITE TO US', 63.67, 26.18, .12, .04, black, 1.2);
    F.s.rod(f(67.8, 26.2, .1), f(67.8, 26.5, .1), .02, steel, 5);
  });
}
// 1060: black under a sloping canopy of iron and wired glass
function vague(F, s) {
  const a = 83.82, b = 99.06, z0 = ground(s, 91) + .05, y = 28.2, gaps = [[87.05, 88.75], [89.45, 90.7], [91.0, 92.95], [93.2, 94.45], [94.56, 96.15]]; loaf(F, f, a, b, F.far ? [[0, 30.57], [.3, 30.6], [.3, 30.95], [0, 30.97]] : [[.02, 30.57], [.1, 30.6], [.12, 30.7], [.24, 30.76], [.3, 30.82], [.3, 30.92], [0, 30.97]], brown);
  F.rect(f, a, y, b, 30.6, .02, black); piers(F, a, b, gaps, 24.7, y, .02, black, -.36); const open = { ...black, c: '#232021' };
  if (F.far) F.rect(f, 87, 25, 96.2, y, -.3, dark); else {
    for (const [l, r] of [gaps[0], gaps[3], gaps[4]]) F.rect(f, l, 24.7, r, 25.72, -.05, open).quad(f(l, 25.72, -.05), f(r, 25.72, -.05), f(r, 25.72, -.36), f(l, 25.72, -.36), open); if (F.part !== 'fine') { const o = { ...opts(F, s), d: -.36 }; room(F, s, f, 87.05, 88.75, z0, y, { ...o, kind: 'shop', id: 60, deep: 3 }); room(F, s, f, 91.0, 96.15, z0, y, { ...o, kind: 'shop', id: 62, deep: 4, doors: [90.92] }); }
    for (const [l, r] of [[92.95, 93.2], [94.45, 94.56]]) F.rect(f, l, 24.7, r, y, .021, black); F.rect(f, 89.45, 24.7, 90.7, y, -.36, brown); leaf(F, 89.6, 90.58, z0, z0 + 2.1, -.36, brown); F.rect(f, 89.6, z0 + 2.2, 90.58, y - .06, -.33, pane(1, 9));
    for (const [l, r] of [[84.5, 86.9], [96.35, 98.75]]) { F.block(f, l, 25.75, r, y, .02, .06, open, NO); F.fine(() => { for (let u = l + .1; u < r - .05; u += .16) F.s.rod(f(u, 25.8, .1), f(u, y - .06, .1), .012, iron, 4); }); }
  }
  // the canopy: sloping glass between iron ribs, a gutter with a row of small iron leaves, closed at both ends
  const c0 = [.02, 29.55], c1 = [1.5, 28.62], L = [a + .1, b - .1], up = (k) => [c0[0] + (c1[0] - c0[0]) * k, c0[1] + (c1[1] - c0[1]) * k]; F.quad(f(L[0], c1[1], c1[0]), f(L[1], c1[1], c1[0]), f(L[1], c0[1], c0[0]), f(L[0], c0[1], c0[0]), metal).quad(f(L[0], c0[1] - .05, c0[0]), f(L[1], c0[1] - .05, c0[0]), f(L[1], c1[1] - .05, c1[0]), f(L[0], c1[1] - .05, c1[0]), soot); F.block(f, L[0], 28.25, L[1], 28.66, 1.44, 1.56, black);
  for (const [u, e] of [[L[0], 0], [L[1], 1]]) { const t = [f(u, 28.3, .02), f(u, 28.3, 1.45), f(u, 28.62, 1.5), f(u, 29.55, .02)]; F.quad(...(e ? [t[1], t[0], t[3], t[2]] : t), black); const v = (e ? -.04 : .04), q = [f(u + v, 28.3, .02), f(u + v, 28.3, 1.45), f(u + v, 28.62, 1.45), f(u + v, 29.5, .02)]; F.quad(...(e ? q : [q[1], q[0], q[3], q[2]]), black); }
  if (F.far) return; F.fine(() => { for (let u = L[0]; u <= L[1] + .01; u += .626) for (const k of [0]) { const [p, q] = [up(.0), up(1)]; F.quad(f(u - .025, q[1] + .035, q[0]), f(u + .025, q[1] + .035, q[0]), f(u + .025, p[1] + .035, p[0]), f(u - .025, p[1] + .035, p[0]), black).quad(f(u - .025, q[1], q[0]), f(u - .025, q[1] + .035, q[0]), f(u - .025, p[1] + .035, p[0]), f(u - .025, p[1], p[0]), black).quad(f(u + .025, q[1] + .035, q[0]), f(u + .025, q[1], q[0]), f(u + .025, p[1], p[0]), f(u + .025, p[1] + .035, p[0]), black); }
    for (let u = L[0] + .1; u < L[1]; u += .24) F.tri(f(u - .07, 28.66, 1.55), f(u + .07, 28.66, 1.55), f(u, 28.84, 1.55), black).tri(f(u + .07, 28.66, 1.5), f(u - .07, 28.66, 1.5), f(u, 28.84, 1.5), black); for (const u of [86, 89, 92, 95, 97.6]) F.s.rod(f(u, 28.6, 1.4), f(u, 30.4, .05), .016, iron, 5);
    for (const [l, r, d, k] of [[87.3, 88.55, -.95, 0], [93.4, 94.3, -.9, 9], [94.8, 95.95, -.9, 15], [87.2, 88.6, -2.3, 30]]) { const y = z0 + 1.62; F.s.rod(f(l, y, d), f(r, y, d), .015, steel, 5); for (const u of [l, r]) F.s.rod(f(u, z0, d), f(u, y, d), .015, steel, 5); for (let u = l + .08, i = k; u < r - .06; u += .1, i++) { const h = .62 + rnd(i, 4) * .5, c = CLOTH[Math.floor(rnd(i, 7) * CLOTH.length)], w = .2 + rnd(i, 2) * .05; F.block(f, u, y - .06 - h, u + .055, y - .06, d - w, d + w, c, { back: true, under: false }); } }      // clothes on rails
    caps(F, f, 'VAGUE VILLAGE', 93.2, 29.78, .5, .02, lit); F.block(f, 89.25, 28.3, 90.95, 28.72, .4, .5, brown); caps(F, f, 'VAGUE HOTEL', 90.1, 28.41, .2, .5, lit, { deep: .015 }); words(F, f, 'PRE-LOVED, STILL LIKEABLE', 94.6, 28.36, .16, 1.565, chalk, 1.3); words(F, f, 'VAGUELY TIDY ROOMS', 86.4, 28.36, .16, 1.565, chalk, 1.3); });
}
export function base(s) {
  // the red light of the hostel's sign on its white bricks, warm lamps over the doors
  const lamps = []; for (let i = 0; i < 9; i++) lamps.push({ at: f(27.33, 30.9 + i * 1.05, 1.2), c: '#ff3b2c', power: .3 }); wash(s, [[sheetOn(f, 15.3, 31.5, 30.42, 40.4, .06), 20, 14, lamps]], { veil: .45 });
  for (const [u, z, power, reach] of [[19, 28.2, .35, 6], [26.6, 28.2, .35, 6], [56.8, 28.5, .45, 7], [61, 28.2, .3, 5], [87.5, 28.1, .4, 6], [92, 28.1, .5, 7], [96.5, 28.1, .35, 6]]) { const p = f(u, z, .9); s.lamp(...p, z - s.height(p.slice(0, 2)), { reach, power, glow: false }); }
}
export const parts = [[15.24, 30.48, hostel], [53.34, 68.58, rigel], [83.82, 99.06, vague]].map(([a, b, draw]) => make([...pt((a + b) / 2, 0), 28], 9, draw));
