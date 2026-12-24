// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The federal building of 1939 at Granville and West Cordova Street (architects McCarter & Nairne and T. W. Fuller), the north-east corner of
// Sinclair Centre: smooth pale granite, tall fluted strips between wide windows, carved panels under a cornice with a copper edge.
// One of the buildings in sinclair-centre.js.
// Measured in the 2016 federal laser scan: outline, cornice, parapet, the L of its pitched roof. Worked out from openly licensed photos of 2007
// and 2015 set against the scan (see docs/OLD-BUILDINGS.md): every window, the arches, discs and carved panels on both street fronts.
// The steel gallery of 2007 along Granville Street is left out, it is gone on the photos of 2015.
// Estimated: the court side, the lower openings on Granville Street, what the carvings show, everything behind the windows, the word on the sign, which flag flies.
// 3D made with: Claude Opus 5.6
import { FINISH } from '../../../src/world/site.js';
import { Front, rnd } from '../../../src/world/front.js';
import { fill, mould, ogive, plan, wall } from '../../../src/world/gothic.js';
import { brackets, cartouche, console as bracket, sash } from '../../../src/world/classical.js';
import { awning } from '../../../src/world/groundfloor.js';
import { letters, textWidth } from '../../../src/world/oldfront.js';

const { pt, wall: side } = plan(519, 152), U0 = 2.9, U1 = 39.4, V0 = -39.1, V1 = -2.4, UI = 21, VI = -18.5, FOOT = 12.5;
const stone = { c: '#aba69d', r: .9, finish: FINISH.ashlar }, trim = { c: '#aea9a0', r: .88 }, carved = { c: '#a39e95', r: .93 }, hollow = { c: '#827e76', r: 1 }, plain = { c: '#a09b92', r: .95, finish: FINISH.ashlar }, tar = { c: '#6f6d68', r: 1 }, copper = { c: '#7fb5a2', r: .66 }, metal = { c: '#8fa39b', r: .6, m: .2, finish: FINISH.ribs };
const frame = { c: '#24423a', r: .5, m: .1 }, cloth = { c: '#2a5046', r: .85, glow: .02 }, green = { c: '#1f5a43', r: .55, glow: .16 }, white = { c: '#f0eee4', r: .6, glow: .5 }, iron = { c: '#22352f', r: .5, m: .3 }, bulb = { c: '#ffe9c2', r: .3, glow: .8 };
const panes = ['#33453f', '#3b4d50', '#2a373a', '#48605a'].map((c) => ({ c, r: .11, m: .12 })), lamp = { c: '#7d7455', r: .1, glow: .24 }, shop = { c: '#5f5c4c', r: .1, glow: .2 };
const pane = (F, ...k) => F.far ? panes[Math.floor(rnd(...k) * 3)] : rnd(...k, 5) < .3 ? lamp : panes[Math.floor(rnd(...k) * panes.length)];

const LEDGE = 28.1, STRING = 43.4, FRIEZE = 46.4, CORNICE = 47.7, TOP = 49.75, ROOF = 48.85, BACK = -.12, WIDE = 2.12, PIER = 1.3;
const ROWS = [[28.45, 31.8], [33.15, 35.25], [36.5, 38.7], [40.1, 42.4]], LAST = [43.65, 46.1], ALL = [...ROWS, LAST];
// Granville Street towards the harbour, Cordova Street away from Granville. mid: where the strips begin and end
const G = { f: side([U0, V0], [U1, V0]), wide: [0, 1, 2, 3, 4, 5].map((i) => 5.1 + i * 4), single: [30.8, 33.4], mid: [3.1, 27.1], id: 700 }, C = { f: side([U1, V0], [U1, V1]), wide: [0, 1, 2, 3, 4].map((i) => 10.1 + i * 4), single: [2.4, 4.9, 31.1, 33.5], mid: [8.1, 28.1], id: 800 };

