// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The Crab in front of the museum in Vanier Park: George A. Norris, 1968, stainless steel. The work belongs to its artist, see CREDITS.md. Its place:
// OpenStreetMap, where the laser scan of 2016 has its points up to 5 m above the pool; the City's list of public art, no. 108, says 20 feet high. Form, the
// round tubs of flowers and the pool against the museum: Wikimedia Commons, category "The Crab by George Norris". The rim of the pool: the edge of the plaza on
// OpenStreetMap. Guessed: which plate lies over which inside the body, the benches, how deep the pool is, when the jets run. 3D made with: Claude Opus 5.6
import { jets } from '../../../src/world/jets.js';
import { visited } from '../../../src/world/later.js';
import { plates } from '../../../src/world/plates.js';
import { poolWater } from '../../../src/world/pool.js';
import { FINISH } from '../../../src/world/site.js';

export const PLAIN = [];                              // 'crab' puts a plain block in its place
export const at = { x: -1713.5, y: -947.5, radius: 24 };
const { PI, cos, sin, atan2, hypot } = Math, WATER = 10.36, BED = 9.9, RIM = 10.62, UP = 11.02, F = [-.304, -.953], pt = ([x, y, z]) => [at.x - F[1] * x + F[0] * y, at.y + F[0] * x + F[1] * y, WATER + z];
const steel = { c: '#7f7a6c', r: .30, m: .8 }, bright = { c: '#a09a8a', r: .26, m: .82 }, brown = { c: '#665c49', r: .36, m: .75 }, deep = { c: '#2c2a26', r: .6, m: .5 };
const white = { c: '#d6d2c8', r: .84, finish: FINISH.concrete }, curb = { c: '#9d988e', r: .9, finish: FINISH.concrete }, floor = { c: '#9fbfc4', r: .8 }, wood = { c: '#7d6248', r: .85 }, soil = { c: '#3b2f25', r: 1 };

