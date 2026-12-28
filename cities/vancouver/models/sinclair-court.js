// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The glass court of 1986 that joins the four old buildings of Sinclair Centre (architects Henriquez and Toby Russell Buckwell): a flat roof with a
// round glass dome, pitched glass over the old lanes, and a glass front with doors in each gap between the buildings. One of the parts of sinclair-cordova.js.
// Measured in the federal laser scan (Lower Mainland 2016, this tile flown in August 2018): the roofs and the dome, how far back the front on Granville Street lies, and its two floors. Estimated: the three glass fronts, the bars, what is seen behind them.
// 3D made with: Claude Opus 5.6
import { Front } from '../../../src/world/front.js';
import { plan } from '../../../src/world/gothic.js';
import { lathe } from '../../../src/world/classical.js';
import { room } from '../../../src/world/lobby.js';
import { letters, textWidth } from '../../../src/world/oldfront.js';

const { pt, wall: side, rect } = plan(519, 152), R = 26.6;
const tar = { c: '#77756f', r: 1 }, steel = { c: '#c9cdc9', r: .5, m: .1 }, green = { c: '#23503f', r: .55 }, pale = { c: '#a39d92', r: .92 }, white = { c: '#eceade', r: .6, glow: .4 }, glass = [{ c: '#4d6468', r: .1, m: .1, glow: .1 }, { c: '#435a60', r: .1, m: .1, glow: .11 }], pane = { c: '#4b5e60', r: .1, m: .1, glow: .2 };