const glass = (F, f, m, w, rows, d, id, cols) => { if (!F.far) rows.forEach(([lo, hi], k) => { F.rect(f, m - w / 2, lo, m + w / 2, hi, d, pane(F, id, k, Math.round(m))); sash(F, f, m - w / 2, m + w / 2, lo, hi, d, frame, cols); if (k === 0 && hi - lo > 3) F.rect(f, m - w / 2, lo + 1, m + w / 2, lo + 1.09, d + .07, frame).rect(f, m - w / 2, hi - 1.02, m + w / 2, hi - .93, d + .07, frame); }); };
function disc(F, f, m, z, r, d) { if (F.far) return; const n = 16, p = (i, R, e) => { const t = i / n * Math.PI * 2; return f(m + Math.cos(t) * R, z + Math.sin(t) * R, d + e); }; F.fine(() => { for (let i = 0; i < n; i++) F.quad(p(i, r * .74, .05), p(i, r, .05), p(i + 1, r, .05), p(i + 1, r * .74, .05), trim).quad(p(i, r, .05), p(i, r, 0), p(i + 1, r, 0), p(i + 1, r, .05), trim).quad(p(i, r * .74, 0), p(i, r * .74, .05), p(i + 1, r * .74, .05), p(i + 1, r * .74, 0), trim); }); }

