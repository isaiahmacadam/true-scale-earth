// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The Labour Temple at 411 Dunsmuir Street above its ground floor: three storeys of tan brick with rounded corners, round windows at the top,
// the grey metal cornice and the parapet; the newer glass part behind; the roofs.
// Source: measured in three openly licensed photos of 2020 and the laser scan of 2016, see docs/OLD-BUILDINGS.md.
// Estimated: the back wall of the glass part and the machines on the roofs, whose places and heights are measured.
// 3D made with: Claude Opus 5.6
import { NO, make, reveal } from './hotels-parts.js';
import { A, alley, arched, black, brick, corner, D, dark, dunsmuir, END, FLOORS, frame, grey, homer, iron, ledge, level, metal, outline, pale, pane, plinth, pt, R, rear, round, seam, sill, STEPS, stone, tar, TOP, W, wall, white, window, inward } from './labour-parts.js';

const FOOT = 35.25, HEAD = 46.08, SIDES = [[dunsmuir, STEPS.dunsmuir, Array.from({ length: 9 }, (_, i) => 2.86 + i * 3.86), 1.18, 1], [homer, STEPS.homer, Array.from({ length: 6 }, (_, i) => 2.53 + i * 3.56), 1.15, 2], [alley, STEPS.alley, Array.from({ length: 6 }, (_, i) => -20.33 + i * 3.56), 1.15, 3]];
export const LOW = [[-17.88, -16.5], [-14.11, -12.73], [-10.42, -9.05], [-6.65, -5.28]];      // the windows of the ground floor towards the lane

