// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The old yellow crane on Granville Island, which once unloaded barges: a cabin that turns on four riveted legs, and a long light jib.
// Place, direction, heights and lengths: the federal laser scan of 2016. Shape and colour: photos on Wikimedia Commons, looked at only.
// It was repaired and painted again in 2022 and may have been moved by a few metres since the scan (granvilleisland.com, dailyhive.com).
// How the bars cross each other, the hook and the inside of the legs are a guess. 3D made with: Claude Opus 5.6
import { Front, frame } from '../../../src/world/front.js';
import { visited } from '../../../src/world/later.js';
import { st } from '../../../src/world/sheds.js';
import { FINISH } from '../../../src/world/site.js';

export const at = { x: -759, y: -1632, radius: 20 };
const YELLOW = st('#d9a532', { r: .6, m: .15 }), BOARDS = st('#d3a23a', { r: .85, finish: FINISH.boards }), PLANK = st('#4d4a44', { r: .95, finish: FINISH.boards }), IRON = st('#25272a', { r: .7, m: .3 }), GLASS = st('#26323a', { r: .08, m: .5 }), ROPE = st('#3a3a3a', { r: .8 });
// the foot of the mast on the line of the jib, and the corners of the platform, east and north
const MID = [-760.077, -1634.174], TURN = 70.22 * Math.PI / 180, PLATFORM = [[-761.93, -1624.79], [-757.4, -1630.65], [-751.11, -1625.78], [-755.64, -1619.92]];
const DECK = 13, JIB = 20.3, PEAK = [7.3, 25], TIP = [-12.9, 20.5], NOSE = .35, WIDE = 1.85;