function street(F, s, o) {
  const { f, wide, single, mid: [a, b], id } = o, w1 = 1.1; for (const [x0, x1] of [[0, a], [b, f.l]]) { const m = single.filter((x) => x > x0 && x < x1); F.grid(f, x0, x1, LEDGE - .5, FRIEZE, m, ALL, { wall: stone, panes, lit: 0, w: w1, deep: .38, id }); for (const x of m) { glass(F, f, x, w1, ALL, -.37, id, 1); F.fine(() => { for (const [lo] of ALL) F.block(f, x - .62, lo - .12, x + .62, lo, 0, .08, trim, { back: false }); }); } }
  // the middle: windows lie back between fluted strips, discs between the storeys
  wide.forEach((m, i) => {
    const x0 = m - 2 + PIER / 2, x1 = m + 2 - PIER / 2; F.grid(f, x0, x1, LEDGE - .5, FRIEZE, [m], ALL, { wall: stone, panes, lit: 0, w: WIDE, d: BACK, deep: .28, id: id + i }); glass(F, f, m, WIDE, ALL, BACK - .27, id + i, 3); if (F.far) return;
    F.fine(() => { for (const [lo] of ALL) F.block(f, m - WIDE / 2 - .08, lo - .12, m + WIDE / 2 + .08, lo, BACK, BACK + .1, trim, { back: false }); }); for (const z of [39.42, 35.88]) disc(F, f, m, z, .42, BACK); disc(F, f, m, 32.45, .24, BACK);
  });
  for (let i = 0; i <= wide.length; i++) {
    const x0 = i ? wide[i - 1] + 2 - PIER / 2 : a, x1 = i < wide.length ? wide[i] - 2 + PIER / 2 : b; F.rect(f, x0, LEDGE - .5, x1, FRIEZE, 0, stone); if (i) F.quad(f(x0, LEDGE, BACK), f(x0, LEDGE, 0), f(x0, FRIEZE, 0), f(x0, FRIEZE, BACK), trim); if (i < wide.length) F.quad(f(x1, LEDGE, 0), f(x1, LEDGE, BACK), f(x1, FRIEZE, BACK), f(x1, FRIEZE, 0), trim);
    if (F.far) continue; const m = (x0 + x1) / 2, n = x1 - x0 > .9 ? 5 : 3, e = (x1 - x0 - .1) / n; for (let k = 0; k < n; k++) { const u = x0 + .05 + k * e; F.block(f, u + .035, LEDGE + .35, u + e - .035, 42.55, 0, .045, trim, { back: false, under: false }); } F.block(f, x0, LEDGE, x1, LEDGE + .35, 0, .06, trim, { back: false, under: false }).block(f, x0, 42.55, x1, 42.98, 0, .05, trim, { back: false }); if (x1 - x0 > .9) cartouche(F, f, m, 43.6, 46.12, 1.1, 0, { trim, carved, hollow, out: .1 });
  }
  F.fine(() => F.rect(f, a - .03, LEDGE + .1, a + .02, 43, .012, hollow).rect(f, b - .02, LEDGE + .1, b + .03, 43, .012, hollow));
  brackets(F, f, .1, f.l - .1, 47.16, 47.38, .12, .3, trim, { every: .36, w: .2 });
  // the carved band on the parapet: hanging bows with a leaf between them
  F.fine(() => { const n = Math.round(f.l / 1.02), e = f.l / n; for (let i = 0; i < n; i++) { const m = (i + .5) * e, c = (t, r) => [m + Math.cos(t) * r * .42, 49.42 - Math.sin(t) * r * .46]; F.shape(f, [...[0, .25, .5, .75, 1].map((t) => c(t * Math.PI, 1)), ...[1, .5, 0].map((t) => c(t * Math.PI, .55))], .06, .12, carved).shape(f, [[m - e / 2 - .06, 48.95], [m - e / 2 + .06, 48.95], [m - e / 2 + .1, 49.3], [m - e / 2, 49.5], [m - e / 2 - .1, 49.3]], .06, .12, carved); } F.block(f, 0, 48.72, f.l, 48.8, .05, .1, trim, { back: false, ends: false }).block(f, 0, 49.55, f.l, 49.62, .05, .1, trim, { back: false, ends: false }); });
  // The street level: tall arches under a scroll on Granville Street, on Cordova Street, a storey lower, windows below them as well
  const down = o === C, arches = wide.map((m) => ogive(m, 1.05, down ? 22.85 : 19.45, 25.2, 1.05, F.far ? 4 : 7)), box = []; for (const m of single) box.push([m, down ? .56 : .6, down ? 22.85 : 23.2, 25.6]); if (down) for (const m of [...single, ...wide]) box.push([m, wide.includes(m) ? 1.05 : .56, 16.9, 19.3]);
  const door = down ? null : [30.8, .62, 19.2, 22.6]; if (door) box.push(door); const holes = [...arches.map((q) => [q, 0]), ...box.map(([m, w, lo, hi]) => [{ m, w, sill: lo, spring: hi, h: 0, n: 1, R: w, flat: true }, 0])]; wall(F, f, 0, f.l, FOOT, LEDGE - .5, holes, stone);
  arches.forEach((q, i) => {
    const e = -.55, { m, w } = q; mould(F, f, q, [[0, 0], [0, e]], trim); F.quad(f(m - w, q.sill, 0), f(m + w, q.sill, 0), f(m + w, q.sill, e), f(m - w, q.sill, e), trim); fill(F, f, q, e, F.far ? panes[0] : down ? i % 2 ? shop : lamp : shop); bracket(F, f, m, .46, 26.2, 27.35, 0, .42, trim); if (F.far) return;
    F.bar(f, m - w, 25.14, m + w, 25.26, e, e + .1, frame).bar(f, m - .38, 22.85, m - .3, 26.1, e, e + .08, frame).bar(f, m + .3, 22.85, m + .38, 26.1, e, e + .08, frame).bar(f, m - w, 22.8, m + w, 22.92, e, e + .1, frame).bar(f, m - w, 24, m + w, 24.07, e, e + .08, frame); if (!down) { F.block(f, m - w, 22.05, m + w, 22.8, e, e + .16, trim, { back: false, ends: false }); for (const x of [-w, w - .1]) F.bar(f, m + x, 19.45, m + x + .1, 22.05, e, e + .1, frame); if (i % 2) F.block(f, m - .05, 19.45, m + .05, 22.05, e, e + .1, frame, { back: false }); else F.block(f, m - w, 19.45, m + w, 20, e, e + .12, frame, { back: false }); }
  });
  for (const [m, w, lo, hi] of box) { const isDoor = door && m === door[0] && lo === door[2], e = isDoor ? -.9 : -.42, p = isDoor ? shop : pane(F, m * 10 | 0, lo | 0, id); for (const [x, y, z] of [[m - w, 0, e], [m + w, e, 0]]) F.quad(f(x, lo, y), f(x, lo, z), f(x, hi, z), f(x, hi, y), trim); F.quad(f(m - w, lo, 0), f(m + w, lo, 0), f(m + w, lo, e), f(m - w, lo, e), trim).quad(f(m - w, hi, e), f(m + w, hi, e), f(m + w, hi, 0), f(m - w, hi, 0), trim).rect(f, m - w, lo, m + w, hi, e, p); sash(F, f, m - w, m + w, lo, hi, e, frame, w > 1 ? 3 : 1); if (!F.far && down && lo > 20) awning(F, f, m - w - .08, m + w + .08, hi - .1, cloth, { out: .95, drop: .85, hem: .26 }); }
  if (door) { F.block(f, door[0] - .95, 22.75, door[0] + .95, 23.02, 0, 1, green, { back: false }); if (F.part !== 'fine') s.sparks([f(door[0], 22.7, .6)], { c: '#ffd9a0', size: .7, power: .6 }); }
  // round lamps on arms, a pair on either side
  if (!F.far) for (const x of down ? [6.6, 29.6] : [28.9]) { const z = down ? 19.9 : 23.6, l = []; F.block(f, x - .09, z - .5, x + .09, z + .5, 0, .1, iron, { back: false }); for (const e of [-.42, .42]) { F.fine(() => s.rod(f(x, z + .2, .08), f(x + e, z + .28, .42), .03, iron, 5)); l.push(f(x + e, z + .02, .42)); if (F.part !== 'fine') s.kit.ball(.17, bulb, l.at(-1)[0], l.at(-1)[2], -l.at(-1)[1], 8); } if (F.part !== 'fine') s.sparks(l, { c: '#ffdca8', size: .8, power: .7 }); }
}

