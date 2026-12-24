// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The Central Library (1995): a free-standing wall of paired columns round a square library, a glass-roofed passage, and an
// office tower with a hollow curved front. Measured: an ellipse and two arcs were fitted to the OpenStreetMap outline (largest
// error 0.7 m), every height is from the 2016 federal laser scan. From photos: paired columns, tall windows with small square
// ones between them, brown-pink stone. Estimated: number of bays, shops in the passage and their signs, the doors, how wide the
// passage is at its south end, the glass walls at its ends, the back faces of the tower.
// 3D made with: Claude Opus 5.6
import * as THREE from 'three';
import { Kit } from '../../../src/world/kit.js';
import { FINISH } from '../../../src/world/site.js';
import { Front, frame, near, pick, inset, len } from '../../../src/world/front.js';
import { glassFront, room as lobby } from '../../../src/world/lobby.js';
import { letters, textWidth } from '../../../src/world/oldfront.js';

const stone = { c: '#b48c76', r: .9, finish: FINISH.panels }, dark = { c: '#a07b68', r: .92 }, trim = { c: '#bd9680', r: .85 }, cap = { c: '#8f6f60', r: .9 }, roof = { c: '#8f8a82', r: .95, finish: FINISH.slabs }, green = { c: '#5f6b38', r: 1, finish: FINISH.meadow };
const lit = { c: '#3a3224', r: .1, m: .45, glow: 1.5 }, panes = [lit, { c: '#26343c', r: .07, m: .5 }, { c: '#2f3f47', r: .1, m: .5 }, { c: '#1f2a31', r: .06, m: .45 }], sky = [{ c: '#56707c', r: .07, m: .6, glow: .4 }, { c: '#3f6480', r: .06, m: .6 }, { c: '#4a7490', r: .05, m: .6 }, { c: '#365a75', r: .07, m: .6 }];
const hall = [{ c: '#8d9088', r: .12, m: .1, glow: .3 }, { c: '#6f8286', r: .1, m: .15 }, { c: '#7d8f90', r: .1, m: .15 }, { c: '#647a80', r: .08, m: .15 }], steel = { c: '#5c6466', r: .4, m: .6 }, iron = { c: '#2c2f30', r: .5, m: .5 }, clear = { c: '#8fb0b4' }, floor = { c: '#b7a08e', r: .8, glow: .12, finish: FINISH.slabs }, lamp = { c: '#ffe2b4', glow: 1.6 };

const C = [387.71, -542.01], A = 47.13, B = 34.31, TURN = .78, O = [363.37, -516.85], R = 77.86, Q = [361.37, -517.74], RT = 75.38, T0 = 27.5, TIER = 9.3, TOP = 64.7, ROOF = 55.25;
const oval = (p, d = 0) => { const c = Math.cos(p), s = Math.sin(p), nx = c * B, ny = s * A, l = Math.hypot(nx, ny), u = A * c + nx / l * d, v = B * s + ny / l * d; return [C[0] + u * Math.cos(TURN) - v * Math.sin(TURN), C[1] + u * Math.sin(TURN) + v * Math.cos(TURN)]; };
// evenly spaced angles along the ring, which is open towards the passage
const EVEN = (n, a = -.71, b = 3.9) => { const m = 900, l = [0]; for (let i = 1; i <= m; i++) l.push(l[i - 1] + len(oval(a + (b - a) * (i - 1) / m), oval(a + (b - a) * i / m))); let k = 0; return Array.from({ length: n + 1 }, (_, i) => { const w = l[m] * i / n; while (k < m && l[k + 1] < w) k++; return a + (b - a) * Math.min(1, (k + (w - l[k]) / Math.max(1e-6, l[k + 1] - l[k])) / m); }); };
const on = (c, r, deg) => [c[0] + Math.cos(deg * Math.PI / 180) * r, c[1] + Math.sin(deg * Math.PI / 180) * r];

export const at = { x: 405, y: -545, radius: 80 };

