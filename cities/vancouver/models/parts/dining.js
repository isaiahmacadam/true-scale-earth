// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// What stands on the patios and in the rooms of the Cactus Clique: tables with chairs, yellow sunshades, heaters, the panes it sits behind
// and the name with its emblem. Each restaurant brings its own frame: p(u, v, z) turns metres along and across it into city coordinates,
// `turn` is the direction of u. Our own design, with the everyday sizes of patio furniture; the source of each place is in the file that uses it.
// 3D made with: Claude Opus 5.6
import { FINISH } from '../../../../src/world/site.js';
import { Front, rnd } from '../../../../src/world/front.js';
import { letters, textWidth } from '../../../../src/world/oldfront.js';
import { cactus, words, wordsWidth } from '../convention-centre-finishes.js';

export const NAME = 'CACTUS CLIQUE';
export const wood = { c: '#c4955c', r: .6, glow: .06 }, leather = { c: '#1d1c1e', r: .5 }, iron = { c: '#2a2d2f', r: .5, m: .4 }, alu = { c: '#5d666b', r: .5, m: .5 }, chrome = { c: '#c3c8c9', r: .3, m: .7 }, sign = { c: '#fbf9f2', r: .16, glow: 1 }, glass = { c: '#9db4b3', r: .06, m: .1 }, shelf = { c: '#ffc877', r: .5, glow: .8 };
const cloth = [{ c: '#e2ab2b', r: .85 }, { c: '#cb952a', r: .85 }], bottle = ['#4f6b3a', '#8a4b1f', '#c9b27a', '#35505a'].map((c) => ({ c, r: .2, glow: .5 })), leaf = { c: '#33472a', r: 1, finish: FINISH.rough };

// a rectangle on a wall f of front.js, `d` metres in front of it
export const flat = (s, f, a, b, z0, z1, st, d = 0) => s.panel(f(a, z0, d), f(b, z0, d), f(b, z1, d), f(a, z1, d), st);
// Clear panes between posts, with bars across at the heights `bars`. The top may slope: z1 is a height or a function of the place along the wall.
export function panes(s, f, a, b, z0, z1, n, bars, st, r = .05) {
  const top = typeof z1 === 'function' ? z1 : () => z1, at = (i) => a + (b - a) * i / n;
  for (let i = 0; i < n; i++) s.panel(f(at(i), z0), f(at(i + 1), z0), f(at(i + 1), top(at(i + 1))), f(at(i), top(at(i))), glass, s.thin);
  for (let i = 0; i <= n; i++) s.rod(f(at(i), z0), f(at(i), top(at(i))), r, st, 4); for (const z of bars) s.rod(f(a, z), f(b, z), r * .8, st, 4); s.rod(f(a, top(a) - .04), f(b, top(b) - .04), r, st, 4);
}
// The emblem and the name on a wall from a to b as one reads them, `u` metres after a; how long it is: titleWidth()
export const titleWidth = (h) => h * 1.55 + wordsWidth(NAME, h);
export function title(s, a, b, u, z, h, st = sign, { out = .03, bold = .15 } = {}) { cactus(s, a, b, u, z - h * .2, h * 1.4, st, { out }); words(s, NAME, a, b, u + h * 1.55, z, h, st, { out, bold }); }
// The same as letters that stand free, `deep` metres thick: bright in front, a dark back and lit from their own light at night
export function standing(s, a, b, u, z, h, st = sign, deep = .1) { for (const [o, m] of [[-deep / 2, iron], [0, chrome], [deep / 2, st]]) title(s, a, b, u, z, h, m, { out: o }); const l = titleWidth(h); title(s, b, a, Math.hypot(b[0] - a[0], b[1] - a[1]) - u - l, z, h, iron, { out: deep / 2 + .01 }); }

// The name of a shop next door on a wall f, in plain letters, with its middle at u
export function board(s, f, name, u, z, h, st, d = .05, bold = 1.1) { const q = new Front(s); letters(q, f, name, u - textWidth(name, h) / 2, z, h, d, st, bold); q.done(); }

