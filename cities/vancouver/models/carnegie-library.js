// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The old library of 1903 at Hastings and Main, today a community centre: sandstone on a granite foot, a round porch of columns on the
// corner with a dome above it, and a steep slate roof. Outline: OpenStreetMap. Heights: federal laser scan of 2016 (eaves 9.5 m, roof 14.5 m,
// dome 20.2 m above the street). Age, stone, porch and dome: City of Vancouver heritage register. Estimated: the number of windows and
// columns, colours, mouldings. No name stands on it. 3D made with: Claude Opus 5.6
import { Front, frame, pick } from '../../../src/world/front.js';
import { later } from '../../../src/world/later.js';
import { FINISH } from '../../../src/world/site.js';

const stone = { c: '#b7a586', r: .9, finish: FINISH.concrete }, trim = { c: '#c6b699', r: .85 }, foot = { c: '#8f8d88', r: .95, finish: FINISH.rough }, slate = { c: '#4b5156', r: .75 }, copper = { c: '#6f8f82', r: .7 }, bar = { c: '#2b3431', r: .55 }, door = { c: '#4a3324', r: .6 }, tar = { c: '#6f6d69', r: .97 }, step = { c: '#a19f99', r: .95 };
const PANES = [{ c: '#42331f', r: .1, m: .4, glow: .4 }, { c: '#20272a', r: .06, m: .5 }, { c: '#2b3436', r: .06, m: .5 }, { c: '#1b2022', r: .07, m: .5 }];
const O = [[1527.23, -381.1], [1518.88, -380.86], [1518.93, -379.49], [1508.31, -379.19], [1508.25, -381.34], [1503.4, -381.2], [1502.5, -397.1], [1504.53, -398.44], [1532.53, -399.24], [1533.78, -398.31], [1534.02, -389.89], [1532.58, -389.84], [1532.65, -387.18]];
const C = [1529.5, -384.4], G = 10.7, FLOOR = G + 1.7, EAVE = G + 9.5, ROOF = G + 14.5, DOME = G + 15, R = 3.75;
const ring = (r, z, n = 24) => Array.from({ length: n }, (_, i) => [C[0] + Math.cos(i / n * 6.2832) * r, C[1] + Math.sin(i / n * 6.2832) * r, z]);
export const at = { x: 1518, y: -389, radius: 28 };

// rings of the same number of corners, joined to a skin
const turn = (F, rows, st) => { const Q = rows.map(([r, z]) => ring(r, z)); for (let k = 0; k + 1 < Q.length; k++) for (let i = 0; i < 24; i++) { const j = (i + 1) % 24; rows[k + 1][0] < .01 ? F.tri(Q[k][i], Q[k][j], Q[k + 1][0], st) : F.quad(Q[k][i], Q[k][j], Q[k + 1][j], Q[k + 1][i], st); } };
const dome = (F) => { turn(F, Array.from({ length: 8 }, (_, i) => { const a = i / 7 * Math.PI / 2 * .93; return [3.55 * Math.cos(a), DOME + 3.75 * Math.sin(a)]; }), copper); turn(F, [[.55, DOME + 3.6], [.55, DOME + 4.6], [.7, DOME + 4.65], [.7, DOME + 4.75], [0, DOME + 5.3]], trim); };
// a steep roof over the whole house, flat on top
function roof(F) { const lo = [[1502.6, -398.9], [1533.7, -399.2], [1533.4, -380.9], [1502.9, -380.9]].map(([x, y]) => [x, y, EAVE + .5]), hi = [[1506.6, -394.8], [1529.6, -395.1], [1529.4, -385], [1506.9, -385]].map(([x, y]) => [x, y, ROOF]); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; F.quad(lo[i], lo[j], hi[j], hi[i], slate); } F.flat(hi, tar); }

function far(s) {
  const F = new Front(s); O.forEach((p, i) => { const f = frame(p, O[(i + 1) % O.length]); F.rect(f, 0, G - 1.2, f.l, EAVE + .5, 0, stone); if (f.l < 4) return; const n = Math.round(f.l / 2.6); for (let k = 0; k < n; k++) for (const [a, b] of [[FLOOR + .8, FLOOR + 3], [FLOOR + 4.5, FLOOR + 6.8]]) F.rect(f, f.l * (k + .28) / n, a, f.l * (k + .72) / n, b, .06, pick(PANES, .3, i, k, a)); });
  roof(F); turn(F, [[R + .5, G - 1], [R + .5, FLOOR]], step); turn(F, [[R - .5, FLOOR], [R - .5, EAVE - 1.2]], stone); turn(F, [[R + .3, EAVE - 1.6], [R + .3, EAVE], [R - .2, EAVE + .1], [R - .2, DOME]], trim); dome(F); F.done();
}