export function build(s) {
  const F = new Front(s).glass(clear), posts = [], g = (p) => s.terrain.ground(...p);
  const ring = EVEN(28), outer = ring.map((p) => oval(p)), fine = [];
  colonnade(outer, 4, true); const ang = Array.from({ length: 20 }, (_, i) => -107.7 + i / 19 * 90.2), arc = ang.map((a) => on(O, R, a)); colonnade(arc, 3, false);

  // One curved wall: every bay has an opening on each level, and a pair of columns stands at every joint.
  function colonnade(p, tiers, open) {
    const n = p.length - 1, tangent = (i) => { const a = p[Math.max(0, i - 1)], b = p[Math.min(n, i + 1)], l = len(a, b), x = (b[0] - a[0]) / l * 1.45, y = (b[1] - a[1]) / l * 1.45; return frame([p[i][0] - x, p[i][1] - y], [p[i][0] + x, p[i][1] + y]); };
    for (let i = 0; i < n; i++) {
      const f = frame(p[i], p[i + 1]), l = f.l, low = Math.min(g(p[i]), g(p[i + 1])), x0 = 1.3, x1 = l - 1.3; F.rect(f, 0, low - 1, l, T0, .12, dark);
      if (T0 - low > 3.6) { F.hole(f, 0, low - 1, l, T0, [x0, low + .2, x1, T0 - .7], .5, { wall: dark, pane: pick(panes, .5, i, 3), d: .125 }); }
      for (let k = 0; k < tiers; k++) {
        const z = T0 + k * TIER, h = [x0, z + .35, x1, z + TIER - 2.05], sky_ = open && k === 3, pane = sky_ ? null : pick(panes, k ? .55 : .8, i, k, open ? 1 : 2);
        F.hole(f, 0, z, l, z + TIER, h, sky_ ? 1.5 : .85, { wall: stone, side: dark, pane }); if (sky_) F.hole(f, 0, z, l, z + TIER, h, 0, { wall: stone, d: -1.5 }); else fine.push([f, h, -.85]);
      }
    }
    for (let i = 0; i <= n; i++) {
      const f = tangent(i), L = f.l, z0 = g(p[i]) - 1; F.block(f, .1, z0, L - .1, T0, 0, .3, dark, { under: false });
      for (let k = 0; k < tiers; k++) { const z = T0 + k * TIER; F.block(f, .15, z, L - .15, z + TIER - 2.05, -.2, .22, dark, { top: false, under: false }); F.block(f, 0, z + .1, L, z + .75, 0, .86, trim); F.block(f, 0, z + TIER - 2.6, L, z + TIER - 2.05, 0, .86, trim); for (const u of [.74, L - .74]) { const q = f(u, z + .75, .3); posts.push({ x: q[0], y: q[1], z: q[2] }); } }
      F.block(f, L / 2 - 1, z0, L / 2 + 1, z0 + .01, 0, .01, dark);
    }
    for (let k = 0; k <= tiers; k++) { const z = T0 + k * TIER, last = k === tiers; F.cornice(p, last ? [[0, z - .55], [.35, z - .4], [.35, z], [-1.6, z]] : [[.1, z - .5], [.42, z - .3], [.42, z + .08], [0, z + .1]], last ? trim : cap, { closed: false }); }
    s.solid(p.map((q) => q), T0 + tiers * TIER, false);
  }

  // top gallery of the ring: an inner ring of posts, tied to the wall by arches
  const inner = ring.map((p) => oval(p, -5.2)), z3 = T0 + 3 * TIER;
  ring.forEach((p, i) => { const a = oval(p, -1.4), f = frame(a, inner[i]), h = [.35, z3, f.l - .8, 60.7]; for (const d of [0, .55]) F.arch(f, 0, z3, f.l, TOP, h, d ? 0 : -.55, { wall: stone, side: dark, d, n: 7 }); F.flat([f(0, TOP, 0), f(f.l, TOP, 0), f(f.l, TOP, .55), f(0, TOP, .55)], trim); });
  for (let i = 0; i < 28; i++) { const f = frame(inner[i], inner[i + 1]); for (const d of [0, -.7]) F.rect(f, 0, 62.6, f.l, TOP, d, stone); F.flat([[...inner[i], TOP], [...inner[i + 1], TOP], f(f.l, TOP, -.7), f(0, TOP, -.7)], trim).flat([[...inner[i], 62.6], [...inner[i + 1], 62.6], f(f.l, 62.6, -.7), f(0, 62.6, -.7)], dark, false); }
  for (const [i, e] of [[0, -1], [28, 1]]) { const a = outer[i], b = inner[i], f = e < 0 ? frame(b, a) : frame(a, b); F.rect(f, 0, g(a) - 1, f.l, z3, 0, stone); }
  const plate = [...outer.map((q) => [...q, ROOF])]; F.flat(plate, roof); s.roofs.push(ROOF, 1, outer.length, ...outer.flat(), 0);

  // the library itself: a square box that stands above the gallery floor, with a planted roof
  const box = [[378.3, -575.3], [421.1, -531.8], [399.2, -510.4], [356.5, -553.3]]; F.flat(box.map((q) => [...q, 63.5]), roof).flat(inset(box, 3).map((q) => [...q, 63.62]), green); F.cornice(box, [[0, 62.7], [.5, 62.8], [.5, 63.9], [-.4, 63.9], [-.4, 63.5]], trim);
  box.forEach((a, i) => { const f = frame(a, box[(i + 1) % 4]), n = Math.round(f.l / 4.2), w = f.l / n; for (let k = 0; k < n; k++) { const h = [k * w + .45, 55.6, k * w + w - .45, 62.2]; F.hole(f, k * w, ROOF, k * w + w, 62.8, h, .4, { wall: stone, pane: pick(panes, .5, i, k, 9) }); fine.push([f, h, -.4]); } });
  s.prism(box, 63, 63.4, stone, { solid: true });

  // --- the passage ---------------------------------------------------------------------------------------------------
  // library side: a tall glass wall with white floor edges; street side: shops and offices behind the curved wall; glass roof
  const lib = frame([381.6, -578.6], [425, -535.4]), deep = (a) => 75.6 - 8.1 * Math.max(0, Math.sin((a + 72) / 54.5 * Math.PI)), back = ang.map((a) => on(O, deep(a), a)), low = 25.6;
  { const n = 12, w = lib.l / n; for (let k = 0; k < n; k++) for (let j = 0; j < 7; j++) { if (j < 2 && (k === 5 || k === 6)) continue; const z = j ? 27.2 + (j - 1) * 4.65 : 22, z1 = 27.2 + j * 4.65; F.rect(lib, k * w, z, k * w + w, z1, -.3, pick(hall, .75, k, j, 21)); } for (let j = 0; j < 7; j++) for (const [a, b] of j ? [[0, lib.l]] : [[0, 5 * w], [7 * w, lib.l]]) F.block(lib, a, 26.7 + j * 4.65, b, 27.2 + j * 4.65, -.3, .12, trim, { ends: false });
    entrance(s, F, lib, 5 * w + .3, 7 * w - .3); for (let k = 0; k <= n; k++) if (k !== 6) F.block(lib, Math.max(0, k * w - .3), 22, Math.min(lib.l, k * w + .3), ROOF, -.3, .3, stone, { top: false, under: false }); }
  F.quad([379.3, -583.3, 22], [381.6, -578.6, 22], [381.6, -578.6, ROOF], [379.3, -583.3, ROOF], stone).quad([425, -535.4, 22], [429.2, -532.7, 22], [429.2, -532.7, ROOF], [425, -535.4, ROOF], stone); s.solid([[380, -583.5], [381.6, -578.6], [425, -535.4], [429.2, -532.7]], ROOF, false);
  for (let i = 0; i < 19; i++) {
    const f = frame(back[i + 1], back[i]); F.flat([[...arc[i], ROOF], [...arc[i + 1], ROOF], [...back[i + 1], ROOF], [...back[i], ROOF]], roof); s.solid([back[i], back[i + 1]], ROOF, false); s.roofs.push(ROOF, 1, 4, ...arc[i], ...arc[i + 1], ...back[i + 1], ...back[i], 0);
    const head = shop(s, F, f, i, R - deep(ang[i])); for (let j = 1; j < 7; j++) { const z = j === 1 ? head - .02 : 27.2 + (j - 1) * 4.65, z1 = Math.min(ROOF, 27.2 + j * 4.65); F.hole(f, 0, z, f.l, z1, [.3, j === 1 ? head + .05 : z + .9, f.l - .3, z1 - .55], .3, { wall: stone, pane: pick(hall, .6, i, j, 31) }); }
  }
  // roof of the passage: glass on slim steel ribs, sloping a little to the library
  for (let i = 5; i < 19; i++) { const t = (i - 5) / 14, u = (i - 4) / 14, a = back[i], b = back[i + 1], c = lib(t * lib.l, ROOF, .2), d = lib(u * lib.l, ROOF, .2); F.quad([...a, ROOF + .3], [...b, ROOF + .3], [d[0], d[1], ROOF - .1], [c[0], c[1], ROOF - .1], clear); s.rod([...a, ROOF - .1], [c[0], c[1], ROOF - .4], .16, steel, 5); for (const k of [.33, .66]) s.rod([a[0] + (c[0] - a[0]) * k, a[1] + (c[1] - a[1]) * k, ROOF + .05], [b[0] + (d[0] - b[0]) * k, b[1] + (d[1] - b[1]) * k, ROOF + .05], .06, steel, 4); if (i % 2) s.box((a[0] + c[0]) / 2, (a[1] + c[1]) / 2, 33.5, .9, .9, .25, lamp); }

  const south = on(O, deep(-76.5), -76.5);
  // Sound only. Follow the glass ends and the shops along the curve, below the passage roof.
  s.halls.push({ atrium: [[379.3, -583.3], [381.6, -578.6], [425, -535.4], [429.2, -532.7], ...back.slice(7).reverse(), south], z: ROOF });
  portal(s, F, frame([379.3, -583.3], south), 24.4); portal(s, F, frame(back[19], [429.2, -532.7]), null);

  // stepped planted terraces on the Robson Street side
  const step = (r0, r1, a, b, z, st = green, floor0 = 0) => {
    const m = Math.round((b - a) * Math.PI / 180 * r1 / 3.4), q = Array.from({ length: m + 1 }, (_, i) => on(O, r1, a + (b - a) * i / m)), p = Array.from({ length: m + 1 }, (_, i) => on(O, r0, a + (b - a) * i / m)); s.solid([...q, ...[...p].reverse()], z); F.flat([...q, ...[...p].reverse()].map((c) => [...c, z - .3]), st);
    for (const f of [frame(p[0], q[0]), frame(q[m], p[m])]) F.rect(f, 0, 20, f.l, z, 0, stone);
    for (let i = 0; i < m; i++) { const f = frame(q[i], q[i + 1]); let h = z; for (; h - 3.9 > Math.max(floor0, 23.5); h -= 3.9) { const w = [.5, h - 3.3, f.l - .5, h - 1.1]; F.hole(f, 0, h - 3.9, f.l, h, w, .35, { wall: stone, side: dark, pane: pick(panes, .4, i, h) }); fine.push([f, w, -.35, 2, 1]); } F.rect(f, 0, 20, f.l, h, 0, stone).flat([f(0, z, 0), f(f.l, z, 0), f(f.l, z, -.35), f(0, z, -.35)], trim); }
  };
  step(R, R + 4, -101, -67, 38.4, roof, 30); step(R + 3, R + 7.5, -99, -69, 42.6, green, 36); step(R + 7.5, R + 10.5, -97, -72, 37, green, 31); step(R + 10.5, R + 15, -94, -75, 31.6, green, 26.5); step(R + 15, R + 17, -92, -79, 27.2, roof);

  tower(s, F, fine); F.done();
  const shaft = new THREE.CylinderGeometry(.5, .56, TIER - 3.35, 10, 1, true).translate(0, (TIER - 3.35) / 2, 0), k = new Kit(); k.add(shaft, { c: '#b08975', r: .9 }); s.instances(k.build(), posts);
  near(s, [405, -540], 230, (d) => { const E = new Front(d); for (const [f, h, e, cols = 4, rows = 4] of fine) E.bars(f, h, cols, rows, e, .07, iron); ring.concat(ang).forEach((_, i) => { const p = i <= 28 ? outer : arc, j = i <= 28 ? i : i - 29, a = p[Math.max(0, j - 1)], b = p[Math.min(p.length - 1, j + 1)], l = len(a, b), x = (b[0] - a[0]) / l, y = (b[1] - a[1]) / l, f = frame([p[j][0] - x, p[j][1] - y], [p[j][0] + x, p[j][1] + y]); for (let t = 1; t <= (i <= 28 ? 4 : 3); t++) { const z = T0 + t * TIER - 1.75; F2(E, f, z); } }); E.done(); });
  function F2(E, f, z) { E.hole(f, .4, z - .1, 1.6, z + 1.1, [.55, z + .05, 1.45, z + .95], .08, { wall: stone, side: cap, pane: dark, d: .1 }); }
}

