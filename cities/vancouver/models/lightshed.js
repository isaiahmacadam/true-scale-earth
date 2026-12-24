// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// LightShed at the end of Broughton Street: a freight shed from the old piers at half its size, on stilts, every board of it cast in aluminium. Liz Magor,
// 2004; the work belongs to the artist. Place, height, length and lean: federal laser scan. Material, size and the soft light inside at night: public art list
// of the City, no. 404. Boards, door, windows, logs and the long side to the west: Wikimedia Commons, category "LightShed by Liz Magor".
// Guessed: the east side, the back, the thickness of the logs and the underside. 3D made with: Claude Opus 5.6
import { rnd } from '../../../src/world/front.js';
import { visited } from '../../../src/world/later.js';
import { place, turned } from '../../../src/world/plinth.js';

export const PLAIN = [];                              // 'shed'
export const at = { x: -169.7, y: 755.45, radius: 5 };
const tones = ['#a3a7a6', '#989c9b', '#8e9291'].map((c) => ({ c, r: .56, m: .4 })), log = { c: '#9b9f9d', r: .62, m: .35 }, sheet = { c: '#a9aeae', r: .42, m: .5 }, dark = { c: '#4b4e4e', r: .7, m: .2 }, pane = { c: '#5c5a2e', r: .3, glow: 2.6 };
const W = 1.38, L = 2.92, FOOT = 2.36, EAVE = 4.38, RIDGE = 5.16, half = Math.PI / 2;

export function build(s) {
  const pt = place(at.x, at.y, -.125, -.992), g = s.height([at.x, at.y]), z = (h) => g + h, posts = [-1, 1].flatMap((e) => [-1.75, 1.8].map((v) => [e * .92, v]));
  for (const [u, v] of posts) s.solid([[-.13, -.13], [.13, -.13], [.13, .13], [-.13, .13]].map(([a, b]) => pt(u + a, v + b)), z(2.1));
  if (PLAIN.includes('shed')) { for (const [u, v] of posts) turned(s, pt, u, v, [[z(0), .13], [z(3), .13]], log, { m: 8 }); return; }
  visited(s, [at.x, at.y], 600, [(d) => shed(d, pt, z, posts)]);
}