export function dining(p, turn) {
  const put = (s, u, v, z, l, w, h, st, a = 0) => s.box(...p(u, v, z), l, w, h, st, turn + a), flatten = (q) => q.slice(0, 2);
  // one chair, looking along +u turned by a: seat, back and four thin legs
  function chair(s, u, v, z, a, st) {
    const c = Math.cos(a), n = Math.sin(a), q = (d, e) => [u + d * c - e * n, v + d * n + e * c]; put(s, ...q(0, 0), z + .43, .44, .44, .04, st, a); put(s, ...q(-.21, 0), z + .47, .035, .42, .38, st, a); for (const [d, e] of [[-.19, -.19], [-.19, .19], [.19, -.19], [.19, .19]]) s.rod(p(...q(d, e), z), p(...q(d, e), z + .44), .016, st, 3, true);
  }
  // a table for four with its chairs, its long side along u
  function four(s, u, v, z, { top = wood, seat = leather, l = 1.1, w = .78, id = 0, a = 0 } = {}) {
    const c = Math.cos(a), n = Math.sin(a), q = (d, e) => [u + d * c - e * n, v + d * n + e * c]; put(s, u, v, z + .71, l, w, .045, top, a); s.rod(p(u, v, z), p(u, v, z + .71), .04, iron, 5, true); put(s, u, v, z, .5, .5, .03, iron, a);
    for (const [d, e] of [[-.27, 1], [.27, 1], [-.27, -1], [.27, -1]]) chair(s, ...q(d + (rnd(id, d, e) - .5) * .06, e * (w / 2 + .16 + rnd(id, e, d) * .12)), z, a - e * Math.PI / 2 + (rnd(d, id, e) - .5) * .25, seat);
  }
  // Nobody walks through a table: two short rails across it.
  const block = (s, u, v, z, a = .45, b = .6) => { for (const [d, e] of [[a, 0], [0, b]]) s.rails.push(...flatten(p(u - d, v - e)), ...flatten(p(u + d, v + e)), z + .8, z - .3); };
  // a yellow sunshade in two tones with `n` sides, `r` from the pole to a corner; folded it hangs as a narrow cone
  function shade(s, u, v, z, { n = 4, r = 1.72, h = 2.95, low = h - .65, folded = false } = {}) {
    const t = p(u, v, z + h); s.rod(p(u, v, z), t, .028, wood, 6); put(s, u, v, z, .5, .5, .08, iron);
    if (folded) { for (let i = 0; i < 6; i++) { const [a, b] = [i, i + 1].map((k) => [Math.cos(k * Math.PI / 3) * .16, Math.sin(k * Math.PI / 3) * .16]), q = ([x, y], m, e) => p(u + x * m, v + y * m, z + e); s.panel(q(a, 1, h - 1.5), q(b, 1, h - 1.5), q(b, .55, h - .5), q(a, .55, h - .5), cloth[i % 2]); s.panel(q(a, .55, h - .5), q(b, .55, h - .5), t, t, cloth[i % 2]); } return; }
    const q = Array.from({ length: n }, (_, i) => { const a = (i + .5) * 2 * Math.PI / n; return p(u + Math.cos(a) * r, v + Math.sin(a) * r, z + low); }); q.forEach((a, i) => { const b = q[(i + 1) % n], down = (k) => [k[0], k[1], k[2] - .15]; s.panel(a, b, t, t, cloth[i % 2]); s.panel(b, a, t, t, cloth[1]); s.panel(down(a), down(b), b, a, cloth[1]); });
  }
  // a gas heater: a foot with the bottle in it, a pole, a wide hat of metal
  function heater(s, u, v, z) { const [x, y] = p(u, v); s.rod([x, y, z], [x, y, z + .62], .16, chrome, 10); s.rod([x, y, z + .6], [x, y, z + 1.95], .035, chrome, 6); s.rod([x, y, z + 1.9], [x, y, z + 2.15], .1, iron, 8); s.kit.cyl(.03, .42, .12, 14, chrome, x, z + 2.22, -y); }
  // a box with a clipped hedge, or with loose shrubs
  function planter(s, u0, v0, u1, v1, z, h, st, green = .3) { const l = u1 - u0, w = v1 - v0, u = (u0 + u1) / 2, v = (v0 + v1) / 2; put(s, u, v, z, l, w, h, st); if (green) { const n = Math.max(1, Math.round(Math.max(l, w) / .45)); for (let i = 0; i < n; i++) { const t = (i + .5) / n - .5; s.shrub(...flatten(p(u + (l > w ? l * t : 0), v + (l > w ? 0 : w * t))), z + h - .04, Math.min(.34, Math.min(l, w) * .7), green, [.06, .12, .035]); } put(s, u, v, z + h - .02, l - .12, w - .14, green * .85, leaf); } }
  // three boards of bottles before a bright wall, `l` long along v or, turned by a quarter, along u
  function bottles(s, u, v, z, l, along = 0) { const q = (d, e) => along ? [u + e, v + d] : [u + d, v + e], a = along ? -Math.PI / 2 : 0; for (let k = 0; k < l / .16 - 1; k++) for (let j = 0; j < 3; j++) if (rnd(k, j, l) > .15) put(s, ...q(-.12, .1 + k * .16), z + .03 + j * .4, .06, .06, .2 + rnd(k, j) * .12, bottle[(k * 5 + j * 3) % 4], a); }
  function rack(s, u, v, z, l, along = 0) { const q = (d) => along ? [u + l / 2, v + d] : [u + d, v + l / 2], m = (w) => along ? [l, w] : [w, l]; put(s, ...q(.04), z, ...m(.03), 1.15, shelf); for (let k = 0; k < 3; k++) put(s, ...q(-.1), z + k * .4, ...m(.22), .03, iron); }
  return { put, chair, four, block, shade, heater, planter, bottles, rack };
}