// ---- street level: shops along the passage, the library's own entrance, the glass ends of the passage ----
const ink = { c: '#23292b', r: .5 }, pale = { c: '#f1e8d6', r: .4, glow: .7 }, WORDS = ['CARDS', 'NEWS', 'KEYS', 'MAPS', 'TEA', 'PENS', 'COFFEE', 'SOUP', 'BOOKS', 'PIZZA', 'FLOWERS', 'JUICE', 'BREAD', 'GIFTS', 'NOODLES', 'PAPER', 'SALAD', 'SHOES', 'TOYS'];
const middle = (f, z = 0, d = .5) => f(f.l / 2, z, d).slice(0, 2);
function shop(s, F, f, i, thick) {
  const z = Math.max(...[.1, .5, .9].map((t) => s.height(f(f.l * t, 0, .8).slice(0, 2)))), land = (x, y) => s.height([x, y]), t = WORDS[i % WORDS.length], head = Math.max(28.05, z + 3.5); for (const [a, b] of [[0, .3], [f.l - .3, f.l]]) F.block(f, a, z - 1.2, b, 27.2, -.4, 0, trim, { back: true });
  F.block(f, 0, z + 2.7, f.l, head, -.4, .08, trim, { ends: false, back: true }).block(f, .5, z + 2.8, f.l - .5, z + 3.4, .08, .16, ink); letters(F, f, t, (f.l - textWidth(t, .36)) / 2, z + 2.92, .36, .19, pale);
  lobby(F, s, f, .3, f.l - .3, z, z + 2.7, { kind: 'shop', id: 40 + i, d: -.12, deep: Math.min(4, thick - .6), doors: [i % 2 ? .6 : f.l - 3.2], bar: iron, land }); return head;
}
function entrance(s, F, f, a, b) {
  const z = s.height(f((a + b) / 2, 0, .6).slice(0, 2)), t = 'CENTRAL LIBRARY', m = (a + b) / 2, top = 31.3, land = (x, y) => s.height([x, y]);
  lobby(F, s, f, a, b, z, top, { kind: 'lobby', id: 7, d: -.2, deep: 6, doors: [m - 2.7, m + .4], bar: iron, land }); F.block(f, a - .1, z + 3, b + .1, z + 3.8, -.1, 1.5, ink); letters(F, f, t, m - textWidth(t, .5) / 2, z + 3.15, .5, 1.55, pale);
}
// a glass wall as high as the passage with a wide opening in its foot
function portal(s, F, f, z0) {
  const z = z0 ?? s.height(middle(f)), n = Math.round(f.l / 1.7), m = f.l / 2, h = z + 3, t = 'LIBRARY SQUARE'; for (const [a, b, c, d] of [[0, m - 1.7, z, h], [m + 1.7, f.l, z, h], [0, f.l, h, ROOF]]) { s.panel(f(a, c), f(b, c), f(b, d), f(a, d), clear, s.glass); if (c === z) s.solid([f(a, 0).slice(0, 2), f(b, 0).slice(0, 2)], h, false); }
  for (let i = 0; i <= n; i++) { const u = Math.max(.06, Math.min(f.l - .06, i * f.l / n)); F.block(f, u - .06, Math.abs(u - m) < 1.7 ? h : z, u + .06, ROOF, -.14, .06, steel, { back: true }); } for (let k = h; k < ROOF; k += 4.65) F.block(f, 0, k, f.l, k + .14, -.16, .08, steel, { back: true }); for (const u of [m - 1.76, m + 1.7]) F.block(f, u, z - .2, u + .12, h, -.12, .12, iron, { back: true });
  const w = textWidth(t, .42) / 2 + .35; F.block(f, m - w, h - .02, m + w, h + .72, -.3, 1.3, ink, { back: true }); letters(F, f, t, m - w + .35, h + .14, .42, 1.34, pale);
}
// doors below a glass awning in the foot of a tall window
function doorway(s, F, f, m, o) {
  const z = s.height(f(m, 0, .8).slice(0, 2)), land = (x, y) => s.height([x, y]); F.rect(f, m - o, z - .5, m + o, z + 2.75, -.42, ink); glassFront(F, s, f, m - o, m + o, z, z + 2.75, { doors: [m - 1.13], d: -.28, bar: iron, land });
}
function awning(s, F, f, a, b, z) { s.panel(f(a, z + .35, .05), f(a, z, 1.7), f(b, z, 1.7), f(b, z + .35, .05), clear, s.glass); F.block(f, a, z - .06, b, z + .06, 1.66, 1.74, steel, { back: true }); for (const u of [a + .1, b - .1]) s.rod(f(u, z, 1.65), f(u, z + 1.5, 0), .025, steel, 5).rod(f(u, z + .33, .05), f(u, z, 1.68), .035, steel, 5); }