function shed(s, pt, z, posts) {
  const box = (u0, u1, v0, v1, h0, h1, style) => { const q = [[u0, v1], [u1, v1], [u1, v0], [u0, v0]]; for (let k = 0; k < 4; k++) { const a = q[k], b = q[(k + 1) % 4]; s.panel(pt(...a, z(h0)), pt(...b, z(h0)), pt(...b, z(h1)), pt(...a, z(h1)), style); } s.panel(...q.map((p) => pt(...p, z(h1))), style); s.panel(...[...q].reverse().map((p) => pt(...p, z(h0))), style); };
  const top = (u) => EAVE + (RIDGE - EAVE) * (1 - Math.abs(u) / W);
  // the logs: four posts, a little bent, and two beams that stick out at the front
  for (const [i, [u, v]] of posts.entries()) turned(s, pt, u, v, [[z(-.1), .155], [z(.5), .138], [z(1.3), .142], [z(2.12), .125]], log, { m: 12 });
  for (const e of [-1, 1]) { const u = e * .92, n = 12, ring = (v, r) => Array.from({ length: n + 1 }, (_, k) => { const t = k / n * 2 * Math.PI; return pt(u + Math.cos(t) * r, v, z(2.23 + Math.sin(t) * r)); }), R = [[-L - .06, .13], [-1, .14], [1, .135], [L + .34, .15]].map((q) => ring(...q)); for (let i = 0; i < 3; i++) for (let k = 0; k < n; k++) s.panel(R[i][k], R[i][k + 1], R[i + 1][k + 1], R[i + 1][k], log); for (const [r, w] of [[R[0], 1], [R[3], -1]]) { const m = pt(u, w > 0 ? -L - .06 : L + .34, z(2.23)); for (let k = 0; k < n; k++) s.raw((w > 0 ? [m, r[k + 1], r[k]] : [m, r[k], r[k + 1]]).flatMap(([x, y, h]) => [x, h, -y]), tones[1]); } }
  // under the floor: planks across, on joists
  for (let i = 0; i < 20; i++) { const v = -L + .04 + i * (2 * L - .08) / 20; s.panel(...[[-W, v], [W, v], [W, v + .27], [-W, v + .27]].map(([a, b]) => pt(a, b, z(FOOT + .03))), tones[i % 3 ? 2 : 1]); }
  // a wall of upright boards with a strip over each joint. line(t): a place along the wall, out: how far it stands off, high(t): its upper edge
  const wall = (long, line, high, holes, seed) => { const n = Math.round(long / .235), w = long / n;
    for (let i = 0; i < n; i++) { const a = -long / 2 + i * w, b = a + w, style = tones[Math.floor(rnd(i, seed) * 3)], o = rnd(i, seed, 2) * .008, low = FOOT - .03 + rnd(i, seed, 3) * .05, mid = holes.filter(([p, q]) => p < b - .01 && q > a + .01), bit = (t0, t1, h0, h1) => { const up = (t) => h1 ?? high(t); s.panel(line(t0, o, z(h0)), line(t1, o, z(h0)), line(t1, o, z(up(t1))), line(t0, o, z(up(t0))), style); };
      const cuts = [a, ...mid.flatMap(([p, q]) => [p, q]).filter((t) => t > a && t < b), b, ...(a < 0 && b > 0 ? [0] : [])].sort((x, y) => x - y); for (let k = 0; k + 1 < cuts.length; k++) { if (cuts[k + 1] - cuts[k] < 1e-4) continue; const c = (cuts[k] + cuts[k + 1]) / 2, hole = mid.find(([p, q]) => c > p && c < q); if (hole) { bit(cuts[k], cuts[k + 1], low, hole[2]); bit(cuts[k], cuts[k + 1], hole[3]); } else bit(cuts[k], cuts[k + 1], low); }
      if (i) { const c = a + (rnd(i, seed, 4) - .5) * .02, strip = (h0, h1) => { const q = [[c - .026, .004], [c - .022, .03], [c + .022, .03], [c + .026, .004]]; for (let k = 0; k < 3; k++) s.panel(line(...q[k], z(h0)), line(...q[k + 1], z(h0)), line(...q[k + 1], z(h1)), line(...q[k], z(h1)), tones[(i + 1) % 3]); }, h = holes.find(([p, q]) => c > p - .03 && c < q + .03), up = high(c) - .01; if (h) { strip(low + .02, h[2]); strip(h[3], up); } else strip(low + .02, up); }
    } };
  const sides = { south: (t, o, h) => pt(t, L + o, h), north: (t, o, h) => pt(-t, -L - o, h), east: (t, o, h) => pt(W + o, -t, h), west: (t, o, h) => pt(-W - o, t, h) }, door = [.30, .92, 2.86, 4.12], light = [-.78, -.24, 3.52, 3.93], back = [-2.28, -1.74, 3.56, 3.95];
  wall(2 * W, sides.south, top, [door, light], 3); wall(2 * W, sides.north, top, [], 7); wall(2 * L, sides.east, () => EAVE, [], 11); wall(2 * L, sides.west, () => EAVE, [back], 13);
  const bar = (line, t0, t1, h0, h1, out, style, from = 0) => { const q = [[t0, from], [t0, out], [t1, out], [t1, from]]; for (let k = 0; k < 3; k++) s.panel(line(...q[k], z(h0)), line(...q[k + 1], z(h0)), line(...q[k + 1], z(h1)), line(...q[k], z(h1)), style); s.panel(...[q[1], q[2], q[3], q[0]].map((p) => line(...p, z(h1))), style); s.panel(...[q[0], q[3], q[2], q[1]].map((p) => line(...p, z(h0))), style); };
  const hole = (line, [a, b, h0, h1], deep, style) => { s.panel(line(a, -deep, z(h0)), line(b, -deep, z(h0)), line(b, -deep, z(h1)), line(a, -deep, z(h1)), style); for (const [p, q] of [[[a, h0], [a, h1]], [[a, h1], [b, h1]], [[b, h1], [b, h0]], [[b, h0], [a, h0]]]) s.panel(line(p[0], -deep, z(p[1])), line(q[0], -deep, z(q[1])), line(q[0], .01, z(q[1])), line(p[0], .01, z(p[1])), tones[2]); };
  // the door with its shelf, and small windows of four panes that shine after dark
  hole(sides.south, door, .10, tones[1]); for (const t of [.45, .61, .77]) bar(sides.south, t - .006, t + .006, 2.86, 4.12, -.094, dark, -.10); bar(sides.south, .22, 1.0, 4.12, 4.20, .06, tones[0]); bar(sides.south, .20, 1.02, 2.70, 2.80, .12, tones[0]); bar(sides.south, .28, .94, 2.80, 2.86, .05, tones[1]);
  for (const [line, w] of [[sides.south, light], [sides.west, back]]) { const [a, b, h0, h1] = w, m = (a + b) / 2, k = (h0 + h1) / 2; hole(line, w, .07, pane); bar(line, a - .06, b + .06, h1, h1 + .055, .05, tones[0]); bar(line, a - .04, b + .04, h0 - .04, h0, .045, tones[0]); bar(line, m - .018, m + .018, h0, h1, -.03, tones[1], -.07); bar(line, a, b, k - .018, k + .018, -.034, tones[1], -.07); }
  // smooth sheets where the freight doors were, a sliding door on its rail
  for (const [line, a, b] of [[sides.east, -1.02, .42], [sides.west, -.72, .80]]) { bar(line, a, b, 2.52, 4.06, .046, sheet); bar(line, a - .2, b + .7, 4.09, 4.15, .06, tones[2]); bar(line, b - .16, b - .11, 3.1, 3.3, .066, dark, .046); }
  // the roof: long planks one over the other, open at the ends, with a cap on the ridge
  const slope = (EAVE - RIDGE) / W, high = (u) => RIDGE + .05 + slope * Math.abs(u), E = W + .24, F = L + .2, n = 7;
  for (const e of [-1, 1]) for (let i = 0; i < n; i++) { const u0 = E * (1 - i / n), u1 = E * (1 - (i + 1) / n) - (i + 1 < n ? .03 : 0), up = .032; let v = -F; for (let k = 0; v < F - .01; k++) { const w = Math.min(F, v + 1.5 + rnd(i, k, e + 5) * 1.6), o = rnd(i, k, e + 9) * .01, q = [[u0, high(u0) + up + o], [u1, high(u1) + .004]], P = (j, b) => pt(e * q[j][0], b, z(q[j][1])), style = tones[Math.floor(rnd(i, k, e + 2) * 3)], a = v + .004, b = w - .004; e > 0 ? s.panel(P(0, b), P(0, a), P(1, a), P(1, b), style) : s.panel(P(0, a), P(0, b), P(1, b), P(1, a), style);
      const D = (j, b) => pt(e * q[j][0], b, z(high(q[j][0]) - .012)); e > 0 ? s.panel(D(0, b), D(0, a), P(0, a), P(0, b), tones[2]) : s.panel(D(0, a), D(0, b), P(0, b), P(0, a), tones[2]); w > F - .01 && (e > 0 ? s.panel(D(1, b), D(0, b), P(0, b), P(1, b), tones[2]) : s.panel(D(0, b), D(1, b), P(1, b), P(0, b), tones[2])); v < -F + .01 && (e > 0 ? s.panel(D(0, a), D(1, a), P(1, a), P(0, a), tones[2]) : s.panel(D(1, a), D(0, a), P(0, a), P(1, a), tones[2])); v = w; } }
  for (const e of [-1, 1]) { const q = [[E, high(E) - .014], [0, high(0) - .014]].map(([u, h]) => (v) => pt(e * u, v, z(h))); e > 0 ? s.panel(q[0](-F), q[0](F), q[1](F), q[1](-F), tones[2]) : s.panel(q[0](F), q[0](-F), q[1](-F), q[1](F), tones[2]);       // seen from below
    for (const v of [F, -F]) { const o = v > 0 ? .03 : -.03, a = [E + .02, high(E + .02) + .03], b = [0, high(0) + .045], r = [a, b, [0, b[1] - .15], [a[0], a[1] - .12]].map(([u, h]) => [e * u, h]), f = r.map(([u, h]) => pt(u, v + o, z(h))), k = r.map(([u, h]) => pt(u, v, z(h))), turn = (e > 0) === (v > 0); s.panel(...(turn ? [f[3], f[0], f[1], f[2]] : [f[2], f[1], f[0], f[3]]), tones[0]); s.panel(...(turn ? [k[2], k[1], k[0], k[3]] : [k[3], k[0], k[1], k[2]]), tones[0]); s.panel(...(turn ? [f[0], k[0], k[1], f[1]] : [f[1], k[1], k[0], f[0]]), tones[0]); s.panel(...(turn ? [f[2], k[2], k[3], f[3]] : [f[3], k[3], k[2], f[2]]), tones[0]); }
    for (let i = 0; i < 9; i++) { const v = -L + .2 + i * (2 * L - .4) / 8, a = [e * W, high(W) - .02], b = [e * (E - .02), high(E) - .02], c = .022; for (const o of [-c, c]) { const q = [[a[0], a[1] - .09], [b[0], b[1] - .07], b, a].map(([u, h]) => pt(u, v + o, z(h))); s.panel(...((e > 0) === (o > 0) ? q : q.reverse()), tones[2]); } }
  }
  { const c = [[-.11, high(.11) + .045], [0, high(0) + .075], [.11, high(.11) + .045]]; for (let k = 0; k < 2; k++) s.panel(pt(c[k][0], F, z(c[k][1])), pt(c[k + 1][0], F, z(c[k + 1][1])), pt(c[k + 1][0], -F, z(c[k + 1][1])), pt(c[k][0], -F, z(c[k][1])), tones[1]); }
}