function near(s) {
  const F = new Front(s), low = G - 1.2;
  O.forEach((p, i) => {
    const f = frame(p, O[(i + 1) % O.length]), l = f.l; F.block(f, 0, low, l, FLOOR - .2, 0, .14, foot, { ends: true }).block(f, 0, FLOOR - .2, l, FLOOR, 0, .22, trim);
    if (i === 12) { F.rect(f, 0, FLOOR, l, EAVE + .5, 0, stone); const m = l / 2; F.block(f, m - 1.15, FLOOR, m + 1.15, FLOOR + 3.5, 0, .2, trim); F.rect(f, m - .85, FLOOR, m + .85, FLOOR + 2.4, .26, door).rect(f, m - .85, FLOOR + 2.5, m + .85, FLOOR + 3.2, .26, PANES[0]); for (const e of [-.43, .43]) F.rect(f, m + e - .28, FLOOR + 1, m + e + .28, FLOOR + 2.2, .32, PANES[0]); return; }
    if (l < 4) F.rect(f, 0, FLOOR, l, EAVE + .5, 0, stone);
    else {
      const n = Math.round(l / 2.6), b = l / n, mid = FLOOR + 3.9, top = EAVE + .5;
      for (let k = 0; k < n; k++) {
        const a = k * b, c = a + b, x0 = a + b * .26, x1 = c - b * .26, r = (x1 - x0) / 2, y0 = FLOOR + .75, y1 = FLOOR + 3.05, v0 = mid + .75, sp = mid + 2.3; F.hole(f, a, FLOOR, c, mid, [x0, y0, x1, y1], .32, { wall: stone, side: trim, pane: pick(PANES, .34, i, k) }).arch(f, a, mid, c, top, [x0, v0, x1, sp], .32, { wall: stone, side: trim, pane: pick(PANES, .34, i, k, 1), n: 10 });
        for (const [g, h] of [[y0, y1], [v0, sp + r * .9]]) { F.rect(f, (x0 + x1) / 2 - .035, g, (x0 + x1) / 2 + .035, h, -.26, bar); F.rect(f, x0, g + (h - g) * .62, x1, g + (h - g) * .62 + .07, -.26, bar); F.block(f, x0 - .12, g - .16, x1 + .12, g, 0, .14, trim, { ends: true }); }
        F.block(f, x0 - .15, y1 + .02, x1 + .15, y1 + .26, 0, .1, trim, { ends: true }); if (k) F.block(f, a - .2, FLOOR, a + .2, EAVE - .4, 0, .12, stone, { ends: true });
      }
      F.block(f, 0, mid - .12, l, mid + .1, 0, .18, trim);
    }
    F.block(f, -.1, EAVE - .4, l + .1, EAVE - .1, 0, .2, trim, { ends: true }).block(f, -.35, EAVE - .1, l + .35, EAVE + .22, 0, .5, trim, { ends: true });
    if (l > 4) for (let u = .3; u < l; u += .55) F.block(f, u - .1, EAVE - .32, u + .1, EAVE - .1, .2, .4, trim, { ends: true });
  });
  roof(F);
  // the pavilion on Hastings with a low gable
  const g = frame(O[2], O[3]); F.shape(g, [[-.2, EAVE + .2], [g.l + .2, EAVE + .2], [g.l / 2, EAVE + 2.6]], -2.5, .12, stone);
  // the porch: steps all round, columns, a ring above them, the drum with its small windows, the dome
  for (let k = 0; k < 5; k++) { const r = R + 1.9 - k * .32, z = G - .1 + (FLOOR - G + .1) * (k + 1) / 5; turn(F, [[r, k ? z - .4 : low], [r, z]], step); F.flat(ring(r, z), step); }
  for (let k = 0; k < 9; k++) { const a = (-52 + k * 24) * Math.PI / 180, x = C[0] + Math.cos(a) * (R - .15), y = C[1] + Math.sin(a) * (R - .15), h = EAVE - 1.6 - FLOOR; s.kit.cyl(.36, .36, .2, 12, trim, x, FLOOR + .1, -y).cyl(.29, .24, h - .5, 14, trim, x, FLOOR + .2 + (h - .5) / 2, -y).box(.72, .16, .56, trim, x, FLOOR + h - .08, -y, 0, a).cyl(.25, .33, .2, 12, trim, x, FLOOR + h - .26, -y); }
  F.flat(ring(R + .2, EAVE - 1.6), trim, false); turn(F, [[R + .2, EAVE - 1.6], [R + .2, EAVE - .5], [R + .5, EAVE - .35], [R + .55, EAVE], [R - .1, EAVE + .12], [R - .1, DOME - .5], [R + .2, DOME - .35], [R + .2, DOME - .1], [3.55, DOME]], trim);
  for (let k = 0; k < 24; k += 2) { const p = ring(R - .1, 0), f = frame([p[k][0], p[k][1]], [p[(k + 1) % 24][0], p[(k + 1) % 24][1]]); F.rect(f, .15, EAVE + 1.4, f.l - .15, DOME - 1.2, .06, pick(PANES, .4, k)); F.block(f, .05, EAVE + 1.2, f.l - .05, EAVE + 1.4, 0, .14, trim, { ends: true }); }
  dome(F); F.done(); s.lamp(C[0] + 2.4, C[1] + 1.9, FLOOR + 3.6, 3.6, { reach: 8, power: .7, glow: false });
}

export const build = (s) => { s.solid(O, EAVE); s.solid(ring(R + 1.4, 0, 12).map(([x, y]) => [x, y]), FLOOR); return later(s, [{ at: [...C, G + 8], r: 26, far, near, fine() {} }]); };