// The office tower: tall windows three to a height, a row of small square ones between them, glass at the ends.
function tower(s, F, fine) {
  const Z = 26.4, M = 11.65, west = Array.from({ length: 12 }, (_, i) => on(Q, RT, 17.4 - i / 11 * 35.1)), N = [444.7, -487.4], E = [475.2, -517.3], S = [444.7, -547.7], a = [438, -493.6], b = west[0], c = west[11], d = [438.5, -541.2];
  const bay = (f, u0, u1, top, id, street = false) => {                // one bay, from the ground to its roof
    const w = u1 - u0, m = (u0 + u1) / 2, o = Math.min(1.25, w * .3), n = Math.round((top - Z) / M);
    for (let k = 0; k < n; k++) { const z = Z + k * M, z1 = k === n - 1 ? top : z + M, h = [m - o, z + (k ? .3 : -2.5), m + o, z + 7.7], q = z1 - 2.6; if (!k && street) { const g = s.height(f(m, 0, .8).slice(0, 2)); if (id % 7 === 3) doorway(s, F, f, m, o); awning(s, F, f, u0 + .15, u1 - .15, g + 3.2); } F.hole(f, u0, k ? z : z - 5, u1, z + 8.1, h, .45, { wall: stone, side: dark, pane: pick(panes, .45, id, k) }); fine.push([f, h, -.45, 2, 8]);
      if (z1 - z > 10) { F.hole(f, u0, z + 8.1, m, z1, [u0 + w / 4 - .5, q - 1, u0 + w / 4 + .5, q], .4, { wall: stone, side: dark, pane: pick(panes, .3, id, k, 1) }).hole(f, m, z + 8.1, u1, z1, [m + w / 4 - .5, q - 1, m + w / 4 + .5, q], .4, { wall: stone, side: dark, pane: pick(panes, .3, id, k, 2) }); } else F.rect(f, u0, z + 8.1, u1, z1, 0, stone); }
  };
  const glass = (f, u0, u1, top, id) => F.glazing(f, u0, u1, Z, top, { bay: 1.55, floor: 3.88, list: sky, id, line: steel, every: 2, foot: 5 });
  for (let i = 0; i < 11; i++) bay(frame(west[i], west[i + 1]), 0, len(west[i], west[i + 1]), i < 3 ? 96.8 : 105, i);
  const side = (p, q, cuts, id) => { const f = frame(p, q); for (const [u0, u1, top, kind] of cuts) { if (kind) { glass(f, u0, u1, top, id); continue; } const n = Math.max(1, Math.round((u1 - u0) / 4.1)); for (let i = 0; i < n; i++) bay(f, u0 + (u1 - u0) * i / n, u0 + (u1 - u0) * (i + 1) / n, top, id * 20 + i, id > 4); } };
  side(N, a, [[0, len(N, a), 110.2]], 2); side(a, b, [[0, len(a, b), 96.8, 1]], 3); side(c, d, [[0, len(c, d), 105, 1]], 4); side(d, S, [[0, len(d, S), 110.2]], 5); side(S, E, [[0, 28, 110.2], [28, 43.1, 100.8, 1]], 6); side(E, N, [[0, 15, 100.8, 1], [15, 42.7, 110.2]], 7);
  const all = [N, a, ...west, d, S, E]; F.flat(all.map((p) => [...p, 96.8]), roof); const e = (f, u, w) => f(u, 0, w).slice(0, 2), se = frame(S, E), ne = frame(E, N);
  F.prism([...west.slice(3), d, e(se, 5, -9), [444, -512]], 96.8, 105, stone, roof); F.prism([N, a, [446.9, -502.7], [441.6, -512.2], [446.7, -517.7], [441.3, -523.2], [447.1, -532.4], d, S, e(se, 28, 0), [460.4, -524.1], [460.2, -511.2], e(ne, 15, 0)], 96.8, 110.2, stone, roof); F.prism([e(se, 28, 0), E, e(ne, 15, 0), [460.2, -511.2], [460.4, -524.1]], 96.8, 100.8, stone, roof);
  F.prism([[449, -513], [458, -513], [458, -524], [449, -524]], 110.2, 113, { c: '#8d9294', r: .6, finish: FINISH.ribs }, roof); F.cornice(west.slice(0, 4), [[0, 96.2], [.3, 96.3], [.3, 97.1], [-.4, 97.1]], trim, { closed: false }); F.cornice(west.slice(3), [[0, 104.4], [.3, 104.5], [.3, 105.4], [-.4, 105.4]], trim, { closed: false });
  F.prism([[435.3, -546.8], [436.9, -541.8], [433.1, -540.6], [431.4, -545.5]], 20, 82.6, stone, roof); s.solid(all, 100.8);
}
