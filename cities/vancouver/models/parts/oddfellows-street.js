// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The Odd Fellows Hall at Hamilton and Pender Streets, seen from the sidewalk: the furniture shop behind the big round arch, the door to the hall upstairs on Hamilton Street,
// the louvred gate, the iron balcony of the fire escape, lettering and lamps.
// Source: measured in three openly licensed photos of 2020, see docs/OLD-BUILDINGS.md.
// Estimated: the shop's room and what stands in it. A furniture shop and a dance studio are real kinds of business here, their names are our own.
// 3D made with: Claude Opus 5.6
import { frame as between } from '../../../../src/world/front.js';
import { FINISH } from '../../../../src/world/site.js';
import { arc, mould, wall } from '../../../../src/world/gothic.js';
import { sheetOn, wash } from '../../../../src/world/wash.js';
import { caps, make, words } from './hotels-parts.js';
import { deep, frame, glassy, hamilton, iron, leaf, pender, pt, steel, W, white } from './oddfellows-parts.js';
import { arch, door, LOUVRE } from './oddfellows-walls.js';

const f = pender, FLOOR = 22.4, TOP = 27.3, tympan = { c: '#4d5153', r: .7 }, gold = { c: '#a8814a', r: .45, m: .3 }, lit = { c: '#dff0d2', r: .4, glow: .8 }, plank = { c: '#8a6a4a', r: .45, finish: FINISH.boards }, wallpaper = { c: '#8b7c69', r: .85, glow: .04 }, ceiling = { c: '#77705f', r: .9, glow: .08 }, shelf = { c: '#e0b050', r: .6, glow: .55 }, wood = { c: '#7a5a40', r: .7, finish: FINISH.boards }, linen = { c: '#c9c2b2', r: .95 }, velvet = { c: '#3f6a63', r: .95 }, rust = { c: '#a0522d', r: .95 }, brass = { c: '#c9a24a', r: .3, m: .6 }, bulb = { c: '#ffd89a', r: .3, glow: 1 }, plant = { c: '#3f6b3a', r: .9 }, poster = { c: '#e6e7e6', r: .6, glow: .05 }, ink = { c: '#26282b', r: .7 }, clear = { c: '#a9c4c8' };

