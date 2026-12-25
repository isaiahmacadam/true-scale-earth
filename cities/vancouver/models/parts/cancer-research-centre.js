// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The BC Cancer Research Centre at 675 West 10th Avenue (2005): a laboratory block with 34 round windows on each long side, after the dishes that cells
// are grown in, and an office block with thin strips of coloured glass, joined by a glass gap with a spiral stair on Heather Street.
// Measured in the provincial laser scan of 2018: both blocks, the roof houses, the fans that carry the air away, the round stair; outline from Overture Maps.
// Read, not seen: number and idea of the round windows, their half covered by level sunshades, six laboratory floors with a service floor over each,
// two office floors for each of them, the coloured strips, the stair of fifteen storeys (links in docs/HOSPITALS-AND-MALLS.md).
// Estimated, because no open photo was found: size of the round windows, all colours, the ground floor.
// 3D made with: Claude Opus 5.6
import { FINISH } from '../../../../src/world/site.js';
import { rnd } from '../../../../src/world/front.js';
import { mass, turned, standing } from './massing.js';

const shell = { c: '#c3c5c2', r: .6, m: .15, finish: FINISH.panels }, ring = { c: '#8d9498', r: .4, m: .5 }, fins = { c: '#a4abae', r: .4, m: .5 }, concrete = { c: '#97958f', r: .93 }, deck = { c: '#8b8a87', r: 1 }, cap = { c: '#a9aba8', r: .7 }, line = { c: '#c3c9ca', r: .4, m: .5 }, plant = { c: '#8a9093', r: .6, m: .2, finish: FINISH.slats }, step = { c: '#d8d9d4', r: .6 };
const dish = [{ c: '#a09570', r: .08, glow: .25 }, ...['#33505c', '#3e5e6a', '#2b444f'].map((c) => ({ c, r: .05, m: .25 }))], glass = [{ c: '#8d8a6c', r: .08, glow: .2 }, ...['#4b6a74', '#587883', '#3f5b65'].map((c) => ({ c, r: .05, m: .25 }))], strips = ['#d9a62e', '#5e9a4c', '#c8642c', '#3f7fa8', '#a83f3a', '#c9c24a'].map((c) => ({ c, r: .15, glow: .04 }));
const { pt, rect } = turned(117, -2446.6, -1.25), TOP = 78, STEP = 7.35, COLS = 6;
export const at = { x: 117, y: -2447, radius: 38 };
export function build(s) { standing(s, [117, -2447, 60], 38, draw); }