function side(F, [f, steps, bays, w, id]) {
  const back = f === alley; steps.forEach(([a, b, d], i) => {
    const mine = bays.filter((m) => m > a && m < b), foot = back && i === 0 ? 27.9 : FOOT, holes = mine.flatMap((m) => [...FLOORS.map((z) => [level(m, w, z), 0]), [arched(m, w), 0]]), low = foot < 30 ? LOW : [];
    for (const [x0, x1] of low) holes.push([level((x0 + x1) / 2, (x1 - x0) / 2, [30.62, 33.57]), 0]); wall(F, f, a, b, foot, HEAD, holes, brick, d);
    for (const m of mine) { const k = Math.round(m * 9) + 400; window(F, f, m, w, FLOORS[0], d, back && m < -4.6, id, k, 1); window(F, f, m, w, FLOORS[1], d, true, id, k, 2); round(F, f, m, w, d, id, k, 3); }
    for (const [x0, x1] of low) { const o = [x0, 30.62, x1, 33.57]; F.rect(f, ...o, d - .2, pane(.4, x0 * 9, 1)); reveal(F, f, o, d - .2, brick, sill, d); F.block(f, x0 - .16, 33.57, x1 + .16, 33.9, d, d + .02, stone, NO); if (!F.far) { for (const q of [[x0, 30.62, x0 + .07, 33.57], [x1 - .07, 30.62, x1, 33.57], [x0 + .07, 33.5, x1 - .07, 33.57], [x0 + .07, 32.72, x1 - .07, 32.82], [x0 + .07, 30.62, x1 - .07, 30.7]]) F.bar(f, ...q, d - .2, d - .1, frame); F.block(f, x0 - .1, 30.44, x1 + .1, 30.62, d, d + .1, sill, NO); } }
    if (low.length) F.rect(f, a, 27.9, b, 30.3, d + .025, plinth).quad(f(a, 30.3, d + .025), f(b, 30.3, d + .025), f(b, 30.3, d), f(a, 30.3, d), plinth);
    // the pale band between the round windows, and the small steps of the wall
    let u = a; for (const m of [...mine, null]) { const e = m === null ? b : m - w; if (e > u + .02) F.block(f, u, 44.32, e, 44.58, d, d + .018, stone, NO); u = m + w; }
    const n = steps[i + 1]; if (n) { const [p, q] = d < n[2] ? [d, n[2]] : [n[2], d], z = back ? 27.9 : FOOT, v = [f(b, z, p), f(b, z, q), f(b, HEAD, q), f(b, HEAD, p)]; F.quad(...(d < n[2] ? v : v.reverse()), brick); }
  });
}
function crown(F) {
  const p = outline(F), q = outline(F, { steps: false }); for (const k of [0, 1]) corner(F, k, FOOT, HEAD, 0, brick).far || corner(F, k, 44.32, 44.58, .018, stone);
  F.cornice(p, F.far ? [[0, 42.45], [.15, 42.48], [.15, 42.72], [0, 42.76]] : [[0, 42.44], [.1, 42.46], [.15, 42.52], [.15, 42.7], [.0, 42.765]], ledge, { closed: false });
  F.cornice(p, F.far ? [[0, 46.04], [.12, 46.04], [.12, 46.88], [.32, 46.95], [.32, 47.22], [0, 47.42]] : [[0, 46.02], [.15, 46.02], [.15, 46.1], [.12, 46.12], [.12, 46.84], [.17, 46.87], [.19, 46.93], [.29, 46.95], [.32, 47.0], [.32, 47.19], [.29, 47.24], [0, 47.42]], grey, { closed: false });
  F.cornice(q, [[-.02, 47.36], [-.02, 47.92]], brick, { closed: false }).cornice(q, [[-.02, 47.9], [.12, 47.9], [.12, 48.18], [-.36, 48.2], [-.36, 47.2]], ledge, { closed: false });
  // the piers of the parapet, with their own caps
  for (const [f, l] of [[dunsmuir, [[R, 1.47], [4.25, 5.18], [12.09, 12.95], [15.9, 16.8], [20.25, 21.15], [23.62, 24.53], [31.41, 32.33], [35.06, W - R]]], [homer, [[R, 1.55], [4.1, 5.0], [11.0, 11.9], [17.95, 18.85], [21.96, D]]], [alley, [[-D, -21.96], [-18.85, -17.95], [-11.9, -11.0], [-5.0, -4.1], [-1.55, -R]]]]) for (const [a, b] of l) { F.block(f, a, 47.34, b, 47.94, -.02, .06, brick, { back: false, top: false, under: false }); if (!F.far) F.block(f, a - .06, 47.88, b + .06, 48.29, -.4, .2, ledge, { back: true }); }
  F.fine(() => { for (const [f, l] of [[dunsmuir, STEPS.dunsmuir], [homer, STEPS.homer], [alley, STEPS.alley]]) for (const [a, b, d] of l) { const n = Math.round((b - a) / .3); for (let i = 0; i <= n; i++) { const u = a + .02 + (b - a - .04) * i / n; F.block(f, u - .012, 46.12, u + .012, 46.84, d + .12, d + .135, seam, { back: false, top: false, under: false }); } } });
}
// the glass part of about 2000 behind the brick house: green panes between thin white uprights, pale bands at the floors
const GREEN = ['#2c5a4d', '#346455', '#254f45', '#3d6d5e'].map((c) => ({ c, r: .1, m: .35 })), GLOW = { c: '#4d5f4c', r: .1, glow: .36 }, band = { c: '#8fa1a8', r: .4, m: .15 }, LEVELS = [28.2, 32.6, 34.25, 37.9, 38.75, 41.6, 42.6, 45.5, 46.5, 48.75], TOP2 = 49.3;
function glazed(F, s, f, a, b, foot) {
  const n = Math.max(2, Math.round((b - a) / 1.5)), w = (b - a) / n; F.rect(f, a, foot, b, 29.5, .02, plinth);
  LEVELS.forEach((z, k) => { if (!k) return; const z0 = k === 1 ? 29.5 : LEVELS[k - 1]; if (k % 2 === 0) return F.rect(f, a, z0, b, z, 0, band); for (let i = 0; i < n; i++) { const t = Math.sin(i * 7.3 + k * 3.1 + a) * .5 + .5; F.rect(f, a + i * w, z0, a + i * w + w, z, 0, t < .22 ? GLOW : GREEN[Math.floor(t * 3.99)]); } if (!F.far) F.bar(f, a, (z0 + z) / 2 + .5, b, (z0 + z) / 2 + .55, 0, .04, white); });
  F.rect(f, a, 48.75, b, TOP2, 0, band); for (let i = F.far ? n : 0; i <= n; i++) F.bar(f, Math.max(a, a + i * w - .035), 29.5, Math.min(b, a + i * w + .035), TOP2, 0, .11, white); if (!F.far) for (const z of LEVELS.slice(1)) F.bar(f, a, z - .03, b, z + .03, 0, .07, white);
}
function annex(F, s) {
  const r = rear(END), g = inward(D); F.block(homer, D, 27.6, D + .42, TOP2, 0, .06, dark, { back: false, under: false }).block(alley, -D - .42, 27.6, -D, TOP2, 0, .06, dark, { back: false, under: false });
  F.quad(alley(-D, 27.6, 0), alley(-D, 27.6, -.12), alley(-D, 48.2, -.12), alley(-D, 48.2, 0), dark);      // the brick side stands back a little there
  glazed(F, s, homer, D + .42, END, 27.2); glazed(F, s, alley, -END, -D - .42, 27.2); glazed(F, s, r, -W, 0, 27.4); F.rect(g, 0, 47.1, W, TOP2, 0, band);
  const p = [[0, D], [W, D], [W, END], [0, END]].map((q) => pt(...q)); F.flat(p.map((q) => [...q, 48.8]), tar).parapet(p, 48.78, TOP2, metal, pale, { t: .25 });
  if (F.far) return; F.fine(() => { for (const x of [5, 13.5, 21, 29.5]) { const z = 48.8; F.block(g, x, z, x + 1.6, z + .55, -4.6, -3.1, metal, { back: true }); } const y = s.height(pt(17, END + .4)); F.block(r, -20.2, y - .1, -17.6, y + 2.3, .02, .07, dark, NO).block(r, -8, y - .1, -4.4, y + 2.6, .02, .06, metal, NO).block(r, -31, y - .1, -30, y + 2.1, .02, .07, dark, NO); });
}
function roof(F) {
  const q = (l) => l.map((p) => pt(...p)); F.flat(q([[.3, .3], [W - .3, .3], [W - .3, D], [.3, D]]).map((p) => [...p, 47.28]), tar);
  // measured: a long house for the lifts, two lower ones beside it, and single machines
  for (const [x0, n0, x1, n1, z, st] of [[16.2, 8.0, 26.4, 13.9, 49.7, pale], [23.4, 13.9, 27.6, 16.9, 49.55, pale], [8.3, 8.1, 14.2, 11.0, 48.7, metal], [10.6, 11.2, 14.4, 14.8, 48.3, metal], [13.0, 3.3, 14.6, 6.8, 48.6, metal], [29.2, 3.2, 30.8, 4.7, 48.5, metal], [6.0, 3.2, 7.9, 4.4, 48.5, metal], [15.4, 5.6, 18.5, 6.8, 48.65, metal]]) { F.prism(q([[x0, n0], [x1, n0], [x1, n1], [x0, n1]]), 47.26, z, st, st === pale ? tar : metal); if (!F.far && st === metal) F.fine(() => { for (let x = x0 + .3; x < x1 - .2; x += .4) F.rect(inward(n0), x, 47.6, x + .22, z - .25, .01, black); }); }
  F.fine(() => { for (const [x, n, h, r] of [[3, 9, .7, .1], [5, 15, .5, .14], [19, 19, .8, .1], [31, 12, .6, .16], [33, 18.5, .9, .08], [28, 9.5, .7, .1]]) { const p = pt(x, n); F.s.rod([...p, 47.2], [...p, 47.28 + h], r, metal, 8); } });
}
export function base(s) { s.solid([[0, 0], [W, 0], [W, END], [0, END]].map((p) => pt(...p)), 48.2); }
export const parts = [
  make([...pt(18.3, 0), 41], 19, (F) => { side(F, SIDES[0]); }), make([...pt(W, 11.4), 41], 12, (F) => { side(F, SIDES[1]); }), make([...pt(0, 11.4), 38], 12, (F) => { side(F, SIDES[2]); }),
  make([...pt(18.3, 8), 47], 22, (F) => { crown(F); roof(F); }), make([...pt(18.3, 27), 39], 20, annex),
];