function crab(s) {
  const P = plates(s, pt), both = (f) => { for (const e of [-1, 1]) f(e, ([x, y, z]) => [x * e, y, z]); };
  // the body: a dark core, the snout, and petals that open round it
  P.cap([0, -.12, 2.12], [.78, .72, .50], deep).cap([0, .60, 1.80], [.36, .20, .06], brown);
  P.plate([[0, .72, 1.72], [0, .74, 1.95], [0, .66, 2.26]], [.44, .50, .30], [0, 1, 0], brown, { curl: 1.35 }).plate([[0, .60, 2.05], [0, .60, 2.7], [0, .42, 3.24]], [.22, .26, .40], [0, 1, 0], bright, { curl: 1.2, horn: .12 }).plate([[0, .40, 2.4], [0, .20, 3.18]], [.3, .42], [0, 1, .3], steel, { curl: 1, horn: .10 });
  both((e, q) => {
    const list = [[[.15, .64, 2.12], [.26, .56, 2.75], [.42, .36, 3.28], .14, .44, bright], [[.24, .60, 1.98], [.47, .55, 2.5], [.78, .36, 2.96], .2, .46, steel], [[.2, .3, 2.4], [.38, .15, 2.9], [.62, -.02, 3.26], .2, .42, brown], [[.3, .1, 2.4], [.62, 0, 2.75], [.96, -.1, 3.04], .24, .46, steel], [[.30, .58, 1.80], [.52, .56, 2.02], [.86, .42, 2.24], .2, .44, bright]];
    for (const [a, b, c, w, v, style] of list) P.plate([a, b, c].map(q), [w, (w + v) / 2, v], q([.25, .9, .35]), style, { curl: 1.05, horn: .12 });
    for (let i = 0; i < 6; i++) { const a = .15 + i * .24; P.plate([[sin(a) * .34, .58 + cos(a) * .12, 1.76], [sin(a) * .62, .40 + cos(a) * .10, 1.62]].map(q), [.09, .13], q([sin(a), 1, -.4]), i % 2 ? steel : brown, { curl: .8, m: 3 }); }
    P.tube([[.30, .1, 2.9], [.37, .16, 3.38]].map(q), [.014, .014], brown, { m: 5 }).cap(q([.37, .16, 3.41]), [.045, .045, .045], steel, { m: 8, n: 5 });
    // the shell behind: a fan of long plates from the tail, two domes on it, and the points at the sides
    for (let i = 0; i < 8; i++) { const a = .11 + i * .215, r = i % 2 ? 1 : .93; P.plate([[sin(a) * .16, -.98, 1.70 + cos(a) * .1], [sin(a) * .95, -.94 + .12 * cos(a), 2.02 + cos(a) * .62], [sin(a) * 1.88 * r, -.42 - .2 * sin(a), 2.12 + cos(a) * .98 * r]].map(q), [.08, .36, .58], q([.2 * sin(a), -.75, .6]), [steel, bright, brown][i % 3], { curl: .55, horn: .16 }); }
    P.cap(q([.36, -.62, 2.82]), [.34, .24, .30], bright);
    P.plate([[.66, .16, 1.94], [1.3, .24, 2.06], [2.02, .16, 2.14]].map(q), [.34, .42, .56], q([0, .45, 1]), steel, { curl: .8, horn: .18 }).plate([[.7, -.06, 2.14], [1.3, -.10, 2.36], [1.92, -.22, 2.46]].map(q), [.32, .44, .58], q([0, .1, 1]), brown, { curl: .7, horn: .18 });
    // the arm: three plates that open towards the wrist, and the cuff
    P.tube([[.55, .30, 2.25], [1.25, .38, 2.75], [1.76, .34, 3.12]].map(q), [.26, .24, .18], deep, { m: 8 });
    P.plate([[.62, .56, 2.24], [1.15, .72, 2.66], [1.72, .72, 3.02]].map(q), [.24, .52, .78], q([-.25, 1, .1]), bright, { curl: .8, horn: .16 }).plate([[.62, .40, 2.42], [1.05, .46, 2.92], [1.48, .44, 3.34]].map(q), [.24, .42, .60], q([-.8, .3, .7]), steel, { curl: .9, horn: .14 }).plate([[.70, .14, 2.26], [1.24, .10, 2.70], [1.80, .06, 3.06]].map(q), [.26, .48, .66], q([0, -1, .3]), brown, { curl: .8, horn: .14 });
    P.tube([[1.70, .34, 3.02], [1.82, .32, 3.22], [1.90, .30, 3.36]].map(q), [.16, .30, .36], brown); for (const [o, h, k, style] of [[-.10, 4.12, 1, steel], [0, 3.86, .97, bright]]) P.plate([[1.93 + o * .3, .28, 3.22], [1.98 + o * .3, .28, 3.60], [2.0 + o, .27, h]].map(q), [.62 * k, .80 * k, .92 * k], q([.75, .62, .1]), style, { curl: 1.5, m: 8 }).plate([[1.84, .30, 3.22], [1.80, .30, 3.58], [1.74, .30, h - .16]].map(q), [.60 * k, .78 * k, .88 * k], q([-.75, -.62, .1]), style, { curl: 1.5, m: 8 });
    // the claw: a broad blade in front and a longer, bent one behind it. Those on the left meet the others at the top, on the right the back one stands off.
    const right = e > 0, tip = right ? [.05, .16, 5.78] : [.16, .26, 5.52], far = right ? [.40, -.78, 5.80] : [.02, -.04, 5.80], knee = right ? [1.62, -.30, 5.06] : [1.55, 0, 5.12];
    for (const [k, style] of [[1, bright], [-1, steel]]) {
      P.plate([[1.84, .40, 3.36], [1.66, .50, 4.0], [1.40, .50, 4.58]].map(q), [.40, .82, .74], q([.35 * k, .9 * k, .25 * k]), k > 0 ? steel : brown, { curl: .62, m: 4 }).plate([[1.50, .50, 4.42], [.86, .42, 5.02], tip].map(q), [.80, .50, .02], q([.45 * k, .8 * k, .4 * k]), style, { curl: .72, m: 4 });
      P.plate([[2.16, .12, 3.60], [1.98, .06, 4.36], knee].map(q), [.62, .78, .60], q([k, -.25 * k, .5 * k]), k > 0 ? bright : brown, { curl: .7, m: 5 }).plate([knee, knee.map((v, i) => (v + far[i]) / 2 + [.06, 0, .12][i]), far].map(q), [.60, .38, .02], q([.6 * k, -.2 * k, k]), k > 0 ? steel : brown, { curl: .75, m: 5 });
    }
    for (let i = 0; i < 5; i++) { const t = .2 + i * .15, c = knee.map((v, j) => v + (far[j] - v) * t - [.05, 0, .06][j]); P.plate([c, c.map((v, j) => v - [.10, 0, .17][j])].map(q), [.17 - i * .02, .03], q([.6, .1, 1]), brown, { curl: .7, m: 3 }); }
    for (const [a, b] of [[[1.70, .3, 3.95], [1.36, .3, 4.72]], [[1.95, .1, 4.0], [1.36, .3, 4.72]], [[.9, .4, 2.1], [1.1, .5, 2.75]], [[1.1, .1, 2.0], [1.2, .3, 2.7]]]) P.tube([a, b].map(q), [.012, .012], brown, { m: 4 });
    // four legs on each side: a half tube to the knee, a round cap on it, the shin that opens like a trouser leg, the foot like a thorn
    for (const [a, knee, foot, h] of [[.66, 1.72, 2.30, 1.72], [1.36, 1.98, 2.38, 1.62], [2.02, 1.86, 2.26, 1.60], [2.72, 1.36, 1.86, 1.66]]) {
      const o = [sin(a), cos(a)], g = (r, z, u = 0) => q([o[0] * r - o[1] * u, o[1] * r + o[0] * u, z]), out = (k, z) => q([o[0] * k, o[1] * k, z]);
      P.tube([g(.45, 1.72), g(knee * .6, h - .02), g(knee, h)], [.17, .13, .10], brown, { m: 7 }); P.plate([g(.62, 1.74), g(knee * .66, h + .10), g(knee + .06, h + .02)], [.40, .42, .36], [0, 0, 1], bright, { curl: 1.15, horn: .06 }).plate([g(.60, 1.62), g(knee * .7, h - .14), g(knee - .1, h - .12)], [.26, .34, .24], [0, 0, -1], steel, { curl: .9 });
      P.cap(g(knee + .06, h + .04), [.19, .19, .15], bright, { m: 14 });
      P.plate([g(knee - .02, h + .02), g(knee + .16, h - .36), g(knee + .30, .86)], [.28, .36, .56], out(1, .5), steel, { curl: .95, horn: .13 }).plate([g(knee - .12, h - .10), g(knee + .02, h - .42), g(knee + .16, .92)], [.22, .30, .44], out(-1, -.3), brown, { curl: .9, horn: .10 });
      for (const k of [1, -1]) P.plate([g(knee + .14, 1.16), g((knee + .2 + foot) / 2 + .10, .72), g(foot, .30), g(foot - .05, -.42)], [.12, .22, .13, .03], out(k, .3 * k), k > 0 ? bright : steel, { curl: .95, m: 4 });
    }
  });
}