function draw(F, s) {
  const more = { roof: deck, top: cap, rim: .5 }, plain = (st) => (f, u0, u1, z0, z1) => F.rect(f, u0, z0, u1, z1, 0, st);
  // a round window in its piece of wall, set back, with a metal ring and sunshades over its upper half
  const round = (f, x0, z0, x1, z1, m, z, r, k) => {
    if (F.far) return F.hole(f, x0, z0, x1, z1, [m - r * .88, z - r * .88, m + r * .88, z + r * .88], 0, { wall: shell, pane: glass[k] });
    const N = 24, e = -.35, on = (i, R, d) => f(m + Math.cos(i / N * Math.PI * 2) * R, z + Math.sin(i / N * Math.PI * 2) * R, d), edge = (i) => { const c = Math.cos(i / N * Math.PI * 2), t = Math.sin(i / N * Math.PI * 2), q = Math.min(c > 1e-6 ? (x1 - m) / c : c < -1e-6 ? (x0 - m) / c : 1e9, t > 1e-6 ? (z1 - z) / t : t < -1e-6 ? (z0 - z) / t : 1e9); return [m + c * q, z + t * q]; };
    for (let i = 0; i < N; i++) { const a = edge(i), b = edge(i + 1), p = f(...a, 0), q = f(...b, 0); F.quad(on(i, r, 0), p, q, on(i + 1, r, 0), shell); if (Math.abs(a[0] - b[0]) > .01 && Math.abs(a[1] - b[1]) > .01) F.tri(p, f(Math.abs(a[0] - m) > Math.abs(b[0] - m) ? a[0] : b[0], Math.abs(a[1] - z) > Math.abs(b[1] - z) ? a[1] : b[1], 0), q, shell); F.quad(on(i, r, e), on(i, r, 0), on(i + 1, r, 0), on(i + 1, r, e), ring).tri(f(m, z, e), on(i, r, e), on(i + 1, r, e), dish[k]); F.fine(() => F.quad(on(i, r, .1), on(i, r + .16, .1), on(i + 1, r + .16, .1), on(i + 1, r, .1), ring).quad(on(i, r + .16, .1), on(i, r + .16, 0), on(i + 1, r + .16, 0), on(i + 1, r + .16, .1), ring)); }
    F.fine(() => { for (let y = .08; y < r - .15; y += .3) { const w = Math.sqrt(r * r - y * y); F.block(f, m - w, z + y, m + w, z + y + .05, -.05, .3, fins, { ends: false }); } F.bar(f, m - .04, z - r + .02, m + .04, z, e, e + .08, ring); });
  };
  const lab = (f, u0, u1, z0, z1, b, e, land) => {
    if (u1 - u0 < 30 || !land) return F.rect(f, u0, z0, u1, z1, 0, shell); const base = TOP - 6 * STEP + 1.2, w = (u1 - u0) / COLS; F.rect(f, u0, z0, u1, z0 + 1, 0, concrete).glazing(f, u0, u1, z0 + 1, base, { bay: 2.3, floor: 9, list: glass, lit: .4, id: 3, d: -.15, line, w: .07 }); F.rect(f, u0, z1 - 1.7 + .0, u1, z1, 0, shell);
    const top = z1 - 1.7, h = (top - base) / 6; for (let k = 0; k < 6; k++) for (let i = 0; i < COLS; i++) { const x = u0 + i * w, z = base + k * h; if (k === 0 && i > COLS - 3) { F.rect(f, x, z, x + w, z + h, 0, shell); continue; } round(f, x, z, x + w, z + h, x + w / 2, z + h / 2 - .2, 2.05, Math.floor(rnd(k, i, e) * 4)); }
  };
  // offices: a wall of narrow panes, some of them in colour
  const office = (f, u0, u1, z0, z1, b, e, land) => {
    const L = u1 - u0, z = land ? z0 + 4.8 : z0, n = Math.max(1, Math.round((b.z - z) / 3.68)), h = (b.z - z) / n; if (L < 2) return F.rect(f, u0, z0, u1, z1, 0, shell); if (land) F.rect(f, u0, z0, u1, z0 + .9, 0, concrete).glazing(f, u0, u1, z0 + .9, z, { bay: 2, floor: 9, list: glass, lit: .4, id: 5, d: -.15, line, w: .07 });
    for (let k = 0; k < n; k++) { const y = z + k * h; F.rect(f, u0, y, u1, y + .7, 0, shell); let u = u0, i = 0; while (u < u1 - .01) { const c = !F.far && rnd(k, i, e, 7) < .3, w = Math.min(u1 - u, F.far ? 5 : c ? .28 : .7 + rnd(k, i, e) * .9); F.rect(f, u, y + .7, u + w, y + h, 0, c ? strips[Math.floor(rnd(i, k, e, 9) * 6)] : glass[Math.floor(rnd(i, k, e, 2) * 4)]); u += w; i++; } }
    F.rect(f, u0, b.z, u1, z1, 0, shell); F.fine(() => { for (let k = 0; k <= n; k++) F.block(f, u0, z + k * h, u1, z + k * h + .1, 0, .12, line, { back: false }); });
  };
  const gap = (f, u0, u1, z0, z1) => F.glazing(f, u0, u1, z0, z1, { bay: 1.4, floor: 3.68, list: glass, lit: .35, id: 8, d: 0, line, w: .06 });
  mass(F, s, [
    { p: rect(-12.6, -15.9, 29.4, 16.6), z: TOP, face: lab, ...more }, { p: rect(-12.6, -12.9, 20.4, 13.4), z: 83.9, face: plain(plant), ...more }, { p: rect(20.4, -5.6, 28.8, 6.2), z: 81.8, face: plain(plant), ...more }, { p: rect(14.6, -3.4, 21, 5.4), z: 86.8, face: plain(shell), ...more, rim: .2 },
    { p: rect(-29.6, -4, -17, 16.4), z: 81.4, face: office, ...more }, { p: rect(-30, -15.6, -18.2, -4), z: 83, face: office, ...more }, { p: [pt(-17, 15.4), pt(-17, -4), pt(-18.2, -4), pt(-18.2, -15), pt(-12.6, -15), pt(-12.6, 15.4)], z: 77.8, face: gap, ...more }, { p: rect(-20.6, -3.8, -13.2, 5.6), z: 86.8, face: plain(shell), ...more, rim: .2 },
  ]);
  // rows of round stacks with fans at the east end
  for (const v of [-13.6, 10.8]) { F.prism(rect(18.4, v - 2.2, 29, v + 3.6), TOP - .05, 84.6, plant, deck); if (F.part === 'main') for (let i = 0; i < 4; i++) for (const k of [-.6, 2]) { const p = pt(19.8 + i * 2.5, v + k); s.rod([...p, 84.6], [...p, 89.4], .62, ring, 10); } }
  // the round stair on Heather Street behind glass
  const o = pt(-30.2, -1.4), R = 2.7, N = 14, g = s.terrain.level(...o), c = (i, r, z) => [o[0] + Math.cos(i / N * Math.PI * 2) * r, o[1] + Math.sin(i / N * Math.PI * 2) * r, z];
  for (let i = 0; i < N; i++) for (let z = g - .5, k = 0; z < 83.5; z += 3.68, k++) F.quad(c(i, R, z), c(i + 1, R, z), c(i + 1, R, Math.min(84, z + 3.68)), c(i, R, Math.min(84, z + 3.68)), glass[Math.floor(rnd(i, k, 77) * 4)]); F.flat(Array.from({ length: N }, (_, i) => c(i, R, 84)), cap);
  F.fine(() => { const M = Math.round((82 - g) / .5); for (let j = 0; j < M; j++) { const a = j * .5, z = g + 1 + j * .5; F.quad(c(a, R + .05, z), c(a + .5, R + .05, z + .5), c(a + .5, R + .05, z + .85), c(a, R + .05, z + .35), step); } }); if (F.part === 'main') s.solid(Array.from({ length: N }, (_, i) => c(i, R).slice(0, 2)), 84);
  // the way in from West 10th Avenue, in the glass gap between the two blocks
  const e = (u, z, d = 0) => [...pt(-18.2 + u, -15 - d), z], G = s.terrain.level(...pt(-15.4, -17.5)); F.block(e, .3, G - .6, 5.3, G + .02, 0, .3, concrete).block(e, .2, G + 3, 5.4, G + 3.3, 0, 3.2, line).glazing(e, .5, 5.1, G, G + 3, { bay: 1.15, floor: 9, list: glass, lit: .7, id: 6, d: .26, line, w: .08 });
  F.fine(() => { for (const u of [2.62, 2.92]) F.bar(e, u, G + .9, u + .05, G + 1.5, .28, .36, step); }); if (F.part === 'main') s.lamp(...e(2.8, 0, 2).slice(0, 2), G, 2.9, { reach: 8, power: .8 });
}