const pane = (F, s, w, a, b, z0, z1, d) => { if (F.far) return F.rect(w, a, z0, b, z1, d, glassy); if (F.part !== 'fine') s.panel(w(a, z0, d), w(b, z0, d), w(b, z1, d), w(a, z1, d), clear, s.glass); };
function showroom(F, s) {
  // the panes that belong to the shop; the stone round them hides their corners
  pane(F, s, f, .85, 3.15, 23.3, 27.08, -.37); pane(F, s, f, 12.9, 15.1, 23.3, 27.08, -.37); for (const n of [2.0, 5.15]) pane(F, s, hamilton, -n - 1.07, -n + 1.07, 23.9, 27.08, -.37);
  if (F.part === 'fine') return; const N = 6.9, w = between(pt(W - .35, N), pt(.45, N)), side = between(pt(W - .35, .4), pt(W - .35, N)), P = [[.45, .4], [W - .35, .4], [W - .35, N], [.45, N]].map((q) => pt(...q)); F.flat(P.map((q) => [...q, FLOOR]), plank).flat(P.map((q) => [...q, TOP]), ceiling, false); F.rect(w, 0, FLOOR, w.l, TOP, 0, wallpaper).rect(side, 0, FLOOR, side.l, TOP, 0, wallpaper); if (F.far) return;
  const back = (x, z, d = 0) => [...pt(x, N - d), z]; for (let i = 0; i < 6; i++) { const x = 1.2 + i * 2.45; if (i === 3) continue; F.rect(back, x, FLOOR + .5, x + .7, TOP - .9, .06, shelf); for (let z = FLOOR + .5; z < TOP - 1; z += .62) F.block(back, x - .05, z, x + .75, z + .04, .06, .34, leaf, { back: false }); }
  const put = (x, n, z, l, b, h, st, a = 0) => { const [X, Y] = pt(x, n); s.box(X, Y, FLOOR + z, l, b, h, st, f.a + a); }, sofa = (x, n, st, a = 0, l = 1.9) => { const c = Math.cos(a), t = Math.sin(a), at = (u, v) => [x + u * c + v * t, n - u * t + v * c]; put(...at(0, 0), .14, l, .85, .3, st, a); put(...at(0, .34), .44, l, .2, .42, st, a); for (const e of [-1, 1]) put(...at(e * (l / 2 - .1), 0), .44, .2, .85, .18, st, a); };
  sofa(2.1, 2.6, linen); sofa(5.0, 4.6, velvet); sofa(11.6, 3.0, rust, -.3); sofa(14.0, 4.6, linen); put(2.1, 1.35, 0, 1.1, .6, .38, brass); put(5, 3.2, 0, .9, .9, .4, leaf); put(13.9, 2.6, 0, 1.2, .7, .4, brass); put(1.3, 5.2, .0, 1.6, .8, .74, wood); put(8.6, 5.6, 0, 2.2, .7, 1.0, wood);
  for (const [x, n] of [[1.05, 1.0], [3.1, 1.1], [14.9, 1.3]]) { put(x, n, 0, .36, .36, .4, leaf); const [X, Y] = pt(x, n); for (let i = 0; i < 9; i++) { const a = i * .7, r = .45 + (i % 3) * .12; F.s.rod([X, Y, FLOOR + .4], [X + Math.cos(a) * r, Y + Math.sin(a) * r, FLOOR + 1.35 + (i % 4) * .14], .03, plant, 3); } }
  const hang = [[2.1, 2.6, 25.4], [5, 4.4, 25.3], [7.7, 3.4, 25.6], [11.6, 3, 25.4], [14, 3.8, 25.2]].map(([x, n, z]) => [...pt(x, n), z]); s.sparks(hang, { c: '#ffcf8f', size: .8, power: .7 }); for (const [x, y, z] of hang) { s.kit.rod([x, TOP, -y], [x, z + .2, -y], .012, brass, 4); for (let i = 0; i < 6; i++) { const a = i / 3 * Math.PI, X = x + Math.cos(a) * .32, Y = y + Math.sin(a) * .32; F.s.rod([x, y, z + .2], [X, Y, z], .012, brass, 4); s.kit.ball(.07, bulb, X, z + .06, -Y, 6); } }
}
function entrance(F, s) {
  const d = -.66, line = arc(arch, 0, F.far ? 2 : 10), z0 = 21.9, foot = 22.32, beam = 24.86, o = { ...arch, sill: z0 }; mould(F, f, o, [[0, -.1], [0, d]], frame, { foot: z0 });
  const top = [[line[0][0], arch.spring], ...line.slice(1, -1), [line.at(-1)[0], arch.spring]], gap = { m: 7.62, w: 1.92, sill: foot, spring: beam, h: 0, n: 1, R: 1.92, flat: true }; wall(F, f, top[0][0], top.at(-1)[0], z0, top, [[gap, 0]], tympan, d); if (F.far) return F.rect(f, 5.7, foot, 9.54, beam, d - .05, glassy);
  pane(F, s, f, 5.7, 9.54, foot, beam, d - .1); for (const [a, b] of [[5.7, 5.78], [6.46, 6.62], [7.78, 7.94], [9.06, 9.22], [9.44, 9.54]]) F.bar(f, a, foot, b, beam, d - .14, d + .02, frame); F.bar(f, 5.7, beam - .12, 9.54, beam, d - .14, d + .03, frame); for (const [a, b] of [[5.78, 6.46], [6.62, 7.78], [7.94, 9.06]]) F.bar(f, a, foot, b, foot + .26, d - .14, d, frame);
  F.flat([[5.6, -.05], [9.8, -.05], [9.8, 1.0], [5.6, 1.0]].map((q) => [...pt(...q), foot]), tympan).rect(f, 5.6, z0, 9.8, foot, .05, tympan);
  F.fine(() => { for (const x of [7.68, 8.04]) F.s.rod(f(x, foot + .8, d + .08), f(x, foot + 1.9, d + .08), .02, steel, 6); caps(F, f, 'SOFA SO GOOD', 7.7, 25.4, .27, d + .03, lit, { deep: .05, w: .52, gap: .15, side: tympan }); words(F, f, '300 W PENDER', 7.7, 25.04, .2, d + .02, gold, 1); for (const x of [6.4, 7.6, 8.8]) F.s.rod(f(x, beam + .02, d + .06), f(x, beam - .02, d + .06), .05, bulb, 8); words(F, f, 'PLEASE SIT', 2.0, 24.6, .24, -.35, white, 1.1); words(F, f, 'ON EVERYTHING', 2.0, 24.36, .13, -.35, white, 1); words(F, f, 'NEARLY COMFY', 14.0, 24.3, .17, -.35, white, 1.1); });
  // a poster in the first window on Hamilton Street
  F.block(hamilton, -2.95, 24.05, -1.05, 25.88, -.35, -.33, poster, { back: false }); F.fine(() => { words(F, hamilton, 'NEW HERE:', -2.0, 25.45, .16, -.325, ink, 1.4); words(F, hamilton, 'CHAIRS', -2.0, 25.0, .32, -.325, ink, 1.8); words(F, hamilton, 'YOU ALREADY KNOW HOW THEY WORK', -2.0, 24.6, .07, -.325, ink, 1.2); });
  // the dance studio upstairs signs its windows at the very bottom
  F.fine(() => { for (const [w, m, d] of [[f, 2.0, -.33], [f, 5.59, -.45], [hamilton, -2.0, -.33], [hamilton, -12.15, -.33], [hamilton, -19.4, -.33]]) { words(F, w, 'TWO LEFT FEET', m + (w === f && m < 3 ? .55 : 0), 30.22, w === f && m > 3 ? .1 : .09, d, white, 1.3); words(F, w, 'DANCE STUDIO', m + (w === f && m < 3 ? .55 : 0), 30.09, .06, d, white, 1.2); } });
}
function hallDoor(F, s) {
  const w = hamilton, o = door, m = o.m, d = -.75, g = s.height(pt(-.3, 28.5)) + .03, p = arc(o, 0, F.far ? 2 : 9), top = [[p[0][0], o.spring], ...p.slice(1, -1), [p.at(-1)[0], o.spring]]; mould(F, w, { ...o, sill: g - .5 }, [[0, 0], [0, d]], deep, { foot: g - .5 });
  // boards in the arch over a dark door, a narrow glazed strip with a grille on its right
  wall(F, w, top[0][0], top.at(-1)[0], g - .5, top, [], frame, d); if (F.far) return F.rect(w, m - .9, g, m + .6, 25.35, d + .02, leaf); wall(F, w, m - 1.0, m + .62, 25.42, [...p.filter(([x]) => x > m - 1.0 && x < m + .62).map(([x, z]) => [x, z - .08])].reduce((l, q) => [...l, q], [[m - 1.0, 26.72]]).concat([[m + .62, 26.92]]), [], wood, d + .03);
  F.block(w, m - 1.0, g, m + .55, 25.36, d, d + .05, leaf, { back: false }).block(w, m - 1.08, 25.36, m + .62, 25.44, d, d + .08, frame, { back: false }).block(w, m + .62, g, m + .72, 26.85, d, d + .09, frame, { back: false }).rect(w, m + .78, g + .2, m + 1.42, 26.2, d + .02, glassy); F.flat([[-.05, 26.7], [.8, 26.7], [.8, 30.3], [-.05, 30.3]].map((q) => [...pt(...q), g]), tympan); F.rect(w, -30.3, g - .7, -26.7, g, .05, tympan);
  F.fine(() => { for (let i = 1; i < 8; i++) F.s.rod(w(m + .78 + i * .08, g + .2, d + .07), w(m + .78 + i * .08, 26.2, d + .07), .01, iron, 4); F.s.rod(w(m + .4, g + .9, d + .12), w(m + .4, g + 1.3, d + .12), .018, steel, 5); F.block(w, m - 2.3, 25.1, m - 1.78, 25.42, 0, .1, frame, { back: false }); words(F, w, '505', m - 2.04, 25.16, .2, .105, ink, 1.3); });
  // the gate with louvres over it
  const q = LOUVRE, e = -.36, h = s.height(pt(-.3, 23.2)) + .02; mould(F, w, { ...q, sill: h - .4 }, [[0, 0], [0, e]], frame, { foot: h - .4 }); wall(F, w, q.m - q.w, q.m + q.w, h - .4, arc(q, 0, 5), [], frame, e); F.rect(w, q.m - q.w + .15, 25.78, q.m + q.w - .1, 26.72, e + .01, leaf); F.fine(() => { for (let i = 0; i < 8; i++) { const z = 25.8 + i * .115; F.quad(w(q.m - q.w + .15, z, e + .09), w(q.m + q.w - .1, z, e + .09), w(q.m + q.w - .1, z + .09, e + .02), w(q.m - q.w + .15, z + .09, e + .02), frame); } });
  F.block(w, q.m - .35, h, q.m + 1.02, 25.4, e, e + .03, leaf, { back: false }); F.fine(() => { for (let i = 0; i < 9; i++) for (const s of [1, -1]) { const a = q.m - .33 + i * .15, z = [h + .05, 25.36], X = (v) => Math.max(q.m - .33, Math.min(q.m + 1.0, v)); for (let k = 0; k < 6; k++) F.s.rod(w(X(a + (k % 2 ? .14 : 0) * s), z[0] + (z[1] - z[0]) * k / 6, e + .06), w(X(a + (k % 2 ? 0 : .14) * s), z[0] + (z[1] - z[0]) * (k + 1) / 6, e + .06), .008, iron, 3); } });
}
// the fire escape: an iron balcony on brackets, rails with crosses, a ladder that ends above everybody's reach
function balcony(F, s) {
  const [a, b, z, o] = [11.95, 15.95, 29.36, 1.02]; F.block(f, a, z - .1, b, z, .24, o, iron, { back: true }); if (F.far) return; const rail = (p, q, r = .02) => F.s.rod(f(...p), f(...q), r, iron, 4);
  F.fine(() => {
    for (const h of [.5, 1.3]) { rail([a, z + h, o], [b, z + h, o]); rail([a, z + h, .1], [a, z + h, o]); rail([b, z + h, .1], [b, z + h, o]); } for (let i = 0; i <= 4; i++) { const u = a + (b - a) * i / 4; rail([u, z, o], [u, z + 1.3, o], .025); if (i < 4) { const v = u + (b - a) / 4; rail([u, z, o], [v, z + 1.3, o], .014); rail([u, z + 1.3, o], [v, z, o], .014); } } for (const u of [a, b]) { rail([u, z, .1], [u, z + 1.3, .1]); rail([u, z, .1], [u, z + 1.3, o], .014); rail([u, z, o], [u, z + 1.3, .1], .014); }
    for (const u of [12.4, 13.6, 14.8]) { rail([u, z - 1.15, .03], [u, z - .1, o - .1], .03); rail([u, z - 1.2, .04], [u, z - .1, .04], .03); } for (const u of [15.2, 15.62]) rail([u, 25.7, .3], [u, 34.0, .3], .022); for (let y = 25.9; y < 34; y += .32) if (y < z - .1 || y > z + .1) rail([15.2, y, .3], [15.62, y, .3], .012);
  });
  F.fine(() => { for (const [w, u, y] of [[hamilton, -5.1 - 1.8, 29.0], [hamilton, -15.9, 29.0], [hamilton, -27.6, 29.0], [f, 5.0, 28.5], [f, 10.3, 28.5]]) { F.block(w, u - .07, y, u + .07, y + .34, .04, .24, leaf); F.s.rod(w(u, y + .02, .14), w(u, y - .015, .14), .05, bulb, 7); } });
}
export function base(s) {
  // lamps on the walls that shine down over the rough stone
  const lamps = [[hamilton, -6.9], [hamilton, -15.9], [hamilton, -27.6], [f, 5.0], [f, 10.3]], c = '#ffc98a'; wash(s, [[sheetOn(hamilton, -36.4, 24, -.1, 28.9, .15), 44, 12, lamps.slice(0, 3).map(([w, u]) => ({ at: w(u, 28.7, .8), c, power: .26 }))], [sheetOn(f, .1, 26.9, W - .1, 28.9, .15), 22, 8, lamps.slice(3).map(([w, u]) => ({ at: w(u, 28.6, .8), c, power: .22 }))]], { veil: .4 });
  for (const [w, u, z, d, power, reach] of [[hamilton, -6.9, 28.6, .6, .5, 9], [hamilton, -15.9, 28.6, .6, .5, 9], [hamilton, -27.6, 28.6, .6, .5, 9], [f, 7.7, 25.4, .3, .5, 7], [f, 2, 25.5, .4, .3, 5]]) { const p = w(u, z, d); s.lamp(...p, z - s.height(p.slice(0, 2)), { reach, power, glow: false }); }
}
export const parts = [make([...pt(8, 2), 25], 10, (F, s) => { showroom(F, s); entrance(F, s); balcony(F, s); }), make([...pt(0, 26), 25], 8, hallDoor)];