export function build(s) {
  const c = Math.cos(TURN), n = Math.sin(TURN), p = (u, v, z) => [MID[0] + u * c - v * n, MID[1] + u * n + v * c, z], ground = (q) => s.terrain.ground(q[0], q[1]), heart = [0, 1].map((k) => PLATFORM.reduce((a, q) => a + q[k], 0) / 4);
  // the legs stand a little wider than the platform they carry
  const foot = PLATFORM.map((q) => { const f = q.map((a, k) => heart[k] + (a - heart[k]) * 1.12); return [...f, ground(f)]; }), top = PLATFORM.map((q) => [...q.map((a, k) => heart[k] + (a - heart[k]) * .94), DECK - .35]), on = (i, z) => { const t = (z - foot[i][2]) / (top[i][2] - foot[i][2]); return foot[i].map((a, k) => a + (top[i][k] - a) * t); };
  visited(s, heart, 700, [
    (d) => {
      const F = new Front(d); F.prism(PLATFORM, DECK - .12, DECK, IRON, PLANK, true); for (let i = 0; i < 4; i++) { const f = frame(PLATFORM[i], PLATFORM[(i + 1) % 4]); F.block(f, 0, DECK - .55, f.l, DECK - .12, -.25, 0, YELLOW); } F.done();
      for (let i = 0; i < 4; i++) {
        const j = (i + 1) % 4, low = foot[i][2] + .3, mid = foot[i][2] + 4.4, high = DECK - 1.9; d.rod([...foot[i].slice(0, 2), foot[i][2] - .4], top[i], .2, YELLOW, 4); d.box(...foot[i].slice(0, 2), foot[i][2] - .3, .9, .9, .55, st('#a7a59d', { r: .9, finish: FINISH.concrete }), TURN);
        for (const z of [mid, high]) d.rod(on(i, z), on(j, z), .1, YELLOW, 4);
        for (const [a, b] of [[low, mid], [mid, high]]) d.rod(on(i, a), on(j, b), .07, YELLOW, 4).rod(on(j, a), on(i, b), .07, YELLOW, 4);
        const m = on(i, DECK - .5).map((a, k) => (a + on(j, DECK - .5)[k]) / 2); d.rod(on(i, high), m, .07, YELLOW, 4).rod(on(j, high), m, .07, YELLOW, 4); d.solid([[-.3, -.3], [.3, -.3], [.3, .3], [-.3, .3]].map(([a, b]) => [foot[i][0] + a, foot[i][1] + b]), DECK);
      }
      for (const z of [DECK - 1.9]) d.rod(on(0, z), on(2, z), .08, YELLOW, 4).rod(on(1, z), on(3, z), .08, YELLOW, 4);
    },
    (d) => {
      // the cabin: boards, a low ridge roof, a door and windows, and a block of iron behind it that balances the jib
      const F = new Front(d), a = 8.1, b = 13.1, w = 1.75, z0 = DECK + .35, z1 = 16.45, ridge = 17.25, wall = (u, v, x, y) => frame(p(u, v, 0).slice(0, 2), p(x, y, 0).slice(0, 2));
      const right = wall(a, -w, b, -w), left = wall(b, w, a, w), front = wall(a, w, a, -w), back = wall(b, -w, b, w);
      for (const [f, o] of [[right, [.5, z0 + .1, 1.35, z0 + 2.1]], [left, [3.4, z0 + 1, 4.4, z0 + 2]], [front, [.7, z0 + 1, 2.8, z0 + 2.2]]]) F.hole(f, 0, z0, f.l, z1, o, .08, { wall: BOARDS, side: YELLOW, pane: f === right ? BOARDS : GLASS });
      F.rect(right, 2.2, z0 + 1, 3.2, z0 + 1.9, .03, GLASS).rect(back, 0, z0, back.l, z1, 0, BOARDS); for (const f of [front, back]) F.tri(f(0, z1), f(f.l, z1), f(f.l / 2, ridge - .06), BOARDS);
      const e = .3, eaves = z1 - .1; F.quad(p(a - e, -w - e, eaves), p(b + e, -w - e, eaves), p(b + e, 0, ridge), p(a - e, 0, ridge), PLANK).quad(p(b + e, w + e, eaves), p(a - e, w + e, eaves), p(a - e, 0, ridge), p(b + e, 0, ridge), PLANK).quad(p(b + e, -w - e, eaves - .05), p(a - e, -w - e, eaves - .05), p(a - e, 0, ridge - .05), p(b + e, 0, ridge - .05), YELLOW).quad(p(a - e, w + e, eaves - .05), p(b + e, w + e, eaves - .05), p(b + e, 0, ridge - .05), p(a - e, 0, ridge - .05), YELLOW);
      F.done(); d.box(...p(13.95, 0, z0 - .1), 1.5, 3.3, 1.75, IRON, TURN); d.box(...p(10.6, 0, DECK + .1), 8.2, 3.6, .3, YELLOW, TURN); d.kit.cyl(1.7, 1.7, .22, 20, IRON, p(9.5, -.3)[0], DECK + .1, -p(9.5, -.3)[1]);
      // the mast: two legs in front that meet at the peak, and two long stays behind
      const peak = p(...[PEAK[0], 0, PEAK[1]]); for (const v of [-1, 1]) {
        const base = p(6.9, v * WIDE, DECK + .3), knee = p(7.05, v * 1.45, JIB); d.rod(base, knee, .13, YELLOW, 4).rod(knee, p(PEAK[0], v * .12, PEAK[1]), .12, YELLOW, 4).rod(p(PEAK[0], v * .12, PEAK[1]), p(13.2, v * 1.7, DECK + .5), .07, YELLOW, 4).rod(p(9.4, v * .95, 22.6), p(7.05, v * 1.45, JIB), .05, YELLOW, 4);
        d.rod(p(6.9, v * WIDE, 16.6), p(7.05, -v * 1.45, JIB), .05, YELLOW, 4);
      }
      d.rod(p(7.05, -1.45, JIB), p(7.05, 1.45, JIB), .08, YELLOW, 4).rod(p(9.4, -.95, 22.6), p(9.4, .95, 22.6), .05, YELLOW, 4); d.rod(peak, p(PEAK[0], 0, PEAK[1] + .3), .06, IRON, 5);
    },
    (d) => {
      // the jib: two chords below, drawn together at the tip, one above that climbs to the peak, and bars between them
      const N = 9, u = (i) => PEAK[0] - .25 + (TIP[0] - PEAK[0] + .25) * i / N, half = (i) => WIDE * .8 + (NOSE - WIDE * .8) * i / N, up = (i) => PEAK[1] - .1 + (TIP[1] + .45 - PEAK[1]) * i / N, q = (i, v) => p(u(i), v * half(i), JIB), r = (i) => p(u(i), 0, up(i));
      for (const v of [-1, 1]) { d.rod(q(0, v), q(N, v), .085, YELLOW, 4); for (let i = 0; i < N; i++) d.rod(q(i, v), r(i + 1), .035, YELLOW, 4).rod(q(i + 1, v), r(i + 1), .04, YELLOW, 4); }
      d.rod(r(0), r(N), .085, YELLOW, 4); for (let i = 0; i <= N; i++) { d.rod(q(i, -1), q(i, 1), .04, YELLOW, 4); if (i < N) d.rod(q(i, i % 2 ? 1 : -1), q(i + 1, i % 2 ? -1 : 1), .03, YELLOW, 4); }
      // the trolley that runs below it, with its hook
      const k = -3.2; d.box(...p(k, 0, JIB - .42), 1.1, 1.3, .3, YELLOW, TURN); for (const v of [-.16, .16]) d.rod(p(k, v, JIB - .4), p(k, v, 14.4), .015, ROPE, 3); d.box(...p(k, 0, 13.75), .3, .45, .65, IRON, TURN); d.rod(p(k, 0, 13.8), p(k, 0, 13.35), .05, IRON, 5).rod(p(k, 0, 13.35), p(k + .22, 0, 13.45), .05, IRON, 5);
    },
  ], { solid: true });
}