function draw(F, s) {
  street(F, s, G); street(F, s, C); const out = [pt(U0, V1), pt(U0, V0), pt(U1, V0), pt(U1, V1)].slice(1), back = pt(U0, VI), line = [back, ...out, pt(UI, V1)], run = (p, st) => F.cornice(line, p, st, { closed: false });
  run(F.far ? [[0, 27.5], [.24, 27.95], [0, LEDGE]] : [[0, 27.55], [.06, 27.58], [.06, 27.76], [.22, 27.86], [.22, 28], [0, LEDGE]], trim); run(F.far ? [[BACK, 42.95], [.14, 43.3], [BACK, STRING + .02]] : [[BACK, 42.96], [.05, 42.97], [.05, 43.12], [.16, 43.2], [.16, 43.32], [BACK, STRING + .02]], trim);
  run(F.far ? [[BACK, FRIEZE - .01], [.05, FRIEZE], [.05, 47.1], [.55, 47.5]] : [[BACK, FRIEZE - .12], [.05, FRIEZE - .1], [.12, FRIEZE - .02], [.12, FRIEZE + .06], [.02, FRIEZE + .1], [.02, 47], [.12, 47.06], [.12, 47.4], [.34, 47.42], [.38, 47.52], [.5, 47.56]], trim); run([[F.far ? .55 : .5, F.far ? 47.5 : 47.56], [.55, 47.58], [.55, CORNICE], [.05, CORNICE + .08]], copper); run([[.05, CORNICE + .07], [.05, TOP], [-.45, TOP], [-.45, ROOF]], stone);
  // the side towards the old post office, the court side, the roof with its long hipped L
  { const f = side([U0, VI], [U0, V0]), m = [2.5, 6.5, 10.5, 16.8]; F.grid(f, 0, f.l, FOOT, FRIEZE, m, [[23.2, 25.6], ...ALL], { wall: stone, panes, lit: .2, w: 1.7, deep: .3, id: 71, rail: F.far ? null : frame });
    const x = f.l - 1.3, z0 = 28.7, z1 = 35, w = .52, cap = (z, e) => Array.from({ length: 9 }, (_, i) => { const t = i / 8 * Math.PI; return [x + Math.cos(t) * w * e, z + Math.sin(t) * w * e]; }); F.shape(f, [...cap(z1, 1), ...cap(z0, -1)], .12, .34, green); if (!F.far) { [...'ARCADE'].forEach((c, i) => letters(F, f, c, x - textWidth(c, .62) / 2, z1 - .55 - i * 1.08, .62, .36, white, 1.3)); F.fine(() => { for (const z of [z0 + .3, z1 - .3]) F.block(f, x - .1, z, x + .1, z + .12, 0, .12, iron, { back: false }); }); } }
  for (const [a, b, m] of [[[UI, V1], [UI, VI], [3, 7, 11, 14.6]], [[UI, VI], [U0, VI], [2.5, 6.5, 10.5, 14.5]]]) { const f = side(a, b); F.grid(f, 0, f.l, FOOT, ROOF + .3, m, ALL, { wall: plain, panes, lit: .2, w: 1.7, deep: .25, id: 72 + m.length, rail: F.far ? null : frame }).block(f, 0, ROOF + .3, f.l, ROOF + .42, -.4, .08, trim, { back: true }); }
  { const f = side([U1, V1], [UI, V1]); F.rect(f, 0, FOOT, f.l, TOP, 0, plain).block(f, 0, TOP, f.l, TOP + .02, -.45, 0, trim, { back: true }).rect(side([UI, V1 - .45], [U1, V1 - .45]), 0, ROOF, f.l, TOP, 0, plain); }
  F.flat([[U0, V0], [U1, V0], [U1, V1], [UI, V1], [UI, VI], [U0, VI]].map((p) => [...pt(...p), ROOF]), tar);
  { const e = 49.8, r = 54.3, P = (u, v, z) => [...pt(u, v), z], a = 5, b = V1 - .6, foot = [[a, -30.5], [33, -30.5], [33, b], [22, b], [22, -20.5], [a, -20.5]]; foot.forEach((p, i) => F.rect(side(p, foot[(i + 1) % 6]), 0, ROOF, side(p, foot[(i + 1) % 6]).l, e, 0, plain));
    const q = (l, st = metal) => F.quad(...l.map((p) => P(...p)), st); q([[a, -30.5, e], [33, -30.5, e], [27.5, -25.5, r], [a, -25.5, r]]); q([[33, -30.5, e], [33, b, e], [27.5, b, r], [27.5, -25.5, r]]); q([[22, b, e], [22, -20.5, e], [27.5, -25.5, r], [27.5, b, r]]); q([[22, -20.5, e], [a, -20.5, e], [a, -25.5, r], [27.5, -25.5, r]]); F.tri(P(a, -20.5, e), P(a, -30.5, e), P(a, -25.5, r), plain).tri(P(33, b, e), P(22, b, e), P(27.5, b, r), plain); }
}

export function base(s) { s.solid([[U0, V0], [U1, V0], [U1, V1], [UI, V1], [UI, VI], [U0, VI]].map((q) => pt(...q)), ROOF); const p = pt(U1 - 1, V0 + 1); s.rod([...p, ROOF], [...p, 57.5], .06, trim, 6); s.flag('canada', ...p, 57.4, 2.7); s.lamp(...G.f(30.8, 0, 1.3).slice(0, 2), 22.6, 4, { reach: 7, power: .5, glow: false }); }
export const part = {
  at: [...pt(21, -21), 34], r: 27,
  far(s) { const F = new Front(s, 'main'); F.far = true; draw(F, s); F.done(); },
  near(s) { const F = new Front(s, 'main'); draw(F, s); F.done(); },
  fine(s) { const F = new Front(s, 'fine'); draw(F, s); F.done(); },
};