// a pitched glass roof over a lane: along u or v, from edge to edge, with its bars
function ridge(F, a, b, low, high, along) {
  const [u0, v0] = a, [u1, v1] = b, l = along ? v1 - v0 : u1 - u0, w = along ? u1 - u0 : v1 - v0, n = Math.round(l / 1.6), P = (t, x, z, e = 0) => { const [u, v] = along ? [u0 + w * x, v0 + l * t] : [u0 + l * t, v0 + w * x]; return [...pt(u, v), z + e]; };
  for (let i = 0; i < (F.far ? 1 : n); i++) { const k = F.far ? 1 : n, t0 = i / k, t1 = (i + 1) / k, st = glass[i % 2], q = [P(t0, 0, low), P(t1, 0, low), P(t1, .5, high), P(t0, .5, high)], r = [P(t1, 1, low), P(t0, 1, low), P(t0, .5, high), P(t1, .5, high)]; for (const o of [q, r]) F.quad(...(along ? o.reverse() : o), st); }
  if (F.far) return; F.fine(() => { const s = F.s; for (let i = 0; i <= n; i++) { s.rod(P(i / n, 0, low, .04), P(i / n, .5, high, .04), .05, steel, 4); s.rod(P(i / n, .5, high, .04), P(i / n, 1, low, .04), .05, steel, 4); } s.rod(P(0, .5, high, .06), P(1, .5, high, .06), .08, steel, 5); });
}
// a glass front with doors in a gap: a floor of rooms behind it, over it tall panes in green steel and a sign
function gap(F, s, f, top, tip, text, id, floor = 0, foot = 4.5) {      // foot: how far the wall under the doors reaches down
  const l = f.l, z = floor || Math.max(s.height(f(l / 2, 0, 1).slice(0, 2)), s.height(f(.3, 0, 1).slice(0, 2)), s.height(f(l - .3, 0, 1).slice(0, 2))) + .05, h = z + 3.1; F.rect(f, 0, z - foot, l, z + .02, 0, pale); if (F.far) F.rect(f, 0, z, l, top, -.1, pane); else if (F.part !== 'fine') room(F, s, f, .12, l - .12, z, h, { kind: 'lobby', deep: 4.5, id, d: -.2, bar: green, doors: [l / 2 - 1.15], land: (x, y) => floor || s.height([x, y]) });
  if (!F.far) { const n = Math.max(3, Math.round(l / 1.5)), k = Math.max(1, Math.round((top - h - .6) / 1.7)); F.block(f, 0, h, l, h + .6, -.3, .12, green, { back: false, ends: false }); F.rect(f, 0, h + .6, l, top, -.12, pane); for (let i = 0; i <= n; i++) { const x = Math.min(l - .1, Math.max(0, i / n * l - .05)); F.bar(f, x, h + .6, x + .1, top, -.12, .02, green); } for (let i = 1; i <= k; i++) { const y = h + .6 + (top - h - .6) * i / k; F.bar(f, 0, y - .1, l, y, -.12, .03, green); } for (const x of [0, l - .12]) F.block(f, x, z - .1, x + .12, h, -.3, .06, green, { back: false }); const t = .3; F.fine(() => letters(F, f, text, l / 2 - textWidth(text, t) / 2, h + .15, t, .14, white, 1.2)); }
  F.tri(f(0, top, -.12), f(l, top, -.12), f(l / 2, tip, -.12), pane); if (!F.far) for (const e of [0, l]) F.fine(() => F.s.rod(f(e, top, -.06), f(l / 2, tip, -.06), .07, green, 5)); if (F.part !== 'fine') s.sparks([f(l / 2, h - .3, .5)], { c: '#ffe2b0', size: .8, power: .5 });
}
// the glass doors of the floor below, under the landing
function below(F, s, f, z, top) { const l = f.l, h = z + 2.9; F.rect(f, 0, z - 1, l, z + .02, .01, pale).block(f, 0, h, l, top, -.3, .06, green, { back: false, ends: false }); if (F.far) F.rect(f, 0, z, l, h, .01, pane); else if (F.part !== 'fine') room(F, s, f, .12, l - .12, z, h, { kind: 'lobby', deep: 4.5, id: 44, d: -.1, bar: green, doors: [l / 2 - 1.15], land: () => z }); }
// On Granville Street the doors lie five metres back, behind a landing. Below it a stair leads to the doors of the lower floor (granville-walk.js)
export const GRANVILLE = side([-1.4, -31.3], [2.9, -31.3]), HOWE = side([5.55, 39.1], [-3.2, 39.1]), CORDOVA = side([35.3, -2.4], [35.3, 3]);
function draw(F, s) {
  F.flat([[4.9, -18.5], [21, -18.5], [21, -2.4], [4.9, -2.4]].map((p) => [...pt(...p), R]), tar); F.rect(side([4.9, -2.4], [21, -2.4]), 0, 23, 16.1, R, 0, pale).rect(side([21, -2.4], [4.9, -2.4]), 0, 23, 16.1, R, -.02, pale);
  const c = pt(12.5, -10), dome = [[7.1, 27.4], [6.6, 28.3], [5.2, 29.2], [3, 29.8], [.6, 30.05]]; lathe(F, c, [[7.4, R], [7.4, 27.2], [7.1, 27.4]], pale, { sides: F.far ? 8 : 24 }); lathe(F, c, F.far ? [dome[0], dome[2], [.1, 30]] : [...dome, [0, 30.05]], glass[0], { sides: F.far ? 8 : 24 });
  F.fine(() => { for (let i = 0; i < 24; i++) { const t = i / 24 * Math.PI * 2; for (let k = 0; k < 4; k++) if (k < 3 || i % 2 === 0) s.rod(...[dome[k], dome[k + 1]].map(([r, z]) => [c[0] + Math.cos(t) * r, c[1] + Math.sin(t) * r, z + .03]), .05, steel, 4); } });
  ridge(F, [-1.4, -31.4], [2.9, -18.5], 26.4, 28.4, true); ridge(F, [-1.4, -18.5], [4.9, 11.2], 26.4, 29.9, true); ridge(F, [-3.2, 11.2], [5.55, 39.2], 26.4, 30.7, true); ridge(F, [4.9, -2.4], [35.4, 3], 23.6, 25.6, false);
  F.flat([[-3.2, 11.2], [-1.4, 11.2], [-1.4, 11.3], [-3.2, 11.3]].map((p) => [...pt(...p), 26.4]), tar); { const f = side([4.9, 11.2], [-1.4, 11.2]), g = side([-3.2, 11.2], [5.55, 11.2]); for (const w of [f, g]) F.rect(w, 0, 26.3, w.l, 26.5, 0, steel); const e = side([-3.2, 11.21], [5.55, 11.21]); F.tri(e(0, 26.4, 0), e(e.l, 26.4, 0), e(e.l / 2, 30.7, 0), pane); }
  gap(F, s, GRANVILLE, 26.4, 28.4, 'ARCADE', 41, 19.98, .4); below(F, s, GRANVILLE, 15.36, 19.6); gap(F, s, HOWE, 26.4, 30.7, 'SHOPS & FOOD HALL', 42); gap(F, s, CORDOVA, 23.6, 25.6, 'ARCADE', 43);
}

export function base(s) { s.solid(rect(-3.2, -31.3, 5.6, 39.1), 26.4); s.solid(rect(4.9, -18.5, 21, -2.4), R); s.solid(rect(4.9, -2.4, 35.3, 3), 23.6); for (const f of [GRANVILLE, HOWE, CORDOVA]) s.lamp(...f(f.l / 2, 0, 1.4).slice(0, 2), 22, 4, { reach: 7, power: .45, glow: false }); }
export const part = {
  at: [...pt(4, 1), 24], r: 38,
  far(s) { const F = new Front(s, 'main'); F.far = true; draw(F, s); F.done(); },
  near(s) { const F = new Front(s, 'main'); draw(F, s); F.done(); },
  fine(s) { const F = new Front(s, 'fine'); draw(F, s); F.done(); },
};
