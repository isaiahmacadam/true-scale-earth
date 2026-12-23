// Plants that hang down over a wall: strands of single leaves, denser and longer in some places than in others. Made of small flat leaves
// that stand a little off the wall, so build them only near the camera (visited() in later.js).
// 3D made with: Claude Opus 5.6
import { rnd } from './front.js';

const greens = ['#4d6431', '#5c7239', '#3f5529', '#6d7f45', '#55632f'].map((c) => ({ c, r: .85 }));

// along the wall frame f from u0 to u1, starting at height z and hanging down at most `long` metres. cover: share of the wall that has plants
export function vines(F, f, u0, u1, z, { long = 2, cover = .75, id = 0, d = .04, every = .24 } = {}) {
  const n = Math.round((u1 - u0) / every), wave = (u, k) => { const i = Math.floor(u / k), t = u / k - i, e = t * t * (3 - 2 * t); return rnd(i, id, k) * (1 - e) + rnd(i + 1, id, k) * e; };
  for (let i = 0; i < n; i++) {
    const u = u0 + (i + rnd(i, id, 1)) * every, w = wave(u, 5.3) * .65 + wave(u, 1.7) * .35; if (w < 1 - cover) continue;
    const l = long * Math.min(1, (w - 1 + cover) / cover * 1.3) * (.55 + .45 * rnd(i, id, 2)), m = Math.max(2, Math.round(l / .13)); let x = u;
    for (let k = 0; k < m; k++) {
      x += (rnd(i, k, id, 3) - .5) * .12; const h = z + .1 - k * l / m, s = .09 + rnd(i, k, id, 4) * .08, a = (rnd(i, k, id, 5) - .5) * 2, o = d + .03 + rnd(i, k, id, 6) * .1 + Math.max(0, .12 - k * .03), c = Math.cos(a) * s, e = Math.sin(a) * s, st = greens[Math.floor(rnd(i, k, id, 7) * 5)];
      F.quad(f(x - e * 1.2, h - c * 1.3, o + .05), f(x + c * .8, h - e * .8, o), f(x + e * .9, h + c * .9, o - .02), f(x - c * .8, h + e * .8, o + .01), st);
    }
  }
  return F;
}