export function build(s) {
  // the pool: round towards the street, and on under the curved ramp of the museum (museum-of-vancouver.js), as far as W from the middle of its disc
  const c = [-1707.3, -930.8], R = 22.37, D = [-1706, -924], W = 19.5, ring = ([x, y], r, a, b, n) => Array.from({ length: n + 1 }, (_, i) => { const t = a + (b - a) * i / n; return [x + cos(t) * r, y + sin(t) * r]; });
  const a0 = atan2(-6, -21.7) + 2 * PI, a1 = atan2(-20.4, 9.2) + 2 * PI, rim = ring(c, R, a0, a1, 34), wall = ring(D, W, atan2(-20.6, 8.0) + 2 * PI, atan2(-9.6, -20.0) + 2 * PI, 26), pool = [...rim, ...wall], S = c.map((v, k) => v), lift = (p, z) => [p[0], p[1], z];
  s.clear(pool, BED); s.ground(pool.map((p) => lift(p, BED)), floor); s.extra.push(poolWater(pool, WATER, () => WATER - BED));
  const strip = (line, dz, style) => { for (let i = 0; i + 1 < line.length; i++) for (let k = 0; k + 1 < dz.length; k++) { const p = (j, [r, z]) => { const [x, y, o, up = 0] = line[j], l = hypot(x - o[0], y - o[1]); return [o[0] + (x - o[0]) * (l + r) / l, o[1] + (y - o[1]) * (l + r) / l, z < WATER ? z : z + up]; }; s.panel(p(i, dz[k]), p(i + 1, dz[k]), p(i + 1, dz[k + 1]), p(i, dz[k + 1]), style); } };
  const rise = ([x, y]) => { const l = hypot(x - c[0], y - c[1]); return Math.max(0, ...[0, .38].map((d) => s.height([c[0] + (x - c[0]) * (l + d) / l, c[1] + (y - c[1]) * (l + d) / l]) + .06 - RIM)); };      // the plaza is not level, and the rim stands out of it all the way
  strip(rim.map((q) => [...q, S, rise(q)]).reverse(), [[0, BED - .1], [0, RIM - .02], [.02, RIM], [.36, RIM], [.38, RIM - .02], [.38, RIM - .6]], curb);
  strip(wall.map(([x, y]) => [x, y, D]), [[0, BED - .1], [0, UP]], curb);      // up to the ramp: below its edge one looks at this wall
  for (const e of [[rim.at(-1), wall[0]], [wall.at(-1), rim[0]]]) { const [p, q] = e, l = hypot(q[0] - p[0], q[1] - p[1]), [hp, hq] = [p, q].map((v) => RIM + (rim.includes(v) ? rise(v) : 0)), o = [(q[1] - p[1]) / l * .3, -(q[0] - p[0]) / l * .3], out = (v, z) => [v[0] + o[0], v[1] + o[1], z]; s.panel(lift(q, BED - .1), lift(p, BED - .1), lift(p, hp), lift(q, hq), curb).panel(lift(p, hp), out(p, hp), out(q, hq), lift(q, hq), curb).panel(out(p, RIM - .6), out(q, RIM - .6), out(q, hq), out(p, hp), curb); }
  // benches and round tubs of flowers along the rim
  const spot = (t, r) => [c[0] + cos(t) * r, c[1] + sin(t) * r];
  visited(s, [at.x, at.y], 130, [(d) => {
    for (let i = 0; i < 9; i++) { const t = a0 + .16 + (a1 - a0 - .3) * i / 8, z = s.height(spot(t, R + 1.25)) - .02, o = [cos(t), sin(t)], g = (u, v, h) => [c[0] + o[0] * (R + 1.25 + v) - o[1] * u, c[1] + o[1] * (R + 1.25 + v) + o[0] * u, z + h];
      if (i % 2) { const n = 20, q = [[0, .36], [.18, .52], [.42, .60], [.52, .60], [.52, .53], [.44, .50]]; for (let k = 0; k + 1 < q.length; k++) for (let j = 0; j < n; j++) { const [x, y] = [j, j + 1].map((v) => v / n * 2 * PI), p = (v, [h, r]) => g(cos(v) * r, sin(v) * r, h); d.panel(p(y, q[k]), p(x, q[k]), p(x, q[k + 1]), p(y, q[k + 1]), white); } d.raw(Array.from({ length: n }, (_, j) => [[0, 0], [cos((j + 1) / n * 2 * PI) * .5, sin((j + 1) / n * 2 * PI) * .5], [cos(j / n * 2 * PI) * .5, sin(j / n * 2 * PI) * .5]]).flat().flatMap(([u, v]) => { const [x, y, h] = g(u, v, .44); return [x, h, -y]; }), soil); }
      else for (const [u0, u1, v0, v1, h0, h1, style] of [[-.95, -.75, -.2, .2, 0, .36, white], [.75, .95, -.2, .2, 0, .36, white], [-1.2, 1.2, -.22, -.08, .36, .43, wood], [-1.2, 1.2, -.06, .06, .36, .43, wood], [-1.2, 1.2, .08, .22, .36, .43, wood]]) { const q = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]; for (let k = 0; k < 4; k++) { const [a, b] = [q[k], q[(k + 1) % 4]]; d.panel(g(...b, h0), g(...a, h0), g(...a, h1), g(...b, h1), style); } d.panel(...[...q].reverse().map((p) => g(...p, h1)), style); } }
  }], { solid: false });
  for (let i = 0; i < 9; i++) { const t = a0 + .16 + (a1 - a0 - .3) * i / 8, [x, y] = spot(t, R + 1.25), o = [cos(t), sin(t)], z = s.height([x, y]), k = i % 2 ? .5 : 1.2, m = i % 2 ? .5 : .22; s.solid([[-k, -m], [k, -m], [k, m], [-k, m]].map(([u, v]) => [x + o[0] * v - o[1] * u, y + o[1] * v + o[0] * u]), z + (i % 2 ? .52 : .43)); }
  if (PLAIN.includes('crab')) { const o = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => pt([x, y, 0]).slice(0, 2)); s.solid(o, WATER + 5); for (let k = 0; k < 4; k++) { const [a, b] = [o[k], o[(k + 1) % 4]]; s.panel(lift(a, BED), lift(b, BED), lift(b, WATER + 5), lift(a, WATER + 5), { c: '#8f8c86', r: .9 }); } s.panel(...o.map((p) => lift(p, WATER + 5)), { c: '#8f8c86', r: .9 }); return; }
  visited(s, [at.x, at.y], 500, [crab]); for (let k = 0; k < 8; k++) { const [a, r] = [[.66, 2.3], [1.36, 2.38], [2.02, 2.26], [2.72, 1.86]][k >> 1], e = k % 2 ? 1 : -1, m = pt([sin(a) * r * e, cos(a) * r, 0]); s.solid([[-.12, -.12], [.12, -.12], [.12, .12], [-.12, .12]].map(([x, y]) => [m[0] + x, m[1] + y]), WATER + 1.4); }
  // three jets from pipes in front of the body, up between the claws
  const nozzle = [[-.16, .98, 5.9, .55], [.16, .98, 4.6, .75], [0, 1.16, 3.4, .95]]; for (const [x, y] of nozzle) s.rod(pt([x, y, BED - WATER]), pt([x, y, .16]), .035, brown, 8, false); jets(s, nozzle.map(([x, y, high, wide]) => [...pt([x, y, .16]), high, wide]));
}
